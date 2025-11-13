from django import forms
from .models import Community
from django.forms import ClearableFileInput

class CommunityForm(forms.ModelForm):
    class Meta:
        model = Community
        fields = [
            'name',
            'display_name',
            'description',
            'avatar_url',
            'banner_url',
        ]
        labels = {
            'name': "ID de la Comunidad",
            'display_name': "Nombre Público",
            'description': "Descripción",
            'avatar_url': "Avatar",
            'banner_url': "Banner",
        }
        help_texts = {
            'name': "El identificador único para tu comunidad (p.ej. 'tecnologia'). Sin espacios ni caracteres especiales.",
            'display_name': "El nombre que todos veran (p.ej. 'Tecnologia y Gadgets'). Si se deja en blanco, se utilizara el ID.",
        }
        widgets = {
            'name': forms.TextInput(attrs={'class': 'form-input'}),
            'display_name': forms.TextInput(attrs={'class': 'form-input'}),
            'description': forms.Textarea(attrs={'class': 'form-textarea', 'rows': 3}),

            'avatar_url': forms.ClearableFileInput(attrs={'class': 'form-file-input'}),
            'banner_url': forms.ClearableFileInput(attrs={'class': 'form-file-input'}),
        }