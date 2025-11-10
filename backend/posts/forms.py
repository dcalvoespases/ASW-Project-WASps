# posts/forms.py
from django import forms
from .models import Post, Community, Comment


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
            'name': "ID de la Comunidad (obligatorio)",
            'display_name': "Nombre Público (opcional)",
            'description': "Descripción (opcional)",
            'avatar_url': "Avatar (opcional)",
            'banner_url': "Banner (opcional)",
        }
        help_texts = {
            'name': "El identificador único para tu comunidad (p.ej. 'tecnologia'). Sin espacios ni caracteres especiales.",
            'display_name': "El nombre que todos veran (p.ej. 'Tecnologia y Gadgets'). Si se deja en blanco, se utilizara el ID.",
        }

        widgets = {
            'name': forms.TextInput(attrs={'class': 'form-input'}),
            'display_name': forms.TextInput(attrs={'class': 'form-input'}),
            'description': forms.Textarea(attrs={'class': 'form-textarea', 'rows': 3}),
            'avatar_url': forms.URLInput(attrs={'class': 'form-input'}),
            'banner_url': forms.URLInput(attrs={'class': 'form-input'}),
        }

class PostForm(forms.ModelForm):
    """
    FORM en MVC: Valida y procesa la entrada del usuario
    """
    
    class Meta:
        model = Post
        fields = ['community', 'title', 'url', 'body']
        widgets = {
            'community': forms.Select(attrs={'class': 'form-select'}),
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
            'community': "Selecciona una Comunidad",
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
        url = self.cleaned_data.get('url')
        if not url or len(url.strip()) == 0:
            return None
        url = url.strip()
        if len(url) > 2048:
            raise forms.ValidationError("La URL no puede exceder 2048 caracteres")
        return url
    
    def clean_body(self):
        """
        Validación del contenido
        """
        body = self.cleaned_data.get('body')
        
        # Si está vacío, retornar None
        if not body or len(body.strip()) == 0:
            return None
        body = body.strip()
        if len(body) > 50000:
            raise forms.ValidationError("El contenido no puede exceder 10,000 caracteres")
        return body

class CommentForm(forms.ModelForm):
    """
    FORM: Formulario para crear/editar comentarios
    """
    content = forms.CharField(
        widget=forms.Textarea(attrs={
            'class': 'form-control',
            'rows': 3,
            'placeholder': 'Escribe tu comentario...',
        }),
        max_length=10000,
        label='Comentario'
    )
    
    class Meta:
        model = Comment
        fields = ['content']
