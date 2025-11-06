# backend/accounts/models.py

from django.db import models
from django.contrib.auth.models import AbstractUser, BaseUserManager
from django.utils.translation import gettext_lazy as _


class CustomUserManager(BaseUserManager):
    """
    Manager personalizado para el modelo CustomUser.
    Gestiona la creación de usuarios y superusuarios usando email en lugar de username.
    """
    
    def create_user(self, email, password=None, **extra_fields):
        """
        Crea y guarda un usuario normal con el email y contraseña proporcionados.
        """
        if not email:
            raise ValueError(_('El email es obligatorio'))
        
        email = self.normalize_email(email)
        user = self.model(email=email, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user
    
    def create_superuser(self, email, password=None, **extra_fields):
        """
        Crea y guarda un superusuario con el email y contraseña proporcionados.
        """
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        extra_fields.setdefault('is_active', True)
        
        if extra_fields.get('is_staff') is not True:
            raise ValueError(_('El superusuario debe tener is_staff=True.'))
        if extra_fields.get('is_superuser') is not True:
            raise ValueError(_('El superusuario debe tener is_superuser=True.'))
        
        return self.create_user(email, password, **extra_fields)


class CustomUser(AbstractUser):
    email = models.EmailField(_('email address'), unique=True)

    google_id = models.CharField(max_length=255, unique=True, null=True, blank=True, help_text="ID único de Google del usuario")
    avatar_url = models.URLField(max_length=500, null=True, blank=True, help_text="URL de la imagen de perfil de Google")

    username = models.CharField(
        _('username'),
        max_length=150,
        unique=False,
        null=True,
        blank=True,
    )

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = []
    
    # Asignar el manager personalizado
    objects = CustomUserManager()

    def __str__(self):
        return self.email