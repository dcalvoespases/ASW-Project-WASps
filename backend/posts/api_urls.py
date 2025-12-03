from django.urls import path
from . import api_views
from comments import api_views as comment_views

urlpatterns = [
    path('', api_views.PostListCreateView.as_view(), name='api_post_list_create'),
    path('<int:pk>/', api_views.PostDetailView.as_view(), name='api_post_detail'),
    path('<int:pk>/save/', api_views.PostSaveView.as_view(), name='api_post_save'),
    path('<int:pk>/upvote/', api_views.PostUpvoteView.as_view(), name='api_post_upvote'),
    path('<int:pk>/downvote/', api_views.PostDownvoteView.as_view(), name='api_post_downvote'),
    
    # Comments for a post
    path('<int:post_id>/comments/', comment_views.CommentListCreateView.as_view(), name='api_post_comments'),
    # Nested comment detail for a post: PUT/GET/DELETE on a comment under a post
    path('<int:post_id>/comments/<int:pk>/', comment_views.CommentDetailView.as_view(), name='api_post_comment_detail'),
]
