"""
Script para crear posts de prueba masivamente
Ejecutar con: python manage.py shell < create_test_posts.py
"""

from posts.models import Post
from django.contrib.auth.models import User

# Obtener o crear un usuario de prueba
user, created = User.objects.get_or_create(
    username='testuser',
    defaults={
        'email': 'test@example.com',
        'first_name': 'Test',
        'last_name': 'User'
    }
)

if created:
    user.set_password('testpass123')
    user.save()
    print(f"✅ Usuario '{user.username}' creado")
else:
    print(f"✅ Usuario '{user.username}' ya existe")

# Crear 65 posts de prueba
posts_to_create = []
for i in range(1, 66):
    post = Post(
        user=user,
        title=f'Post de Prueba #{i}',
        body=f'Este es el contenido del post número {i}. Lorem ipsum dolor sit amet, consectetur adipiscing elit. Este post fue creado automáticamente para probar la paginación.',
        url=f'https://example.com/post-{i}' if i % 3 == 0 else ''  # Solo algunos tienen URL
    )
    posts_to_create.append(post)

# Crear todos los posts de una vez (bulk create para mejor rendimiento)
Post.objects.bulk_create(posts_to_create)

print(f"\n🎉 ¡{len(posts_to_create)} posts creados exitosamente!")
print(f"📊 Total de posts en la base de datos: {Post.objects.count()}")


# Para borrar los posts hacer:
    
#     python manage.py shell
#     from posts.models import Post
#     Post.objects.filter(title__startswith='Post de Prueba').delete()