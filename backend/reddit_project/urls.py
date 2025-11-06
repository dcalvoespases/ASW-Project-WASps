from django.contrib import admin
from django.urls import path, include
from posts import views

urlpatterns = [
    path('admin/', admin.site.urls),
    # ===== RUTAS WEB (HTML) - Patrón RESTful MVC =====
    path('', views.index, name='posts_index'),                          # GET  /             → INDEX
    path('posts/', views.index, name='posts_index_alt'),                # GET  /posts/       → INDEX
    path('posts/<int:post_id>/', views.show, name='posts_show'),        # GET  /posts/:id/   → SHOW
    path('posts/new/', views.new, name='posts_new'),                    # GET  /posts/new/   → NEW
    path('posts/create/', views.create, name='posts_create'),           # POST /posts/create/ → CREATE
    path('posts/<int:post_id>/edit/', views.edit, name='posts_edit'),   # GET  /posts/:id/edit/ → EDIT
    path('posts/<int:post_id>/update/', views.update, name='posts_update'),  # PUT  /posts/:id/update/ → UPDATE
    path('posts/<int:post_id>/destroy/', views.destroy, name='posts_destroy'), # DELETE /posts/:id/destroy/ → DESTROY
    
    # ===== RUTAS DE VOTOS =====
    path('posts/<int:post_id>/upvote/', views.upvote, name='posts_upvote'),
    path('posts/<int:post_id>/downvote/', views.downvote, name='posts_downvote'),
    path('posts/<int:post_id>/save/', views.toggle_save, name='posts_save'),

    # ===== RUTAS DE AUTENTICACIÓN =====
    path('accounts/', include('django.contrib.auth.urls')),

    # ===== RUTAS API (JSON) =====
    path('api/posts/', views.api_index, name='api_posts_index'),
    path('api/posts/<int:post_id>/', views.api_show, name='api_posts_show'),
    path('api/posts/create/', views.api_create, name='api_posts_create'),
    path('api/posts/<int:post_id>/', views.api_post_detail, name='api_post_detail'),
    
    #==== RUTAS DE AUTENTICACIÓN =====
    path('accounts/', include('allauth.urls')), # login de Google en: /accounts/google/login/
]