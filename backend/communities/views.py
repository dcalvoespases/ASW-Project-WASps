from django.shortcuts import render, get_object_or_404, redirect
from django.contrib import messages
from django.contrib.auth.decorators import login_required
from django.views.decorators.http import require_POST
from django.db.models import Count
from communities.models import Community
from posts.models import Post
from communities.forms import CommunityForm
from posts.views import sort_posts_queryset, sort_comments_queryset
from comments.models import Comment
from comments.forms import CommentForm

# Create your views here.
def community_list(request):
    """
    GET /communities/
    Muestra la página de "Lista de Comunidades" con filtros
    """
    scope = request.GET.get('scope', 'local')
    sort = request.GET.get('sort', 'miembros') # Ordenar por más miembros por defecto

    qs = Community.objects.annotate(
        subscriber_count=Count('subscribers', distinct=True),
        post_count=Count('posts', distinct=True)
    )

    if scope == 'suscritos' and request.user.is_authenticated:
        qs = qs.filter(subscribers=request.user)
    else:
        scope = 'local'

    if sort == 'nuevo':
        qs = qs.order_by('-created_at')
    elif sort == 'alfabetico':
        qs = qs.order_by('name')
    elif sort == 'publicaciones':
        qs = qs.order_by('-post_count', 'name')
    else:
        sort = 'miembros'
        qs = qs.order_by('-subscriber_count', 'name')

    context = {
        'communities': qs,
        'scope': scope,
        'sort': sort,
        'page_title': 'Explorar Comunidades'
    }
    return render(request, 'communities/list.html', context)


def community_show(request, slug):
    community = get_object_or_404(Community, slug=slug)

    # por defecto mostrar posts
    view = request.GET.get('view', 'posts')
    sort = request.GET.get('sort', 'nuevo')

    if view == 'comments':
        # Load root comments (for display) but when computing "Mas Comentarios"
        # we need all comments in the community to count descendants correctly.
        root_comments_qs = Comment.objects.filter(
            post__community=community,
            parent__isnull=True
        ).select_related('user', 'post', 'post__community').prefetch_related(
            'upvotes', 'downvotes'
        ).annotate(
            upvotes_count=Count('upvotes', distinct=True),
            downvotes_count=Count('downvotes', distinct=True)
        )

        if sort == 'comentarios':
            # fetch all comments in the community (including replies)
            all_comments = list(Comment.objects.filter(post__community=community).select_related('user', 'post'))
            if all_comments:
                from comments.utils import compute_descendant_counts
                counts = compute_descendant_counts(all_comments)
                # attach descendant_count to each root comment and sort roots
                root_comments = list(root_comments_qs)
                for c in root_comments:
                    setattr(c, 'descendant_count', counts.get(c.id, 0))
                comments = sorted(root_comments, key=lambda c: (-getattr(c, 'descendant_count', 0), -c.created_at.timestamp()))
            else:
                comments = root_comments_qs.order_by('-created_at')
        else:
            comments = sort_comments_queryset(root_comments_qs, sort)
        # Prepare context similar to posts.comments_show so inline reply/edit
        # UX works on community pages the same way as on post pages.
        from urllib.parse import urlencode
        ctx = {
            'community': community,
            'view': 'comments',
            'sort': sort,
            'comments': comments,
            'reply_to': request.GET.get('reply_to'),
        }

        # Clean querystring without reply_to/edit_comment_id to build cancel links
        qdict = request.GET.copy()
        qdict.pop('reply_to', None)
        qdict.pop('edit_comment_id', None)
        ctx['clean_query'] = qdict.urlencode()

        # Provide a blank CommentForm for reply forms
        ctx['comment_form'] = CommentForm()

        # If an edit was requested via query param, prepare edit form for that comment
        edit_id = request.GET.get('edit_comment_id')
        if edit_id:
            try:
                edit_comment = Comment.objects.select_related('post').get(id=edit_id)
                if request.user.is_authenticated and request.user == edit_comment.user:
                    from comments.forms import EditCommentForm
                    ctx['edit_form'] = EditCommentForm(instance=edit_comment)
                    ctx['edit_comment_id'] = edit_comment.id
            except Comment.DoesNotExist:
                pass
        else:
            # Session-based pending edit (from comments.edit_comment GET flow)
            if request.user.is_authenticated:
                session_key = f'pending_edit_comment_{request.user.id}'
                pending = request.session.pop(session_key, None)
                if pending:
                    try:
                        edit_comment = Comment.objects.select_related('post').get(id=pending)
                        if request.user == edit_comment.user:
                            from comments.forms import EditCommentForm
                            ctx['edit_form'] = EditCommentForm(instance=edit_comment)
                            ctx['edit_comment_id'] = edit_comment.id
                    except Comment.DoesNotExist:
                        pass

        return render(request, 'communities/show.html', ctx)

    # view == posts (default)
    posts = Post.objects.filter(community=community).select_related(
        'user', 'community'
    ).prefetch_related(
        'upvotes', 'downvotes', 'comments'
    ).annotate(
        upvotes_count=Count('upvotes', distinct=True),
        downvotes_count=Count('downvotes', distinct=True),
        comments_count=Count('comments', distinct=True)
    )
    posts = sort_posts_queryset(posts, sort)

    return render(request, 'communities/show.html', {
        'community': community,
        'view': 'posts',
        'sort': sort,
        'posts': posts,
    })

@login_required
def community_new(request):
    """
    GET /communities/new/
    Muestra el formulario para crear una comunidad
    """
    form = CommunityForm()
    context = {'form': form}
    # Usamos la plantilla que creaste en 'communities/'
    return render(request, 'communities/new.html', context)


@login_required
@require_POST
def community_create(request):

    form = CommunityForm(request.POST, request.FILES)

    if form.is_valid():

        community = form.save(commit=False)

        try:
            community.owner = request.user
            community.save()

            community.subscribers.add(request.user)
            messages.success(request, f"Comunidad 'c/{community.slug}' creada exitosamente")
            return redirect('community_show', slug=community.slug)

        except Exception as e:
            print("="*80)
            print("¡ERROR DE SUBIDA DE GOOGLE CLOUD CAPTURADO!")
            print(f"El error real es: {e}")
            print("="*80)
            raise e

    else:

        context = {'form': form}
        return render(request, 'communities/new.html', context, status=422)


@login_required
@require_POST
def community_subscribe(request, slug):
    community = get_object_or_404(Community, slug=slug)
    community.subscribers.add(request.user)
    messages.success(request, f"Te has suscrito a c/{community.name}")
    return redirect('community_list') # Vuelve a la lista


@login_required
@require_POST
def community_unsubscribe(request, slug):
    community = get_object_or_404(Community, slug=slug)
    community.subscribers.remove(request.user)
    messages.success(request, f"Has dejado de seguir a c/{community.name}")
    return redirect('community_list') # Vuelve a la lista

