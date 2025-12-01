from rest_framework import generics, permissions, status, filters
from rest_framework.response import Response
from rest_framework.views import APIView
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema, OpenApiParameter, OpenApiTypes, OpenApiResponse, OpenApiExample
from .models import Post
from .serializers import PostSerializer, PostDetailSerializer
from communities.models import Community
from reddit_project.serializers import ErrorSerializer, ValidationErrorSerializer

class IsOwnerOrReadOnly(permissions.BasePermission):
    def has_object_permission(self, request, view, obj):
        if request.method in permissions.SAFE_METHODS:
            return True
        return obj.user == request.user

class PostListCreateView(generics.ListCreateAPIView):
    queryset = Post.objects.all()
    serializer_class = PostSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]
    filter_backends = [filters.SearchFilter]
    search_fields = ['title', 'body']

    @extend_schema(
        summary="List all posts",
        description="Get a list of all posts. Supports filtering by subscribed communities and custom ordering.",
        parameters=[
            OpenApiParameter(
                name='sort', 
                description='Sort posts by: newest (default), oldest, most_comments, best (most votes)', 
                required=False, 
                type=str,
                enum=['newest', 'oldest', 'most_comments', 'best']
            ),
            OpenApiParameter(name='subscribed', description='Filter by subscribed communities (true/false)', required=False, type=bool),
            OpenApiParameter(name='search', description='Search in title and body', required=False, type=str),
            OpenApiParameter(name='limit', description='Limit the number of results returned', required=False, type=int),
        ],
        responses={
            200: PostSerializer(many=True),
            400: OpenApiResponse(response=ErrorSerializer, description="Bad Request - Invalid parameters")
        }
    )
    def get(self, request, *args, **kwargs):
        return super().get(request, *args, **kwargs)
    
    def list(self, request, *args, **kwargs):
        # Get the queryset
        queryset = self.filter_queryset(self.get_queryset())
        
        # Apply limit if provided
        limit = request.query_params.get('limit')
        if limit:
            try:
                limit = int(limit)
                queryset = queryset[:limit]
            except ValueError:
                pass
        
        # Paginate if no limit or use default pagination
        page = self.paginate_queryset(queryset)
        if page is not None:
            serializer = self.get_serializer(page, many=True)
            return self.get_paginated_response(serializer.data)

        serializer = self.get_serializer(queryset, many=True)
        return Response(serializer.data)

    def get_queryset(self):
        from django.db.models import Count
        
        queryset = Post.objects.all()
        
        # Filter by subscribed communities
        subscribed = self.request.query_params.get('subscribed')
        if subscribed is not None and subscribed.lower() == 'true':
            if self.request.user.is_authenticated:
                # Get communities the user is subscribed to
                subscribed_communities = self.request.user.subscribed_communities.all()
                queryset = queryset.filter(community__in=subscribed_communities)
            else:
                # If not authenticated, return empty queryset
                queryset = queryset.none()
        
        # Custom sorting
        sort = self.request.query_params.get('sort', 'newest')
        
        if sort == 'oldest':
            queryset = queryset.order_by('created_at')
        elif sort == 'most_comments':
            queryset = queryset.annotate(comment_count=Count('comments')).order_by('-comment_count')
        elif sort == 'best':
            # Order by vote score (upvotes - downvotes)
            queryset = queryset.annotate(
                upvote_count=Count('upvotes'),
                downvote_count=Count('downvotes')
            ).order_by('-upvote_count', 'downvote_count')
        else:  # newest (default)
            queryset = queryset.order_by('-created_at')
        
        return queryset

    @extend_schema(
        summary="Create a new post",
        description="Create a new post. Requires authentication. Only accepts multipart/form-data for image uploads.",
        request={
            'multipart/form-data': PostSerializer
        },
        responses={
            201: PostSerializer,
            400: OpenApiResponse(response=ValidationErrorSerializer, description="Validation Error"),
            401: OpenApiResponse(response=ErrorSerializer, description="Unauthorized - Authentication credentials were not provided.")
        },
        examples=[
            OpenApiExample(
                'Valid Post',
                value={
                    'title': 'My New Post',
                    'body': 'This is the body content',
                    'community': 1
                },
                request_only=True
            )
        ]
    )
    def post(self, request, *args, **kwargs):
        return super().post(request, *args, **kwargs)


class PostDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Post.objects.all()
    serializer_class = PostDetailSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly, IsOwnerOrReadOnly]

    @extend_schema(
        summary="Retrieve a post",
        description="Get details of a specific post including comments.",
        responses={
            200: PostDetailSerializer,
            404: OpenApiResponse(response=ErrorSerializer, description="Not Found - Post does not exist")
        }
    )
    def get(self, request, *args, **kwargs):
        return super().get(request, *args, **kwargs)

    @extend_schema(
        summary="Update a post",
        description="Update a post. Only the owner can update it.",
        responses={
            200: PostDetailSerializer,
            400: OpenApiResponse(response=ValidationErrorSerializer, description="Validation Error"),
            401: OpenApiResponse(response=ErrorSerializer, description="Unauthorized"),
            403: OpenApiResponse(response=ErrorSerializer, description="Forbidden - You are not the owner of this post"),
            404: OpenApiResponse(response=ErrorSerializer, description="Not Found")
        }
    )
    def put(self, request, *args, **kwargs):
        return super().put(request, *args, **kwargs)

    @extend_schema(
        summary="Partially update a post",
        description="Partially update a post. Only the owner can update it.",
        responses={
            200: PostDetailSerializer,
            400: OpenApiResponse(response=ValidationErrorSerializer, description="Validation Error"),
            401: OpenApiResponse(response=ErrorSerializer, description="Unauthorized"),
            403: OpenApiResponse(response=ErrorSerializer, description="Forbidden - You are not the owner of this post"),
            404: OpenApiResponse(response=ErrorSerializer, description="Not Found")
        }
    )
    def patch(self, request, *args, **kwargs):
        return super().patch(request, *args, **kwargs)

    @extend_schema(
        summary="Delete a post",
        description="Delete a post. Only the owner can delete it.",
        responses={
            204: OpenApiResponse(description="No Content - Successfully deleted"),
            401: OpenApiResponse(response=ErrorSerializer, description="Unauthorized"),
            403: OpenApiResponse(response=ErrorSerializer, description="Forbidden - You are not the owner of this post"),
            404: OpenApiResponse(response=ErrorSerializer, description="Not Found")
        }
    )
    def delete(self, request, *args, **kwargs):
        return super().delete(request, *args, **kwargs)

class PostVoteView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    @extend_schema(
        summary="Vote on a post",
        description="Upvote or downvote a post. Toggle behavior.",
        request=None,
        responses={
            200: OpenApiResponse(
                description="Vote successful",
                examples=[OpenApiExample('Upvoted', value={"message": "Upvoted", "total_votes": 10})]
            ),
            400: OpenApiResponse(response=ErrorSerializer, description="Bad Request - Invalid action"),
            401: OpenApiResponse(response=ErrorSerializer, description="Unauthorized"),
            404: OpenApiResponse(response=ErrorSerializer, description="Not Found")
        }
    )
    def post(self, request, pk, action):
        post = get_object_or_404(Post, pk=pk)
        user = request.user

        if action == 'upvote':
            if user in post.upvotes.all():
                post.upvotes.remove(user)
                message = "Upvote removed"
            else:
                post.upvotes.add(user)
                post.downvotes.remove(user)
                message = "Upvoted"
        elif action == 'downvote':
            if user in post.downvotes.all():
                post.downvotes.remove(user)
                message = "Downvote removed"
            else:
                post.downvotes.add(user)
                post.upvotes.remove(user)
                message = "Downvoted"
        else:
            return Response({"error": "Invalid action"}, status=status.HTTP_400_BAD_REQUEST)

        return Response({"message": message, "total_votes": post.total_votes()})

class PostSaveView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    @extend_schema(
        summary="Save/Unsave a post",
        description="Toggle save status of a post for the current user.",
        request=None,
        responses={
            200: OpenApiResponse(
                description="Save successful",
                examples=[OpenApiExample('Saved', value={"message": "Post saved", "is_saved": True})]
            ),
            401: OpenApiResponse(response=ErrorSerializer, description="Unauthorized"),
            404: OpenApiResponse(response=ErrorSerializer, description="Not Found")
        }
    )
    def post(self, request, pk):
        post = get_object_or_404(Post, pk=pk)
        user = request.user

        if user in post.saved_by.all():
            post.saved_by.remove(user)
            saved = False
            message = "Post unsaved"
        else:
            post.saved_by.add(user)
            saved = True
            message = "Post saved"

        return Response({"message": message, "is_saved": saved})
