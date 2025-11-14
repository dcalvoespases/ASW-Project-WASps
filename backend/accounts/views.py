# backend/accounts/views.py

from django.shortcuts import render, redirect, get_object_or_404
from django.contrib.auth import logout
from django.contrib.auth.decorators import login_required
from django.contrib import messages
from django.views.decorators.http import require_http_methods
from django.conf import settings
from django.core.files.storage import default_storage
from urllib.parse import urlparse
from datetime import datetime, timezone
from .forms import ProfileUpdateForm
from .models import CustomUser
from posts.models import Post 
from comments.models import Comment
from comments.forms import EditCommentForm
from django.db.models import Count, F, IntegerField, Value as V
from django.db.models.functions import Coalesce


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
            avatar_file = request.FILES.get('avatar_file')
            clear_avatar = form.cleaned_data.get('clear_avatar')
            
            if clear_avatar:
                # Usuario marcó la checkbox para eliminar
                user.avatar_url = ''
            elif avatar_file:
                # Guardar archivo en storage
                file_name = f"users/avatars/{request.user.username}_{avatar_file.name}"
                file_path = default_storage.save(file_name, avatar_file)
                user.avatar_url = default_storage.url(file_path)
            
            # Manejar banner file upload
            banner_file = request.FILES.get('banner_file')
            clear_banner = form.cleaned_data.get('clear_banner')
            
            if clear_banner:
                # Usuario marcó la checkbox para eliminar
                user.banner_url = ''
            elif banner_file:
                # Guardar archivo en storage
                file_name = f"users/banners/{request.user.username}_{banner_file.name}"
                file_path = default_storage.save(file_name, banner_file)
                user.banner_url = default_storage.url(file_path)
            
            user.save()
            messages.success(request, '✓ Tu perfil ha sido actualizado exitosamente.')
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
    # ordenamiento solicitado para listas en el perfil
    sort = request.GET.get('sort', 'nuevo')

    # Optimizar consultas con select_related y annotate para evitar N+1 queries
    posts = Post.objects.filter(user=author).select_related(
        'user', 'community'
    ).prefetch_related('upvotes', 'downvotes', 'comments').annotate(
        upvotes_count=Count('upvotes', distinct=True),
        downvotes_count=Count('downvotes', distinct=True),
        comments_count=Count('comments', distinct=True)
    )
    # aplicar orden según sort
    if sort == 'nuevo':
        posts = posts.order_by('-created_at')
    elif sort == 'antiguo':
        posts = posts.order_by('created_at')
    elif sort == 'popular':
        posts = posts.annotate(
            up_count=Coalesce(Count('upvotes', distinct=True), V(0), output_field=IntegerField()),
            down_count=Coalesce(Count('downvotes', distinct=True), V(0), output_field=IntegerField()),
        ).annotate(score_calc=F('up_count') - F('down_count')).order_by('-score_calc', '-created_at')
    elif sort == 'comentarios':
        posts = posts.annotate(comment_count=Count('comments', distinct=True)).order_by('-comment_count', '-created_at')
    else:
        posts = posts.order_by('-created_at')
    
    saved_posts = Post.objects.none()
    saved_comments = Comment.objects.none()
    user_comments = Comment.objects.none()

    # Si el autor es el mismo que el usuario autenticado y la pestaña es 'guardados'
    if request.user.is_authenticated and request.user == author and tab == 'guardados': 
        # Obtener publicaciones guardadas por el autor con annotates
        saved_posts = Post.objects.filter(saved_by=author).select_related(
            'user', 'community'
        ).prefetch_related('upvotes', 'downvotes', 'comments').annotate(
            upvotes_count=Count('upvotes', distinct=True),
            downvotes_count=Count('downvotes', distinct=True),
            comments_count=Count('comments', distinct=True)
        )
        saved_comments = Comment.objects.filter(saved_by=author).select_related(
            'user', 'post', 'post__community'
        ).prefetch_related('upvotes', 'downvotes').annotate(
            upvotes_count=Count('upvotes', distinct=True),
            downvotes_count=Count('downvotes', distinct=True)
        )
        # aplicar sort a guardados
        if sort == 'nuevo':
            saved_posts = saved_posts.order_by('-created_at')
            saved_comments = saved_comments.order_by('-created_at')
        elif sort == 'antiguo':
            saved_posts = saved_posts.order_by('created_at')
            saved_comments = saved_comments.order_by('created_at')
        elif sort == 'popular':
            saved_posts = saved_posts.annotate(
                up_count=Coalesce(Count('upvotes', distinct=True), V(0), output_field=IntegerField()),
                down_count=Coalesce(Count('downvotes', distinct=True), V(0), output_field=IntegerField()),
            ).annotate(score_calc=F('up_count') - F('down_count')).order_by('-score_calc', '-created_at')
            saved_comments = saved_comments.annotate(
                up_count=Coalesce(Count('upvotes', distinct=True), V(0), output_field=IntegerField()),
                down_count=Coalesce(Count('downvotes', distinct=True), V(0), output_field=IntegerField()),
            ).annotate(score_calc=F('up_count') - F('down_count')).order_by('-score_calc', '-created_at')
        elif sort == 'comentarios':
            saved_posts = saved_posts.annotate(comment_count=Count('comments', distinct=True)).order_by('-comment_count', '-created_at')
            # compute descendant counts for saved_comments across their posts
            saved_comments_list = list(saved_comments)
            if saved_comments_list:
                post_ids = set(c.post_id for c in saved_comments_list)
                all_post_comments = list(Comment.objects.filter(post_id__in=post_ids))
                from comments.utils import compute_descendant_counts
                counts = compute_descendant_counts(all_post_comments)
                for c in saved_comments_list:
                    setattr(c, 'descendant_count', counts.get(c.id, 0))
                saved_comments = sorted(saved_comments_list, key=lambda c: (-getattr(c, 'descendant_count', 0), -c.created_at.timestamp()))
            else:
                saved_comments = saved_comments.order_by('-created_at')
        else:
            saved_posts = saved_posts.order_by('-created_at')
            saved_comments = saved_comments.order_by('-created_at')

    # Si la pestaña es 'comentarios', obtener todos los comentarios publicados por el usuario
    if tab == 'comentarios':
        user_comments = Comment.objects.filter(user=author).select_related(
            'user', 'post', 'post__community'
        ).prefetch_related('upvotes', 'downvotes').annotate(
            upvotes_count=Count('upvotes', distinct=True),
            downvotes_count=Count('downvotes', distinct=True)
        )
        if sort == 'nuevo':
            user_comments = user_comments.order_by('-created_at')
        elif sort == 'antiguo':
            user_comments = user_comments.order_by('created_at')
        elif sort == 'popular':
            user_comments = user_comments.annotate(
                up_count=Coalesce(Count('upvotes', distinct=True), V(0), output_field=IntegerField()),
                down_count=Coalesce(Count('downvotes', distinct=True), V(0), output_field=IntegerField()),
            ).annotate(score_calc=F('up_count') - F('down_count')).order_by('-score_calc', '-created_at')
        elif sort == 'comentarios':
            # compute descendant counts for user_comments across their posts
            user_comments_list = list(user_comments)
            if user_comments_list:
                post_ids = set(c.post_id for c in user_comments_list)
                all_post_comments = list(Comment.objects.filter(post_id__in=post_ids))
                from collections import defaultdict
                children = defaultdict(list)
                for c in all_post_comments:
                    children[c.parent_id].append(c.id)

                descendant_cache = {}

                def count_desc(cid):
                    if cid in descendant_cache:
                        return descendant_cache[cid]
                    total = 0
                    for ch in children.get(cid, []):
                        total += 1 + count_desc(ch)
                    descendant_cache[cid] = total
                    return total

                for c in user_comments_list:
                    setattr(c, 'descendant_count', count_desc(c.id))

                user_comments = sorted(user_comments_list, key=lambda c: (-getattr(c, 'descendant_count', 0), -c.created_at.timestamp()))
            else:
                user_comments = user_comments.order_by('-created_at')
        else:
            user_comments = user_comments.order_by('-created_at')

    context = {
        'author': author,
        'posts': posts,
        'saved_posts': saved_posts,
        'saved_comments': saved_comments,
        'user_comments': user_comments,
        'page_title': f'Perfil de {author.username}',
        'tab': tab,
        'days_since_joined': author.days_since_joined(),  # Método del modelo
        'reply_to': request.GET.get('reply_to'),  # Pasar reply_to para formularios inline
        'sort': sort,
    }

    # Clean query string (remove reply_to/edit_comment_id) for cancel links
    qdict = request.GET.copy()
    qdict.pop('reply_to', None)
    qdict.pop('edit_comment_id', None)
    context['clean_query'] = qdict.urlencode()

    # If the request asked to edit a comment inline on the profile page, prepare the edit form
    edit_id = request.GET.get('edit_comment_id')
    if edit_id:
        try:
            edit_comment = Comment.objects.select_related('post').get(id=edit_id)
            # Only allow editing if the logged-in user owns the comment
            if request.user.is_authenticated and request.user == edit_comment.user:
                context['edit_form'] = EditCommentForm(instance=edit_comment)
                context['edit_comment_id'] = edit_comment.id
        except Comment.DoesNotExist:
            pass

    return render(request, 'accounts/profile.html', context)
