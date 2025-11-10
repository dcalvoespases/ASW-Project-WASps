# posts/views.py
from multiprocessing.sharedctypes import Value
from django.shortcuts import render, redirect, get_object_or_404
from django.contrib.auth.decorators import login_required
from django.views.decorators.http import require_http_methods, require_POST
from django.contrib import messages
from .models import Post, Community, Comment
#from django.contrib.auth.models import User
import json
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods
from django.db.models import Count, F
from django.db.models.functions import Coalesce
from django.contrib import messages
from .forms import PostForm, CommunityForm, CommentForm
from django.contrib.auth import get_user_model
from django.db.models import Count, F, IntegerField, Value as V

CustomUser = get_user_model()


# ===== CONTROLLER: PostCtrl =====

def index(request):
    """
    CONTROLLER ACTION: index
    GET /posts/ o GET /
    Muestra todos los posts con los filtros de ámbito y orden
    """

    # Renderizar la vista con los datos
    scope = request.GET.get('scope', 'local')
    sort = request.GET.get('sort', 'nuevo')
    view = request.GET.get('view', 'posts')
    
    if view == 'comments':
        # Comentarios raíz (evita duplicar hijos en listados globales)
        comments = Comment.objects.select_related('user').all()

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
            comments = comments.order_by('-created_at')  # No aplica aquí
        else:
            comments = comments.order_by('-created_at')

        return render(request, 'posts/index.html', {
            'view': 'comments',
            'comments': comments,
            'scope': scope,
            'sort': sort,
        })

    qs = Post.objects.select_related('user').all()
    qs = qs.prefetch_related('comments')

    if scope == 'local' and request.user.is_authenticated:
        qs = qs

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

    context = {
        'view': 'posts',
        'posts': qs,
        'scope': scope,
        'sort': sort,
    }
    return render(request, 'posts/index.html', context)


def show(request, post_id):
    """
    CONTROLLER ACTION: show
    GET /posts/<id>/
    Muestra un post específico
    """
    post = get_object_or_404(Post, id=post_id)
    comments = post.comments.filter(parent__isnull=True).select_related('user').prefetch_related('replies').order_by('-created_at')

    comment_form = CommentForm()

    context = {
        'post': post,
        'comments': comments,
        'comment_form': comment_form,
    }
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
    form = PostForm(request.POST)
    
    if form.is_valid():
        # Usuario autenticado (Google OAuth)
        user = request.user

        try:
            # Crear post usando el método del modelo
            post = Post.create_post(
                title=form.cleaned_data['title'],
                user=user,
                community=form.cleaned_data['community'],
                url=form.cleaned_data.get('url'),
                body=form.cleaned_data.get('body')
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


def community_list(request):
    """
    GET /communities/
    Muestra la página de "Lista de Comunidades" con filtros
    """
    scope = request.GET.get('scope', 'local')
    sort = request.GET.get('sort', 'miembros') # Ordenar por más miembros por defecto

    # Anotamos (calculamos) el número de suscriptores y posts
    qs = Community.objects.annotate(
        subscriber_count=Count('subscribers', distinct=True),
        post_count=Count('posts', distinct=True)
    )

    # 1. Filtrar por ÁMBITO (scope)
    if scope == 'suscritos' and request.user.is_authenticated:
        qs = qs.filter(subscribers=request.user)
    else:
        # Si no está logueado o es 'local', mostramos todo
        scope = 'local'

    # 2. Filtrar por ORDEN (sort)
    if sort == 'nuevo':
        qs = qs.order_by('-created_at')
    elif sort == 'alfabetico':
        qs = qs.order_by('name')
    elif sort == 'publicaciones':
        qs = qs.order_by('-post_count', 'name')
    else:
        # 'miembros' es el orden por defecto
        sort = 'miembros'
        qs = qs.order_by('-subscriber_count', 'name')

    context = {
        'communities': qs,
        'scope': scope,
        'sort': sort,
        'page_title': 'Explorar Comunidades' # Título para la plantilla
    }
    return render(request, 'communities/list.html', context)


def community_show(request, slug):
    """
    GET /c/<slug>/
    Muestra la página de "Ver una Comunidad" y sus posts
    """
    community = get_object_or_404(Community, slug=slug)
    posts = Post.objects.filter(community=community).order_by('-created_at')

    context = {
        'community': community,
        'posts': posts,
        'page_title': f'c/{community.name}' # Título dinámico
    }
    return render(request, 'posts/index.html', context)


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


# posts/views.py

@login_required
@require_POST
def community_create(request):

    # --- DEBUG DE LA PETICIÓN (NIVEL 1) ---
    print("="*50)
    print("Petición POST recibida en community_create")
    print(f"Datos de request.POST: {request.POST}")
    print(f"Datos de request.FILES: {request.FILES}") # <-- ¡LA LÍNEA MÁS IMPORTANTE!
    print("="*50)

    form = CommunityForm(request.POST, request.FILES)

    if form.is_valid():
        print("--- DEBUG: Formulario válido. ---")

        community = form.save(commit=False)

        # --- DEBUG DEL MODELO (NIVEL 2) ---
        print(f"--- DEBUG: Avatar en el modelo (antes de .save()): {community.avatar_url}")
        print(f"--- DEBUG: Banner en el modelo (antes de .save()): {community.banner_url}")

        try:
            community.owner = request.user
            community.save()
            print("--- DEBUG: community.save() tuvo éxito! ---")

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
        # --- DEBUG DE FORMULARIO INVÁLIDO ---
        print("--- DEBUG: El formulario NO es válido. ---")
        print(f"--- Errores del formulario: {form.errors.as_json()} ---")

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
    """
    CONTROLLER ACTION: update
    PUT /posts/<id>/
    Actualiza un post existente
    Implementa patrón POST-REDIRECT-GET (PRG)
    """
    post = get_object_or_404(Post, id=post_id)
    form = PostForm(request.POST, instance=post)

    if form.is_valid():
        try:
            # Actualizar usando método del modelo
            post.update_post(
                title=form.cleaned_data['title'],
                community=form.cleaned_data['community'],
                url=form.cleaned_data.get('url'),
                body=form.cleaned_data.get('body')
            )

            messages.success(request, "Post actualizado exitosamente")

            # PRG Pattern: Redirigir después de PUT exitoso
            return redirect('posts_index')

        except Exception as e:
            messages.error(request, f"Error al actualizar: {str(e)}")
            return redirect('posts_edit', post_id=post.id)

    else:
        context = {
            'form': form,
            'post': post
        }
        return render(request, 'posts/edit.html', context)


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
    return redirect(request.META.get('HTTP_REFERER', 'posts_index'))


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
    return redirect(request.META.get('HTTP_REFERER', 'posts_index'))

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

    return redirect(request.META.get('HTTP_REFERER', 'posts_index'))

def posts_index(request):
    scope = request.GET.get('scope', 'local')
    sort = request.GET.get('sort', 'nuevo')

    posts = Post.objects.filter(scope=scope).order_by(get_sort_field(sort))

    # Mostrar mensaje de éxito
    messages.success(request, f'Posts ordenados por: {sort}')

    return render(request, 'posts/index.html', {
        'posts': posts,
        'scope': scope,
        'sort': sort
    })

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


@login_required
def author_profile(request, username): 
    """
    GET /users/<username>/
    Muestra la página de perfil de un autor y sus posts.
    """
    #lo que hacemos es buscar al user que coincica su nombre con el de la URL en caso de no hacer match lanza el 404
    author = get_object_or_404(CustomUser, username=username)

    #de todos los posts, filtramos aquellos que pertenecen a ese user: 
    posts = Post.objects.filter(user=author).order_by('-created_at')

    #por defecto estará seleccionado el tab de Publicaciones 
    tab = request.GET.get('tab', 'publicaciones')

    saved_posts = Post.objects.none()
    
    #analizamos el caso del user que clica a su propio user:
    if request.user.is_authenticated and request.user == author and tab == 'guardados': 
        saved_posts = Post.objects.filter(saved_by=author).select_related('user', 'community').order_by('-created_at')

    context = {
        'author': author,  # <--- Aquí ya estás pasando el objeto 'author' COMPLETO
        'posts': posts,
        'saved_posts': saved_posts,
        'page_title': f'Perfil de {author.username}',
        'tab': tab
    }

    #ahora renderizamos a la plantilla hmtl que visualiza el contenido que precisamos
    return render(request, 'posts/author_profile.html', context)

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
    
    return redirect('posts_show', post_id=post.id)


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