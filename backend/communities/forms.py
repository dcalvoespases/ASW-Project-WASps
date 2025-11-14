from django import forms
from .models import Community
from django.forms import ClearableFileInput

class CommunityForm(forms.ModelForm):
    class Meta:
        model = Community
        fields = [
            'name',
            'display_name',
            'avatar_url',
            'banner_url',
        ]
        labels = {
            'name': "ID de la Comunidad",
            'display_name': "Nombre Público",
            'avatar_url': "Avatar",
            'banner_url': "Banner",
        }
        help_texts = {
            'name': "El identificador único para tu comunidad (p.ej. 'tecnologia'). Sin espacios ni caracteres especiales.",
            'display_name': "El nombre que todos verán (p.ej. 'Tecnología y Gadgets'). Si se deja en blanco, se usará el ID.",
        }

        widgets = {
            'name': forms.TextInput(attrs={
                'class': 'form-input',
                'placeholder': 'Ej: tecnologia, videojuegos, cine…',
            }),

            'display_name': forms.TextInput(attrs={
                'class': 'form-input',
                'placeholder': 'Nombre visible de la comunidad',
            }),

            'avatar_url': forms.ClearableFileInput(attrs={
                'class': 'form-file-input',
            }),

            'banner_url': forms.ClearableFileInput(attrs={
                'class': 'form-file-input',
            }),
        }
