from django.utils import translation
from rest_framework.views import exception_handler
from rest_framework import status

def custom_exception_handler(exc, context):
    # Usar inglés para la API
    with translation.override('en-us'):
        response = exception_handler(exc, context)

    # Personalizar mensajes de error
    if response is not None:
        status_code = response.status_code
        
        # Mapear códigos de estado a mensajes personalizados
        error_messages = {
            status.HTTP_400_BAD_REQUEST: "Bad Request - Invalid data",
            status.HTTP_401_UNAUTHORIZED: "Unauthorized - Authentication required",
            status.HTTP_403_FORBIDDEN: "Forbidden - You are not the owner of this post",
            status.HTTP_404_NOT_FOUND: "Not Found",
            status.HTTP_405_METHOD_NOT_ALLOWED: "Method Not Allowed",
            status.HTTP_500_INTERNAL_SERVER_ERROR: "Internal Server Error",
        }
        
        # Usar el mensaje personalizado si existe, sino usar el detalle original
        if status_code in error_messages:
            if status_code == status.HTTP_400_BAD_REQUEST:
                response.data = {
                    'message': error_messages[status_code],
                    'errors': response.data
                }
            else:
                response.data = {'message': error_messages[status_code]}
        elif 'detail' in response.data:
            response.data['message'] = response.data['detail']
            del response.data['detail']
        
    return response
