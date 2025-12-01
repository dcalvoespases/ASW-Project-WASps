# comments/urls.py
from django.urls import path
from . import views

urlpatterns = [
    # HTML views (MVC tradicional)
    path('posts/<int:post_id>/comments/add/', views.add_comment, name='add_comment'),
    path('comments/<int:comment_id>/vote/', views.vote_comment, name='vote_comment'),
    path('comments/<int:comment_id>/save/', views.toggle_save_comment, name='save_comment'),
    path('comments/<int:comment_id>/delete/', views.delete_comment, name='delete_comment'),
    path('comments/<int:comment_id>/post/', views.comment_goto_post, name='comment_goto_post'),
    path('comments/<int:comment_id>/json', views.comment_detail_api, name='comment_detail_api'),
    path('comments/<int:comment_id>/edit/', views.edit_comment, name='edit_comment'),
]
