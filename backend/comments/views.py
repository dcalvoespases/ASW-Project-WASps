from django.shortcuts import render
from django.shortcuts import get_object_or_404, redirect
from django.contrib.auth.decorators import login_required
from django.views.decorators.http import require_POST
from django.contrib import messages
from django.urls import reverse
from .models import Comment
from .forms import CommentForm
from posts.models import Post
from django.http import JsonResponse

# Create your views here.
# Comments
@login_required
@require_POST
def add_comment(request, post_id):
    post = get_object_or_404(Post, id=post_id)
    parent_id = request.POST.get('parent_id')
    
    form = CommentForm(request.POST)
    if form.is_valid():
        comment = form.save(commit=False)
        comment.post = post
        comment.user = request.user
        if parent_id:
            comment.parent = get_object_or_404(Comment, id=parent_id)
        comment.save()
        messages.success(request, 'Comentario añadido correctamente')
    else:
        messages.error(request, 'Error al añadir comentario')

    return redirect('posts_show', post_id=post.id)


@login_required
@require_POST
def vote_comment(request, comment_id):
    comment = get_object_or_404(Comment, id=comment_id)
    post = comment.post
    vote_type = request.POST.get('vote_type')
    
    if vote_type == 'up':
        if request.user in comment.upvotes.all():
            comment.upvotes.remove(request.user)
        else:
            comment.upvotes.add(request.user)
            comment.downvotes.remove(request.user)
    elif vote_type == 'down':
        if request.user in comment.downvotes.all():
            comment.downvotes.remove(request.user)
        else:
            comment.downvotes.add(request.user)
            comment.upvotes.remove(request.user)

    next_url = request.POST.get('next') or request.META.get('HTTP_REFERER') or reverse('posts_index')
    return redirect(next_url)


@login_required
@require_POST
def toggle_save_comment(request, comment_id):
    comment = get_object_or_404(Comment, id=comment_id)
    post = comment.post
    
    if request.user in comment.saved_by.all():
        comment.saved_by.remove(request.user)
        messages.success(request, 'Comentario eliminado de guardados')
    else:
        comment.saved_by.add(request.user)
        messages.success(request, 'Comentario guardado')
    
    # Mantener comportamiento consistente con otras acciones (vote/delete):
    # intentar redirigir a `next` (campo oculto), luego al HTTP_REFERER, y
    # como fallback al detalle del post.
    next_url = request.POST.get('next') or request.META.get('HTTP_REFERER') or reverse('posts_show', kwargs={'post_id': post.id})
    return redirect(next_url)   


@login_required
@require_POST
def delete_comment(request, comment_id):
    comment = get_object_or_404(Comment, id=comment_id)
    post = comment.post
    
    if comment.user != request.user:
        messages.error(request, 'No tienes permiso para eliminar este comentario')
    else:
        comment.delete()
        messages.success(request, 'Comentario eliminado correctamente')
    
    next_url = request.POST.get('next') or request.META.get('HTTP_REFERER') or reverse('posts_index')
    return redirect(next_url)

@login_required
def comment_goto_post(request, comment_id):
    """
    Redirige al post raíz del comentario.
    GET /comments/<id>/post/
    """
    comment = get_object_or_404(Comment, id=comment_id)
    return redirect('posts_show', post_id=comment.post_id)


def comment_detail_api(request, comment_id):
    """
    Devuelve JSON con:
    - #130: parent post ID
    - #135: detalles del autor
    - #151: detalles de la comunidad
    GET /comments/<id>/json
    """
    comment = get_object_or_404(Comment, id=comment_id)
    
    # #135: Autor
    author_data = {
        "id": comment.user.id,
        "username": comment.user.username,
        "profile_url": reverse('author_profile', kwargs={'username': comment.user.username})
    }
    
    # #151: Comunidad (puede ser None si el post no tiene comunidad)
    community_data = None
    if comment.post.community:
        community_data = {
            "id": comment.post.community.id,
            "name": comment.post.community.name,
            "slug": comment.post.community.slug,
            "url": reverse('community_show', kwargs={'slug': comment.post.community.slug})
        }
    
    # #130: Ensambla todo el payload
    payload = {
        "id": comment.id,
        "post_id": comment.post_id,  # Tasca #130
        "author": author_data,        # Tasca #135
        "community": community_data,  # Tasca #151
        "content": comment.content,
        "created_at": comment.created_at.isoformat(),
    }
    
    return JsonResponse(payload)