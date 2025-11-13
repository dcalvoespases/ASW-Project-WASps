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

        # If a `next` was provided, prefer returning there (but strip reply_to)
        next_url = request.POST.get('next')
        if next_url:
            from urllib.parse import urlparse, unquote, parse_qs, urlencode
            decoded = unquote(next_url)
            parsed = urlparse(decoded)
            if parsed.netloc == '':
                qs = parse_qs(parsed.query)
                qs.pop('reply_to', None)
                new_q = urlencode(qs, doseq=True)
                path_only = parsed.path or '/'
                redirect_target = path_only
                if new_q:
                    redirect_target += f"?{new_q}"
                redirect_target += f"#comment-{comment.id}"
                return redirect(redirect_target)
        # Fallback: redirect to the dedicated comments view for this post
        base = reverse('posts_comments_show', kwargs={'post_id': post.id})
        return redirect(f"{base}#comment-{comment.id}")

    next_url = request.POST.get('next') or request.META.get('HTTP_REFERER') or reverse('posts_show', kwargs={'post_id': post.id})
    return redirect(next_url)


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
        base = reverse('posts_comments_show', kwargs={'post_id': comment.post.id})
        next_url = f"{base}#comment-{comment.id}"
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
        base = reverse('posts_comments_show', kwargs={'post_id': comment.post.id})
        next_url = f"{base}#comment-{comment.id}"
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
        "profile_url": reverse('profile', kwargs={'username': comment.user.username})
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

    # Prefer explicit next param (full path) to know where the edit was requested from
    next_url = request.POST.get('next') if request.method == 'POST' else request.GET.get('next')

    # If this is a POST (save or cancel)
    if request.method == 'POST':
        # Cancel should reload the page from top (no fragment)
        if 'cancel' in request.POST:
            # Redirect back to the source page anchored to the comment, and
            # ensure any existing edit_comment_id query param is removed so the
            # inline form is closed.
            raw_target = next_url or request.META.get('HTTP_REFERER') or reverse('posts_show', kwargs={'post_id': post.id})
            from urllib.parse import urlparse, parse_qs, urlencode
            parsed = urlparse(raw_target)
            # If external URL, fallback to post comments view
            if parsed.netloc:
                base = reverse('posts_comments_show', kwargs={'post_id': post.id})
                return redirect(f"{base}#comment-{comment.id}")

            path_only = parsed.path or '/'
            qs = parse_qs(parsed.query)
            # remove edit_comment_id if present
            qs.pop('edit_comment_id', None)
            new_q = urlencode(qs, doseq=True)
            new_path = path_only
            if new_q:
                new_path += f"?{new_q}"
            new_path += f"#comment-{comment.id}"
            return redirect(new_path)

        form = EditCommentForm(request.POST, instance=comment)
        if form.is_valid():
            form.save()
            # Redirect back to the source (next) anchored to the edited comment if possible
            raw_target = request.POST.get('next') or request.META.get('HTTP_REFERER')
            from urllib.parse import urlparse
            if raw_target:
                parsed = urlparse(raw_target)
                # If external, fallback to comments view for this post
                if parsed.netloc:
                    base = reverse('posts_comments_show', kwargs={'post_id': post.id})
                    return redirect(f"{base}#comment-{comment.id}")
                # strip any existing fragment and remove edit_comment_id from query
                from urllib.parse import parse_qs, urlencode
                path_only = parsed.path or '/'
                qs = parse_qs(parsed.query)
                qs.pop('edit_comment_id', None)
                new_q = urlencode(qs, doseq=True)
                target = path_only
                if new_q:
                    target += f"?{new_q}"
                return redirect(f"{target}#comment-{comment.id}")
            else:
                base = reverse('posts_comments_show', kwargs={'post_id': post.id})
                return redirect(f"{base}#comment-{comment.id}")
        else:
            # Form invalid: re-render the original post page with the bound form (show errors inline)
            comments = post.comments.filter(parent=None).select_related('user', 'post', 'post__community')
            # preserve the original next so the hidden field points back to the source page
            next_ctx = next_url or request.META.get('HTTP_REFERER') or reverse('posts_show', kwargs={'post_id': post.id})
            from .forms import CommentForm as _CommentForm
            context = {
                'post': post,
                'comments': comments,
                'edit_form': form,
                'edit_comment_id': comment.id,
                'next': next_ctx,
                'comment_form': _CommentForm(),
            }
            # include reply_to if present so reply forms still work
            context['reply_to'] = request.POST.get('reply_to') or request.GET.get('reply_to')
            return render(request, 'posts/show.html', context)

    # If GET: if 'next' was provided, redirect to that page adding edit_comment_id so
    # that the original page can render the inline edit form without JavaScript.
    if request.method == 'GET':
        # If the caller included a `next` parameter, try to return to that
        # page and add `edit_comment_id` so the original page can render the
        # inline edit form. Decode percent-encoding first so urlparse works.
        from urllib.parse import urlparse, urlencode, parse_qs, unquote
        if next_url:
            decoded = unquote(next_url)
            parsed = urlparse(decoded)
            # Only allow internal redirects
            if parsed.netloc == '':
                qs = parse_qs(parsed.query)
                qs['edit_comment_id'] = [str(comment.id)]
                new_query = urlencode(qs, doseq=True)
                path_only = parsed.path or '/'
                redirect_path = path_only
                if new_query:
                    redirect_path += f"?{new_query}"
                redirect_path += f"#comment-{comment.id}"
                return redirect(redirect_path)
            # If next pointed to an external host, fall through to post redirect

        # No usable `next` provided (or external): fall back to the post comments
        # view and set a short-lived session flag so that page can render the
        # inline edit form.
        session_key = f'pending_edit_comment_{request.user.id}'
        request.session[session_key] = comment.id
        base = reverse('posts_comments_show', kwargs={'post_id': post.id})
        return redirect(f"{base}#comment-{comment.id}")

    # Fallback: render the post detail with the edit form (default behaviour)
    form = EditCommentForm(instance=comment)
    comments = post.comments.filter(parent=None).select_related('user', 'post', 'post__community')
    context = {
        'post': post,
        'comments': comments,
        'edit_form': form,
        'edit_comment_id': comment.id,
        'comment_form': CommentForm(),
        'reply_to': request.GET.get('reply_to')
    }
    return render(request, 'posts/show.html', context)