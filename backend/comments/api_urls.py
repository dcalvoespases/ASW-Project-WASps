from django.urls import path
from . import api_views

urlpatterns = [
    path('', api_views.AllCommentsListView.as_view(), name='api_comments'),
    path('', api_views.AllCommentsListView.as_view(), name='api_comments_list'),
    
    path('<int:pk>/', api_views.CommentDetailView.as_view(), name='api_comment_detail'),
    
    path('<int:pk>/upvote/', api_views.CommentUpvoteView.as_view(), name='api_comment_upvote'),
    path('<int:pk>/downvote/', api_views.CommentDownvoteView.as_view(), name='api_comment_downvote'),
    
    path('<int:pk>/save/', api_views.CommentSaveView.as_view(), name='api_comment_save'),
]
