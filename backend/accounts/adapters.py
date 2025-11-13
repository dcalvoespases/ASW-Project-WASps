# backend/accounts/adapters.py

from allauth.socialaccount.adapter import DefaultSocialAccountAdapter
from .models import CustomUser
import logging

logger = logging.getLogger(__name__)


class CustomSocialAccountAdapter(DefaultSocialAccountAdapter):
    
    def is_open_for_signup(self, request, sociallogin):
        """
        Determina si se permite crear nuevas cuentas.
        
        Returns:
            bool: True para permitir signup solo con Google OAuth
        """
        # Solo permitir registro vía Google OAuth
        return sociallogin.account.provider == 'google'
    
    def pre_social_login(self, request, sociallogin):
        """
        Se ejecuta antes de que un usuario se autentique con OAuth.
        
        Responsabilidades:
        - Vincular cuenta social a cuenta existente si el email coincide
        - Actualizar solo google_id en cada login
        
        """
        # Si el usuario ya está autenticado, no hacer nada
        if request.user.is_authenticated:
            return
        
        # Obtener email de los datos de Google
        email = sociallogin.account.extra_data.get('email')
        
        if not email:
            logger.warning("[OAuth] No email found in Google data")
            return
        
        # Buscar si ya existe un usuario con ese email
        try:
            user = CustomUser.objects.get(email=email)
            
            # Vincular la cuenta social al usuario existente
            sociallogin.connect(request, user)
            
            # Actualizar solo google_id
            google_id = sociallogin.account.extra_data.get('sub') or sociallogin.account.extra_data.get('id')
            
            if google_id and user.google_id != google_id:
                user.google_id = google_id
                user.save(update_fields=['google_id'])
        
        except CustomUser.DoesNotExist:
            # No existe usuario con ese email, se creará uno nuevo automáticamente
            pass
        except Exception as e:
            logger.error(f"[OAuth] Error in pre_social_login: {str(e)}", exc_info=True)
    
    def populate_user(self, request, sociallogin, data):
        """
        Pobla los datos del usuario desde la información de Google.
        
        IMPORTANTE: El avatar solo se guarda la primera vez. Después el usuario
        puede cambiarlo y NO se sobrescribirá en logins posteriores.
        
        Args:
            request: HttpRequest actual
            sociallogin: Objeto SocialLogin con datos de Google
            data: Diccionario con datos extraídos de Google
        
        Returns:
            CustomUser: Usuario con datos poblados (aún no guardado)
        """
        try:
            # Llamar al método padre para poblar campos básicos
            user = super().populate_user(request, sociallogin, data)
            
            # Añadir datos específicos de Google
            extra_data = sociallogin.account.extra_data
            
            # Solo guardamos email y generamos username
            user.email = data.get('email', '').lower()
            
            # Generar username único desde email
            base_username = user.email.split('@')[0]
            # Generar username único usando el manager del modelo
            user.username = CustomUser.objects._generate_unique_username(base_username)
            
            # Google ID (requerido para vincular la cuenta) y avatar INICIAL
            user.google_id = extra_data.get('sub') or extra_data.get('id')
            user.avatar_url = extra_data.get('picture', '')  # Solo la primera vez
            
            logger.info(f"[OAuth] New user created: {user.email} (@{user.username})")
            
            # El campo 'name' se deja vacío, el usuario lo configurará después
            
            return user
        except Exception as e:
            logger.error(f"[OAuth] Error in populate_user: {str(e)}", exc_info=True)
            raise
    
    def save_user(self, request, sociallogin, form=None):
        """
        Guarda el usuario después de autenticación OAuth.
        
        Args:
            request: HttpRequest actual
            sociallogin: Objeto SocialLogin con datos de Google
            form: Formulario si existe
        
        Returns:
            CustomUser: Usuario guardado
        """
        try:
            user = super().save_user(request, sociallogin, form)
            
            # Sincronizar solo google_id desde Google
            extra_data = sociallogin.account.extra_data
            
            google_id = extra_data.get('sub') or extra_data.get('id')
            
            # Actualizar google_id solo si ha cambiado
            if google_id and user.google_id != google_id:
                user.google_id = google_id
                user.save(update_fields=['google_id'])
            
            logger.info(f"[OAuth] Login successful: {user.email}")
            
            return user
        except Exception as e:
            logger.error(f"[OAuth] Error in save_user: {str(e)}", exc_info=True)
            raise
    
    def is_auto_signup_allowed(self, request, sociallogin):
        """
        Determina si se permite auto-registro desde OAuth.
        
        Returns:
            bool: True para permitir registro automático SOLO con Google
        """
        # Solo permitir auto-signup con Google OAuth
        return sociallogin.account.provider == 'google'

