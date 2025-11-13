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
        comments = Comment.objects.filter(
            post__community=community,
            parent__isnull=True
        ).select_related('user', 'post')

        comments = sort_comments_queryset(comments, sort)

        return render(request, 'communities/show.html', {
            'community': community,
            'view': 'comments',
            'sort': sort,
            'comments': comments,
        })

    # view == posts (default)
    posts = Post.objects.filter(community=community).select_related('user')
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

