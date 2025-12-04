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
    permission_classes = [permissions.IsAuthenticated]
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
                description="Unauthorized - Invalid or missing API Key",
                examples=[OpenApiExample('Unauthorized', value={'detail': 'Authentication credentials were not provided.'})]
            ),
            404: OpenApiResponse(
                response=ErrorSerializer, 
                description="Not Found - User not found",
                examples=[OpenApiExample('Not Found', value={'detail': 'Not found.'})]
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
                examples=[OpenApiExample('Bad Request', value={'detail': 'Invalid input.'})]
            ),
            401: OpenApiResponse(
                response=ErrorSerializer, 
                description="Unauthorized - Invalid or missing API Key",
                examples=[OpenApiExample('Unauthorized', value={'detail': 'Authentication credentials were not provided.'})]
            ),
            403: OpenApiResponse(
                response=ErrorSerializer, 
                description="Forbidden - You are not the owner of this profile",
                examples=[OpenApiExample('Forbidden', value={'detail': 'You do not have permission to perform this action.'})]
            ),
            404: OpenApiResponse(
                response=ErrorSerializer, 
                description="Not Found - User not found",
                examples=[OpenApiExample('Not Found', value={'detail': 'Not found.'})]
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
        username = self.kwargs['username']
        user = get_object_or_404(CustomUser, username=username)
        return Post.objects.filter(user=user).order_by('-created_at')

    @extend_schema(
        summary="Show user's posts",
        description="Gets a list of all posts created by a specific user.",
        responses={
            200: PostSerializer(many=True),
            401: OpenApiResponse(
                response=ErrorSerializer, 
                description="Unauthorized - Invalid or missing API Key",
                examples=[OpenApiExample('Unauthorized', value={'detail': 'Authentication credentials were not provided.'})]
            ),
            404: OpenApiResponse(
                response=ErrorSerializer, 
                description="Not Found - User not found",
                examples=[OpenApiExample('Not Found', value={'detail': 'Not found.'})]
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
        username = self.kwargs['username']
        user = get_object_or_404(CustomUser, username=username)
        return Comment.objects.filter(user=user).order_by('-created_at')

    @extend_schema(
        summary="Show user's comments",
        description="Gets a list of all comments written by a specific user.",
        responses={
            200: CommentSerializer(many=True),
            401: OpenApiResponse(
                response=ErrorSerializer, 
                description="Unauthorized - Invalid or missing API Key",
                examples=[OpenApiExample('Unauthorized', value={'detail': 'Authentication credentials were not provided.'})]
            ),
            404: OpenApiResponse(
                response=ErrorSerializer, 
                description="Not Found - User not found",
                examples=[OpenApiExample('Not Found', value={'detail': 'Not found.'})]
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
                description="Unauthorized - Invalid or missing API Key",
                examples=[OpenApiExample('Unauthorized', value={'detail': 'Authentication credentials were not provided.'})]
            ),
            403: OpenApiResponse(
                response=ErrorSerializer, 
                description="Forbidden - You cannot view another user's saved content",
                examples=[OpenApiExample('Forbidden', value={'detail': 'You do not have permission to perform this action.'})]
            ),
            404: OpenApiResponse(
                response=ErrorSerializer, 
                description="Not Found - User not found",
                examples=[OpenApiExample('Not Found', value={'detail': 'Not found.'})]
            ),
        }
    )
    def get(self, request, username):
        user = get_object_or_404(CustomUser, username=username)
        self.check_object_permissions(request, user)

        saved_posts = Post.objects.filter(saved_by=user)
        saved_comments = Comment.objects.filter(saved_by=user)

        post_serializer = PostSerializer(saved_posts, many=True, context={'request': request})
        comment_serializer = CommentSerializer(saved_comments, many=True, context={'request': request})

        return Response({
            'saved_posts': post_serializer.data,
            'saved_comments': comment_serializer.data
        })
