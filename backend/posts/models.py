from django.db import models
from django.contrib.auth.models import User

# Create your models here.

class Post(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    url = models.URLField(blank=True, null=True)
    title = models.CharField(max_length=300) #El número de carácteres máximo en reddit es 300.
    body = models.TextField(blank=True, null=True) #importante el null=True para que sepa almacenarse en BD en caso de tener este valor. 
    created_at = models.DateTimeField(auto_now_add=True)
    
    #representación del objeto. 
    def __str__(self):
        return self.title