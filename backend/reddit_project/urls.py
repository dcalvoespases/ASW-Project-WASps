from django.contrib import admin
from django.urls import include, path

urlpatterns = [
    path('admin/', admin.site.urls),
    # ===== RUTAS WEB (HTML) - Patrón RESTful MVC =====
    path('', include('posts.urls')),

    # ===== RUTAS DE VOTOS =====
    path('posts/<int:post_id>/upvote/', views.upvote, name='posts_upvote'),
    path('posts/<int:post_id>/downvote/', views.downvote, name='posts_downvote'),

    # ===== NOVES RUTES PER A COMUNITATS =====
   path('communities/new/', views.community_new, name='community_new'),
   path('communities/create/', views.community_create, name='community_create'),


    # ===== RUTAS DE AUTENTICACIÓN =====
    # Rutas personalizadas de accounts (register, login, logout, profile)
    path('accounts/', include('accounts.urls')),

    # Rutas de django-allauth para OAuth2 (Google)
    # Incluye: /accounts/google/login/, /accounts/google/login/callback/
    path('accounts/', include('allauth.urls')),
]