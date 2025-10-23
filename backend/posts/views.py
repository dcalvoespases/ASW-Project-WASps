from django.shortcuts import render, redirect
from .models import Post
from django.contrib.auth.models import User
from django.http import JsonResponse
from .forms import PostForm

# Create your views here.
def home(request):
    posts = Post.objects.all().order_by('-created_at') # Ordered by latest posts
    context = {
        'posts': posts
    }
    return render(request, 'posts/home.html', context)


def get_all_posts(request):
    if request.method == 'GET':
        posts = Post.objects.all().order_by('-created_at')
        posts_data = []

        for post in posts:
            posts_data.append({
                'id': post.id,
                'user': post.user.username,
                'url': post.url,
                'title': post.title,
                'body': post.body,
                'created_at': post.created_at.isoformat(),
            })
        
        return JsonResponse({'posts': posts_data})
    
    else:
        return JsonResponse({'error': 'Metodo no permitido'}, status=405)



def create_post(request):
    hardcoded_user = User.objects.first()
    if not hardcoded_user:
        print("ERROR: No se ha encontrado ningún usuario en la base de datos.")
        return redirect('home')

    if request.method == 'POST':
        form = PostForm(request.POST)

        if form.is_valid():
            post = form.save(commit=False)
            post.user = hardcoded_user  # mod a post.user, porque en el modelo hemos definido user
            post.save()

            return redirect('home')  # Redirige a home después de crear el post
        else:
            return render(request, 'posts/create_post.html', {'form': form})

    else:
        form = PostForm()
        return render(request, 'posts/create_post.html', {'form': form})
