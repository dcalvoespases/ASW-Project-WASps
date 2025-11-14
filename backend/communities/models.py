from django.db import models
from django.conf import settings
from django.db.models import Sum
from django.core.exceptions import ValidationError
from django.utils.text import slugify
from django.core.validators import RegexValidator
from django.contrib.staticfiles.storage import staticfiles_storage
from django.templatetags.static import static
from django.core.files.storage import default_storage
from django.db.models import Sum, Count


# Create your models here.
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

    display_name = models.CharField(max_length=45, blank=True, help_text="El nombre público de la comunidad (p.ej. 'Tecnología y Gadgets')")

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
        # Si hay avatar_url configurado, devolvemos su URL
        # No verificamos exists() porque hace requests HTTP síncronos a S3 (muy lento)
        if self.avatar_url:
            return self.avatar_url.url
        return static('img/default_avatar.png')

    @property
    def banner_url_or_default(self):
        # Si hay banner_url configurado, devolvemos su URL
        # No verificamos exists() porque hace requests HTTP síncronos a S3 (muy lento)
        if self.banner_url:
            return self.banner_url.url
        return static('img/default_banner.png')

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

    def comment_count(self):
            return self.posts.aggregate(total=Count('comments'))['total'] or 0


    def __str__(self):
        return self.display_name