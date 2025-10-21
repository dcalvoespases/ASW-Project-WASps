from django.shortcuts import render
from .models import Post
from django.http import JsonResponse

# Create your views here.
def home(request):
    posts = Post.objects.all().order_by('-created_at') # Ordered by latest posts
    context = {
        'posts': posts
    }
    return render(request, 'posts/home.html', context)


def get_all_posts(request):
    if request.method == 'GET':
        posts = Post.objects.all()
        posts_data = []

        for post in posts:
            posts_data.append({
                'id': post.id,
                'user': post.user.username,
                'url': post.url,
                'title': post.title,
                'body': post.body,
                'created_at': post.created_at,
            })
        
        return JsonResponse({'posts': posts_data})
    
    else:
        return JsonResponse({'error': 'Metodo no permitido'}, status=405)