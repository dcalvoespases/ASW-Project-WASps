# backend/accounts/adapters.py

from allauth.socialaccount.adapter import DefaultSocialAccountAdapter
from .models import CustomUser
import logging

logger = logging.getLogger(__name__)


class CustomSocialAccountAdapter(DefaultSocialAccountAdapter):
    """
    ADAPTER en MVC: Gestiona la integración con django-allauth
    
    IMPORTANTE: Este proyecto usa EXCLUSIVAMENTE Google OAuth2 para autenticación.
    - NO hay registro manual con email/contraseña
    - NO hay login manual con email/contraseña
    - TODOS los usuarios se crean automáticamente desde Google OAuth
    
    Responsabilidades:
    - Crear usuarios automáticamente desde Google (solo email, username y avatar)
    - Sincronizar google_id y avatar en cada login
    - Vincular cuentas Google a usuarios existentes por email
    - Redirigir al popup close después del login para comunicar resultado
    
    NOTA: NO sincronizamos nombre/apellido de Google. El usuario configura su
    nombre display manualmente en el perfil.
    
    Este adapter se ejecuta en diferentes momentos del flujo OAuth:
    - pre_social_login: Antes de conectar una cuenta social (vincula por email)
    - populate_user: Al crear un usuario nuevo desde Google
    - save_user: Al guardar el usuario después de cada login (sincroniza datos)
    - get_login_redirect_url: Redirige después del login exitoso
    """
    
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
        
        NOTA: En este proyecto SOLO se usa Google OAuth, por lo que todos los
        usuarios nuevos se crearán automáticamente con sus datos de Google.
        
        Responsabilidades:
        - Vincular cuenta social a cuenta existente si el email coincide
        - Actualizar solo google_id en cada login
        
        Args:
            request: HttpRequest actual
            sociallogin: Objeto SocialLogin con datos de Google
        """
        logger.info(f"[OAuth] pre_social_login called for {sociallogin.account.provider}")
        
        # Si el usuario ya está autenticado, no hacer nada
        if request.user.is_authenticated:
            logger.info(f"[OAuth] User already authenticated: {request.user.email}")
            return
        
        # Obtener email de los datos de Google
        email = sociallogin.account.extra_data.get('email')
        
        if not email:
            logger.warning("[OAuth] No email found in Google data")
            return
        
        logger.info(f"[OAuth] Checking for existing user with email: {email}")
        
        # Buscar si ya existe un usuario con ese email
        try:
            user = CustomUser.objects.get(email=email)
            logger.info(f"[OAuth] Found existing user: {user.username}")
            
            # Vincular la cuenta social al usuario existente
            sociallogin.connect(request, user)
            
            # Actualizar solo google_id
            google_id = sociallogin.account.extra_data.get('sub') or sociallogin.account.extra_data.get('id')
            
            if google_id and user.google_id != google_id:
                user.google_id = google_id
                user.save(update_fields=['google_id'])
                logger.info(f"[OAuth] Updated google_id for user: {user.username}")
        
        except CustomUser.DoesNotExist:
            # No existe usuario con ese email, se creará uno nuevo automáticamente
            logger.info(f"[OAuth] No existing user found. New user will be created for: {email}")
            pass
        except Exception as e:
            logger.error(f"[OAuth] Error in pre_social_login: {str(e)}", exc_info=True)
    
    def populate_user(self, request, sociallogin, data):
        """
        Pobla los datos del usuario desde la información de Google.
        
        NOTA: Se ejecuta SOLO cuando se crea un nuevo usuario desde Google OAuth.
        Solo guardamos email, username (generado), google_id y avatar INICIAL.
        
        IMPORTANTE: El avatar solo se guarda la primera vez. Después el usuario
        puede cambiarlo y NO se sobrescribirá en logins posteriores.
        
        Args:
            request: HttpRequest actual
            sociallogin: Objeto SocialLogin con datos de Google
            data: Diccionario con datos extraídos de Google
        
        Returns:
            CustomUser: Usuario con datos poblados (aún no guardado)
        """
        logger.info("[OAuth] populate_user called - creating new user")
        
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
            
            logger.info(f"[OAuth] User populated: {user.email} (@{user.username}) - Google ID: {user.google_id}")
            
            # El campo 'name' se deja vacío, el usuario lo configurará después
            
            return user
        except Exception as e:
            logger.error(f"[OAuth] Error in populate_user: {str(e)}", exc_info=True)
            raise
    
    def save_user(self, request, sociallogin, form=None):
        """
        Guarda el usuario después de autenticación OAuth.
        
        NOTA: Se ejecuta cada vez que un usuario hace login con Google.
        Solo sincronizamos google_id. El avatar solo se guarda la primera vez.
        El nombre (name) y el avatar después lo gestiona el usuario.
        
        Args:
            request: HttpRequest actual
            sociallogin: Objeto SocialLogin con datos de Google
            form: Formulario si existe (None para OAuth)
        
        Returns:
            CustomUser: Usuario guardado
        """
        logger.info("[OAuth] save_user called")
        
        try:
            user = super().save_user(request, sociallogin, form)
            
            # Sincronizar solo google_id desde Google
            extra_data = sociallogin.account.extra_data
            
            google_id = extra_data.get('sub') or extra_data.get('id')
            
            # Actualizar google_id solo si ha cambiado
            if google_id and user.google_id != google_id:
                user.google_id = google_id
                user.save(update_fields=['google_id'])
            
            # Logging
            logger.info(f"[OAuth] Usuario autenticado: {user.email} (@{user.username}) - Google ID: {user.google_id}")
            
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

