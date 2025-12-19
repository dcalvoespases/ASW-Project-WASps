from django.urls import path
from . import api_views

urlpatterns = [
    path('', api_views.CommunityListCreateView.as_view(), name='api_community_list'),

    path('<str:slug>/', api_views.CommunityDetailView.as_view(), name='api_community_detail'),

    path('<str:slug>/posts/', api_views.CommunityPostListView.as_view(), name='api_community_posts'),
    
    path('<str:slug>/comments/', api_views.CommunityCommentListView.as_view(), name='api_community_comments'),

    path('<str:slug>/subscribe/', api_views.CommunitySubscribeView.as_view(), name='api_community_subscribe'),
]