from django.shortcuts import render
from django.shortcuts import get_object_or_404, redirect
from django.contrib.auth.decorators import login_required
from django.views.decorators.http import require_POST
from django.urls import reverse
from .models import Comment
from .forms import CommentForm, EditCommentForm
from posts.models import Post
from django.http import JsonResponse
from django.views.decorators.http import require_http_methods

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

        # Prefer an explicit `next` parameter (so replies from other pages return there).
        # If not provided, redirect to the post's comments view and anchor to the new comment.
        next_url = request.POST.get('next')
        if next_url:
            # If the next explicitly requests the comments view, ensure it points
            # to the global comments listing (posts_index) so replies always
            # return to the start of the comments list rather than to other pages.
            if 'view=comments' in next_url and 'posts_index' not in next_url:
                base = reverse('posts_index')
                next_url = f"{base}?view=comments#comment-{comment.id}"
        else:
            base = reverse('posts_show', kwargs={'post_id': post.id})
            next_url = f"{base}?view=comments#comment-{comment.id}"
        return redirect(next_url)

    # If form invalid, fallback to post page
    return redirect('posts_show', post_id=post.id)


@login_required
@require_POST
def vote_comment(request, comment_id):
    comment = get_object_or_404(Comment, id=comment_id)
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

    # Prefer explicit `next`, then referer, else build post show URL anchored to the comment
    next_url = request.POST.get('next') or request.META.get('HTTP_REFERER')
    if not next_url:
        base = reverse('posts_show', kwargs={'post_id': comment.post.id})
        next_url = f"{base}?view=comments#comment-{comment.id}"
    else:
        # If the target doesn't already include a fragment, append the anchor so the browser scrolls
        if '#' not in next_url:
            next_url = f"{next_url}#comment-{comment.id}"
    return redirect(next_url)


@login_required
@require_POST
def toggle_save_comment(request, comment_id):
    comment = get_object_or_404(Comment, id=comment_id)
    post = comment.post
    
    if request.user in comment.saved_by.all():
        comment.saved_by.remove(request.user)
    else:
        comment.saved_by.add(request.user)
    
    # Mantener comportamiento consistente con otras acciones (vote/delete):
    # intentar redirigir a `next` (campo oculto), luego al HTTP_REFERER, y
    # como fallback al detalle del post.
    next_url = request.POST.get('next') or request.META.get('HTTP_REFERER')
    if not next_url:
        base = reverse('posts_show', kwargs={'post_id': comment.post.id})
        next_url = f"{base}?view=comments#comment-{comment.id}"
    else:
        # If the target doesn't already include a fragment, append the anchor so the browser scrolls
        if '#' not in next_url:
            next_url = f"{next_url}#comment-{comment.id}"
    return redirect(next_url)  


@login_required
@require_POST
def delete_comment(request, comment_id):
    comment = get_object_or_404(Comment, id=comment_id)
    post = comment.post
    
    if comment.user != request.user:
        return redirect('posts_show', post_id=post.id)  # redirección segura [web:229]
    else:
        comment.delete()
    
    next_url = request.POST.get('next') or request.META.get('HTTP_REFERER')
    if not next_url:
        next_url = reverse('posts_index')
    else:
        # If the target doesn't already include a fragment, append the anchor so the browser scrolls
        if '#' not in next_url:
            next_url = f"{next_url}#comment-{comment.id}"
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

@login_required
@require_http_methods(["GET", "POST"])
def edit_comment(request, comment_id):
    comment = get_object_or_404(Comment, id=comment_id)  # 404 si no existe [web:224]
    post = comment.post

    if comment.user != request.user:
        return redirect('posts_show', post_id=post.id)  # redirección segura [web:229]

    if request.method == 'POST':
        if 'cancel' in request.POST:
            return redirect('posts_show', post_id=post.id)  # PRG al cancelar [web:246]
        form = EditCommentForm(request.POST, instance=comment)
        if form.is_valid():
            form.save()
            # Redirect back to the post's comments view anchored to the edited comment
            base = reverse('posts_show', kwargs={'post_id': post.id})
            return redirect(f"{base}?view=comments#comment-{comment.id}")  # PRG al guardar [web:246][web:229]
    else:
        form = EditCommentForm(instance=comment)

    # Renderizar la página del post con este comentario en modo edición
    comments = post.comments.filter(parent=None).select_related('user', 'post', 'post__community')
    context = {
        'post': post,
        'comments': comments,
        'edit_form': form,            # form específico para edición
        'edit_comment_id': comment.id # id del comentario en edición
    }
    return render(request, 'posts/show.html', context)  # render con contexto [web:229]