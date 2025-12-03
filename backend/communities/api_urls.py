from django.urls import path
from . import views
from . import api_views  

urlpatterns = [

    # Rutas API REST
    path('api/communities/', api_views.community_list_create, name='api_community_list'),
    path('api/c/<str:slug>/', api_views.community_detail, name='api_community_detail'),
    path('api/c/<str:slug>/subscribe/', api_views.community_subscribe, name='api_community_subscribe'),
]