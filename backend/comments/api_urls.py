from django.urls import path
from . import api_views

urlpatterns = [
    path('<int:pk>/', api_views.CommentDetailView.as_view(), name='api_comment_detail'),
]
