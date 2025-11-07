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
    - Permitir edición de nombre y biografía
    
    NOTA: Los usuarios se crean automáticamente vía Google OAuth.
    Username NO se puede cambiar. Name es el nombre display editable.
    """
    
    email = forms.EmailField(
        disabled=True,
        widget=forms.EmailInput(attrs={
            'class': 'form-control',
            'readonly': 'readonly',
        }),
        label='Email',
        help_text='El email proviene de tu cuenta de Google y no se puede cambiar.'
    )
    
    username = forms.CharField(
        max_length=150,
        disabled=True,
        widget=forms.TextInput(attrs={
            'class': 'form-control',
            'readonly': 'readonly',
        }),
        label='Nombre de usuario',
        help_text='Tu username es único y no se puede cambiar.'
    )
    
    name = forms.CharField(
        max_length=150,
        required=False,
        widget=forms.TextInput(attrs={
            'class': 'form-control',
            'placeholder': 'Tu nombre para mostrar',
        }),
        label='Nombre para mostrar',
        help_text='Este nombre se mostrará en tu perfil. Si está vacío, se mostrará tu username.'
    )
    
    bio = forms.CharField(
        max_length=500,
        required=False,
        widget=forms.Textarea(attrs={
            'class': 'form-control',
            'placeholder': 'Cuéntanos sobre ti...',
            'rows': 3,
        }),
        label='Biografía'
    )
    
    avatar = forms.ImageField(
        required=False,
        widget=forms.FileInput(attrs={
            'class': 'form-control',
            'accept': 'image/*',
        }),
        label='Avatar',
        help_text='Sube una imagen para tu avatar. Si no subes ninguna, se mantendrá tu avatar actual.'
    )
    
    banner = forms.ImageField(
        required=False,
        widget=forms.FileInput(attrs={
            'class': 'form-control',
            'accept': 'image/*',
        }),
        label='Banner',
        help_text='Sube una imagen para el banner de tu perfil.'
    )
    
    class Meta:
        model = CustomUser
        fields = ('email', 'username', 'name', 'bio')
