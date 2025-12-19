# posts/views.py
from multiprocessing.sharedctypes import Value
from django.shortcuts import render, redirect, get_object_or_404
from django.urls import reverse
from django.contrib.auth.decorators import login_required
from django.views.decorators.http import require_http_methods, require_POST
from django.contrib import messages
from .models import Post
import json
from django.views.decorators.csrf import csrf_exempt
from django.db.models import Count, F, Prefetch, OuterRef, Subquery
import unicodedata
import re
from django.db.models.functions import Coalesce
from .forms import PostForm
from django.contrib.auth import get_user_model
from django.db.models import IntegerField, Value as V
from comments.models import Comment
from comments.utils import compute_descendant_counts
from comments.forms import CommentForm
from django.db.models import Q

CustomUser = get_user_model()


# ===== CONTROLLER: PostCtrl =====

def sort_posts_queryset(qs, sort):
    """
    Aplica la lógica de ordenación de posts según 'sort'
    """
    if sort == 'nuevo':
        qs = qs.order_by('-created_at')
    elif sort == 'antiguo':
        qs = qs.order_by('created_at')
    elif sort == 'popular':
        qs = qs.annotate(
            up_count=Count('upvotes', distinct=True),
            down_count=Count('downvotes', distinct=True),
        ).annotate(
            score=Coalesce(F('up_count'), 0) - Coalesce(F('down_count'), 0)
        ).order_by('-score', '-created_at')
    elif sort == 'comentarios':
        qs = qs.annotate(
            comment_count=Count('comments', distinct=True)
        ).order_by('-comment_count', '-created_at')
    else:
        qs = qs.order_by('-created_at')
    return qs


def sort_comments_queryset(qs, sort):
    """
    Aplica la lógica de ordenación de comments según 'sort'
    """
    if sort == 'nuevo':
        qs = qs.order_by('-created_at')
    elif sort == 'antiguo':
        qs = qs.order_by('created_at')
    elif sort == 'popular':
        qs = qs.annotate(
            up_count=Coalesce(Count('upvotes', distinct=True), V(0), output_field=IntegerField()),
            down_count=Coalesce(Count('downvotes', distinct=True), V(0), output_field=IntegerField()),
        ).annotate(
            score_calc=F('up_count') - F('down_count')
        ).order_by('-score_calc', '-created_at')
    elif sort == 'comentarios':
        # no aplica mucho para comments, pero lo dejamos por compatibilidad
        qs = qs.order_by('-created_at')
    else:
        qs = qs.order_by('-created_at')
    return qs

def index(request):
    scope = request.GET.get('scope', 'local')
    sort = request.GET.get('sort', 'nuevo')
    view = request.GET.get('view', 'posts')

    if view == 'comments':
        # Base comments queryset: include related post and community to allow
        # filtering by subscribed communities and to render post info.
        comments = Comment.objects.select_related('user', 'post', 'post__community').prefetch_related(
            'upvotes', 'downvotes'
        ).annotate(
            upvotes_count=Count('upvotes', distinct=True),
            downvotes_count=Count('downvotes', distinct=True)
        ).all()

        # If scope is 'subscribed', restrict comments to those whose post's
        # community is one the current user is subscribed to.
        if scope == 'subscribed' and request.user.is_authenticated:
            community_ids = request.user.subscribed_communities.values_list('id', flat=True)
            comments = comments.filter(post__community_id__in=community_ids)
        # If sorting by descendant replies, compute counts and return a
        # flattened, sorted list (descendant_count desc, created_at desc).
        if sort == 'comentarios':
            all_comments = list(comments)
            if all_comments:
                counts = compute_descendant_counts(all_comments)
                for c in all_comments:
                    setattr(c, 'descendant_count', counts.get(c.id, 0))
                comments = sorted(all_comments, key=lambda c: (-getattr(c, 'descendant_count', 0), -c.created_at.timestamp()))
            else:
                comments = comments.order_by('-created_at')
        else:
            comments = sort_comments_queryset(comments, sort)

        # If we produced a flattened Python list above (for 'comentarios'),
        # skip QuerySet-specific ordering. Otherwise apply the usual ordering
        # transformations to the QuerySet.
        if not isinstance(comments, list):
            if sort == 'nuevo':
                comments = comments.order_by('-created_at')
            elif sort == 'antiguo':
                comments = comments.order_by('created_at')
            elif sort == 'popular':
                comments = comments.annotate(
                    up_count=Coalesce(Count('upvotes', distinct=True), V(0), output_field=IntegerField()),
                    down_count=Coalesce(Count('downvotes', distinct=True), V(0), output_field=IntegerField()),
                ).annotate(
                    score_calc=F('up_count') - F('down_count')
                ).order_by('-score_calc', '-created_at')
            else:
                comments = comments.order_by('-created_at')

        ctx = {
            'view': 'comments',
            'comments': comments,
            'scope': scope,
            'sort': sort,
            'reply_to': request.GET.get('reply_to'),
            'edit_comment_id': request.GET.get('edit_comment_id')
        }
        # provide a cleaned query string (without reply_to/edit_comment_id)
        from urllib.parse import urlencode
        qdict = request.GET.copy()
        qdict.pop('reply_to', None)
        qdict.pop('edit_comment_id', None)
        ctx['clean_query'] = qdict.urlencode()
        edit_id = request.GET.get('edit_comment_id')
        if edit_id:
            try:
                ec = Comment.objects.select_related('post').get(id=edit_id)
                if request.user.is_authenticated and request.user == ec.user:
                    from comments.forms import EditCommentForm
                    ctx['edit_form'] = EditCommentForm(instance=ec)
            except Comment.DoesNotExist:
                pass
        return render(request, 'posts/index.html', ctx)

    # Optimizado: una sola consulta con todos los selects y prefetches necesarios
    qs = Post.objects.select_related('user', 'community').prefetch_related(
        'upvotes', 'downvotes', 'comments'
    ).annotate(
        upvotes_count=Count('upvotes', distinct=True),
        downvotes_count=Count('downvotes', distinct=True),
        comments_count=Count('comments', distinct=True)
    )

    # Compute and attach the id of the "first" comment according to the
    # comments ordering that will be used on the post detail page. This
    # allows building an anchor to the comment (e.g. #comment-<id>) without
    # JavaScript. The ordering is controlled by the optional
    # `comments_sort` query parameter; default to 'antiguo' (oldest first).
    comments_sort = request.GET.get('comments_sort', 'antiguo')
    if comments_sort == 'antiguo':
        comment_ordering = 'created_at'
    else:
        # treat any other value as 'nuevo' (newest first)
        comment_ordering = '-created_at'
    first_comment_subq = Comment.objects.filter(
        post=OuterRef('pk'), parent__isnull=True
    ).order_by(comment_ordering).values('id')[:1]
    qs = qs.annotate(first_comment_id=Subquery(first_comment_subq))

    if scope == 'subscribed' and request.user.is_authenticated:
        user = request.user
        community_ids = user.subscribed_communities.values_list('id', flat=True)
        qs = qs.filter(community_id__in=community_ids)

    # Aplicar ordenación una sola vez
    qs = sort_posts_queryset(qs, sort)

    context = {
        'view': 'posts',
        'posts': qs,
        'scope': scope,
        'sort': sort,
        'comments_sort': comments_sort,
    }
    return render(request, 'posts/index.html', context)

def search(request):
    # texto que viene del input name="q"
    query = (request.GET.get('q') or '').strip()
    posts = Post.objects.none()
    comments = Comment.objects.none()

    def _strip_accents(text):
        if not text:
            return ''
        # Normalize to NFD and remove combining diacritical marks
        normalized = unicodedata.normalize('NFD', text)
        without_accents = ''.join(ch for ch in normalized if not unicodedata.combining(ch))
        # Collapse whitespace and lowercase for safer comparison
        return re.sub(r"\s+", ' ', without_accents).strip().lower()

    if query:
        nq = _strip_accents(query)

        # Load candidates with annotations, then filter in Python using normalized strings
        posts_qs = Post.objects.select_related('community', 'user').prefetch_related(
            'upvotes', 'downvotes', 'comments'
        ).annotate(
            upvotes_count=Count('upvotes', distinct=True),
            downvotes_count=Count('downvotes', distinct=True),
            comments_count=Count('comments', distinct=True)
        )

        posts = []
        for p in posts_qs:
            hay = ' '.join(filter(None, [p.title or '', p.body or '']))
            if nq in _strip_accents(hay):
                posts.append(p)

        comments_qs = Comment.objects.select_related('post', 'post__community', 'user').prefetch_related(
            'upvotes', 'downvotes'
        ).annotate(
            upvotes_count=Count('upvotes', distinct=True),
            downvotes_count=Count('downvotes', distinct=True)
        )

        comments = []
        for c in comments_qs:
            if nq in _strip_accents(c.content or ''):
                comments.append(c)

    context = {
        'query': query,   # 🔴 ojo: ahora se llama 'query'
        'posts': posts,
        'comments': comments,
    }
    return render(request, 'search/results.html', context)


def show(request, post_id):
    """
    CONTROLLER ACTION: show
    GET /posts/<id>/
    Muestra un post específico
    """
    post = get_object_or_404(
        Post.objects.select_related('user', 'community').prefetch_related(
            'upvotes', 'downvotes', 'comments'
        ).annotate(
            upvotes_count=Count('upvotes', distinct=True),
            downvotes_count=Count('downvotes', distinct=True)
        ),
        id=post_id
    )
    # support comment sorting via ?sort=nuevo|antiguo|popular|comentarios
    sort = request.GET.get('sort', 'nuevo')
    # Prefetch replies recursively with their vote counts
    # We need to build nested Prefetch objects to handle arbitrarily deep nesting
    def build_replies_prefetch(depth=0, max_depth=10):
        """Recursively build a Prefetch object for replies with vote counts"""
        if depth >= max_depth:
            # Base case: no more prefetching
            return Prefetch(
                'replies',
                queryset=Comment.objects.select_related('user').prefetch_related(
                    'upvotes', 'downvotes'
                ).annotate(
                    upvotes_count=Count('upvotes', distinct=True),
                    downvotes_count=Count('downvotes', distinct=True)
                )
            )
        # Recursive case: prefetch replies with nested prefetch for their replies
        nested_prefetch = build_replies_prefetch(depth + 1, max_depth)
        return Prefetch(
            'replies',
            queryset=Comment.objects.select_related('user').prefetch_related(
                'upvotes', 'downvotes', nested_prefetch
            ).annotate(
                upvotes_count=Count('upvotes', distinct=True),
                downvotes_count=Count('downvotes', distinct=True)
            )
        )
    
    comments = post.comments.filter(parent__isnull=True).select_related(
        'user', 'post__community'
    ).prefetch_related(
        'upvotes', 'downvotes', build_replies_prefetch()
    ).annotate(
        upvotes_count=Count('upvotes', distinct=True),
        downvotes_count=Count('downvotes', distinct=True)
    )
    if sort == 'nuevo':
        comments = comments.order_by('-created_at')
    elif sort == 'antiguo':
        comments = comments.order_by('created_at')
    elif sort == 'popular':
        comments = comments.annotate(
            up_count=Coalesce(Count('upvotes', distinct=True), V(0), output_field=IntegerField()),
            down_count=Coalesce(Count('downvotes', distinct=True), V(0), output_field=IntegerField()),
        ).annotate(
            score_calc=F('up_count') - F('down_count')
        ).order_by('-score_calc', '-created_at')
    elif sort == 'comentarios':
        # For "Mas Comentarios" order by total number of descendant replies
        all_comments = list(post.comments.select_related('user'))
        if all_comments:
            counts = compute_descendant_counts(all_comments)
            for c in all_comments:
                setattr(c, 'descendant_count', counts.get(c.id, 0))
            comments = sorted(all_comments, key=lambda c: (-getattr(c, 'descendant_count', 0), -c.created_at.timestamp()))
        else:
            comments = comments.order_by('-created_at')
        flat_comments_mode = True
    else:
        comments = comments.order_by('-created_at')

    comment_form = CommentForm()

    context = {
        'post': post,
        'comments': comments,
        'comment_form': comment_form,
    }
    # determine the first comment id according to the ordering so templates
    # can build anchors that jump to the first comment after applying filters
    if isinstance(comments, list):
        first_comment_id = comments[0].id if comments else None
    else:
        first_obj = comments.first()
        first_comment_id = first_obj.id if first_obj else None
    context['first_comment_id'] = first_comment_id
    # If this request came from the comment sort form (has 'sort' param)
    # and we haven't yet added the anchor marker, redirect to a URL
    # that includes the fragment to the computed first comment so the
    # browser scrolls to it. We use a temporary query param 'anchor=1'
    # to avoid redirect loops.
    if request.GET.get('sort') and request.GET.get('anchor') != '1' and first_comment_id:
        q = request.GET.copy()
        q['anchor'] = '1'
        from urllib.parse import urlencode
        base = reverse('posts_show', kwargs={'post_id': post.id})
        return redirect(f"{base}?{q.urlencode()}#comment-{first_comment_id}")
    # Provide a cleaned query string (without reply_to/edit_comment_id) so
    # templates can build cancel/next links that don't leave reply/edit flags.
    from urllib.parse import urlencode
    qdict = request.GET.copy()
    qdict.pop('reply_to', None)
    qdict.pop('edit_comment_id', None)
    clean_q = qdict.urlencode()
    context['clean_query'] = clean_q
    # Pass reply_to so comment components on the post page can render the inline reply form
    context['reply_to'] = request.GET.get('reply_to')
    context['sort'] = sort
    # only set flat mode when computed above
    if 'flat_comments_mode' in locals():
        context['flat_comments_mode'] = flat_comments_mode
    # If an edit was requested via query param, prepare edit form for that comment
    edit_id = request.GET.get('edit_comment_id')
    if edit_id:
        try:
            edit_comment = Comment.objects.select_related('post').get(id=edit_id)
            if request.user.is_authenticated and request.user == edit_comment.user:
                from comments.forms import EditCommentForm
                context['edit_form'] = EditCommentForm(instance=edit_comment)
                context['edit_comment_id'] = edit_comment.id
        except Comment.DoesNotExist:
            pass
    else:
        # Check for a session-based pending edit flag set by the edit endpoint
        if request.user.is_authenticated:
            session_key = f'pending_edit_comment_{request.user.id}'
            pending = request.session.pop(session_key, None)
            if pending:
                try:
                    edit_comment = Comment.objects.select_related('post').get(id=pending)
                    if request.user == edit_comment.user:
                        from comments.forms import EditCommentForm
                        context['edit_form'] = EditCommentForm(instance=edit_comment)
                        context['edit_comment_id'] = edit_comment.id
                except Comment.DoesNotExist:
                    pass
    return render(request, 'posts/show.html', context)


def comments_show(request, post_id):
    """
    Dedicated view that shows a post with its comments expanded.
    This avoids relying on querystring handling and ensures redirects
    that want the comments view land on a stable route.
    """
    post = get_object_or_404(
        Post.objects.select_related('user', 'community').prefetch_related(
            'upvotes', 'downvotes'
        ).annotate(
            upvotes_count=Count('upvotes', distinct=True),
            downvotes_count=Count('downvotes', distinct=True)
        ),
        id=post_id
    )
    sort = request.GET.get('sort', 'nuevo')

    # Reuse the same comment-loading logic as `show` but ensure we consider
    # comment-focused rendering (flat mode for 'comentarios', etc.).
    comments_qs = post.comments.filter(parent__isnull=True).select_related(
        'user', 'post__community'
    ).prefetch_related(
        'upvotes', 'downvotes', 'replies__user', 'replies__upvotes', 'replies__downvotes'
    ).annotate(
        upvotes_count=Count('upvotes', distinct=True),
        downvotes_count=Count('downvotes', distinct=True)
    )
    if sort == 'nuevo':
        comments = comments_qs.order_by('-created_at')
    elif sort == 'antiguo':
        comments = comments_qs.order_by('created_at')
    elif sort == 'popular':
        comments = comments_qs.annotate(
            up_count=Coalesce(Count('upvotes', distinct=True), V(0), output_field=IntegerField()),
            down_count=Coalesce(Count('downvotes', distinct=True), V(0), output_field=IntegerField()),
        ).annotate(
            score_calc=F('up_count') - F('down_count')
        ).order_by('-score_calc', '-created_at')
    elif sort == 'comentarios':
        # compute descendant counts for all comments in the post and return a flattened list
        all_comments = list(post.comments.select_related('user'))
        if all_comments:
            counts = compute_descendant_counts(all_comments)
            for c in all_comments:
                setattr(c, 'descendant_count', counts.get(c.id, 0))
            comments = sorted(all_comments, key=lambda c: (-getattr(c, 'descendant_count', 0), -c.created_at.timestamp()))
        else:
            comments = comments_qs.order_by('-created_at')
        flat_comments_mode = True
    else:
        comments = comments_qs.order_by('-created_at')

    comment_form = CommentForm()

    context = {
        'post': post,
        'comments': comments,
        'comment_form': comment_form,
        'reply_to': request.GET.get('reply_to'),
        'sort': sort,
        'view': 'comments'
    }
    # attach first_comment_id for the comment section to use when building
    # filter links that should anchor to the first comment
    if isinstance(comments, list):
        first_comment_id = comments[0].id if comments else None
    else:
        first_obj = comments.first()
        first_comment_id = first_obj.id if first_obj else None
    context['first_comment_id'] = first_comment_id
    # Same redirect logic for the dedicated comments_show view: if the
    # user applied a sort and we haven't yet anchored, redirect to add
    # the fragment pointing to the first comment.
    if request.GET.get('sort') and request.GET.get('anchor') != '1' and first_comment_id:
        q = request.GET.copy()
        q['anchor'] = '1'
        from urllib.parse import urlencode
        base = reverse('posts_show', kwargs={'post_id': post.id})
        return redirect(f"{base}?{q.urlencode()}#comment-{first_comment_id}")
    from urllib.parse import urlencode
    qdict = request.GET.copy()
    qdict.pop('reply_to', None)
    qdict.pop('edit_comment_id', None)
    context['clean_query'] = qdict.urlencode()
    if 'flat_comments_mode' in locals():
        context['flat_comments_mode'] = flat_comments_mode

    # support inline edit if requested
    edit_id = request.GET.get('edit_comment_id')
    if edit_id:
        try:
            edit_comment = Comment.objects.select_related('post').get(id=edit_id)
            if request.user.is_authenticated and request.user == edit_comment.user:
                from comments.forms import EditCommentForm
                context['edit_form'] = EditCommentForm(instance=edit_comment)
                context['edit_comment_id'] = edit_comment.id
        except Comment.DoesNotExist:
            pass
    else:
        # session-based pending edit (from comments.edit_comment GET flow)
        if request.user.is_authenticated:
            session_key = f'pending_edit_comment_{request.user.id}'
            pending = request.session.pop(session_key, None)
            if pending:
                try:
                    edit_comment = Comment.objects.select_related('post').get(id=pending)
                    if request.user == edit_comment.user:
                        from comments.forms import EditCommentForm
                        context['edit_form'] = EditCommentForm(instance=edit_comment)
                        context['edit_comment_id'] = edit_comment.id
                except Comment.DoesNotExist:
                    pass

    return render(request, 'posts/show.html', context)


@login_required
def new(request):
    """
    CONTROLLER ACTION: new
    GET /posts/new/
    Muestra el formulario para crear un nuevo post
    """
    form = PostForm()

    context = {
        'form': form
    }
    return render(request, 'posts/new.html', context)


@login_required
@require_http_methods(["POST"])
def create(request):
    """
    CONTROLLER ACTION: create
    POST /posts/
    Crea un nuevo post desde el formulario
    Implementa patrón POST-REDIRECT-GET (PRG)
    """
    form = PostForm(request.POST, request.FILES)
    
    if form.is_valid():
        # Usuario autenticado (Google OAuth)
        user = request.user

        try:
            # Crear post usando el método del modelo
            cd = form.cleaned_data
            post = Post.create_post(
                title=form.cleaned_data['title'],
                user=user,
                community=form.cleaned_data['community'],
                url=form.cleaned_data.get('url'),
                body=form.cleaned_data.get('body'),
                image=cd.get('image'),
            )
            
            messages.success(request, "Post creado exitosamente")

            # PRG Pattern: Redirigir después de POST exitoso
            return redirect('posts_index')
        
        except Exception as e:
            messages.error(request, f"Error al crear el post: {str(e)}")
            return redirect('posts_new')

    else:
        # Si el formulario no es válido, mostrar errores
        context = {
            'form': form
        }
        return render(request, 'posts/new.html', context)


def edit(request, post_id):
    """
    CONTROLLER ACTION: edit
    GET /posts/<id>/edit/
    Muestra el formulario para editar un post existente
    """
    post = get_object_or_404(Post, id=post_id)
    form = PostForm(instance=post)

    context = {
        'form': form,
        'post': post
    }
    return render(request, 'posts/edit.html', context)


@require_http_methods(["POST", "PUT"])
def update(request, post_id):
    post = get_object_or_404(Post, id=post_id)
    form = PostForm(request.POST, request.FILES, instance=post)

    if form.is_valid():
        cd = form.cleaned_data
        clear_image = cd.get('clear_image')
        image = cd.get('image')

        # Actualizamos campos de texto y comunidad con el ModelForm
        post = form.save(commit=False)

        # Manejo de imagen al estilo ProfileUpdateForm
        if clear_image:
            if post.image:
                post.image.delete(save=False)
            post.image = None
        elif image:
            # Si suben una nueva imagen, se asigna
            post.image = image
        # Si no marcan clear_image y no suben imagen nueva, se mantiene la anterior

        post.save()
        messages.success(request, "Post actualizado exitosamente")
        return redirect('posts_index')

    return render(request, 'posts/edit.html', {'form': form, 'post': post})



@require_http_methods(["POST", "DELETE"])
def destroy(request, post_id):
    """
    CONTROLLER ACTION: destroy
    DELETE /posts/<id>/
    Elimina un post
    Implementa patrón POST-REDIRECT-GET (PRG)
    """
    post = get_object_or_404(Post, id=post_id)
    
    try:
        post.destroy()
        messages.success(request, "Post eliminado exitosamente")
    except Exception as e:
        messages.error(request, f"Error al eliminar: {str(e)}")

    # PRG Pattern: Redirigir después de DELETE exitoso
    return redirect('posts_index')


@login_required
@require_http_methods(["POST"])
def upvote(request, post_id): 
    """
    CONTROLLER ACTION: upvote 
    POST /posts/<id>/upvote/
    Añade un upvote a un post
    """
    post = get_object_or_404(Post, id = post_id)
    user = request.user

    #Quitamos downvote del user en caso de que exista
    if user in post.downvotes.all():
        post.downvotes.remove(user)

    if user in post.upvotes.all(): 
        post.upvotes.remove(user)
        messages.success(request, "Upvote eliminado")
    else: 
        post.upvotes.add(user)
        messages.success(request, "Post upvoted")
    
    #lo hacemos de esta forma el redicter con el HTTP_REFERER porque en este caso podemos estar
    # Prefer explicit `next` (hidden input), then HTTP_REFERER; as fallback
    # redirect to the post show anchored to this post so the browser stays
    # focused on the post after the action.
    next_url = request.POST.get('next') or request.META.get('HTTP_REFERER')
    if not next_url:
        return redirect('posts_show', post_id=post.id)
    # If target doesn't already include a fragment, append anchor for post
    if '#' not in next_url:
        next_url = f"{next_url}#post-{post.id}"
    return redirect(next_url)


@login_required
@require_http_methods(["POST"])
def downvote(request, post_id): 
    """
    CONTROLLER ACTION: upvote
    POST /posts/<id>/downvote/
    Añade un upvote a un post
    """
    post = get_object_or_404(Post, id = post_id)
    user = request.user

    #Quitamos downvote del user en caso de que exista
    if user in post.upvotes.all():
        post.upvotes.remove(user)

    if user in post.downvotes.all(): 
        post.downvotes.remove(user)
        messages.success(request, "Downvote eliminado")
    else: 
        post.downvotes.add(user)
        messages.success(request, "Post downvoted")
    
    #lo hacemos de esta forma el redicter con el HTTP_REFERER porque en este caso podemos estar
    # Prefer explicit `next` (hidden input), then HTTP_REFERER; fallback to post show
    next_url = request.POST.get('next') or request.META.get('HTTP_REFERER')
    if not next_url:
        return redirect('posts_show', post_id=post.id)
    if '#' not in next_url:
        next_url = f"{next_url}#post-{post.id}"
    return redirect(next_url)

@login_required
@require_http_methods(["POST"])
def toggle_save(request, post_id):
    """
    CONTROLLER ACTION: toggle_save
    POST /posts/<id>/save/
    Guarda o desguarda un post para el usuario actual.
    """
    post = get_object_or_404(Post, id=post_id)
    user = request.user

    if user in post.saved_by.all():
        post.saved_by.remove(user)
        messages.success(request, "Post eliminado de tus guardados")
    else:
        post.saved_by.add(user)
        messages.success(request, "Post guardado exitosamente")

    # Prefer explicit `next` (hidden input), then HTTP_REFERER; as fallback
    # redirect to the post show anchored to this post so the browser stays
    # focused on the post after the action.
    next_url = request.POST.get('next') or request.META.get('HTTP_REFERER')
    if not next_url:
        base = reverse('posts_show', kwargs={'post_id': post.id})
        return redirect(f"{base}#post-{post.id}")
    if '#' not in next_url:
        next_url = f"{next_url}#post-{post.id}"
    return redirect(next_url)

def posts_index(request):
    scope = request.GET.get('scope', 'local')
    sort = request.GET.get('sort', 'nuevo')
    # Maintain compatibility: delegate to the main `index` view which
    # implements the posts/comments logic and sorting. This avoids
    # duplicating sorting helpers and keeps a single source of truth.
    return index(request)

def posts_list_api(request):
    """
    Vista que devuelve solo la lista de posts en HTML.
    Se usa con HTMX para cargar posts sin recargar la página.
    """
    scope = request.GET.get('scope', 'local')
    sort = request.GET.get('sort', 'nuevo')

    # Filtrar posts según scope
    if scope == 'local':
        posts = Post.objects.all()
    else:
        posts = Post.objects.filter(user__in=request.user.subscriptions.all())

    # Ordenar según sort
    if sort == 'antiguo':
        posts = posts.order_by('created_at')
    elif sort == 'commentarios':
        posts = posts.annotate(comment_count=Count('comments')).order_by('-comment_count')
    elif sort == 'popular':
        posts = posts.order_by('-total_votes')
    else:  # 'nuevo'
        posts = posts.order_by('-created_at')

    return render(request, 'posts/posts_list_partial.html', {'posts': posts})