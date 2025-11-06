# posts/forms.py
from django import forms
from .models import Post


class PostForm(forms.ModelForm):
    """
    FORM en MVC: Valida y procesa la entrada del usuario
    """
    
    class Meta:
        model = Post
        fields = ['title', 'url', 'body']
        widgets = {
            'title': forms.TextInput(attrs={
                'class': 'form-control',
                'placeholder': 'Título del post (máx. 300 caracteres)',
                'maxlength': '300',
            }),
            'url': forms.URLInput(attrs={
                'class': 'form-control',
                'placeholder': 'URL (opcional)',
            }),
            'body': forms.Textarea(attrs={
                'class': 'form-control',
                'placeholder': 'Contenido del post (opcional)',
                'rows': 5,
            }),
        }
        labels = {
            'title': 'Título',
            'url': 'URL',
            'body': 'Contenido',
        }
    
    def clean_title(self):
        """
        Validación personalizada del título
        """
        title = self.cleaned_data.get('title')
        
        if not title or len(title.strip()) == 0:
            raise forms.ValidationError("El título no puede estar vacío")
        
        if len(title) > 300:
            raise forms.ValidationError("El título no puede exceder 300 caracteres")
        
        return title.strip()
    
    def clean_url(self):
        """
        Validación de URL
        """
        url = self.cleaned_data.get('url')
        
        # Si está vacía, retornar None
        if not url or len(url.strip()) == 0:
            return None
        
        return url.strip()
    
    def clean_body(self):
        """
        Validación del contenido
        """
        body = self.cleaned_data.get('body')
        
        # Si está vacío, retornar None
        if not body or len(body.strip()) == 0:
            return None
        
        return body.strip()
