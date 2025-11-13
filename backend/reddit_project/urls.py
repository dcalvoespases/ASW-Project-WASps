from django.contrib import admin
from django.urls import include, path
from django.conf import settings
from django.conf.urls.static import static
from django.views.generic.base import RedirectView
from django.contrib.staticfiles.storage import staticfiles_storage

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

    # ===== FAVICON (avoid 404 on /favicon.ico) =====
    path(
        'favicon.ico',
        RedirectView.as_view(
            url=staticfiles_storage.url('img/wasps_logo.png'),
            permanent=False,
        ),
    ),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)