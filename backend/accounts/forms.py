# backend/accounts/forms.py

from django import forms
from .models import CustomUser


class ProfileUpdateForm(forms.ModelForm):
    """
    Responsabilidades:
    - Validar cambios en datos de perfil
    - Permitir edición de nombre, biografía, avatar y banner
    
    """
    
    name = forms.CharField(
        max_length=55,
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
