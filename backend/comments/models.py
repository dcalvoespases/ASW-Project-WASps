# comments/models.py
from django.db import models
from django.conf import settings
from django.core.exceptions import ValidationError
from django.utils.text import slugify
from django.core.validators import RegexValidator
from django.contrib.staticfiles.storage import staticfiles_storage
from django.templatetags.static import static
from django.core.files.storage import default_storage
from django.conf import settings
from posts.models import Post

# Create your models here.
class Comment(models.Model):
    """
    MODELO: Comentario jerárquico con respuestas anidadas
    
    Estructura MVC:
    - MODEL: Define datos y relaciones (post, autor, parent, votos)
    - Soporta jerarquía mediante ForeignKey a sí mismo (parent)
    """
    post = models.ForeignKey(Post, on_delete=models.CASCADE, related_name='comments')
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='comments')
    parent = models.ForeignKey('self', null=True, blank=True, on_delete=models.CASCADE, related_name='replies')
    
    content = models.TextField(max_length=10000)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    # Sistema de votación
    upvotes = models.ManyToManyField(settings.AUTH_USER_MODEL, related_name='upvoted_comments', blank=True)
    downvotes = models.ManyToManyField(settings.AUTH_USER_MODEL, related_name='downvoted_comments', blank=True)
    
    # Sistema de guardado
    saved_by = models.ManyToManyField(settings.AUTH_USER_MODEL, related_name='saved_comments', blank=True)
    
    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['post', '-created_at']),
            models.Index(fields=['parent']),
            models.Index(fields=['content']),
            models.Index(fields=['user', '-created_at']),  # Comentarios de un usuario
            models.Index(fields=['-created_at']),  # Ordenar por fecha desc
            models.Index(fields=['created_at']),  # Ordenar ascendente
        ]
    
    def __str__(self):
        return f"Comment by {self.user.username} on {self.post.title}"
    
    @property
    def score(self):
        """Calcula puntuación neta del comentario"""
        return self.upvotes.count() - self.downvotes.count()
    
    @property
    def is_root(self):
        """Indica si es comentario raíz (no es respuesta)"""
        return self.parent is None
    
    def get_replies(self):
        """Obtiene todas las respuestas directas a este comentario"""
        return self.replies.all()
