from django.urls import path
from . import views

"""
URLConf del app Posts

Convenciones MVC:
- Rutas HTML (web) siguiendo patrón RESTful
- Rutas de votos
- Rutas API (JSON)

Nota: Mantenemos los mismos nombres de ruta (name=...) que existían en el urls.py principal
para no romper enlaces o redirecciones existentes (por ejemplo, 'posts_index').
"""

urlpatterns = [
    # ===== RUTAS WEB (HTML) - Patrón RESTful MVC =====
    path('', views.index, name='posts_index'),                          # GET  /             → INDEX
    path('posts/', views.index, name='posts_index_alt'),                # GET  /posts/       → INDEX
    path('posts/<int:post_id>/', views.show, name='posts_show'),        # GET  /posts/:id/   → SHOW
    path('posts/new/', views.new, name='posts_new'),                    # GET  /posts/new/   → NEW
    path('posts/create/', views.create, name='posts_create'),           # POST /posts/create/ → CREATE
    path('posts/<int:post_id>/edit/', views.edit, name='posts_edit'),   # GET  /posts/:id/edit/ → EDIT
    path('posts/<int:post_id>/update/', views.update, name='posts_update'),  # PUT  /posts/:id/update/ → UPDATE
    path('posts/<int:post_id>/destroy/', views.destroy, name='posts_destroy'), # DELETE /posts/:id/destroy/ → DESTROY
    path('posts/<int:post_id>/save/', views.toggle_save, name='posts_save'),  # POST /posts/:id/save/ → TOGGLE SAVE

    # ===== RUTAS DE VOTOS =====
    path('posts/<int:post_id>/upvote/', views.upvote, name='posts_upvote'),
    path('posts/<int:post_id>/downvote/', views.downvote, name='posts_downvote'),


    # ===== RUTAS DE COMUNIDADES (Movidas y completadas) =====

    path('communities/', views.community_list, name='community_list'),

    path('c/<str:slug>/', views.community_show, name='community_show'),

    path('communities/new/', views.community_new, name='community_new'),
    path('communities/create/', views.community_create, name='community_create'),

    path('c/<str:slug>/subscribe/', views.community_subscribe, name='community_subscribe'),
    path('c/<str:slug>/unsubscribe/', views.community_unsubscribe, name='community_unsubscribe'),

    # ==== RUTA PARA VIASUALIZAR LA INFO DE UN PERFIL (AUTHOR O PROPIO)
    path('users/<str:username>/', views.author_profile, name='author_profile'),

    # ===== RUTAS DE COMENTARIOS =====
    path('posts/<int:post_id>/comments/add/', views.add_comment, name='add_comment'),
    path('comments/<int:comment_id>/vote/', views.vote_comment, name='vote_comment'),
    path('comments/<int:comment_id>/save/', views.toggle_save_comment, name='save_comment'),
    path('comments/<int:comment_id>/delete/', views.delete_comment, name='delete_comment'),


    # Nota: Endpoints de API JSON eliminados temporalmente
]
