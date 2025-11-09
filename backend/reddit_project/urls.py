from django.contrib import admin
from django.urls import include, path

urlpatterns = [
    path('admin/', admin.site.urls),

    # ===== RUTAS DE AUTENTICACIÓN =====
    path('accounts/', include('accounts.urls')),
    path('accounts/', include('allauth.urls')),

    # ===== RUTAS DE TU APP PRINCIPAL =====
    path('', include('posts.urls')),
]