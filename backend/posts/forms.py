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
            'title': 'Título',
            'url': 'URL Externa',
            'body': 'Contenido (Opcional)',
        }

    # Validamos la lógica de negocio condicional
    def clean(self):
        cleaned_data = super().clean()  # validaciones std. de Django
        
        # Obtenemos los campos relevantes
        # url = cleaned_data.get('url')
        # body = cleaned_data.get('body')

        # Única regla de negocio: Si no hay url ni body, lanza un error
        # if not url and not body:
        #     raise forms.ValidationError("Debes proporcionar para el post una URL o un cuerpo, no puede estar vacío.")
            
        # En caso de ser válido, devolvemos los datos limpios
        return cleaned_data
        
        
