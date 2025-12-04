from django.urls import path
from . import api_views

urlpatterns = [
    path('', api_views.CommunityListCreateView.as_view(), name='api_community_list'),

    path('c/<str:slug>/', api_views.CommunityDetailView.as_view(), name='api_community_detail'),

    path('c/<str:slug>/posts/', api_views.CommunityPostListView.as_view(), name='api_community_posts'),
    
    path('c/<str:slug>/comments/', api_views.CommunityCommentListView.as_view(), name='api_community_comments'),

    path('c/<str:slug>/subscribe/', api_views.CommunitySubscribeView.as_view(), name='api_community_subscribe'),
]