"""
Configuración de Swagger/OpenAPI para WASps API

Este archivo contiene la configuración de drf-spectacular para
generar automáticamente la documentación de la API en formato OpenAPI 3.0.
"""

from drf_spectacular.views import SpectacularSwaggerView, SpectacularRedocView, SpectacularAPIView

# Configuración de la especificación OpenAPI
SPECTACULAR_SETTINGS = {
    'TITLE': 'WASps API',
    'DESCRIPTION': 'API de WASps - Red social descentralizada',
    'VERSION': '1.0.0',
    'SERVE_PERMISSIONS': ['rest_framework.permissions.AllowAny'],
    'SCHEMA_PATH_PREFIX': '/api/v1/',
}

# Vistas para servir la documentación
swagger_view = SpectacularSwaggerView.as_view(url_name='api-schema')
redoc_view = SpectacularRedocView.as_view(url_name='api-schema')
schema_view = SpectacularAPIView.as_view()
