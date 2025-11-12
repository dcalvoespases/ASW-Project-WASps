from django.urls import path
from . import views


urlpatterns = [
    path('communities/', views.community_list, name='community_list'),

    path('c/<str:slug>/', views.community_show, name='community_show'),

    path('communities/new/', views.community_new, name='community_new'),
    path('communities/create/', views.community_create, name='community_create'),

    path('c/<str:slug>/subscribe/', views.community_subscribe, name='community_subscribe'),
    path('c/<str:slug>/unsubscribe/', views.community_unsubscribe, name='community_unsubscribe'),

]