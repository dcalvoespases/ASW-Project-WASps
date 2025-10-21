from django.shortcuts import render
from .models import Post
from django.http import JsonResponse
from django.core.paginator import Paginator

# Create your views here.
def home(request):
    return render(request, 'posts/home.html')


def get_all_posts(request):
    if request.method == 'GET':
        all_posts = Post.objects.all().order_by('-created_at')
        
        page_number = request.GET.get('page', None)
        
        if page_number is None:
            posts_data = []
            for post in all_posts:
                posts_data.append({
                    'id': post.id,
                    'user': post.user.username,
                    'url': post.url,
                    'title': post.title,
                    'body': post.body,
                    'created_at': post.created_at.isoformat(),
                })
            
            return JsonResponse({
                'posts': posts_data,
                'total_posts': all_posts.count()
            })
        
        page_size = 20
        paginator = Paginator(all_posts, page_size)
        
        try:
            page_obj = paginator.get_page(page_number)
        except:
            return JsonResponse({'error': 'Página inválida'}, status=400)
        
        posts_data = []
        for post in page_obj:
            posts_data.append({
                'id': post.id,
                'user': post.user.username,
                'url': post.url,
                'title': post.title,
                'body': post.body,
                'created_at': post.created_at.isoformat(),
            })
        
        return JsonResponse({
            'posts': posts_data,
            'pagination': {
                'current_page': page_obj.number,
                'total_pages': paginator.num_pages,
                'total_posts': paginator.count,
                'has_next': page_obj.has_next(),
                'has_previous': page_obj.has_previous(),
                'next_page': page_obj.next_page_number() if page_obj.has_next() else None,
                'previous_page': page_obj.previous_page_number() if page_obj.has_previous() else None,
            }
        })
    
    else:
        return JsonResponse({'error': 'Metodo no permitido'}, status=405)