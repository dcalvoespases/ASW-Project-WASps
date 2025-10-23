from django import forms
from .models import Post

class PostForm(forms.ModelForm):
    class Meta:
        model = Post
        fields = ['title', 'url', 'body']

        widgets = {
            'title': forms.TextInput(attrs={'class': 'form-input'}),
            'url': forms.URLInput(attrs={'class': 'form-input'}),
            'body': forms.Textarea(attrs={'class': 'form-textarea', 'rows': 5}),
        }
        labels = {
            'title': 'Títol',
            'url': 'URL Externa',
            'body': 'Cos (Opcional)',
        }
