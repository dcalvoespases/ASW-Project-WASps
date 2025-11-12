# backend/accounts/models.py

from django.db import models
from django.contrib.auth.models import AbstractUser, BaseUserManager
from django.utils.translation import gettext_lazy as _


class CustomUserManager(BaseUserManager):
    """
    MODEL MANAGER en MVC: Gestiona la creación y consultas de usuarios
    
    Responsabilidades:
    - Crear usuarios normales y superusuarios
    - Normalizar emails
    - Aplicar reglas de negocio en la creación
    """
    
    def create_user(self, email, password=None, **extra_fields):
        """
        Crea y guarda un usuario normal con el email y contraseña proporcionados.
        
        NOTA: En este proyecto, los usuarios se crean automáticamente vía Google OAuth.
        Este método se mantiene para crear superusuarios vía manage.py createsuperuser.
        
        Args:
            email (str): Email del usuario (será el username para login)
            password (str): Contraseña en texto plano (se hasheará automáticamente)
            **extra_fields: Campos adicionales (username, first_name, bio, etc.)
        
        Returns:
            CustomUser: Instancia del usuario creado
        
        Raises:
            ValueError: Si el email no es proporcionado
        """
        if not email:
            raise ValueError(_('El email es obligatorio'))
        
        email = self.normalize_email(email)
        
        # Si no se proporciona username, generarlo desde el email
        if 'username' not in extra_fields or not extra_fields['username']:
            base_username = email.split('@')[0]
            extra_fields['username'] = self._generate_unique_username(base_username)
        
        user = self.model(email=email, **extra_fields)
        
        # Para usuarios OAuth (sin password), marcar contraseña como inutilizable
        # Para superusuarios (con password), hashear la contraseña
        if password:
            user.set_password(password)
        else:
            user.set_unusable_password()
        
        user.save(using=self._db)
        return user
    
    def create_superuser(self, email, password=None, **extra_fields):
        """
        Crea y guarda un superusuario con el email y contraseña proporcionados.
        
        Args:
            email (str): Email del superusuario
            password (str): Contraseña en texto plano
            **extra_fields: Campos adicionales
        
        Returns:
            CustomUser: Instancia del superusuario creado
        
        Raises:
            ValueError: Si is_staff o is_superuser no son True
        """
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        extra_fields.setdefault('is_active', True)
        
        if extra_fields.get('is_staff') is not True:
            raise ValueError(_('El superusuario debe tener is_staff=True.'))
        if extra_fields.get('is_superuser') is not True:
            raise ValueError(_('El superusuario debe tener is_superuser=True.'))
        
        # Generar username si no se proporciona
        if 'username' not in extra_fields or not extra_fields['username']:
            base_username = email.split('@')[0]
            extra_fields['username'] = self._generate_unique_username(base_username)
        
        return self.create_user(email, password, **extra_fields)
    
    def _generate_unique_username(self, base_username):
        """
        Genera un username único añadiendo números si es necesario.
        
        Args:
            base_username (str): Username base desde el email
        
        Returns:
            str: Username único
        """
        username = base_username
        counter = 1
        
        while self.filter(username=username).exists():
            username = f"{base_username}{counter}"
            counter += 1
        
        return username
    
    def find_by_email(self, email):
        """
        Busca un usuario por email.
        
        Args:
            email (str): Email del usuario a buscar
        
        Returns:
            CustomUser or None: Usuario encontrado o None
        """
        try:
            return self.get(email=self.normalize_email(email))
        except self.model.DoesNotExist:
            return None
    
    def find_by_google_id(self, google_id):
        """
        Busca un usuario por su Google ID.
        
        Args:
            google_id (str): ID de Google del usuario
        
        Returns:
            CustomUser or None: Usuario encontrado o None
        """
        try:
            return self.get(google_id=google_id)
        except self.model.DoesNotExist:
            return None


class CustomUser(AbstractUser):
    """
    MODEL en MVC: Representa un usuario en el sistema
    
    Responsabilidades:
    - Almacenar datos del usuario
    - Gestionar autenticación (email como username)
    - Almacenar perfil público del usuario
    - Métodos de lógica de negocio relacionados con usuarios
    """
    
    # ===== CAMPOS DEL MODELO =====
    
    email = models.EmailField(
        _('email address'), 
        unique=True,
        help_text="Email del usuario. Se usa como identificador único para login."
    )

    username = models.CharField(
        _('username'),
        max_length=150,
        unique=True,
        help_text="Username único del usuario. Se genera automáticamente desde el email y NO se puede cambiar."
    )
    
    name = models.CharField(
        _('nombre para mostrar'),
        max_length=150,
        blank=True,
        help_text="Nombre que se muestra en el perfil. Si está vacío, se muestra el username."
    )
    
    bio = models.TextField(
        _('biografía'),
        max_length=500,
        blank=True,
        help_text="Biografía o descripción del usuario"
    )
    
    google_id = models.CharField(
        max_length=255,
        unique=True,
        null=True,
        blank=True,
        help_text="ID único de Google para OAuth2. Necesario para vincular cuenta de Google."
    )
    
    avatar_url = models.URLField(
        max_length=500,
        blank=True,
        help_text="URL de la imagen de perfil. Puede ser sincronizada desde Google o subida por el usuario."
    )
    
    banner_url = models.URLField(
        max_length=500,
        blank=True,
        help_text="URL de la imagen de banner del perfil. Subida por el usuario."
    )

    # ===== CONFIGURACIÓN DEL MODELO =====
    
    USERNAME_FIELD = 'email'  # Usar email en lugar de username para autenticación
    REQUIRED_FIELDS = ['username']  # Username requerido al crear superuser
    
    # Asignar el manager personalizado
    objects = CustomUserManager()

    class Meta:
        verbose_name = _('usuario')
        verbose_name_plural = _('usuarios')
        ordering = ['-date_joined']

    # ===== MÉTODOS DE LÓGICA DE NEGOCIO =====

    def __str__(self):
        """Representación en string del usuario"""
        return f"{self.username}"
    
    def get_display_name(self):
        """
        Obtiene el nombre a mostrar del usuario.
        
        Returns:
            str: Nombre si existe, sino username
        """
        return self.name if self.name else self.username
    
    @property
    def post_count(self):
        """
        Cuenta el número de posts creados por el usuario.
        
        Returns:
            int: Número de posts
        """
        return self.posts.count()
    
    @property
    def comment_count(self):
        """
        Cuenta el número de comentarios creados por el usuario.
        
        Returns:
            int: Número de comentarios
        
        Nota: Requiere que exista un modelo Comment con ForeignKey a User
        """
        # Cuando implementes comentarios, descomentar:
        # return self.comment_set.count()
        return 0  # Por ahora retorna 0 hasta implementar comentarios
    
    def days_since_joined(self):
        """
        Calcula los días transcurridos desde que el usuario se unió.
        
        Returns:
            int: Número de días desde date_joined
        """
        from datetime import datetime, timezone
        now = datetime.now(timezone.utc)
        return (now - self.date_joined).days
    
    def update_google_info(self, google_id):
        """
        Actualiza solo el google_id del usuario.
        
        NOTA: El avatar NO se actualiza después de la creación inicial.
        El usuario puede subirlo manualmente y no queremos sobrescribirlo.
        El nombre display (name) lo gestiona el usuario manualmente.
        
        Args:
            google_id (str): ID de Google del usuario
        """
        if self.google_id != google_id:
            self.google_id = google_id
            self.save(update_fields=['google_id'])
    
    @classmethod
    def create_from_google(cls, email, google_id, avatar_url=None):
        """
        Crea un usuario desde datos de Google OAuth2.
        
        NOTA: El nombre (name) se deja vacío inicialmente. El usuario lo configurará después.
        
        Args:
            email (str): Email del usuario
            google_id (str): ID de Google
            avatar_url (str, optional): URL del avatar
        
        Returns:
            CustomUser: Usuario creado
        """
        # Generar username desde email (parte antes del @)
        base_username = email.split('@')[0]
        username = cls._generate_unique_username(base_username)
        
        user = cls.objects.create_user(
            email=email,
            username=username,
        )
        user.google_id = google_id
        if avatar_url:
            user.avatar_url = avatar_url
        user.save(update_fields=['google_id', 'avatar_url'])
        return user
    
    @staticmethod
    def _generate_unique_username(base_username):
        """
        Genera un username único añadiendo números si es necesario.
        
        Args:
            base_username (str): Username base desde el email
        
        Returns:
            str: Username único
        """
        from accounts.models import CustomUser
        
        username = base_username
        counter = 1
        
        while CustomUser.objects.filter(username=username).exists():
            username = f"{base_username}{counter}"
            counter += 1
        
        return username