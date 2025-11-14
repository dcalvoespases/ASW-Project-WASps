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
from communities.models import Community
from django.urls import reverse


class Post(models.Model):
    """
    MODEL en MVC: Encapsula los datos y la lógica de negocio
    """
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='posts')
    community = models.ForeignKey(Community, on_delete=models.CASCADE, related_name='posts', null=True, blank=True)
    url = models.URLField(blank=True, null=True)
    title = models.CharField(max_length=300)
    body = models.TextField(blank=True, null=True)
    image = models.ImageField(
            upload_to='posts/images/',
            blank=True,
            null=True,
    )
    created_at = models.DateTimeField(auto_now_add=True)
    #upvotes y downvotes es ManyToMany porque un user puede votar a muchos posts y un post puede ser votado por muchos users
    upvotes = models.ManyToManyField(settings.AUTH_USER_MODEL, related_name='upvoted_posts', blank=True)
    downvotes = models.ManyToManyField(settings.AUTH_USER_MODEL, related_name='downvoted_posts', blank=True)

    #campo para tener una relación intermedia con los posts almacenados por parte de los users.
    saved_by = models.ManyToManyField(settings.AUTH_USER_MODEL, related_name='saved_posts', blank=True)

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['title']),
            models.Index(fields=['-created_at']),  # Para ordenar por fecha desc
            models.Index(fields=['user', '-created_at']),  # Posts de un usuario
            models.Index(fields=['community', '-created_at']),  # Posts de una comunidad
            models.Index(fields=['created_at']),  # Para ordenar ascendente
        ]
    
    def __str__(self):
        return self.title
    
    # ===== MÉTODOS DE LÓGICA DE NEGOCIO =====

    def get_absolute_url(self):
        return reverse('posts_show', args=[self.id])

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
    def create_post(cls, title, user, community, url=None, body=None, image=None):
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
            body=body,
            image=image,
        )
        post.full_clean()  # Validación completa del modelo
        post.save()
        return post
    
    def update_post(self, title=None, community=None, url=None, body=None, image=None, clear_image=False):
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
        # 🔥 Si el usuario marcó “Limpiar imagen”
        if clear_image:
            if self.image:
                self.image.delete(save=False)
            self.image = None

        # 🔥 Si el usuario subió una nueva imagen
        elif image:
            self.image = image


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
            'image_url': self.image.url if self.image else None,
            'created_at': self.created_at.isoformat(),
        }