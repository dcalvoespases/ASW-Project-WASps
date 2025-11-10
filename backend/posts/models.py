# posts/models.py
from django.db import models
from django.conf import settings
from django.core.exceptions import ValidationError
from django.utils.text import slugify
from django.core.validators import RegexValidator
from django.contrib.staticfiles.storage import staticfiles_storage
from django.templatetags.static import static
from django.core.files.storage import default_storage
from django.conf import settings


class Community(models.Model):
    name = models.CharField(
        max_length=50,
        unique=True,
        help_text="El ID único de la comunidad (p.ej. 'tecnologia'). Sin espacios, solo letras, números y guiones bajos.",
        validators=[
            RegexValidator(
                regex=r'^[a-zA-Z0-9_]+$', # Solo letras, números, _
                message="El ID solo puede contener letras, números y guiones bajos (_)."
            )
        ]
    )


    slug = models.SlugField(max_length=50, unique=True, blank=True, editable=False)

    display_name = models.CharField(max_length=100, blank=True, help_text="El nombre público de la comunidad (p.ej. 'Tecnología y Gadgets')")
    description = models.TextField(blank=True, default='')

    avatar_url = models.ImageField(
        upload_to='communities/avatars/',
        blank=True,
        null=True,
        help_text="Sube un avatar para la comunidad (opcional)"
    )
    banner_url = models.ImageField(
        upload_to='communities/banners/',
        blank=True,
        null=True,
        help_text="Sube un banner para la comunidad (opcional)"
    )

    created_at = models.DateTimeField(auto_now_add=True)
    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, related_name='owned_communities')
    subscribers = models.ManyToManyField(settings.AUTH_USER_MODEL, related_name='subscribed_communities', blank=True)

    class Meta:
        ordering = ['name']
        verbose_name_plural = "Communities"

    @property
    def avatar_url_or_default(self):
        if self.avatar_url and default_storage.exists(self.avatar_url.name):
            return self.avatar_url.url
        return static('img/default_avatar.png')

    def save(self, *args, **kwargs):
        self.slug = slugify(self.name)
        if not self.display_name:
            self.display_name = self.name
        super().save(*args, **kwargs)

    def count_subscribers(self):
        return self.subscribers.count()

    def count_posts(self):
        # 'posts' ve del 'related_name' al model Post
        return self.posts.count()

    def count_comments(self):
        # Encara no tenim comentaris
        return 0


    def __str__(self):
        return self.display_name


class Post(models.Model):
    """
    MODEL en MVC: Encapsula los datos y la lógica de negocio
    """
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='posts')
    community = models.ForeignKey(Community, on_delete=models.CASCADE, related_name='posts', null=True, blank=True)
    url = models.URLField(blank=True, null=True)
    title = models.CharField(max_length=300)
    body = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    #upvotes y downvotes es ManyToMany porque un user puede votar a muchos posts y un post puede ser votado por muchos users
    upvotes = models.ManyToManyField(settings.AUTH_USER_MODEL, related_name='upvoted_posts', blank=True)
    downvotes = models.ManyToManyField(settings.AUTH_USER_MODEL, related_name='downvoted_posts', blank=True)

    #campo para tener una relación intermedia con los posts almacenados por parte de los users.
    saved_by = models.ManyToManyField(settings.AUTH_USER_MODEL, related_name='saved_posts', blank=True)
    
    class Meta:
        ordering = ['-created_at']  # Ordenar por defecto
    
    def __str__(self):
        return self.title
    
    # ===== MÉTODOS DE LÓGICA DE NEGOCIO =====

    def total_votes(self): 
        return self.upvotes.count() - self.downvotes.count()
    
    @classmethod
    def find_all(cls, order_by='-created_at'):
        """
        Encuentra todos los posts ordenados
        Similar al patrón Active Record
        """
        return cls.objects.all().order_by(order_by)
    
    @classmethod
    def find_by_id(cls, post_id):
        """
        Encuentra un post por ID
        """
        try:
            return cls.objects.get(id=post_id)
        except cls.DoesNotExist:
            return None
    
    @classmethod
    def create_post(cls, title, user, community, url=None, body=None):
        """
        Crea un nuevo post con validaciones
        Encapsula la lógica de creación
        """
        # Validaciones
        if not title or len(title.strip()) == 0:
            raise ValidationError("El título no puede estar vacío")
        
        if len(title) > 300:
            raise ValidationError("El título no puede exceder 300 caracteres")
        
        if not user:
            raise ValidationError("Debe especificarse un usuario")

        if not community:
            raise ValidationError("Debe especificarse una comunidad")

        # Crear y guardar
        post = cls(
            title=title,
            user=user,
            community=community,
            url=url,
            body=body
        )
        post.full_clean()  # Validación completa del modelo
        post.save()
        return post
    
    def update_post(self, title=None, community=None, url=None, body=None):
        """
        Actualiza un post existente
        """
        if title:
            self.title = title
        if url is not None:
            self.url = url
        if body is not None:
            self.body = body
        if community:
            self.community = community


        self.full_clean()
        self.save()
        return self
    
    def destroy(self):
        """
        Elimina el post
        """
        self.delete()
    
    def to_dict(self):
        """
        Serializa el post a diccionario
        """
        return {
            'id': self.id,
            'user': self.user.username,
            'community_name': self.community.name if self.community else None,
            'community_slug': self.community.slug if self.community else None,
            'url': self.url,
            'title': self.title,
            'body': self.body,
            'created_at': self.created_at.isoformat(),
        }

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
