# comments/forms.py
from django import forms
from .models import Comment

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

class EditCommentForm(forms.ModelForm):
    content = forms.CharField(
        widget=forms.Textarea(attrs={
            'class': 'edit-comment-textarea',
            'rows': 4,
            'placeholder': 'Edita tu comentario...',
        }),
        max_length=10000,
        label='',
    )
    class Meta:
        model = Comment
        fields = ['content']
