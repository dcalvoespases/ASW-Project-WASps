# backend/accounts/urls.py

from django.urls import path
from . import views

"""
ENRUTAMIENTO en MVC: Mapea URLs a vistas (controladores)

NOTA: Este proyecto usa SOLO autenticación con Google OAuth2.
No hay registro ni login con email/password.

Convenciones:
- Usar nombres descriptivos para las rutas
- Seguir patrón RESTful cuando sea posible
- Agrupar rutas por funcionalidad
"""

urlpatterns = [
    # ===== RUTAS DE AUTENTICACIÓN (SOLO GOOGLE OAUTH) =====
    
    # Logout
    path('logout/', views.logout_view, name='accounts_logout'),
    
    # ===== OAUTH CALLBACK (manejado por django-allauth) =====
    # Las rutas de Google OAuth están en:
    # /accounts/google/login/ - Iniciar login con Google
    # /accounts/google/login/callback/ - Callback después de autenticación
    # Estas son manejadas automáticamente por allauth (ver urls.py principal)
    
    # ===== RUTAS DE PERFIL DE USUARIO =====
    
    # Visualizar perfil (público o propio)
    path('users/<str:username>/', views.profile, name='profile'),
    
    # Editar perfil propio
    path('users/<str:username>/edit', views.profile_edit, name='accounts_profile'),
]
