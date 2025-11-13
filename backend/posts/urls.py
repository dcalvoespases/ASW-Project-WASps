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
    path('posts/<int:post_id>/comments/', views.comments_show, name='posts_comments_show'),
    path('posts/new/', views.new, name='posts_new'),                    # GET  /posts/new/   → NEW
    path('posts/create/', views.create, name='posts_create'),           # POST /posts/create/ → CREATE
    path('posts/<int:post_id>/edit/', views.edit, name='posts_edit'),   # GET  /posts/:id/edit/ → EDIT
    path('posts/<int:post_id>/update/', views.update, name='posts_update'),  # PUT  /posts/:id/update/ → UPDATE
    path('posts/<int:post_id>/destroy/', views.destroy, name='posts_destroy'), # DELETE /posts/:id/destroy/ → DESTROY
    path('posts/<int:post_id>/save/', views.toggle_save, name='posts_save'),  # POST /posts/:id/save/ → TOGGLE SAVE

    # ===== RUTAS DE VOTOS =====
    path('posts/<int:post_id>/upvote/', views.upvote, name='posts_upvote'),
    path('posts/<int:post_id>/downvote/', views.downvote, name='posts_downvote'),

    path('search/', views.search, name='search'),




    # Nota: Endpoints de API JSON eliminados temporalmente
]
