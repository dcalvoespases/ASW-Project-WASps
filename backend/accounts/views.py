# backend/accounts/views.py

from django.shortcuts import render, redirect, get_object_or_404
from django.contrib.auth import logout
from django.contrib.auth.decorators import login_required
from django.contrib import messages
from django.views.decorators.http import require_http_methods
from django.conf import settings
from django.core.files.storage import default_storage
from datetime import datetime, timezone
from .forms import ProfileUpdateForm
from .models import CustomUser
from posts.models import Post 
from comments.models import Comment


# ===== CONTROLLER: AuthCtrl =====
# Responsabilidad: Gestionar autenticación SOLO con Google OAuth2 (manejado por django-allauth)


@require_http_methods(["POST"])
def logout_view(request):
    """
    CONTROLLER ACTION: logout
    POST /accounts/logout/ - Cierra sesión del usuario
    
    Responsabilidades:
    - Cerrar sesión del usuario actual
    - Redirigir a página de inicio
    """
    user_name = request.user.get_display_name() if request.user.is_authenticated else 'Usuario'
    logout(request)
    messages.info(request, f'Hasta pronto, {user_name}. Has cerrado sesión.')
    return redirect('posts_index')


@login_required
def profile_edit(request, username):
    """
    CONTROLLER ACTION: profile_edit
    GET /accounts/users/<username>/edit - Muestra formulario de edición de perfil
    POST /accounts/users/<username>/edit - Actualiza perfil del usuario
    
    Responsabilidades:
    - Verificar que el usuario solo puede editar su propio perfil
    - Permitir edición de nombre, biografía, avatar y banner
    - Manejar subida de archivos de avatar y banner
    - Guardar archivos en storage y obtener URLs
    - Validar y guardar cambios
    - Redirigir al perfil del usuario después de guardar
    """
    # Verificar que el usuario solo puede editar su propio perfil
    if request.user.username != username:
        messages.error(request, 'No tienes permiso para editar este perfil.')
        return redirect('accounts:profile', username=username)
    
    if request.method == 'POST':
        form = ProfileUpdateForm(request.POST, request.FILES, instance=request.user)
        
        if form.is_valid():
            user = form.save(commit=False)
            
            # Manejar avatar file upload
            avatar_file = form.cleaned_data.get('avatar_file')
            if avatar_file:
                # Guardar archivo en storage
                file_name = f"users/avatars/{request.user.username}_{avatar_file.name}"
                file_path = default_storage.save(file_name, avatar_file)
                # Obtener URL del archivo guardado
                user.avatar_url = default_storage.url(file_path)
            
            # Manejar banner file upload
            banner_file = form.cleaned_data.get('banner_file')
            if banner_file:
                # Guardar archivo en storage
                file_name = f"users/banners/{request.user.username}_{banner_file.name}"
                file_path = default_storage.save(file_name, banner_file)
                # Obtener URL del archivo guardado
                user.banner_url = default_storage.url(file_path)
            
            user.save()
            messages.success(request, '✓ Tu perfil ha sido actualizado exitosamente.')
            # Redirigir al perfil público del usuario
            return redirect('accounts:profile', username=request.user.username)
        else:
            messages.error(request, 'Por favor corrige los errores en el formulario.')
    
    else:
        # GET: Mostrar formulario con datos actuales
        form = ProfileUpdateForm(instance=request.user)
    
    context = {
        'form': form,
        'user': request.user,
        'title': 'Editar Perfil'
    }
    return render(request, 'accounts/profile_edit.html', context)


@login_required
def profile(request, username):
    """
    CONTROLLER ACTION: profile
    GET /users/<username>/ - Muestra la página de perfil de un autor y sus posts.
    
    Responsabilidades:
    - Mostrar información del autor
    - Listar publicaciones del autor
    - Permitir navegación entre pestañas de publicaciones/guardados
    """
    # Buscar al autor por nombre de usuario (lanzar 404 si no existe)
    author = get_object_or_404(CustomUser, username=username)

    # Pestaña seleccionada (por defecto, 'publicaciones')
    tab = request.GET.get('tab', 'publicaciones')

    # Optimizar consultas con select_related para evitar N+1 queries
    posts = Post.objects.filter(user=author).select_related('user').order_by('-created_at')
    
    saved_posts = Post.objects.none()
    saved_comments = Comment.objects.none()
    user_comments = Comment.objects.none()

    # Si el autor es el mismo que el usuario autenticado y la pestaña es 'guardados'
    if request.user.is_authenticated and request.user == author and tab == 'guardados': 
        # Obtener publicaciones guardadas por el autor
        saved_posts = Post.objects.filter(saved_by=author).select_related('user', 'community').order_by('-created_at')
        saved_comments = Comment.objects.filter(saved_by=author).select_related('user', 'post').order_by('-created_at')

    # Si la pestaña es 'comentarios', obtener todos los comentarios publicados por el usuario
    if tab == 'comentarios':
        user_comments = Comment.objects.filter(user=author).select_related('user', 'post').order_by('-created_at')

    context = {
        'author': author,
        'posts': posts,
        'saved_posts': saved_posts,
        'saved_comments': saved_comments,
        'user_comments': user_comments,
        'page_title': f'Perfil de {author.username}',
        'tab': tab,
        'days_since_joined': author.days_since_joined(),  # Método del modelo
        'reply_to': request.GET.get('reply_to')  # Pasar reply_to para formularios inline
    }

    return render(request, 'accounts/profile.html', context)
