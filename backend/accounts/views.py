# backend/accounts/views.py

from django.shortcuts import render, redirect, get_object_or_404
from django.contrib.auth import logout, login
from django.contrib.auth.decorators import login_required
from django.contrib import messages
from django.views.decorators.http import require_http_methods
from django.views.decorators.csrf import csrf_exempt
from django.http import JsonResponse
from django.conf import settings
from django.core.files.storage import default_storage
from datetime import datetime, timezone
from google.oauth2 import id_token
from google.auth.transport import requests as google_requests
from urllib.parse import urlencode
from .forms import ProfileUpdateForm
from .models import CustomUser
from posts.models import Post 
from comments.models import Comment


# ===== CONTROLLER: AuthCtrl =====
# Responsabilidad: Gestionar autenticación SOLO con Google OAuth2


def login_view(request):
    """
    CONTROLLER ACTION: login
    GET /accounts/login/ - Muestra página con botón de Google OAuth
    
    Responsabilidades:
    - Mostrar página con botón "Iniciar Sesión con Google"
    - Redirigir si el usuario ya está autenticado
    - Mostrar mensajes de error si el OAuth falló
    
    NOTA: No hay formulario email/password. Solo autenticación con Google.
    """
    # Si el usuario ya está autenticado, redirigir a home
    if request.user.is_authenticated:
        return redirect('posts_index')
    
    # Capturar errores de OAuth pasados como query params
    error = request.GET.get('error', None)
    if error:
        if error == 'cancelled':
            messages.warning(request, 'Inicio de sesión cancelado.')
        elif error == 'access_denied':
            messages.error(request, 'Acceso denegado. No se pudo completar el inicio de sesión.')
        else:
            messages.error(request, 'Ocurrió un error durante el inicio de sesión. Por favor, intenta de nuevo.')
    
    # Obtener Google Client ID desde settings
    google_client_id = settings.SOCIALACCOUNT_PROVIDERS.get('google', {}).get('APP', {}).get('client_id', '')
    
    # Construir URL de autorización de Google directamente
    redirect_uri = request.build_absolute_uri('/accounts/google/login/callback/')
    
    google_auth_params = {
        'client_id': google_client_id,
        'redirect_uri': redirect_uri,
        'scope': 'openid email profile',
        'response_type': 'code',
        'access_type': 'online',
        'prompt': 'select_account',  # Siempre mostrar selector de cuenta
    }
    
    google_auth_url = f"https://accounts.google.com/o/oauth2/v2/auth?{urlencode(google_auth_params)}"
    
    context = {
        'title': 'Iniciar Sesión con Google',
        'GOOGLE_CLIENT_ID': google_client_id,
        'google_auth_url': google_auth_url,
    }
    return render(request, 'accounts/login.html', context)


@csrf_exempt
@require_http_methods(["POST"])
def google_one_tap_callback(request):
    """
    CONTROLLER ACTION: google_one_tap_callback
    POST /accounts/google/callback/ - Procesa el token JWT de Google One Tap
    
    Responsabilidades:
    - Recibir y validar el token JWT de Google (enviado automáticamente por el SDK)
    - Crear o encontrar usuario existente
    - Vincular cuenta de Google con SocialAccount
    - Iniciar sesión del usuario
    - Redirigir a home o mostrar error
    
    Flujo:
    1. El botón de Google envía el credential (JWT) via POST automáticamente
    2. Validamos el JWT con google-auth
    3. Extraemos email, google_id, avatar, nombre
    4. Buscamos o creamos CustomUser
    5. Login del usuario
    6. Redirigimos a home (el SDK cierra el popup automáticamente)
    """
    from allauth.socialaccount.models import SocialAccount
    
    try:
        # 1. Obtener el token JWT enviado por Google (viene en POST data, no JSON)
        credential = request.POST.get('credential')
        
        if not credential:
            messages.error(request, 'No se recibió el token de Google')
            return redirect('accounts_login')
        
        # 2. Validar el token JWT con Google
        google_client_id = settings.SOCIALACCOUNT_PROVIDERS.get('google', {}).get('APP', {}).get('client_id')
        
        try:
            # Verificar el token JWT con la librería oficial de Google
            idinfo = id_token.verify_oauth2_token(
                credential,
                google_requests.Request(),
                google_client_id
            )
            
            # Verificar que el token sea de Google
            if idinfo['iss'] not in ['accounts.google.com', 'https://accounts.google.com']:
                raise ValueError('Token inválido: emisor incorrecto')
            
        except Exception as e:
            messages.error(request, f'Token inválido. Por favor, intenta de nuevo.')
            return redirect('accounts_login')
        
        # 3. Extraer datos del usuario desde el token
        email = idinfo.get('email')
        google_id = idinfo.get('sub')  # Google user ID
        name = idinfo.get('name', '')
        avatar_url = idinfo.get('picture', '')
        
        if not email or not google_id:
            messages.error(request, 'Token inválido: falta información del usuario')
            return redirect('accounts_login')
        
        # 4. Buscar o crear usuario
        try:
            # Primero buscar por google_id
            user = CustomUser.objects.get(google_id=google_id)
            
        except CustomUser.DoesNotExist:
            # Si no existe, buscar por email
            try:
                user = CustomUser.objects.get(email=email)
                # Vincular google_id al usuario existente
                user.google_id = google_id
                user.save()
                
            except CustomUser.DoesNotExist:
                # Crear nuevo usuario
                username = email.split('@')[0]
                base_username = username
                counter = 1
                
                # Asegurar username único
                while CustomUser.objects.filter(username=username).exists():
                    username = f"{base_username}{counter}"
                    counter += 1
                
                user = CustomUser.objects.create_user(
                    email=email,
                    username=username,
                    google_id=google_id,
                    name=name,
                    avatar_url=avatar_url  # Solo se guarda en la creación
                )
        
        # 5. Asegurar que existe SocialAccount vinculado
        social_account, created = SocialAccount.objects.get_or_create(
            user=user,
            provider='google',
            defaults={'uid': google_id}
        )
        
        # Actualizar UID si cambió (raro, pero posible)
        if social_account.uid != google_id:
            social_account.uid = google_id
            social_account.save()
        
        # 6. Iniciar sesión del usuario
        login(request, user, backend='django.contrib.auth.backends.ModelBackend')
        
        # 7. Mensaje de bienvenida y redirección
        messages.success(request, f'¡Bienvenido, {user.get_display_name()}!')
        return redirect('posts_index')
        
    except Exception as e:
        # Log del error para debugging
        print(f"Error en google_one_tap_callback: {str(e)}")
        messages.error(request, 'Ocurrió un error al procesar la autenticación')
        return redirect('accounts_login')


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
@login_required
def profile_view(request):
    """
    CONTROLLER ACTION: profile_edit
    GET /accounts/profile/ - Muestra formulario de edición de perfil
    POST /accounts/profile/ - Actualiza perfil del usuario
    
    Responsabilidades:
    - Permitir edición de nombre, biografía, avatar y banner
    - Manejar subida de archivos de avatar y banner
    - Guardar archivos en storage y obtener URLs
    - Validar y guardar cambios
    - Redirigir al perfil del usuario después de guardar
    """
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
            return redirect('accounts:author_profile', username=request.user.username)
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
def author_profile(request, username): 
    """
    CONTROLLER ACTION: author_profile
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

    return render(request, 'accounts/author_profile.html', context)
