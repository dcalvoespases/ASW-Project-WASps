from rest_framework import generics, permissions, status, parsers, filters
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.parsers import JSONParser
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema, OpenApiResponse, OpenApiExample, OpenApiParameter, OpenApiTypes
from .models import Comment
from posts.models import Post
from .serializers import CommentSerializer, CommentCreateSerializer
from reddit_project.serializers import ErrorSerializer, ValidationErrorSerializer
from .utils import compute_descendant_counts

class IsOwnerOrReadOnly(permissions.BasePermission):
    def has_object_permission(self, request, view, obj):
        if request.method in permissions.SAFE_METHODS:
            return True
        return obj.user == request.user

class CommentListCreateView(generics.ListCreateAPIView):
    parser_classes = [JSONParser]  # Only accept JSON for POST requests
    filter_backends = [filters.SearchFilter]
    search_fields = ['content']  # Search only in comment body
    
    def get_serializer_class(self):
        if self.request.method == 'POST':
            return CommentCreateSerializer
        return CommentSerializer
    
    permission_classes = [permissions.IsAuthenticated]

    def list(self, request, *args, **kwargs):
        from django.db.models import Count, Exists, OuterRef, Value, Case, When, IntegerField, BooleanField
        
        post_id = self.kwargs.get('post_id')
        get_object_or_404(Post, pk=post_id)
        
        # 1. Fetch ALL comments for this post in one query
        # We don't filter by parent=None here because we need children to build the tree
        queryset = Comment.objects.filter(post_id=post_id).select_related('user', 'post', 'post__community')
        
        # 2. Annotate with counts and user specific data
        queryset = queryset.annotate(
            upvotes_count_annotated=Count('upvotes', distinct=True),
            downvotes_count_annotated=Count('downvotes', distinct=True)
        )
        
        user = request.user
        if user.is_authenticated:
            queryset = queryset.annotate(
                is_upvoted=Exists(Comment.upvotes.through.objects.filter(comment_id=OuterRef('pk'), customuser_id=user.id)),
                is_downvoted=Exists(Comment.downvotes.through.objects.filter(comment_id=OuterRef('pk'), customuser_id=user.id)),
                is_saved_bool=Exists(Comment.saved_by.through.objects.filter(comment_id=OuterRef('pk'), customuser_id=user.id)),
            ).annotate(
                user_vote_val=Case(
                    When(is_upvoted=True, then=Value(1)),
                    When(is_downvoted=True, then=Value(-1)),
                    default=Value(0),
                    output_field=IntegerField()
                )
            )
        else:
            queryset = queryset.annotate(
                user_vote_val=Value(0, output_field=IntegerField()),
                is_saved_bool=Value(False, output_field=BooleanField())
            )
            
        # Execute query - This is the ONLY query for comments
        all_comments = list(queryset)
        
        # 3. Build the tree in memory
        comment_map = {c.id: c for c in all_comments}
        root_comments = []
        
        # Initialize prefetched_replies list for all comments
        for c in all_comments:
            c.prefetched_replies = []
            
        for c in all_comments:
            if c.parent_id:
                parent = comment_map.get(c.parent_id)
                if parent:
                    parent.prefetched_replies.append(c)
                # If parent is not found (should not happen with integrity constraints), ignore or add to roots?
                # Ignoring for now as it implies data inconsistency
            else:
                root_comments.append(c)
        
        # 4. Apply Search Filter (manually on roots, to match previous behavior)
        search_query = self.request.query_params.get('search')
        if search_query:
            search_query = search_query.lower()
            root_comments = [c for c in root_comments if search_query in c.content.lower()]

        # 5. Sort root comments
        sort = self.request.query_params.get('sort', 'newest')
        
        if sort == 'oldest':
            root_comments.sort(key=lambda x: x.created_at)
        elif sort in ['popular', 'best']:
            root_comments.sort(key=lambda x: (x.upvotes_count_annotated - x.downvotes_count_annotated), reverse=True)
        elif sort == 'most_comments':
             # Compute descendant counts for sorting
             def count_descendants(comment):
                 count = 0
                 for reply in comment.prefetched_replies:
                     count += 1 + count_descendants(reply)
                 return count
             
             root_comments.sort(key=lambda x: count_descendants(x), reverse=True)
        else: # newest (default)
            root_comments.sort(key=lambda x: x.created_at, reverse=True)

        # 6. Pagination
        page = self.paginate_queryset(root_comments)
        if page is not None:
            serializer = self.get_serializer(page, many=True)
            response = self.get_paginated_response(serializer.data)
            # Update count to be total comments (or total roots? Original code said "include nested comments")
            # The original code: response.data['count'] = Comment.objects.filter(post_id=post_id).count()
            # So it wanted total comments count.
            response.data['count'] = len(all_comments)
            return response

        serializer = self.get_serializer(root_comments, many=True)
        return Response(serializer.data)

    def get_queryset(self):
        # This is kept for schema generation and potentially other DRF internals,
        # but list() overrides the main logic.
        # We return a basic queryset to satisfy DRF.
        post_id = self.kwargs.get('post_id')
        return Comment.objects.filter(post_id=post_id, parent=None)

    
    def perform_create(self, serializer):
        post_id = self.kwargs.get('post_id')
        post = get_object_or_404(Post, pk=post_id)
        serializer.save(post=post, user=self.request.user)
    
    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        self.perform_create(serializer)
        
        # Return full comment data using CommentSerializer
        comment = serializer.instance
        response_serializer = CommentSerializer(comment, context={'request': request})
        headers = self.get_success_headers(response_serializer.data)
        return Response(response_serializer.data, status=status.HTTP_201_CREATED, headers=headers)

    @extend_schema(
        summary="List comments for a post",
        description="Get top-level comments for a specific post. Replies are nested within each comment.",
        parameters=[
            OpenApiParameter(
                name='sort', 
                description='Sort comments by: newest (default), oldest, best/popular (most likes), most_comments (most replies)', 
                required=False, 
                type=str,
                enum=['newest', 'oldest', 'best', 'popular', 'most_comments']
            ),
            OpenApiParameter(
                name='search',
                description='Search in comment body (content)',
                required=False,
                type=str
            ),
            OpenApiParameter(
                name='limit',
                description='Limit the number of results returned',
                required=False,
                type=int
            ),
        ],
        responses={
            200: CommentSerializer(many=True),
            401: OpenApiResponse(
                response=ErrorSerializer, 
                description="Unauthorized - Authentication required",
                examples=[OpenApiExample('errorExample', value={'message': 'Unauthorized - Authentication required'})]
            ),
            404: OpenApiResponse(
                response=ErrorSerializer, 
                description="Not Found - Post does not exist",
                examples=[OpenApiExample('errorExample', value={'message': 'Not Found - Post does not exist'})]
            )
        }
    )
    def get(self, request, *args, **kwargs):
        return super().get(request, *args, **kwargs)

    @extend_schema(
        summary="Create a comment",
        description="Add a top-level comment to a post. Only accepts application/json.",
        request={
            'application/json': CommentCreateSerializer
        },
        responses={
            201: CommentCreateSerializer,
            400: OpenApiResponse(
                response=ErrorSerializer,
                description="Bad Request - Invalid data",
                examples=[OpenApiExample('errorExample', value={'message': 'Bad Request - Invalid data'})]
            ),
            401: OpenApiResponse(
                response=ErrorSerializer,
                description="Unauthorized - Authentication required",
                examples=[OpenApiExample('errorExample', value={'message': 'Unauthorized - Authentication required'})]
            ),
            404: OpenApiResponse(
                response=ErrorSerializer,
                description="Not Found - Post does not exist",
                examples=[OpenApiExample('errorExample', value={'message': 'Not Found - Post does not exist'})]
            )
        },
        examples=[
            OpenApiExample(
                'New Comment',
                value={'content': 'This is a comment'},
                request_only=True
            )
        ]
    )
    def post(self, request, *args, **kwargs):
        return super().post(request, *args, **kwargs)

class CommentDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Comment.objects.all()
    serializer_class = CommentSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly, IsOwnerOrReadOnly]
    parser_classes = [parsers.JSONParser]
    http_method_names = ['put', 'delete', 'head', 'options']

    @extend_schema(
        summary="Update a comment",
        description="Update a comment. Requires authentication. Only the owner can update it.",
        responses={
            200: CommentSerializer,
            400: OpenApiResponse(
                response=ErrorSerializer,
                description="Bad Request - Invalid data",
                examples=[OpenApiExample('errorExample', value={'message': 'Bad Request - Invalid data'})]
            ),
            401: OpenApiResponse(
                response=ErrorSerializer,
                description="Unauthorized - Authentication required",
                examples=[OpenApiExample('errorExample', value={'message': 'Unauthorized - Authentication required'})]
            ),
            403: OpenApiResponse(
                response=ErrorSerializer,
                description="Forbidden - You are not the owner",
                examples=[OpenApiExample('errorExample', value={'message': 'Forbidden - You are not the owner'})]
            ),
            404: OpenApiResponse(
                response=ErrorSerializer,
                description="Not Found - Comment does not exist",
                examples=[OpenApiExample('errorExample', value={'message': 'Not Found - Comment does not exist'})]
            )
        }
    )
    def put(self, request, *args, **kwargs):
        # Prevent changing the parent via the update endpoint: only allow content to be edited.
        data = request.data.copy() if hasattr(request, 'data') else {}
        # Remove parent if present in the payload
        data.pop('parent', None)

        instance = self.get_object()
        serializer = self.get_serializer(instance, data=data)
        serializer.is_valid(raise_exception=True)
        self.perform_update(serializer)
        return Response(serializer.data)

    @extend_schema(
        summary="Delete a comment",
        description="Delete a comment. Requires authentication. Only the owner can delete it.",
        responses={
            204: OpenApiResponse(description="No Content - Successfully deleted"),
            401: OpenApiResponse(
                response=ErrorSerializer,
                description="Unauthorized - Authentication required",
                examples=[OpenApiExample('errorExample', value={'message': 'Unauthorized - Authentication required'})]
            ),
            403: OpenApiResponse(
                response=ErrorSerializer,
                description="Forbidden - You are not the owner",
                examples=[OpenApiExample('errorExample', value={'message': 'Forbidden - You are not the owner'})]
            ),
            404: OpenApiResponse(
                response=ErrorSerializer,
                description="Not Found - Comment does not exist",
                examples=[OpenApiExample('errorExample', value={'message': 'Not Found - Comment does not exist'})]
            )
        }
    )
    def delete(self, request, *args, **kwargs):
        return super().delete(request, *args, **kwargs)


class AllCommentsListView(generics.ListCreateAPIView):
    """Listar todos los comentarios (GET público) o crear uno nuevo (POST requiere autenticación)."""
    serializer_class = CommentSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]
    parser_classes = [parsers.JSONParser]

    def get_queryset(self):
        queryset = Comment.objects.select_related('post', 'user').all()

        search = self.request.query_params.get('search')
        if search:
            queryset = queryset.filter(content__icontains=search)

        community_slug = self.request.query_params.get('community')
        if community_slug:
            queryset = queryset.filter(post__community__slug=community_slug)

        subscribed = self.request.query_params.get('subscribed')
        if subscribed is not None and subscribed.lower() == 'true':
            if self.request.user.is_authenticated:
                subscribed_communities = self.request.user.subscribed_communities.all()
                queryset = queryset.filter(post__community__in=subscribed_communities)
            else:
                return queryset.none()

        sort = self.request.query_params.get('sort', 'newest')
        if sort == 'oldest':
            queryset = queryset.order_by('created_at')
        elif sort == 'best':
            from django.db.models import Count
            queryset = queryset.annotate(
                upvote_count=Count('upvotes'),
                downvote_count=Count('downvotes')
            ).order_by('-upvote_count', 'downvote_count')
        elif sort == 'most_comments':
            all_comments = list(queryset)
            counts = compute_descendant_counts(all_comments)
            sorted_comments = sorted(
                all_comments,
                key=lambda c: (-counts.get(c.id, 0), -c.created_at.timestamp())
            )
            return sorted_comments
        else:
            queryset = queryset.order_by('-created_at')

        return queryset

    def list(self, request, *args, **kwargs):
        sort = request.query_params.get('sort', 'newest')
        allowed_sorts = {'newest', 'oldest', 'most_comments', 'best'}
        if sort not in allowed_sorts:
            return Response({'detail': 'Invalid sort parameter'}, status=status.HTTP_400_BAD_REQUEST)

        subscribed = request.query_params.get('subscribed')
        if subscribed is not None and subscribed.lower() not in ('true', 'false'):
            return Response({'detail': 'Invalid subscribed parameter; use true or false'}, status=status.HTTP_400_BAD_REQUEST)

        limit = request.query_params.get('limit')
        page = request.query_params.get('page')

        if limit is None:
            return super().list(request, *args, **kwargs)
        
        try:
            limit_int = int(limit)
            if limit_int <= 0:
                raise ValueError()
        except (TypeError, ValueError):
            return Response({'detail': 'Invalid limit parameter; must be a positive integer'}, status=status.HTTP_400_BAD_REQUEST)

        if page is None:
            page_int = 1
        else:
            try:
                page_int = int(page)
                if page_int <= 0:
                    raise ValueError()
            except (TypeError, ValueError):
                return Response({'detail': 'Invalid page parameter; must be a positive integer'}, status=status.HTTP_400_BAD_REQUEST)

        qs_or_list = self.get_queryset()
        total_count = len(qs_or_list) if isinstance(qs_or_list, list) else qs_or_list.count()

        start = (page_int - 1) * limit_int
        end = start + limit_int

        page_slice = qs_or_list[start:end]

        serializer = self.get_serializer(page_slice, many=True)
        return Response({
            'count': total_count,
            'results': serializer.data
        })

    @extend_schema(
        summary="Reply a comment",
        parameters=[
            OpenApiParameter(name='parent', description='ID of the comment being replied to', required=False, type=OpenApiTypes.INT),
        ],
        request=CommentSerializer,
        responses={
            201: CommentSerializer,
            400: OpenApiResponse(
                response=ErrorSerializer,
                description="Bad Request - Invalid data",
                examples=[OpenApiExample('errorExample', value={'message': 'Bad Request - Invalid data'})]
            ),
            401: OpenApiResponse(
                response=ErrorSerializer,
                description="Unauthorized - Authentication required",
                examples=[OpenApiExample('errorExample', value={'message': 'Unauthorized - Authentication required'})]
            ),
            403: OpenApiResponse(
                response=ErrorSerializer,
                description="Forbidden - You are not allowed to reply",
                examples=[OpenApiExample('errorExample', value={'message': 'Forbidden - You are not allowed to reply'})]
            ),
            404: OpenApiResponse(
                response=ErrorSerializer,
                description="Not Found - Parent comment does not exist",
                examples=[OpenApiExample('errorExample', value={'message': 'Not Found - Parent comment does not exist'})]
            )
        }
    )
    def post(self, request, *args, **kwargs):
        data = request.data.copy() if hasattr(request, 'data') else {}

        # Require parent id as a URL parameter (preferred) or query parameter.
        # Do NOT accept 'parent' in the JSON body for replies — clients must use the
        # route /api/comments/<parent_id>/reply/ or ?parent=<id>.
        parent_id = kwargs.get('pk') or request.query_params.get('parent')

        if parent_id is None:
            return Response({'detail': 'parent id is required as URL parameter or query parameter'}, status=status.HTTP_400_BAD_REQUEST)

        # Reject client-provided parent in body to avoid confusion
        if 'parent' in data:
            return Response({'detail': 'Do not include parent in request body; supply it as URL or query parameter'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            parent_id_int = int(parent_id)
        except (TypeError, ValueError):
            return Response({'detail': 'Invalid parent id; must be an integer'}, status=status.HTTP_400_BAD_REQUEST)

        parent = Comment.objects.filter(pk=parent_id_int).first()
        if not parent:
            return Response({'detail': 'Parent comment not found'}, status=status.HTTP_404_NOT_FOUND)

        data['post'] = parent.post.id

        serializer = CommentSerializer(data=data, context={'request': request})
        if serializer.is_valid():
            serializer.save(parent=parent, post=parent.post, user=request.user)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


    class ReplyCreateView(generics.CreateAPIView):
        """Create a reply to an existing comment.

        This view only supports POST and requires the parent comment id to be
        provided as a path parameter (preferred) or as a query parameter `?parent=`.
        The request body must contain only `content`.
        """
        serializer_class = CommentCreateSerializer
        permission_classes = [permissions.IsAuthenticated]
        parser_classes = [parsers.JSONParser]

        def post(self, request, *args, **kwargs):
            data = request.data.copy() if hasattr(request, 'data') else {}

            parent_id = kwargs.get('pk') or request.query_params.get('parent')
            if parent_id is None:
                return Response({'detail': 'parent id is required as URL parameter or query parameter'}, status=status.HTTP_400_BAD_REQUEST)

            # Reject parent supplied in body
            if 'parent' in data:
                return Response({'detail': 'Do not include parent in request body; supply it as URL or query parameter'}, status=status.HTTP_400_BAD_REQUEST)

            try:
                parent_id_int = int(parent_id)
            except (TypeError, ValueError):
                return Response({'detail': 'Invalid parent id; must be an integer'}, status=status.HTTP_400_BAD_REQUEST)

            parent = Comment.objects.filter(pk=parent_id_int).first()
            if not parent:
                return Response({'detail': 'Parent comment not found'}, status=status.HTTP_404_NOT_FOUND)

            data['post'] = parent.post.id

            serializer = self.get_serializer(data=data, context={'request': request})
            serializer.is_valid(raise_exception=True)
            serializer.save(parent=parent, post=parent.post, user=request.user)
            return Response(serializer.data, status=status.HTTP_201_CREATED)

    @extend_schema(
        summary="List all comments",
        description="Retrieve a list of all comments.",
        parameters=[
            OpenApiParameter(name='search', description='Search in comment body', required=False, type=OpenApiTypes.STR),
            OpenApiParameter(name='sort', description='Sort comments by: newest (default), oldest, most_comments, best', required=False, type=OpenApiTypes.STR, enum=['newest', 'oldest', 'most_comments', 'best']),
            OpenApiParameter(name='subscribed', description='Filter by subscribed communities (true/false)', required=False, type=OpenApiTypes.BOOL),
            OpenApiParameter(name='limit', description='Number of comments per page (positive integer).', required=False, type=OpenApiTypes.INT),
            OpenApiParameter(name='page', description='A page number within the paginated result set.', required=False, type=OpenApiTypes.INT),
        ],
        responses={
            200: CommentSerializer(many=True),
            400: OpenApiResponse(
                response=ErrorSerializer,
                description="Bad Request - Invalid parameters",
                examples=[OpenApiExample('errorExample', value={'message': 'Bad Request - Invalid parameters'})]
            ),
            401: OpenApiResponse(
                response=ErrorSerializer,
                description="Unauthorized - Authentication required",
                examples=[OpenApiExample('errorExample', value={'message': 'Unauthorized - Authentication required'})]
            )
        }
    )
    def get(self, request, *args, **kwargs):
        return super().get(request, *args, **kwargs)


class CommentUpvoteView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    parser_classes = [parsers.JSONParser]

    @extend_schema(
        summary="Upvote a comment",
        description="Toggle an upvote for the authenticated user on the given comment. Requires authentication.",
        request=None,
        responses={
            200: OpenApiResponse(
                description="Upvote toggled successfully",
                examples=[
                    OpenApiExample('Upvoted', value={"message": "Upvoted", "vote_score": 1})
                ]
            ),
            401: OpenApiResponse(
                response=ErrorSerializer,
                description="Unauthorized - Authentication required",
                examples=[OpenApiExample('errorExample', value={'message': 'Unauthorized - Authentication required'})]
            ),
            404: OpenApiResponse(
                response=ErrorSerializer,
                description="Not Found - Comment does not exist",
                examples=[OpenApiExample('errorExample', value={'message': 'Not Found - Comment does not exist'})]
            )
        }
    )
    def post(self, request, pk):
        if request.data:
            return Response(
                {'detail': 'This endpoint does not accept a request body.'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        comment = get_object_or_404(Comment, pk=pk)
        user = request.user
        
        if user in comment.upvotes.all():
            comment.upvotes.remove(user)
            message = "Upvote removed"
        else:
            comment.upvotes.add(user)
            comment.downvotes.remove(user)
            message = "Upvoted"
        
        return Response(
            {"message": message, "vote_score": comment.score},
            status=status.HTTP_200_OK
        )


class CommentDownvoteView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    parser_classes = [parsers.JSONParser]

    @extend_schema(
        summary="Downvote a comment",
        description="Toggle a downvote for the authenticated user on the given comment. Requires authentication.",
        request=None,
        responses={
            200: OpenApiResponse(
                description="Downvote toggled successfully",
                examples=[
                    OpenApiExample('Downvoted', value={"message": "Downvoted", "vote_score": -1})
                ]
            ),
            401: OpenApiResponse(
                response=ErrorSerializer,
                description="Unauthorized - Authentication required",
                examples=[OpenApiExample('errorExample', value={'message': 'Unauthorized - Authentication required'})]
            ),
            404: OpenApiResponse(
                response=ErrorSerializer,
                description="Not Found - Comment does not exist",
                examples=[OpenApiExample('errorExample', value={'message': 'Not Found - Comment does not exist'})]
            )
        }
    )
    def post(self, request, pk):
        if request.data:
            return Response(
                {'detail': 'This endpoint does not accept a request body.'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        comment = get_object_or_404(Comment, pk=pk)
        user = request.user
        
        if user in comment.downvotes.all():
            comment.downvotes.remove(user)
            message = "Downvote removed"
        else:
            comment.downvotes.add(user)
            comment.upvotes.remove(user)
            message = "Downvoted"
        
        return Response(
            {"message": message, "vote_score": comment.score},
            status=status.HTTP_200_OK
        )


class CommentSaveView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    parser_classes = [parsers.JSONParser]

    @extend_schema(
        summary="Save/Unsave a comment",
        description="Toggle save status of a comment for the current user. Requires authentication.",
        request=None,
        responses={
            200: OpenApiResponse(
                description="Save status toggled successfully",
                examples=[
                    OpenApiExample('Saved', value={"message": "Comment saved", "is_saved": True})
                ]
            ),
            401: OpenApiResponse(
                response=ErrorSerializer,
                description="Unauthorized - Authentication required",
                examples=[OpenApiExample('errorExample', value={'message': 'Unauthorized - Authentication required'})]
            ),
            404: OpenApiResponse(
                response=ErrorSerializer,
                description="Not Found - Comment does not exist",
                examples=[OpenApiExample('errorExample', value={'message': 'Not Found - Comment does not exist'})]
            )
        }
    )
    def post(self, request, pk):
        comment = get_object_or_404(Comment, pk=pk)
        user = request.user

        if user in comment.saved_by.all():
            comment.saved_by.remove(user)
            saved = False
            message = "Comment unsaved"
        else:
            comment.saved_by.add(user)
            saved = True
            message = "Comment saved"

        return Response(
            {"message": message, "is_saved": saved},
            status=status.HTTP_200_OK
        )
