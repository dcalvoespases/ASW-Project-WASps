# backend/accounts/forms.py

from django import forms
from .models import CustomUser


"""
FORMS en MVC: Validación de entrada del usuario

NOTA: Este proyecto usa SOLO autenticación con Google OAuth2.
Por lo tanto, NO hay formularios de registro ni login.
Solo existe el formulario de edición de perfil.
"""


class ProfileUpdateForm(forms.ModelForm):
    """
    FORM en MVC: Formulario para actualizar perfil de usuario
    
    Responsabilidades:
    - Validar cambios en datos de perfil
    - Permitir edición de nombre, biografía, avatar y banner
    
    NOTA: Los usuarios se crean automáticamente vía Google OAuth.
    Username NO se puede cambiar. Todos los demás campos son opcionales.
    Avatar y banner se suben como archivos y se guardan las URLs.
    """
    
    name = forms.CharField(
        max_length=150,
        required=False,
        widget=forms.TextInput(attrs={
            'class': 'form-input',
            'placeholder': 'Tu nombre para mostrar',
        }),
        label='Nombre',
        help_text='Este nombre se mostrará en tu perfil. Si está vacío, se mostrará tu username.'
    )
    
    bio = forms.CharField(
        max_length=500,
        required=False,
        widget=forms.Textarea(attrs={
            'class': 'form-textarea',
            'placeholder': 'Cuéntanos sobre ti...',
            'rows': 3,
        }),
        label='Biografía'
    )
    
    avatar_file = forms.FileField(
        required=False,
        widget=forms.FileInput(attrs={
            'class': 'form-file-input',
            'accept': 'image/*'
        }),
        label='Avatar',
        help_text='Sube una imagen de perfil.'
    )
    
    banner_file = forms.FileField(
        required=False,
        widget=forms.FileInput(attrs={
            'class': 'form-file-input',
            'accept': 'image/*'
        }),
        label='Banner',
        help_text='Sube una imagen de banner para tu perfil.'
    )
    
    clear_avatar = forms.BooleanField(
        required=False,
        label='Eliminar avatar actual'
    )
    
    clear_banner = forms.BooleanField(
        required=False,
        label='Eliminar banner actual'
    )
    
    class Meta:
        model = CustomUser
        fields = ('name', 'bio')
