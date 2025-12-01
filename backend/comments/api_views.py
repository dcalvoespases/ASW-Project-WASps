from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema, OpenApiResponse, OpenApiExample
from .models import Comment
from posts.models import Post
from .serializers import CommentSerializer
from reddit_project.serializers import ErrorSerializer, ValidationErrorSerializer

class IsOwnerOrReadOnly(permissions.BasePermission):
    def has_object_permission(self, request, view, obj):
        if request.method in permissions.SAFE_METHODS:
            return True
        return obj.user == request.user

class CommentListCreateView(generics.ListCreateAPIView):
    serializer_class = CommentSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]

    def get_queryset(self):
        post_id = self.kwargs.get('post_id')
        return Comment.objects.filter(post_id=post_id, parent=None).order_by('-created_at')

    def perform_create(self, serializer):
        post_id = self.kwargs.get('post_id')
        post = get_object_or_404(Post, pk=post_id)
        serializer.save(post=post)

    @extend_schema(
        summary="List comments for a post",
        description="Get top-level comments for a specific post.",
        responses={
            200: CommentSerializer(many=True),
            404: OpenApiResponse(response=ErrorSerializer, description="Not Found - Post does not exist")
        }
    )
    def get(self, request, *args, **kwargs):
        return super().get(request, *args, **kwargs)

    @extend_schema(
        summary="Create a comment",
        description="Add a comment to a post.",
        request=CommentSerializer,
        responses={
            201: CommentSerializer,
            400: OpenApiResponse(response=ValidationErrorSerializer, description="Validation Error"),
            401: OpenApiResponse(response=ErrorSerializer, description="Unauthorized"),
            404: OpenApiResponse(response=ErrorSerializer, description="Not Found - Post does not exist")
        },
        examples=[
            OpenApiExample(
                'New Comment',
                value={'content': 'This is a comment'},
                request_only=True
            ),
            OpenApiExample(
                'Reply to Comment',
                value={'content': 'This is a reply', 'parent': 123},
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
        return super().patch(request, *args, **kwargs)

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
