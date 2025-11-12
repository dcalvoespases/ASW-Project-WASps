from django.urls import path
from . import views

"""
URLConf del app Comments

Convenciones MVC:
- Rutas HTML (web) siguiendo patrón RESTful
- Rutas de votos
- Rutas API (JSON)

Nota: Mantenemos los mismos nombres de ruta (name=...) que existían en el urls.py principal
para no romper enlaces o redirecciones existentes (por ejemplo, 'posts_index').
"""

urlpatterns = [
    # Rutas existentes (comentar, votar, guardar, eliminar)
    path('posts/<int:post_id>/comments/add/', views.add_comment, name='add_comment'),
    path('comments/<int:comment_id>/vote/', views.vote_comment, name='vote_comment'),
    path('comments/<int:comment_id>/save/', views.toggle_save_comment, name='save_comment'),
    path('comments/<int:comment_id>/delete/', views.delete_comment, name='delete_comment'),
    
    # Tasca #152: Redirigir a post raíz
    path('comments/<int:comment_id>/post/', views.comment_goto_post, name='comment_goto_post'),
    
    # Tascas #130, #135, #151: Endpoint JSON con detalles completos
    path('comments/<int:comment_id>/json', views.comment_detail_api, name='comment_detail_api'),

    path('comments/<int:comment_id>/edit/', views.edit_comment, name='edit_comment'),
]
