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
    filter_backends = [filters.SearchFilter]
    search_fields = ['title', 'body']
    
    permission_classes = [permissions.IsAuthenticated]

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
            400: OpenApiResponse(
                response=ErrorSerializer, 
                description="Bad Request - Invalid data",
                examples=[OpenApiExample('errorExample', value={'message': 'Bad Request - Invalid data'})]
            ),
            401: OpenApiResponse(
                response=ErrorSerializer, 
                description="Unauthorized - Authentication required",
                examples=[OpenApiExample('errorExample', value={'message': 'Unauthorized - Authentication required'})]
            )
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
    
    def get_permissions(self):
        if self.request.method in ['PUT', 'PATCH', 'DELETE']:
            return [permissions.IsAuthenticated(), IsOwnerOrReadOnly()]
        return [permissions.IsAuthenticated()]

    @extend_schema(
        summary="Retrieve a post",
        description="Get details of a specific post.",
        responses={
            200: PostDetailSerializer,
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
        summary="Update a post",
        description="Update a post (supports both full and partial updates). Only the owner can update it. Use delete_image=true to remove the image.",
        request={
            'multipart/form-data': PostDetailSerializer
        },
        responses={
            200: PostDetailSerializer,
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
                description="Forbidden - You are not the owner of this post",
                examples=[OpenApiExample('errorExample', value={'message': 'Forbidden - You are not the owner of this post'})]
            ),
            404: OpenApiResponse(
                response=ErrorSerializer, 
                description="Not Found",
                examples=[OpenApiExample('errorExample', value={'message': 'Not Found'})]
            )
        }
    )
    def put(self, request, *args, **kwargs):
        kwargs['partial'] = True  # Allow partial updates
        return self.update(request, *args, **kwargs)
    
    # Disable PATCH method and exclude from schema
    @extend_schema(exclude=True)
    def patch(self, request, *args, **kwargs):
        return Response(
            {"detail": "Method PATCH not allowed. Use PUT for updates."},
            status=status.HTTP_405_METHOD_NOT_ALLOWED
        )

    @extend_schema(
        summary="Delete a post",
        description="Delete a post. Only the owner can delete it.",
        responses={
            204: OpenApiResponse(description="No Content - Successfully deleted"),
            401: OpenApiResponse(
                response=ErrorSerializer, 
                description="Unauthorized - Authentication required",
                examples=[OpenApiExample('errorExample', value={'message': 'Unauthorized - Authentication required'})]
            ),
            403: OpenApiResponse(
                response=ErrorSerializer, 
                description="Forbidden - You are not the owner of this post",
                examples=[OpenApiExample('errorExample', value={'message': 'Forbidden - You are not the owner of this post'})]
            ),
            404: OpenApiResponse(
                response=ErrorSerializer, 
                description="Not Found",
                examples=[OpenApiExample('errorExample', value={'message': 'Not Found'})]
            )
        }
    )
    def delete(self, request, *args, **kwargs):
        return super().delete(request, *args, **kwargs)

class PostUpvoteView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    @extend_schema(
        summary="Upvote a post",
        description="Add an upvote to a post.",
        request=None,
        responses={
            200: OpenApiResponse(
                description="Upvote successful",
                examples=[OpenApiExample('Upvoted', value={"message": "Upvoted", "total_votes": 10})]
            ),
            401: OpenApiResponse(response=ErrorSerializer, description="Unauthorized"),
            404: OpenApiResponse(response=ErrorSerializer, description="Not Found")
        }
    )
    def post(self, request, pk):
        post = get_object_or_404(Post, pk=pk)
        user = request.user

        post.upvotes.add(user)
        post.downvotes.remove(user)
        message = "Upvoted"

        return Response({"message": message, "total_votes": post.total_votes()})

    @extend_schema(
        summary="Remove upvote from a post",
        description="Remove an upvote from a post.",
        responses={
            200: OpenApiResponse(
                description="Upvote removed",
                examples=[OpenApiExample('Upvote removed', value={"message": "Upvote removed", "total_votes": 9})]
            ),
            401: OpenApiResponse(response=ErrorSerializer, description="Unauthorized"),
            404: OpenApiResponse(response=ErrorSerializer, description="Not Found")
        }
    )
    def delete(self, request, pk):
        post = get_object_or_404(Post, pk=pk)
        user = request.user

        post.upvotes.remove(user)
        message = "Upvote removed"

        return Response({"message": message, "total_votes": post.total_votes()})

class PostDownvoteView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    @extend_schema(
        summary="Downvote a post",
        description="Add a downvote to a post.",
        request=None,
        responses={
            200: OpenApiResponse(
                description="Downvote successful",
                examples=[OpenApiExample('Downvoted', value={"message": "Downvoted", "total_votes": 10})]
            ),
            401: OpenApiResponse(response=ErrorSerializer, description="Unauthorized"),
            404: OpenApiResponse(response=ErrorSerializer, description="Not Found")
        }
    )
    def post(self, request, pk):
        post = get_object_or_404(Post, pk=pk)
        user = request.user

        post.downvotes.add(user)
        post.upvotes.remove(user)
        message = "Downvoted"

        return Response({"message": message, "total_votes": post.total_votes()})

    @extend_schema(
        summary="Remove downvote from a post",
        description="Remove a downvote from a post.",
        responses={
            200: OpenApiResponse(
                description="Downvote removed",
                examples=[OpenApiExample('Downvote removed', value={"message": "Downvote removed", "total_votes": 11})]
            ),
            401: OpenApiResponse(response=ErrorSerializer, description="Unauthorized"),
            404: OpenApiResponse(response=ErrorSerializer, description="Not Found")
        }
    )
    def delete(self, request, pk):
        post = get_object_or_404(Post, pk=pk)
        user = request.user

        post.downvotes.remove(user)
        message = "Downvote removed"

        return Response({"message": message, "total_votes": post.total_votes()})

class PostSaveView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    @extend_schema(
        summary="Save a post",
        description="Save a post for the current user.",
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

        post.saved_by.add(user)
        saved = True
        message = "Post saved"

        return Response({"message": message, "is_saved": saved})

    @extend_schema(
        summary="Unsave a post",
        description="Unsave a post for the current user.",
        responses={
            200: OpenApiResponse(
                description="Unsave successful",
                examples=[OpenApiExample('Unsaved', value={"message": "Post unsaved", "is_saved": False})]
            ),
            401: OpenApiResponse(response=ErrorSerializer, description="Unauthorized"),
            404: OpenApiResponse(response=ErrorSerializer, description="Not Found")
        }
    )
    def delete(self, request, pk):
        post = get_object_or_404(Post, pk=pk)
        user = request.user

        post.saved_by.remove(user)
        saved = False
        message = "Post unsaved"

        return Response({"message": message, "is_saved": saved})
