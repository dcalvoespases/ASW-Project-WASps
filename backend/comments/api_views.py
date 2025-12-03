from rest_framework import generics, permissions, status, parsers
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
    
    def get_serializer_class(self):
        if self.request.method == 'POST':
            return CommentCreateSerializer
        return CommentSerializer
    
    permission_classes = [permissions.IsAuthenticated]

    def list(self, request, *args, **kwargs):
        response = super().list(request, *args, **kwargs)
        
        # Update count to include nested comments
        if isinstance(response.data, dict) and 'count' in response.data:
            post_id = self.kwargs.get('post_id')
            response.data['count'] = Comment.objects.filter(post_id=post_id).count()
            
        return response

    def get_queryset(self):
        from django.db.models import Count
        post_id = self.kwargs.get('post_id')
        get_object_or_404(Post, pk=post_id)
        
        queryset = Comment.objects.filter(post_id=post_id, parent=None)
        
        sort = self.request.query_params.get('sort', 'newest')
        
        if sort == 'oldest':
            queryset = queryset.order_by('created_at')
        elif sort == 'popular':
            queryset = queryset.annotate(
                upvote_count=Count('upvotes'),
                downvote_count=Count('downvotes')
            ).order_by('-upvote_count', 'downvote_count')
        else: # newest (default)
            queryset = queryset.order_by('-created_at')
            
        return queryset

    def perform_create(self, serializer):
        post_id = self.kwargs.get('post_id')
        post = get_object_or_404(Post, pk=post_id)
        serializer.save(post=post, user=self.request.user)

    @extend_schema(
        summary="List comments for a post",
        description="Get top-level comments for a specific post. Replies are nested within each comment.",
        parameters=[
            OpenApiParameter(
                name='sort', 
                description='Sort comments by: newest (default), oldest, popular (most likes)', 
                required=False, 
                type=str,
                enum=['newest', 'oldest', 'popular']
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
        },
        examples=[
            OpenApiExample(
                'Sample comments list',
                value=[
                    {
                        'id': 1,
                        'post': 1,
                        'user': {'id': 1, 'username': 'alice', 'avatar_url': None},
                        'parent': None,
                        'content': 'This is a top-level comment',
                        'created_at': '2025-12-01T12:00:00Z',
                        'updated_at': '2025-12-01T12:00:00Z',
                        'vote_score': 3,
                        'replies': [],
                        'user_vote': 0,
                        'is_owner': False
                    }
                ]
            )
        ]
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
                description="Unauthorized",
                examples=[OpenApiExample('errorExample', value={'message': 'Unauthorized'})]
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
            201: CommentSerializer,
            200: OpenApiResponse(description="No action performed (no comment created)"),
            400: OpenApiResponse(response=ValidationErrorSerializer, description="Validation Error"),
            401: OpenApiResponse(response=ErrorSerializer, description="Unauthorized"),
            403: OpenApiResponse(response=ErrorSerializer, description="Forbidden - You are not the owner"),
            404: OpenApiResponse(response=ErrorSerializer, description="Not Found")
        },
        examples=[
            OpenApiExample('Update comment request', value={'content': 'Updated content'}, request_only=True),
            OpenApiExample('Unauthorized', value={'detail': 'Authentication credentials were not provided.'}, response_only=True),
            OpenApiExample('Forbidden', value={'detail': 'You do not have permission to perform this action.'}, response_only=True),
            OpenApiExample('Not found', value={'detail': 'Not found.'}, response_only=True),
        ]
    )
    def put(self, request, *args, **kwargs):
        return super().put(request, *args, **kwargs)

    @extend_schema(
        summary="Delete a comment",
        description="Delete a comment. Requires authentication.Only the owner can delete it.",
        responses={
            204: OpenApiResponse(description="No Content - Successfully deleted"),
            401: OpenApiResponse(response=ErrorSerializer, description="Unauthorized"),
            403: OpenApiResponse(response=ErrorSerializer, description="Forbidden - You are not the owner"),
            404: OpenApiResponse(response=ErrorSerializer, description="Not Found")
        },
        examples=[
            OpenApiExample('Deleted - no content', value=None, response_only=True),
            OpenApiExample('Unauthorized', value={'detail': 'Authentication credentials were not provided.'}, response_only=True),
            OpenApiExample('Forbidden', value={'detail': 'You do not have permission to perform this action.'}, response_only=True),
            OpenApiExample('Not found', value={'detail': 'Not found.'}, response_only=True),
        ]
    )
    def delete(self, request, *args, **kwargs):
        return super().delete(request, *args, **kwargs)


class AllCommentsListView(generics.ListCreateAPIView):
    """Reply a comment. Requires authentication."""
    serializer_class = CommentSerializer
    permission_classes = [permissions.IsAuthenticated]
    parser_classes = [parsers.JSONParser]

    def get_queryset(self):
        queryset = Comment.objects.select_related('post', 'user').all()

        search = self.request.query_params.get('search')
        if search:
            queryset = queryset.filter(content__icontains=search)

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
        elif sort == 'most_commented':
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
        allowed_sorts = {'newest', 'oldest', 'most_commented', 'best'}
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

        start = (page_int - 1) * limit_int
        end = start + limit_int

        if isinstance(qs_or_list, list):
            page_slice = qs_or_list[start:end]
        else:

            page_slice = qs_or_list[start:end]

        serializer = self.get_serializer(page_slice, many=True)
        return Response(serializer.data)

    @extend_schema(
        summary="Reply a comment",
        request=CommentSerializer,
        responses={
            201: CommentSerializer,
            200: OpenApiResponse(description="No action performed (no comment created)"),
            400: OpenApiResponse(response=ValidationErrorSerializer, description="Validation Error - missing or invalid parent"),
            401: OpenApiResponse(response=ErrorSerializer, description="Unauthorized - authentication required"),
            403: OpenApiResponse(response=ErrorSerializer, description="Forbidden - you are not allowed to reply"),
            404: OpenApiResponse(response=ErrorSerializer, description="Not Found - parent comment does not exist")
        },
        examples=[
            OpenApiExample(
                'Reply created',
                value={
                    'id': 42,
                    'post': 7,
                    'user': {'id': 2, 'username': 'bob', 'avatar_url': None},
                    'parent': 10,
                    'content': 'This is a reply to comment 10',
                    'created_at': '2025-12-02T09:00:00Z',
                    'updated_at': '2025-12-02T09:00:00Z',
                    'vote_score': 0,
                    'replies': [],
                    'user_vote': 0,
                    'is_owner': True
                },
                response_only=True
            ),
            OpenApiExample(
                'Validation error - missing parent',
                value={'parent': ['This field is required.']},
                response_only=True
            ),
            OpenApiExample(
                'Unauthorized',
                value={'detail': 'Authentication credentials were not provided.'},
                response_only=True
            ),
            OpenApiExample(
                'Parent not found',
                value={'detail': 'Parent comment not found'},
                response_only=True
            ),
        ]
    )
    def post(self, request, *args, **kwargs):
        data = request.data.copy() if hasattr(request, 'data') else {}

        parent_id = data.get('parent')
        if parent_id is None:
            return Response({'detail': 'parent is required to create a reply via this endpoint'}, status=status.HTTP_400_BAD_REQUEST)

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

    @extend_schema(
        summary="List all comments",
        description="Retrieve a list of all comments.",
        parameters=[
            OpenApiParameter(name='search', description='Search in comment body', required=False, type=OpenApiTypes.STR),
            OpenApiParameter(name='sort', description='Sort comments by: newest (default), oldest, most_commented, best', required=False, type=OpenApiTypes.STR, enum=['newest', 'oldest', 'most_commented', 'best']),
            OpenApiParameter(name='subscribed', description='Filter by subscribed communities (true/false)', required=False, type=OpenApiTypes.BOOL),
            OpenApiParameter(name='limit', description='Number of comments per page (positive integer).', required=False, type=OpenApiTypes.INT),
            OpenApiParameter(name='page', description='A page number within the paginated result set.', required=False, type=OpenApiTypes.INT),
        ],
        responses={
            200: CommentSerializer(many=True),
            401: OpenApiResponse(response=ErrorSerializer, description="Unauthorized - authentication required"),
            404: OpenApiResponse(response=ErrorSerializer, description="Not Found")
        },
        examples=[
            OpenApiExample(
                'Sort=newest',
                value=[
                    {
                        'id': 10,
                        'post': 5,
                        'user': {'id': 2, 'username': 'bob', 'avatar_url': None},
                        'parent': None,
                        'content': 'Most recent comment on the post',
                        'created_at': '2025-12-02T11:00:00Z',
                        'updated_at': '2025-12-02T11:00:00Z',
                        'vote_score': 1,
                        'replies': [],
                        'user_vote': 0,
                        'is_owner': False
                    },
                    {
                        'id': 9,
                        'post': 5,
                        'user': {'id': 8, 'username': 'gina', 'avatar_url': None},
                        'parent': None,
                        'content': 'Second-most recent comment on the post',
                        'created_at': '2024-12-02T10:30:00Z',
                        'updated_at': '2024-12-02T10:30:00Z',
                        'vote_score': 0,
                        'replies': [],
                        'user_vote': 0,
                        'is_owner': False
                    }
                ],
                response_only=True
            ),
            OpenApiExample(
                'Sort=oldest',
                value=[
                    {
                        'id': 9,
                        'post': 3,
                        'user': {'id': 4, 'username': 'carla', 'avatar_url': None},
                        'parent': None,
                        'content': "An old comment",
                        'created_at': '2024-10-02T09:00:00Z',
                        'updated_at': '2024-10-02T09:00:00Z',
                        'vote_score': 0,
                        'replies': [{'id': 12, 'content': 'I agree with this approach'}],
                        'user_vote': 0,
                        'is_owner': False
                    },
                    {
                        'id': 10,
                        'post': 3,
                        'user': {'id': 5, 'username': 'diego', 'avatar_url': None},
                        'parent': None,
                        'content': 'Another old comment earlier in the thread',
                        'created_at': '2025-10-02T08:00:00Z',
                        'updated_at': '2025-10-02T08:00:00Z',
                        'vote_score': -1,
                        'replies': [],
                        'user_vote': 0,
                        'is_owner': False
                    }
                ],
                response_only=True
            ),
            OpenApiExample(
                'Sort=most_commented',
                value=[
                    {
                        'id': 7,
                        'post': 4,
                        'user': {'id': 6, 'username': 'dan', 'avatar_url': None},
                        'parent': None,
                        'content': 'This comment has many replies and a long discussion thread attached to it.',
                        'created_at': '2025-11-20T08:00:00Z',
                        'updated_at': '2025-11-21T10:00:00Z',
                        'vote_score': 2,
                        'replies': [
                            {'id': 8, 'user': {'id': 7, 'username': 'ellen'}, 'content': 'reply1', 'created_at': '2025-11-20T09:00:00Z'},
                            {'id': 9, 'user': {'id': 8, 'username': 'frank'}, 'content': 'reply2', 'created_at': '2025-11-20T10:00:00Z'}
                        ],
                        'user_vote': 0,
                        'is_owner': False
                    },
                    {
                        'id': 8,
                        'post': 4,
                        'user': {'id': 7, 'username': 'ellen', 'avatar_url': None},
                        'parent': 7,
                        'content': 'reply1',
                        'created_at': '2025-11-20T09:00:00Z',
                        'updated_at': '2025-11-20T09:00:00Z',
                        'vote_score': 0,
                        'replies': [],
                        'user_vote': 0,
                        'is_owner': False
                    },
                    {
                        'id': 9,
                        'post': 4,
                        'user': {'id': 8, 'username': 'frank', 'avatar_url': None},
                        'parent': 7,
                        'content': 'reply2',
                        'created_at': '2025-11-20T10:00:00Z',
                        'updated_at': '2025-11-20T10:00:00Z',
                        'vote_score': 0,
                        'replies': [],
                        'user_vote': 0,
                        'is_owner': False
                    }
                ],
                response_only=True
            ),
            OpenApiExample(
                'Sort=best',
                value=[
                    {
                        'id': 5,
                        'post': 2,
                        'user': {'id': 3, 'username': 'eve', 'avatar_url': None},
                        'parent': None,
                        'content': 'Highly upvoted comment with detailed reasoning and references.',
                        'created_at': '2025-11-25T14:00:00Z',
                        'updated_at': '2025-11-25T14:00:00Z',
                        'vote_score': 42,
                        'replies': [],
                        'user_vote': 1,
                        'is_owner': False
                    },
                    {
                        'id': 6,
                        'post': 2,
                        'user': {'id': 10, 'username': 'ivy', 'avatar_url': None},
                        'parent': None,
                        'content': 'Another well-received comment with helpful examples',
                        'created_at': '2025-11-24T12:00:00Z',
                        'updated_at': '2025-11-24T12:00:00Z',
                        'vote_score': 35,
                        'replies': [],
                        'user_vote': 0,
                        'is_owner': False
                    }
                ],
                response_only=True
            ),
            OpenApiExample(
                'Pagination limit=2',
                value=[
                    {
                        'id': 10,
                        'post': 5,
                        'user': {'id': 2, 'username': 'bob', 'avatar_url': None},
                        'parent': None,
                        'content': 'Most recent comment',
                        'created_at': '2025-12-02T11:00:00Z',
                        'updated_at': '2025-12-02T11:00:00Z',
                        'vote_score': 1,
                        'replies': [],
                        'user_vote': 0,
                        'is_owner': False
                    },
                    {
                        'id': 9,
                        'post': 5,
                        'user': {'id': 8, 'username': 'gina', 'avatar_url': None},
                        'parent': None,
                        'content': 'Second comment in the page',
                        'created_at': '2025-12-02T10:30:00Z',
                        'updated_at': '2025-12-02T10:30:00Z',
                        'vote_score': 0,
                        'replies': [],
                        'user_vote': 0,
                        'is_owner': False
                    }
                ],
                response_only=True
            ),
            OpenApiExample(
                'Subscribed=true',
                value=[
                    {
                        'id': 11,
                        'post': 9,
                        'user': {'id': 7, 'username': 'frank', 'avatar_url': None},
                        'parent': None,
                        'content': 'Comment from a community you subscribe to',
                        'created_at': '2025-12-01T10:00:00Z',
                        'updated_at': '2025-12-01T10:00:00Z',
                        'vote_score': 0,
                        'replies': [],
                        'user_vote': 0,
                        'is_owner': False
                    }
                ],
                response_only=True
            ),
            OpenApiExample(
                'Subscribed=false',
                value=[],
                response_only=True
            ),
            OpenApiExample('Unauthorized', value={'detail': 'Authentication credentials were not provided.'}, response_only=True),
            OpenApiExample('Not found', value={'detail': 'Not found.'}, response_only=True),
        ]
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
                    OpenApiExample('First upvote', value={"message": "Upvoted", "vote_score": 1}, response_only=True),
                    OpenApiExample('Toggle off (upvote removed)', value={"message": "Upvote removed", "vote_score": 0}, response_only=True),
                    OpenApiExample('Change from downvote', value={"message": "Upvoted", "vote_score": 2}, response_only=True),
                ]
            ),
            400: OpenApiResponse(
                response=ErrorSerializer,
                description="Bad Request - Invalid request body",
                examples=[
                    OpenApiExample('Unexpected body', value={'detail': 'This endpoint does not accept a request body.'}, response_only=True),
                ]
            ),
            401: OpenApiResponse(
                response=ErrorSerializer,
                description="Unauthorized - Authentication required",
                examples=[
                    OpenApiExample('Unauthorized', value={'detail': 'Authentication credentials were not provided.'}, response_only=True),
                ]
            ),
            404: OpenApiResponse(
                response=ErrorSerializer,
                description="Not Found - Comment does not exist",
                examples=[
                    OpenApiExample('Not found', value={'detail': 'Not found.'}, response_only=True),
                ]
            ),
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
                    OpenApiExample('First downvote', value={"message": "Downvoted", "vote_score": -1}, response_only=True),
                    OpenApiExample('Toggle off (downvote removed)', value={"message": "Downvote removed", "vote_score": 0}, response_only=True),
                    OpenApiExample('Change from upvote', value={"message": "Downvoted", "vote_score": -2}, response_only=True),
                ]
            ),
            400: OpenApiResponse(
                response=ErrorSerializer,
                description="Bad Request - Invalid request body",
                examples=[
                    OpenApiExample('Unexpected body', value={'detail': 'This endpoint does not accept a request body.'}, response_only=True),
                ]
            ),
            401: OpenApiResponse(
                response=ErrorSerializer,
                description="Unauthorized - Authentication required",
                examples=[
                    OpenApiExample('Unauthorized', value={'detail': 'Authentication credentials were not provided.'}, response_only=True),
                ]
            ),
            404: OpenApiResponse(
                response=ErrorSerializer,
                description="Not Found - Comment does not exist",
                examples=[
                    OpenApiExample('Not found', value={'detail': 'Not found.'}, response_only=True),
                ]
            ),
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
                    OpenApiExample('Saved', value={"message": "Comment saved", "is_saved": True}, response_only=True),
                    OpenApiExample('Unsaved', value={"message": "Comment unsaved", "is_saved": False}, response_only=True),
                ]
            ),
            400: OpenApiResponse(
                response=ErrorSerializer,
                description="Bad Request - Invalid request body",
                examples=[
                    OpenApiExample('Unexpected body', value={'detail': 'This endpoint does not accept a request body.'}, response_only=True),
                ]
            ),
            401: OpenApiResponse(
                response=ErrorSerializer,
                description="Unauthorized - Authentication required",
                examples=[
                    OpenApiExample('Unauthorized', value={'detail': 'Authentication credentials were not provided.'}, response_only=True),
                ]
            ),
            404: OpenApiResponse(
                response=ErrorSerializer,
                description="Not Found - Comment does not exist",
                examples=[
                    OpenApiExample('Not found', value={'detail': 'Not found.'}, response_only=True),
                ]
            ),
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
