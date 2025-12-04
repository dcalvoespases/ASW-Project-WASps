from rest_framework import generics, permissions, status, filters
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.parsers import MultiPartParser, FormParser
from django.shortcuts import get_object_or_404
from django.db.models import Count
from drf_spectacular.utils import extend_schema, OpenApiParameter, OpenApiResponse, OpenApiExample
from .models import Community
from .serializers import CommunitySerializer
from posts.models import Post
from posts.serializers import PostSerializer
from comments.models import Comment
from comments.serializers import CommentSerializer 
from reddit_project.serializers import ErrorSerializer


class CommunityListCreateView(generics.ListCreateAPIView):
    serializer_class = CommunitySerializer
    permission_classes = [permissions.IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]
    
    filter_backends = [filters.SearchFilter]
    search_fields = ['name', 'display_name'] 

    @extend_schema(
        summary="List all communities",
        description="Get a list of communities. Requires Authentication.",
        parameters=[
            OpenApiParameter(
                name='sort', 
                description='Sort communities', 
                required=False, 
                type=str,
                enum=['most_members', 'most_posts', 'newest', 'alphabetical']
            ),
            OpenApiParameter(
                name='subscribed', 
                description='Filter by subscribed communities (true/false)', 
                required=False, 
                type=bool
            ),
            OpenApiParameter(name='search', description='Search term', required=False, type=str),
        ],
        responses={
            200: CommunitySerializer(many=True),
            401: OpenApiResponse(
                response=ErrorSerializer, 
                description="Unauthorized - Authentication required",
                examples=[OpenApiExample('errorExample', value={'message': 'Unauthorized'})]
            ),
            404: OpenApiResponse(
                response=ErrorSerializer, 
                description="Not Found - No communities match the criteria",
                examples=[OpenApiExample('errorExample', value={'message': 'Not Found'})]
            )
        }
    )
    def get(self, request, *args, **kwargs):
        return super().get(request, *args, **kwargs)

    def get_queryset(self):
        queryset = Community.objects.annotate(
            subscribers_count=Count('subscribers', distinct=True),
            posts_count=Count('posts', distinct=True)
        )
        
        subscribed = self.request.query_params.get('subscribed')
        if subscribed and subscribed.lower() == 'true':
            queryset = queryset.filter(subscribers=self.request.user)

        sort = self.request.query_params.get('sort', 'most_members')
        if sort == 'newest':
            queryset = queryset.order_by('-created_at')
        elif sort == 'alphabetical':
            queryset = queryset.order_by('name')
        elif sort == 'most_posts':
            queryset = queryset.order_by('-posts_count', 'name')
        else: 
            queryset = queryset.order_by('-subscribers_count', 'name')
        return queryset

    @extend_schema(
        summary="Create a new community",
        description="Create a new community. Accepts multipart/form-data for avatar/banner uploads.",
        request={'multipart/form-data': CommunitySerializer},
        responses={
            201: CommunitySerializer,
            400: OpenApiResponse(
                response=ErrorSerializer, 
                description="Bad Request - Invalid data",
                examples=[OpenApiExample('errorExample', value={'message': 'Bad Request'})]
            ),
            401: OpenApiResponse(
                response=ErrorSerializer, 
                description="Unauthorized - Authentication required",
                examples=[OpenApiExample('errorExample', value={'message': 'Unauthorized'})]
            ),
            403: OpenApiResponse(
                response=ErrorSerializer, 
                description="Forbidden",
                examples=[OpenApiExample('errorExample', value={'message': 'Forbidden'})]
            ),
            404: OpenApiResponse(
                response=ErrorSerializer, 
                description="Not Found",
                examples=[OpenApiExample('errorExample', value={'message': 'Not Found'})]
            ),
        },
        examples=[
            OpenApiExample(
                'New Community',
                value={
                    'name': 'programming',
                    'display_name': 'Programming World',
                    'avatar_url': '(binary file)',
                    'banner_url': '(binary file)'
                },
                request_only=True
            )
        ]
    )
    def post(self, request, *args, **kwargs):
        return super().post(request, *args, **kwargs)

    def perform_create(self, serializer):
        community = serializer.save(owner=self.request.user)
        community.subscribers.add(self.request.user)


class CommunityDetailView(generics.RetrieveAPIView):
    queryset = Community.objects.all()
    serializer_class = CommunitySerializer
    lookup_field = 'slug'
    permission_classes = [permissions.IsAuthenticated]

    @extend_schema(
        summary="Retrieve community details",
        description="Get details of a specific community.",
        responses={
            200: CommunitySerializer,
            401: OpenApiResponse(
                response=ErrorSerializer, 
                description="Unauthorized - Authentication required",
                examples=[OpenApiExample('errorExample', value={'message': 'Unauthorized'})]
            ),
            404: OpenApiResponse(
                response=ErrorSerializer, 
                description="Not Found - Community does not exist",
                examples=[OpenApiExample('errorExample', value={'message': 'Not Found'})]
            )
        }
    )
    def get(self, request, *args, **kwargs):
        return super().get(request, *args, **kwargs)


class CommunityPostListView(generics.ListAPIView):
    serializer_class = PostSerializer
    permission_classes = [permissions.IsAuthenticated]

    @extend_schema(
        summary="List community posts",
        description="Get all posts belonging to a specific community.",
        responses={
            200: PostSerializer(many=True),
            401: OpenApiResponse(
                response=ErrorSerializer, 
                description="Unauthorized - Authentication required",
                examples=[OpenApiExample('errorExample', value={'message': 'Unauthorized'})]
            ),
            404: OpenApiResponse(
                response=ErrorSerializer, 
                description="Not Found - Community does not exist",
                examples=[OpenApiExample('errorExample', value={'message': 'Not Found'})]
            )
        }
    )
    def get(self, request, *args, **kwargs):
        return super().get(request, *args, **kwargs)

    def get_queryset(self):
        slug = self.kwargs['slug']
        community = get_object_or_404(Community, slug=slug)
        return Post.objects.filter(community=community).order_by('-created_at')


class CommunityCommentListView(generics.ListAPIView):
    serializer_class = CommentSerializer
    permission_classes = [permissions.IsAuthenticated]

    @extend_schema(
        summary="List community comments",
        description="Get all comments associated with posts in this community.",
        responses={
            200: CommentSerializer(many=True),
            401: OpenApiResponse(
                response=ErrorSerializer, 
                description="Unauthorized - Authentication required",
                examples=[OpenApiExample('errorExample', value={'message': 'Unauthorized'})]
            ),
            404: OpenApiResponse(
                response=ErrorSerializer, 
                description="Not Found - Community does not exist",
                examples=[OpenApiExample('errorExample', value={'message': 'Not Found'})]
            )
        }
    )
    def get(self, request, *args, **kwargs):
        return super().get(request, *args, **kwargs)

    def get_queryset(self):
        slug = self.kwargs['slug']
        community = get_object_or_404(Community, slug=slug)
        return Comment.objects.filter(post__community=community).order_by('-created_at')


class CommunitySubscribeView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    @extend_schema(
        summary="Subscribe",
        description="Subscribe to a community.",
        request=None, 
        responses={
            200: OpenApiResponse(description="Subscribed successfully"),
            401: OpenApiResponse(
                response=ErrorSerializer, 
                description="Unauthorized - Authentication required",
                examples=[OpenApiExample('errorExample', value={'message': 'Unauthorized'})]
            ),
            403: OpenApiResponse(
                response=ErrorSerializer, 
                description="Forbidden",
                examples=[OpenApiExample('errorExample', value={'message': 'Forbidden'})]
            ),
            404: OpenApiResponse(
                response=ErrorSerializer, 
                description="Not Found - Community does not exist",
                examples=[OpenApiExample('errorExample', value={'message': 'Not Found'})]
            )
        }
    )
    def post(self, request, slug):
        """Subscribe to a community"""
        community = get_object_or_404(Community, slug=slug)
        community.subscribers.add(request.user)
        return Response({'status': 'subscribed'}, status=status.HTTP_200_OK)

    @extend_schema(
        summary="Unsubscribe",
        description="Unsubscribe from a community.",
        responses={
            204: OpenApiResponse(description="Unsubscribed successfully (No Content)"),
            400: OpenApiResponse(
                response=ErrorSerializer, 
                description="Bad Request - Owner cannot unsubscribe",
                examples=[OpenApiExample('errorExample', value={'message': 'Cannot unsubscribe from your own community.'})]
            ),
            401: OpenApiResponse(
                response=ErrorSerializer, 
                description="Unauthorized - Authentication required",
                examples=[OpenApiExample('errorExample', value={'message': 'Unauthorized'})]
            ),
            403: OpenApiResponse(
                response=ErrorSerializer, 
                description="Forbidden",
                examples=[OpenApiExample('errorExample', value={'message': 'Forbidden'})]
            ),
            404: OpenApiResponse(
                response=ErrorSerializer, 
                description="Not Found - Community does not exist",
                examples=[OpenApiExample('errorExample', value={'message': 'Not Found'})]
            )
        }
    )
    def delete(self, request, slug):
        """Unsubscribe from a community"""
        community = get_object_or_404(Community, slug=slug)
        if community.owner == request.user:
            return Response(
                {'detail': 'Cannot unsubscribe from your own community.'}, 
                status=status.HTTP_400_BAD_REQUEST
            )
        community.subscribers.remove(request.user)
        return Response(status=status.HTTP_204_NO_CONTENT)