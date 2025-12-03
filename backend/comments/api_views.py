from rest_framework import generics, permissions, status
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
