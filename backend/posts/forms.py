# posts/forms.py
from django import forms
from .models import Post

class PostForm(forms.ModelForm):
    image = forms.ImageField(
        required=False,
        widget=forms.FileInput(attrs={
            'class': 'form-file-input',
            'accept': 'image/*',
        }),
        label='Imagen',
        help_text='Sube una imagen para tu post.'
    )

    clear_image = forms.BooleanField(
        required=False,
        label='Eliminar imagen actual'
    )

    community = forms.ModelChoiceField(
        queryset=Post._meta.get_field('community').remote_field.model.objects.all(),
        label="Selecciona una Comunidad",
        empty_label="Selecciona una comunidad donde publicar",
        widget=forms.Select(attrs={'class': 'form-select'})
    )

    class Meta:
        model = Post
        fields = ['community', 'title', 'url', 'body', 'image', 'clear_image']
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
        body = self.cleaned_data.get('body')
        if not body or len(body.strip()) == 0:
            return None
        body = body.strip()
        if len(body) > 50000:
            raise forms.ValidationError("El contenido no puede exceder 10,000 caracteres")
        return body
