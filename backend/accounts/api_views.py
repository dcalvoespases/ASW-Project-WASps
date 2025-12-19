# backend/accounts/api_views.py

from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.parsers import MultiPartParser, FormParser
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema, OpenApiResponse, OpenApiExample

from .models import CustomUser
from .serializers import PublicUserSerializer, UserProfileUpdateSerializer
from posts.models import Post
from posts.serializers import PostSerializer
from comments.models import Comment
from comments.serializers import CommentSerializer
from reddit_project.serializers import ErrorSerializer

# --- Permisos Personalizados ---

class IsOwnerOrReadOnly(permissions.BasePermission):
    """
    Permiso para permitir solo a los propietarios de un objeto editarlo.
    """
    def has_object_permission(self, request, view, obj):
        # Permisos de lectura para cualquier petición (GET, HEAD, OPTIONS)
        if request.method in permissions.SAFE_METHODS:
            return True
        # Permisos de escritura solo para el propietario del perfil
        return obj == request.user

class IsOwnerOnly(permissions.BasePermission):
    """
    Permiso para permitir el acceso solo al propietario del objeto.
    """
    def has_object_permission(self, request, view, obj):
        return obj == request.user

# --- Vistas de API ---

@extend_schema(tags=['profile'])
class UserProfileDetailView(generics.RetrieveUpdateAPIView):
    """
    Vista para obtener y actualizar el perfil de un usuario.
    - GET: Muestra el perfil público de un usuario.
    - PUT/PATCH: Actualiza el perfil del usuario autenticado.
    """
    queryset = CustomUser.objects.all()
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]
    lookup_field = 'username'
    parser_classes = [MultiPartParser, FormParser] # Para subida de archivos

    def get_serializer_class(self):
        if self.request.method in ['PUT', 'PATCH']:
            return UserProfileUpdateSerializer
        return PublicUserSerializer

    def update(self, request, *args, **kwargs):
        # Primero verificar si el usuario existe (en get_object se verifica y lanza 404 si no existe)
        obj = self.get_object()
        
        # Luego verificar que solo puede editar su propio perfil
        username = kwargs.get('username')
        if username != request.user.username:
            return Response(
                {'detail': 'No tienes permiso para realizar esta acción.'},
                status=status.HTTP_403_FORBIDDEN
            )
        return super().update(request, *args, **kwargs)

    @extend_schema(
        summary="Show user profile",
        description="Gets the public profile details of a specific user by their username.",
        responses={
            200: PublicUserSerializer,
            401: OpenApiResponse(
                response=ErrorSerializer, 
                description="Unauthorized - Authentication required",
                examples=[OpenApiExample('Unauthorized', value={'message': 'Unauthorized - Authentication required'})]
            ),
            404: OpenApiResponse(
                response=ErrorSerializer, 
                description="Not Found",
                examples=[OpenApiExample('Not Found', value={'message': 'Not found'})]
            ),
        }
    )
    def get(self, request, *args, **kwargs):
        return super().get(request, *args, **kwargs)

    @extend_schema(
        summary="Update user profile",
        description="Updates the authenticated user's profile. Allows changing name, bio, avatar, and banner.",
        request=UserProfileUpdateSerializer,
        responses={
            200: UserProfileUpdateSerializer,
            400: OpenApiResponse(
                response=ErrorSerializer, 
                description="Bad Request - Invalid data",
                examples=[OpenApiExample('Bad Request', value={'message': 'Bad Request - Invalid data'})]
            ),
            401: OpenApiResponse(
                response=ErrorSerializer, 
                description="Unauthorized - Authentication required",
                examples=[OpenApiExample('Unauthorized', value={'message': 'Unauthorized - Authentication required'})]
            ),
            403: OpenApiResponse(
                response=ErrorSerializer, 
                description="Forbidden - You are not the owner of this post",
                examples=[OpenApiExample('Forbidden', value={'message': 'Forbidden - You are not the owner of this post'})]
            ),
            404: OpenApiResponse(
                response=ErrorSerializer, 
                description="Not Found",
                examples=[OpenApiExample('Not Found', value={'message': 'Not found'})]
            ),
        }
    )
    def put(self, request, *args, **kwargs):
        return super().put(request, *args, **kwargs)

    @extend_schema(exclude=True)
    def patch(self, request, *args, **kwargs):
        return super().patch(request, *args, **kwargs)


@extend_schema(tags=['profile'])
class UserPostListView(generics.ListAPIView):
    """
    Vista para listar todos los posts creados por un usuario.
    """
    serializer_class = PostSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        from django.db.models import Count, Exists, OuterRef, Value, Case, When, IntegerField, BooleanField
        
        username = self.kwargs['username']
        target_user = get_object_or_404(CustomUser, username=username)
        
        queryset = Post.objects.filter(user=target_user).select_related('user', 'community').annotate(
            comment_count_annotated=Count('comments', distinct=True),
            upvotes_count_annotated=Count('upvotes', distinct=True),
            downvotes_count_annotated=Count('downvotes', distinct=True),
            total_votes_annotated=Count('upvotes', distinct=True) - Count('downvotes', distinct=True)
        )
        
        user = self.request.user
        if user.is_authenticated:
            queryset = queryset.annotate(
                is_upvoted=Exists(Post.upvotes.through.objects.filter(post_id=OuterRef('pk'), customuser_id=user.id)),
                is_downvoted=Exists(Post.downvotes.through.objects.filter(post_id=OuterRef('pk'), customuser_id=user.id)),
                is_saved_bool=Exists(Post.saved_by.through.objects.filter(post_id=OuterRef('pk'), customuser_id=user.id)),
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
            
        return queryset.order_by('-created_at')

    @extend_schema(
        summary="Show user's posts",
        description="Gets a list of all posts created by a specific user.",
        responses={
            200: PostSerializer(many=True),
            401: OpenApiResponse(
                response=ErrorSerializer, 
                description="Unauthorized - Authentication required",
                examples=[OpenApiExample('Unauthorized', value={'message': 'Unauthorized - Authentication required'})]
            ),
            404: OpenApiResponse(
                response=ErrorSerializer, 
                description="Not Found",
                examples=[OpenApiExample('Not Found', value={'message': 'Not found'})]
            ),
        }
    )
    def get(self, request, *args, **kwargs):
        return super().get(request, *args, **kwargs)


@extend_schema(tags=['profile'])
class UserCommentListView(generics.ListAPIView):
    """
    Vista para listar todos los comentarios escritos por un usuario.
    """
    serializer_class = CommentSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        from django.db.models import Count, Exists, OuterRef, Value, Case, When, IntegerField, BooleanField
        
        username = self.kwargs['username']
        target_user = get_object_or_404(CustomUser, username=username)
        
        queryset = Comment.objects.filter(user=target_user).select_related('user', 'post', 'post__community')
        
        queryset = queryset.annotate(
            upvotes_count_annotated=Count('upvotes', distinct=True),
            downvotes_count_annotated=Count('downvotes', distinct=True)
        )
        
        user = self.request.user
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
            
        return queryset.order_by('-created_at')

    @extend_schema(
        summary="Show user's comments",
        description="Gets a list of all comments written by a specific user.",
        responses={
            200: CommentSerializer(many=True),
            401: OpenApiResponse(
                response=ErrorSerializer, 
                description="Unauthorized - Authentication required",
                examples=[OpenApiExample('Unauthorized', value={'message': 'Unauthorized - Authentication required'})]
            ),
            404: OpenApiResponse(
                response=ErrorSerializer, 
                description="Not Found",
                examples=[OpenApiExample('Not Found', value={'message': 'Not found'})]
            ),
        }
    )
    def get(self, request, *args, **kwargs):
        return super().get(request, *args, **kwargs)


@extend_schema(tags=['profile'])
class UserSavedContentView(APIView):
    """
    Vista para listar el contenido guardado por un usuario.
    Requiere que el usuario autenticado sea el dueño del perfil.
    """
    permission_classes = [permissions.IsAuthenticated, IsOwnerOnly]

    @extend_schema(
        summary="Show user's saved content",
        description="Gets the posts and comments saved by the authenticated user. Only the user themself can view this list.",
        responses={
            200: OpenApiResponse(description="A list of saved posts and comments."),
            401: OpenApiResponse(
                response=ErrorSerializer, 
                description="Unauthorized - Authentication required",
                examples=[OpenApiExample('Unauthorized', value={'message': 'Unauthorized - Authentication required'})]
            ),
            403: OpenApiResponse(
                response=ErrorSerializer, 
                description="Forbidden - You are not the owner of this post",
                examples=[OpenApiExample('Forbidden', value={'message': 'Forbidden - You are not the owner of this post'})]
            ),
            404: OpenApiResponse(
                response=ErrorSerializer, 
                description="Not Found",
                examples=[OpenApiExample('Not Found', value={'message': 'Not found'})]
            ),
        }
    )
    def get(self, request, username):
        from django.db.models import Count, Exists, OuterRef, Value, Case, When, IntegerField, BooleanField
        
        target_user = get_object_or_404(CustomUser, username=username)
        self.check_object_permissions(request, target_user)
        
        user = request.user

        # Optimize Saved Posts
        saved_posts = Post.objects.filter(saved_by=target_user).select_related('user', 'community').annotate(
            comment_count_annotated=Count('comments', distinct=True),
            upvotes_count_annotated=Count('upvotes', distinct=True),
            downvotes_count_annotated=Count('downvotes', distinct=True),
            total_votes_annotated=Count('upvotes', distinct=True) - Count('downvotes', distinct=True)
        )
        
        if user.is_authenticated:
            saved_posts = saved_posts.annotate(
                is_upvoted=Exists(Post.upvotes.through.objects.filter(post_id=OuterRef('pk'), customuser_id=user.id)),
                is_downvoted=Exists(Post.downvotes.through.objects.filter(post_id=OuterRef('pk'), customuser_id=user.id)),
                is_saved_bool=Exists(Post.saved_by.through.objects.filter(post_id=OuterRef('pk'), customuser_id=user.id)),
            ).annotate(
                user_vote_val=Case(
                    When(is_upvoted=True, then=Value(1)),
                    When(is_downvoted=True, then=Value(-1)),
                    default=Value(0),
                    output_field=IntegerField()
                )
            )
        else:
            saved_posts = saved_posts.annotate(
                user_vote_val=Value(0, output_field=IntegerField()),
                is_saved_bool=Value(False, output_field=BooleanField())
            )

        # Optimize Saved Comments
        saved_comments = Comment.objects.filter(saved_by=target_user).select_related('user', 'post', 'post__community')
        
        saved_comments = saved_comments.annotate(
            upvotes_count_annotated=Count('upvotes', distinct=True),
            downvotes_count_annotated=Count('downvotes', distinct=True)
        )
        
        if user.is_authenticated:
            saved_comments = saved_comments.annotate(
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
            saved_comments = saved_comments.annotate(
                user_vote_val=Value(0, output_field=IntegerField()),
                is_saved_bool=Value(False, output_field=BooleanField())
            )

        post_serializer = PostSerializer(saved_posts, many=True, context={'request': request})
        comment_serializer = CommentSerializer(saved_comments, many=True, context={'request': request})

        return Response({
            'saved_posts': post_serializer.data,
            'saved_comments': comment_serializer.data
        })
