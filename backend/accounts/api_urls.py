# backend/accounts/api_urls.py

from django.urls import path
from . import api_views

app_name = 'accounts_api'

urlpatterns = [
    # Endpoint para ver y actualizar un perfil de usuario
    # GET, PUT /api/users/<username>/
    path('<str:username>/', api_views.UserProfileDetailView.as_view(), name='user-profile-detail'),

    # Endpoint para listar los posts de un usuario
    # GET /api/users/<username>/posts/
    path('<str:username>/posts/', api_views.UserPostListView.as_view(), name='user-post-list'),

    # Endpoint para listar los comentarios de un usuario
    # GET /api/users/<username>/comments/
    path('<str:username>/comments/', api_views.UserCommentListView.as_view(), name='user-comment-list'),

    # Endpoint para listar el contenido guardado de un usuario
    # GET /api/users/<username>/saved/
    path('<str:username>/saved/', api_views.UserSavedContentView.as_view(), name='user-saved-content'),
]
