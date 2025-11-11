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
    
    # Login - Solo muestra botón de Google
    path('login/', views.login_view, name='accounts_login'),
    
    # Logout
    path('logout/', views.logout_view, name='accounts_logout'),
    
    # Perfil de usuario
    path('profile/', views.profile_view, name='accounts_profile'),
    
    # Google One Tap callback - Procesa el token JWT de Google
    path('google/callback/', views.google_one_tap_callback, name='google_one_tap_callback'),
    
    # ===== OAUTH CALLBACK (manejado por django-allauth) =====
    # Las rutas de Google OAuth están en:
    # /accounts/google/login/ - Iniciar login con Google
    # /accounts/google/login/callback/ - Callback después de autenticación
    # Estas son manejadas automáticamente por allauth (ver urls.py principal)
    
    # ==== RUTA PARA VIASUALIZAR LA INFO DE UN PERFIL (AUTHOR O PROPIO)
    path('users/<str:username>/', views.author_profile, name='author_profile'),
]
