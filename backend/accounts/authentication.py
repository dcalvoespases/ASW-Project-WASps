from rest_framework.authentication import BaseAuthentication
from rest_framework.exceptions import AuthenticationFailed
from drf_spectacular.extensions import OpenApiAuthenticationExtension
from .models import CustomUser

class APIKeyAuthentication(BaseAuthentication):
    """
    Autenticación mediante API Key.
    Espera un header 'Authorization: Api-Key <key>'
    o un parámetro query '?api_key=<key>'
    """
    def authenticate(self, request):
        api_key = request.headers.get('Authorization')
        
        if not api_key:
            api_key = request.query_params.get('api_key')
        
        if not api_key:
            return None

        # Si viene en header como "Api-Key <key>", limpiarlo
        if api_key.startswith('Api-Key '):
            api_key = api_key.split(' ')[1]

        try:
            user = CustomUser.objects.get(api_key=api_key)
        except CustomUser.DoesNotExist:
            raise AuthenticationFailed('API Key inválida')

        return (user, None)

class APIKeyAuthenticationScheme(OpenApiAuthenticationExtension):
    target_class = 'accounts.authentication.APIKeyAuthentication'
    name = 'ApiKeyAuth'

    def get_security_definition(self, auto_schema):
        return {
            'type': 'apiKey',
            'in': 'header',
            'name': 'Authorization',
            'description': 'Token format: Api-Key <your-api-key>'
        }
