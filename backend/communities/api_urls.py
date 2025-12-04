from django.urls import path
from . import api_views

urlpatterns = [
    path('', api_views.community_list_create, name='api_community_list'),

    path('c/<str:slug>/', api_views.community_detail, name='api_community_detail'),

    path('c/<str:slug>/subscribe/', api_views.community_subscribe, name='api_community_subscribe'),
]