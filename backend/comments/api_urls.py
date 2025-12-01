# comments/api/urls.py  o  comments/api_urls.py
from django.urls import path
from . import api_views

urlpatterns = [
    # List all comments (GET /api/comments/)
    path('', api_views.AllCommentsListView.as_view(), name='api_comments_list'),
    
    # Comment detail and edit/delete (GET, PUT, PATCH, DELETE)
    path('<int:pk>/', api_views.CommentDetailView.as_view(), name='api_comment_detail'),
    
    # Vote endpoints
    path('<int:pk>/vote/<str:action>/', api_views.CommentVoteView.as_view(), name='api_comment_vote'),
    
    # Save toggle
    path('<int:pk>/save/', api_views.CommentSaveView.as_view(), name='api_comment_save'),
    
    # Reply to comment
    path('<int:pk>/reply/', api_views.CommentReplyCreateView.as_view(), name='api_comment_reply'),
]
