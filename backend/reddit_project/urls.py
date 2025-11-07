from django.contrib import admin
from django.urls import include, path

urlpatterns = [
    path('admin/', admin.site.urls),
    # ===== RUTAS WEB (HTML) - Patrón RESTful MVC =====
    path('', include('posts.urls')),
    
    # ===== RUTAS DE AUTENTICACIÓN =====
    # Rutas personalizadas de accounts (register, login, logout, profile)
    path('accounts/', include('accounts.urls')),
    
    # Rutas de django-allauth para OAuth2 (Google)
    # Incluye: /accounts/google/login/, /accounts/google/login/callback/
    path('accounts/', include('allauth.urls')),
]