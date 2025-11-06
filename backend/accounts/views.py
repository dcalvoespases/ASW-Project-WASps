# backend/accounts/views.py

from django.shortcuts import render, redirect
from django.contrib.auth import logout
from django.contrib.auth.decorators import login_required
from django.contrib import messages
from django.views.decorators.http import require_http_methods
from .forms import ProfileUpdateForm
from .models import CustomUser


# ===== CONTROLLER: AuthCtrl =====
# Responsabilidad: Gestionar autenticación SOLO con Google OAuth2


def login_view(request):
    """
    CONTROLLER ACTION: login
    GET /accounts/login/ - Muestra página con botón de Google OAuth
    
    Responsabilidades:
    - Mostrar página con botón "Iniciar Sesión con Google"
    - Redirigir si el usuario ya está autenticado
    
    NOTA: No hay formulario email/password. Solo autenticación con Google.
    """
    # Si el usuario ya está autenticado, redirigir a home
    if request.user.is_authenticated:
        return redirect('posts_index')
    
    context = {
        'title': 'Iniciar Sesión con Google'
    }
    return render(request, 'accounts/login.html', context)


@require_http_methods(["POST", "GET"])
def logout_view(request):
    """
    CONTROLLER ACTION: logout
    POST /accounts/logout/ - Cierra sesión del usuario
    
    Responsabilidades:
    - Cerrar sesión del usuario actual
    - Redirigir a página de inicio
    """
    if request.method == 'POST':
        user_name = request.user.get_display_name() if request.user.is_authenticated else 'Usuario'
        logout(request)
        messages.info(request, f'Hasta pronto, {user_name}. Has cerrado sesión.')
        return redirect('posts_index')
    
    # Si es GET, mostrar confirmación
    return render(request, 'accounts/logout_confirm.html')


@login_required
def profile_view(request):
    """
    CONTROLLER ACTION: profile
    GET /accounts/profile/ - Muestra perfil del usuario
    POST /accounts/profile/ - Actualiza perfil del usuario
    
    Responsabilidades:
    - Mostrar datos del usuario actual
    - Permitir edición de perfil
    - Mostrar información de autenticación (Google OAuth)
    """
    if request.method == 'POST':
        form = ProfileUpdateForm(request.POST, instance=request.user)
        
        if form.is_valid():
            form.save()
            messages.success(request, 'Tu perfil ha sido actualizado exitosamente.')
            return redirect('accounts_profile')
        else:
            messages.error(request, 'Por favor corrige los errores en el formulario.')
    
    else:
        # GET: Mostrar formulario con datos actuales
        form = ProfileUpdateForm(instance=request.user)
    
    context = {
        'form': form,
        'user': request.user,
        'title': 'Mi Perfil'
    }
    return render(request, 'accounts/profile.html', context)


# ===== CONTROLLER: OAuth Callbacks =====
# django-allauth maneja los callbacks de Google OAuth automáticamente
# pero podemos añadir señales personalizadas si es necesario


def custom_google_callback(request):
    """
    CONTROLLER ACTION: google_callback (opcional)
    
    Esta vista es opcional. django-allauth maneja el callback automáticamente.
    Solo la usaríamos si necesitamos lógica personalizada después de OAuth.
    
    Responsabilidades:
    - Procesar datos adicionales de Google
    - Actualizar avatar del usuario
    - Logging de autenticación OAuth
    """
    # Esta vista solo se usaría si configuramos SOCIALACCOUNT_ADAPTER personalizado
    pass

