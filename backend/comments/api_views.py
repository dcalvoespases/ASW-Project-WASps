from rest_framework import generics, permissions, status, parsers
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.parsers import JSONParser
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema, OpenApiResponse, OpenApiExample, OpenApiParameter
from .models import Comment
from posts.models import Post
from .serializers import CommentSerializer, CommentCreateSerializer
from reddit_project.serializers import ErrorSerializer, ValidationErrorSerializer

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
        serializer.save(post=post)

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
    # Only allow full updates (PUT). Disable PATCH (partial updates).
    http_method_names = ['get', 'put', 'delete', 'head', 'options']

    @extend_schema(
        summary="Retrieve a comment",
        description="Get details of a comment.",
        responses={
            200: CommentSerializer,
            404: OpenApiResponse(response=ErrorSerializer, description="Not Found")
        }
    )
    def get(self, request, *args, **kwargs):
        return super().get(request, *args, **kwargs)

    @extend_schema(
        summary="Update a comment",
        description="Update a comment. Only the owner can update it.",
        responses={
            200: CommentSerializer,
            400: OpenApiResponse(response=ValidationErrorSerializer, description="Validation Error"),
            401: OpenApiResponse(response=ErrorSerializer, description="Unauthorized"),
            403: OpenApiResponse(response=ErrorSerializer, description="Forbidden - You are not the owner"),
            404: OpenApiResponse(response=ErrorSerializer, description="Not Found")
        }
    )
    def put(self, request, *args, **kwargs):
        return super().put(request, *args, **kwargs)

    @extend_schema(
        summary="Partially update a comment",
        description="Partially update a comment. Only the owner can update it.",
        responses={
            200: CommentSerializer,
            400: OpenApiResponse(response=ValidationErrorSerializer, description="Validation Error"),
            401: OpenApiResponse(response=ErrorSerializer, description="Unauthorized"),
            403: OpenApiResponse(response=ErrorSerializer, description="Forbidden - You are not the owner"),
            404: OpenApiResponse(response=ErrorSerializer, description="Not Found")
        }
    )
    def patch(self, request, *args, **kwargs):
        # Partial updates are not supported for comments; respond 405
        return Response({'detail': 'Method "PATCH" not allowed.'}, status=status.HTTP_405_METHOD_NOT_ALLOWED)

    @extend_schema(
        summary="Delete a comment",
        description="Delete a comment. Only the owner can delete it.",
        responses={
            204: OpenApiResponse(description="No Content - Successfully deleted"),
            401: OpenApiResponse(response=ErrorSerializer, description="Unauthorized"),
            403: OpenApiResponse(response=ErrorSerializer, description="Forbidden - You are not the owner"),
            404: OpenApiResponse(response=ErrorSerializer, description="Not Found")
        }
    )
    def delete(self, request, *args, **kwargs):
        return super().delete(request, *args, **kwargs)


class AllCommentsListView(generics.ListAPIView):
    serializer_class = CommentSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]

    def get_queryset(self):
        return Comment.objects.select_related('post', 'user').all()

    @extend_schema(
        summary="List all comments",
        description="Retrieve a list of all comments.",
        responses={200: CommentSerializer(many=True)}
    )
    def get(self, request, *args, **kwargs):
        return super().get(request, *args, **kwargs)


class CommentVoteView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    parser_classes = [parsers.JSONParser]

    @extend_schema(
        summary="Vote on a comment",
        description="Upvote or downvote a comment. Toggle behavior.",
        request=None,
        responses={
            200: OpenApiResponse(
                description="Vote successful",
            ),
            400: OpenApiResponse(response=ErrorSerializer, description="Bad Request - Invalid action"),
            401: OpenApiResponse(response=ErrorSerializer, description="Unauthorized"),
            404: OpenApiResponse(response=ErrorSerializer, description="Not Found")
        }
    )
    def post(self, request, pk, action):
        comment = get_object_or_404(Comment, pk=pk)
        user = request.user

        if action == 'upvote':
            if user in comment.upvotes.all():
                comment.upvotes.remove(user)
                message = "Upvote removed"
            else:
                comment.upvotes.add(user)
                # ensure opposite vote removed
                comment.downvotes.remove(user)
                message = "Upvoted"
        elif action == 'downvote':
            if user in comment.downvotes.all():
                comment.downvotes.remove(user)
                message = "Downvote removed"
            else:
                comment.downvotes.add(user)
                comment.upvotes.remove(user)
                message = "Downvoted"
        else:
            return Response({"error": "Invalid action"}, status=status.HTTP_400_BAD_REQUEST)

        return Response({"message": message, "vote_score": comment.score})


class CommentSaveView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    parser_classes = [parsers.JSONParser]

    @extend_schema(
        summary="Save/Unsave a comment",
        description="Toggle save status of a comment for the current user.",
        request=None,
        responses={
            200: OpenApiResponse(description="Save successful"),
            401: OpenApiResponse(response=ErrorSerializer, description="Unauthorized"),
            404: OpenApiResponse(response=ErrorSerializer, description="Not Found")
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

        return Response({"message": message, "is_saved": saved})


class CommentReplyCreateView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    parser_classes = [parsers.JSONParser]

    @extend_schema(
        summary="Reply to a comment",
        description="Create a new comment as a reply to an existing comment.",
        request=CommentSerializer,
        responses={
            201: CommentSerializer,
            400: OpenApiResponse(response=ValidationErrorSerializer, description="Validation Error"),
            401: OpenApiResponse(response=ErrorSerializer, description="Unauthorized"),
            404: OpenApiResponse(response=ErrorSerializer, description="Not Found")
        }
    )
    def post(self, request, pk):
        parent = get_object_or_404(Comment, pk=pk)
        serializer = CommentSerializer(data=request.data, context={'request': request})
        if serializer.is_valid():
            # save with explicit parent and post
            serializer.save(parent=parent, post=parent.post)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
