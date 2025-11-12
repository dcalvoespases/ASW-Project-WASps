from django.contrib import admin
from django.urls import include, path
from django.conf import settings
from django.conf.urls.static import static

urlpatterns = [
    path('admin/', admin.site.urls),

    # ===== RUTAS DE AUTENTICACIÓN =====
    path('accounts/', include(('accounts.urls', 'accounts'))),
    path('accounts/', include('allauth.urls')),

    # ===== RUTAS DE TU APP PRINCIPAL =====
    path('', include('posts.urls')),

    # ===== RUTAS DE COMENTARIOS =====
    path('', include('comments.urls')),

     # ===== RUTAS DE COMUNIDADES =====
    path('', include('communities.urls')),

]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)