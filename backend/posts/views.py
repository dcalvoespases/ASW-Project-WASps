# posts/views.py
from django.shortcuts import render, redirect, get_object_or_404
from django.http import JsonResponse
from django.contrib.auth.decorators import login_required
from django.views.decorators.http import require_http_methods
from django.contrib import messages
from .models import Post
from .forms import PostForm
from django.contrib.auth.models import User
import json
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods


# ===== CONTROLLER: PostCtrl =====

def index(request):
    """
    CONTROLLER ACTION: index
    GET /posts/ o GET /
    Muestra todos los posts
    """
    posts = Post.find_all()
    context = {
        'posts': posts
    }
    return render(request, 'posts/index.html', context)


def show(request, post_id):
    """
    CONTROLLER ACTION: show
    GET /posts/<id>/
    Muestra un post específico
    """
    post = get_object_or_404(Post, id=post_id)
    context = {
        'post': post
    }
    return render(request, 'posts/show.html', context)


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
        #ahora pilla el user que hace la request, ahora podemos gestionar de forma correcta el poder 
        #eliminar posts sólo posteados por ese user. 
        user = request.user
        
        if not user:
            messages.error(request, "ERROR: No hay usuarios en la base de datos")
            return redirect('posts_new')
        
        try:
            post = Post.create_post(
                title=form.cleaned_data['title'],
                user=user,
                url=form.cleaned_data.get('url'),
                body=form.cleaned_data.get('body')
            )
            
            messages.success(request, "Post creado exitosamente")
            return redirect('posts_index')
        
        except Exception as e:
            messages.error(request, f"Error al crear el post: {str(e)}")
            return redirect('posts_new')
    else:
        context = {
            'form': form
        }
        return render(request, 'posts/new.html', context)


@login_required
def edit(request, post_id):
    post = get_object_or_404(Post, id=post_id)
    if request.user != post.user:
        messages.error(request, "No tienes permiso para editar este post")
        return redirect('posts_index')
    form = PostForm(instance=post)
    return render(request, 'posts/edit.html', {'form': form, 'post': post})


@login_required
@require_http_methods(["POST"])
def update(request, post_id):
    post = get_object_or_404(Post, id=post_id)
    if request.user != post.user:
        messages.error(request, "No tienes permiso para editar este post")
        return redirect('posts_index')  # redirige al listado
    form = PostForm(request.POST, instance=post)
    if form.is_valid():
        form.save()
        messages.success(request, "Post actualizado correctamente")
        return redirect('posts_index')
    return render(request, 'posts/edit.html', {'form': form, 'post': post}, status=422)



@login_required
@require_http_methods(["POST", "DELETE"])
def destroy(request, post_id):
    """
    CONTROLLER ACTION: destroy
    DELETE /posts/<id>/
    Elimina un post
    - Requiere autenticación (login_required)
    - Solo el autor del post puede eliminarlo
    - Implementa patrón POST-REDIRECT-GET (PRG)
    """
    post = get_object_or_404(Post, id=post_id)
    
    if request.user !=  post.user: 
        #he comentado esta línea del httResponseForbidden básicamente porque con esto se detiene todo y te saca una página de error cosa que no queremos.
        #return HttpResponseForbidden("No tienes permiso para poder eliminar el post porque no eres el autor!")
        messages.error(request, "No tienes permiso para eliminar el post porque no eres su autor!")
        #redirijimos a la páginas donde estaba el user en ese instante de la ejecución.
        return redirect(request.META.get('HTTP_REFERER', 'post_index'))
    else: 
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
    post = get_object_or_404(Post, id=post_id)
    user = request.user

    if user in post.downvotes.all():
        post.downvotes.remove(user)

    if user in post.upvotes.all(): 
        post.upvotes.remove(user)
        messages.success(request, "Upvote eliminado")
    else: 
        post.upvotes.add(user)
        messages.success(request, "Post upvoted")
    
    return redirect(request.META.get('HTTP_REFERER', 'posts_index')) 


@login_required
@require_http_methods(["POST"])
def downvote(request, post_id): 
    """
    CONTROLLER ACTION: downvote 
    POST /posts/<id>/downvote/
    Añade un downvote a un post
    """
    post = get_object_or_404(Post, id=post_id)
    user = request.user

    if user in post.upvotes.all():
        post.upvotes.remove(user)

    if user in post.downvotes.all(): 
        post.downvotes.remove(user)
        messages.success(request, "Downvote eliminado")
    else: 
        post.downvotes.add(user)
        messages.success(request, "Post downvoted")
    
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


# ===== API REST ENDPOINTS (JSON) =====

@require_http_methods(["GET"])
def api_index(request):
    """
    API ENDPOINT: GET /api/posts/
    Devuelve todos los posts en formato JSON
    """
    posts = Post.find_all()
    posts_data = [post.to_dict() for post in posts]
    
    return JsonResponse({'posts': posts_data}, safe=False)


@require_http_methods(["GET"])
def api_show(request, post_id):
    """
    API ENDPOINT: GET /api/posts/<id>/
    Devuelve un post específico en formato JSON
    """
    post = Post.find_by_id(post_id)
    
    if not post:
        return JsonResponse({'error': 'Post no encontrado'}, status=404)
    
    return JsonResponse(post.to_dict())


@require_http_methods(["POST"])
def api_create(request):
    """
    API ENDPOINT: POST /api/posts/
    Crea un nuevo post desde JSON
    """
    try:
        data = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({'error': 'JSON inválido'}, status=400)
    
    title = data.get('title')
    if not title:
        return JsonResponse({'error': 'El título es requerido'}, status=400)
    
    user = User.objects.first()
    if not user:
        return JsonResponse({'error': 'No hay usuarios en el sistema'}, status=500)
    
    try:
        post = Post.create_post(
            title=title,
            user=user,
            url=data.get('url'),
            body=data.get('body')
        )
        
        return JsonResponse(post.to_dict(), status=201)
    
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=400)


@require_http_methods(["GET", "PUT"])
def api_post_detail(request, post_id):
    """
    API ENDPOINT: GET/PUT /api/posts/<id>/
    GET: Devuelve un post específico en JSON
    PUT: Actualiza un post con datos JSON
    """
    post = get_object_or_404(Post, id=post_id)

    if request.method == "GET":
        return JsonResponse({
            "id": post.id,
            "user": post.user.username if post.user_id else None,
            "title": post.title,
            "url": post.url,
            "body": post.body,
        }, status=200)

    # PUT: Actualizar post (requiere auth y autoría)
    if not request.user.is_authenticated:
        return JsonResponse({"error": "Auth requerida"}, status=401)

    if request.user != post.user:
        return JsonResponse({"error": "No autorizado"}, status=403)

    # (Opcional) comprobar Content-Type
    if request.META.get("CONTENT_TYPE", "").split(";")[0].strip().lower() != "application/json":
        return JsonResponse({"error": "Content-Type debe ser application/json"}, status=415)

    try:
        data = json.loads(request.body.decode("utf-8"))
    except json.JSONDecodeError:
        return JsonResponse({"error": "JSON inválido"}, status=400)

    form = PostForm(data, instance=post)
    if form.is_valid():
        try:
            # Validaciones adicionales (si no están en PostForm)
            title = form.cleaned_data.get('title', '').strip()
            if not title:
                return JsonResponse({"error": "El título no puede estar vacío"}, status=400)
            if len(title) > 300:
                return JsonResponse({"error": "El título no puede exceder 300 caracteres"}, status=400)
            url = form.cleaned_data.get('url')
            if url and len(url) > 2048:
                return JsonResponse({"error": "La URL no puede exceder 2048 caracteres"}, status=400)

            post = form.save()
            return JsonResponse({
                "id": post.id,
                "user": post.user.username if post.user_id else None,
                "title": post.title,
                "url": post.url,
                "body": post.body,
            }, status=200)
        except Exception as e:
            return JsonResponse({"error": str(e)}, status=500)

    # Errores de validación del formulario (estructura campo -> lista de errores)
    return JsonResponse({"errors": form.errors}, status=422)
