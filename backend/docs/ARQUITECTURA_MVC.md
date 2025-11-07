# 🏗️ Arquitectura MVC del Proyecto WASps

Este documento explica la estructura del proyecto siguiendo el patrón **MVC (Modelo-Vista-Controlador)** adaptado a Django. Esta arquitectura nos permite mantener el código organizado, separando responsabilidades y facilitando el trabajo en equipo.

---

## 📋 Índice

1. [¿Qué es MVC?](#qué-es-mvc)
2. [Estructura del Proyecto](#estructura-del-proyecto)
3. [Componentes Principales](#componentes-principales)
4. [Flujo de una Petición HTTP](#flujo-de-una-petición-http)
5. [Cómo Añadir Nuevas Funcionalidades](#cómo-añadir-nuevas-funcionalidades)
6. [Ejemplos Prácticos](#ejemplos-prácticos)

---

## 🎯 ¿Qué es MVC?

**MVC** es un patrón de diseño que separa la aplicación en tres componentes principales:

- **Modelo (Model)**: Gestiona los datos y la lógica de negocio
- **Vista (View)**: Presenta la información al usuario (templates HTML)
- **Controlador (Controller)**: Procesa peticiones HTTP y coordina Modelo y Vista

En Django, este patrón se adapta ligeramente:

- **Model** → `models.py`
- **View** (template/presentación) → `templates/`
- **Controller** → `views.py` (¡confuso, lo sabemos!)
- **Form** → `forms.py` (capa adicional para validación)

---

## 📁 Estructura del Proyecto

```
backend/
├── posts/                          # App principal de posts
│   ├── models.py                  # 🗄️ MODELO: Lógica de negocio y datos
│   ├── views.py                   # 🎮 CONTROLADOR: Procesa peticiones HTTP
│   ├── forms.py                   # 📝 FORMULARIOS: Validación de entrada
│   ├── templates/posts/           # 🖼️ VISTAS: Presentación HTML
│   │   ├── index.html            # Lista de posts
│   │   ├── show.html             # Detalle de un post
│   │   ├── new.html              # Formulario nuevo post
│   │   └── edit.html             # Formulario editar post
│   ├── static/posts/              # 🎨 Archivos estáticos
│   │   ├── styles.css            # Estilos CSS
│   │   └── images/               # Imágenes (avispa, etc.)
│   └── migrations/                # 📦 Migraciones de BD
│
├── accounts/                       # App de autenticación (patrón MVC completo)
│   ├── models.py                  # 🗄️ MODELO: CustomUser y CustomUserManager
│   ├── views.py                   # 🎮 CONTROLADOR: register, login, logout, profile
│   ├── forms.py                   # 📝 FORMULARIOS: Validación de auth
│   ├── adapters.py                # 🔌 ADAPTER: Integración OAuth2 Google
│   ├── admin.py                   # 👨‍💼 ADMIN: Panel de administración
│   ├── urls.py                    # 🛣️ ENRUTAMIENTO: Rutas de autenticación
│   ├── templates/accounts/        # 🖼️ VISTAS: Templates de auth
│   │   ├── base_auth.html        # Template base
│   │   ├── login.html            # Login con email/Google
│   │   ├── register.html         # Registro
│   │   ├── profile.html          # Perfil de usuario
│   │   └── logout_confirm.html   # Confirmación logout
│   └── migrations/                # 📦 Migraciones de BD
│
├── reddit_project/                 # Configuración del proyecto
│   ├── settings.py                # ⚙️ Configuración Django
│   ├── urls.py                    # 🛣️ ENRUTAMIENTO principal
│   └── wsgi.py                    # Servidor WSGI
│
├── ARQUITECTURA_MVC.md             # 📖 Documentación de arquitectura
├── AUTENTICACION_MVC.md            # 🔐 Documentación de autenticación
├── REFACTORIZACION_AUTH.md         # 📝 Resumen de cambios
├── manage.py                       # Comandos Django
└── requirements.txt                # Dependencias Python
```

---

## 🧩 Componentes Principales

### 🗄️ 1. MODELO (`posts/models.py`)

**Responsabilidad**: Representa las entidades del dominio y encapsula la lógica de negocio.

```python
class Post(models.Model):
    """
    MODEL en MVC: Encapsula los datos y la lógica de negocio
    """
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    url = models.URLField(blank=True, null=True)
    title = models.CharField(max_length=300)
    body = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    upvotes = models.ManyToManyField(User, related_name='upvoted_posts', blank=True)
    downvotes = models.ManyToManyField(User, related_name='downvoted_posts', blank=True)

    # Métodos de lógica de negocio
    def total_votes(self):
        return self.upvotes.count() - self.downvotes.count()

    @classmethod
    def find_all(cls, order_by='-created_at'):
        """Patrón Active Record para consultas"""
        return cls.objects.all().order_by(order_by)

    @classmethod
    def create_post(cls, title, user, url=None, body=None):
        """Método de fábrica para crear posts"""
        post = cls.objects.create(
            title=title,
            user=user,
            url=url,
            body=body
        )
        return post
```

**¿Qué hace?**

- Define la estructura de datos (campos de la tabla)
- Interactúa con la base de datos (ORM de Django)
- Contiene métodos de lógica de negocio (`total_votes()`, `create_post()`)
- Implementa validaciones a nivel de modelo

---

### 🎮 2. CONTROLADOR (`posts/views.py`)

**Responsabilidad**: Procesa peticiones HTTP y coordina Modelo y Vista.

```python
def index(request):
    """
    CONTROLLER ACTION: index
    GET /posts/ o GET /
    Muestra todos los posts
    """
    # 1. Obtener datos del modelo
    posts = Post.find_all()

    # 2. Preparar contexto para la vista
    context = {
        'posts': posts
    }

    # 3. Renderizar template con los datos
    return render(request, 'posts/index.html', context)


@require_http_methods(["POST"])
def create(request):
    """
    CONTROLLER ACTION: create
    POST /posts/create/
    Crea un nuevo post
    """
    # 1. Validar formulario
    form = PostForm(request.POST)

    if form.is_valid():
        # 2. Obtener usuario actual
        user = User.objects.first()  # TODO: usar request.user

        # 3. Crear post usando el modelo
        post = Post.create_post(
            title=form.cleaned_data['title'],
            user=user,
            url=form.cleaned_data.get('url'),
            body=form.cleaned_data.get('body')
        )

        # 4. Mensaje de éxito
        messages.success(request, "Post creado exitosamente")

        # 5. Patrón POST-REDIRECT-GET
        return redirect('posts_index')

    # Si hay errores, volver a mostrar formulario
    return render(request, 'posts/new.html', {'form': form})
```

**¿Qué hace?**

- Recibe peticiones HTTP (GET, POST, PUT, DELETE)
- Valida datos usando formularios
- Llama a métodos del modelo para CRUD
- Decide qué vista (template) renderizar
- Gestiona autenticación y permisos (`@login_required`)
- Implementa patrones como POST-REDIRECT-GET

---

### 📝 3. FORMULARIOS (`posts/forms.py`)

**Responsabilidad**: Validar y procesar entrada del usuario.

```python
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
            'url': 'Enlace',
            'body': 'Contenido',
        }

    def clean_title(self):
        """Validación personalizada para el título"""
        title = self.cleaned_data.get('title')
        if not title or len(title.strip()) == 0:
            raise forms.ValidationError("El título no puede estar vacío")
        return title.strip()
```

**¿Qué hace?**

- Define campos del formulario basados en el modelo
- Aplica validaciones automáticas (tipo URL, longitud máxima)
- Validaciones personalizadas (`clean_*` methods)
- Define widgets HTML y atributos CSS
- Genera mensajes de error claros

---

### 🖼️ 4. VISTAS/TEMPLATES (`posts/templates/posts/`)

**Responsabilidad**: Presentar información al usuario en HTML.

#### `index.html` - Lista de Posts

```django
{% load static %}
<!DOCTYPE html>
<html>
<head>
    <link rel="stylesheet" href="{% static 'posts/styles.css' %}">
</head>
<body>
    <h1>🐝 WASps - Todos los Posts</h1>

    <a href="{% url 'posts_new' %}" class="btn-primary">Crear Post</a>

    <div class="posts-list">
        {% for post in posts %}
            <div class="post-card">
                <h2>
                    <a href="{% url 'posts_show' post.id %}">{{ post.title }}</a>
                </h2>
                <p>Por: {{ post.user.email }}</p>
                <p>Votos: {{ post.total_votes }}</p>
                {% if post.url %}
                    <a href="{{ post.url }}">🔗 {{ post.url }}</a>
                {% endif %}
            </div>
        {% empty %}
            <p>No hay posts todavía. ¡Crea el primero!</p>
        {% endfor %}
    </div>
</body>
</html>
```

#### `new.html` - Formulario Crear Post

```django
{% load static %}
<!DOCTYPE html>
<html>
<head>
    <link rel="stylesheet" href="{% static 'posts/styles.css' %}">
</head>
<body>
    <h1>Crear Nuevo Post</h1>

    <form method="POST" action="{% url 'posts_create' %}">
        {% csrf_token %}

        {{ form.as_p }}

        {% if form.errors %}
            <div class="errors">
                {{ form.errors }}
            </div>
        {% endif %}

        <button type="submit">Publicar</button>
        <a href="{% url 'posts_index' %}">Cancelar</a>
    </form>
</body>
</html>
```

**¿Qué hace?**

- Renderiza datos usando sintaxis Django (`{{ }}`, `{% %}`)
- Muestra formularios con `{{ form.as_p }}`
- Incluye protección CSRF con `{% csrf_token %}`
- Usa `{% static %}` para archivos CSS/imágenes
- Genera URLs dinámicas con `{% url 'nombre_ruta' %}`

---

### 🛣️ 5. ENRUTAMIENTO (`reddit_project/urls.py`)

**Responsabilidad**: Mapear URLs a funciones del controlador.

```python
from django.urls import path
from posts import views

urlpatterns = [
    # ===== RUTAS WEB (HTML) - Patrón RESTful =====
    path('', views.index, name='posts_index'),
    path('posts/', views.index, name='posts_index_alt'),
    path('posts/<int:post_id>/', views.show, name='posts_show'),
    path('posts/new/', views.new, name='posts_new'),
    path('posts/create/', views.create, name='posts_create'),
    path('posts/<int:post_id>/edit/', views.edit, name='posts_edit'),
    path('posts/<int:post_id>/update/', views.update, name='posts_update'),
    path('posts/<int:post_id>/destroy/', views.destroy, name='posts_destroy'),

    # ===== RUTAS DE VOTOS =====
    path('posts/<int:post_id>/upvote/', views.upvote, name='posts_upvote'),
    path('posts/<int:post_id>/downvote/', views.downvote, name='posts_downvote'),

    # ===== RUTAS API (JSON) =====
    path('api/posts/', views.api_index, name='api_posts_index'),
    path('api/posts/<int:post_id>/', views.api_show, name='api_posts_show'),
    path('api/posts/create/', views.api_create, name='api_posts_create'),

    # ===== AUTENTICACIÓN =====
    path('accounts/', include('allauth.urls')),
]
```

**Convención RESTful**:
| Método HTTP | URL | Vista | Acción |
|------------|-----|-------|--------|
| GET | `/posts/` | `index` | Listar todos |
| GET | `/posts/<id>/` | `show` | Ver detalle |
| GET | `/posts/new/` | `new` | Formulario nuevo |
| POST | `/posts/create/` | `create` | Crear post |
| GET | `/posts/<id>/edit/` | `edit` | Formulario editar |
| POST | `/posts/<id>/update/` | `update` | Actualizar post |
| POST | `/posts/<id>/destroy/` | `destroy` | Eliminar post |

---

### 🎨 6. ARCHIVOS ESTÁTICOS (`posts/static/posts/`)

**Responsabilidad**: Estilos, imágenes y assets de frontend.

```
static/posts/
├── styles.css          # Estilos CSS personalizados
└── images/
    └── wasp.png       # Logo de la avispa
```

**Uso en templates**:

```django
{% load static %}
<link rel="stylesheet" href="{% static 'posts/styles.css' %}">
<img src="{% static 'posts/images/wasp.png' %}" alt="WASp">
```

---

## 🔄 Flujo de una Petición HTTP

### Ejemplo: Usuario crea un nuevo post

```
1. Usuario hace clic en "Crear Post"
   ↓
2. GET /posts/new/
   ↓
3. urls.py → views.new()
   ↓
4. views.new() crea PostForm() y renderiza new.html
   ↓
5. Usuario ve el formulario HTML y lo completa
   ↓
6. Usuario hace clic en "Publicar"
   ↓
7. POST /posts/create/ con los datos del formulario
   ↓
8. urls.py → views.create()
   ↓
9. views.create() valida PostForm
   ↓
10. Si es válido: Post.create_post() guarda en BD
    ↓
11. redirect a /posts/ (patrón POST-REDIRECT-GET)
    ↓
12. GET /posts/ → views.index() → muestra lista actualizada
```

**Diagrama visual**:

```
┌─────────────┐         ┌──────────────┐         ┌──────────┐
│   Browser   │────────▶│  urls.py     │────────▶│ views.py │
│  (Cliente)  │◀────────│ (Enrutador)  │◀────────│(Control) │
└─────────────┘         └──────────────┘         └────┬─────┘
      ▲                                               │
      │                                               ▼
      │                                          ┌─────────┐
      │                                          │forms.py │
      │                                          │(Validar)│
      │                                          └────┬────┘
      │                                               │
      │                                               ▼
┌─────┴────────┐                              ┌──────────────┐
│ templates/   │                              │  models.py   │
│  (Vista)     │◀─────────────────────────────│  (Modelo)    │
└──────────────┘                              └──────┬───────┘
                                                     │
                                                     ▼
                                               ┌──────────────┐
                                               │  Base de     │
                                               │    Datos     │
                                               └──────────────┘
```

---

## ➕ Cómo Añadir Nuevas Funcionalidades

### Checklist para nueva feature:

#### ✅ 1. Definir el Modelo (`models.py`)

- ¿Necesito un modelo nuevo o modificar uno existente?
- ¿Qué campos necesito?
- ¿Qué métodos de negocio debo añadir?

```python
# Ejemplo: Añadir campo para marcar posts favoritos
class Post(models.Model):
    # ... campos existentes ...
    favorited_by = models.ManyToManyField(
        User,
        related_name='favorite_posts',
        blank=True
    )

    def is_favorited_by(self, user):
        return self.favorited_by.filter(id=user.id).exists()
```

#### ✅ 2. Crear/Actualizar Formulario (`forms.py`)

- ¿Necesito un formulario para esta feature?
- ¿Qué validaciones aplicar?

```python
class FavoriteForm(forms.Form):
    # Formulario simple sin campos, solo para CSRF
    pass
```

#### ✅ 3. Implementar Controlador (`views.py`)

- ¿Qué acción HTTP necesito? (GET, POST, etc.)
- ¿Necesito autenticación?
- ¿Qué respuesta devolver? (HTML, JSON, redirect)

```python
@login_required
@require_http_methods(["POST"])
def toggle_favorite(request, post_id):
    """Marcar/desmarcar como favorito"""
    post = get_object_or_404(Post, id=post_id)
    user = request.user

    if post.is_favorited_by(user):
        post.favorited_by.remove(user)
        messages.info(request, "Post eliminado de favoritos")
    else:
        post.favorited_by.add(user)
        messages.success(request, "Post añadido a favoritos")

    return redirect('posts_show', post_id=post.id)
```

#### ✅ 4. Crear/Actualizar Template (`templates/`)

- ¿Necesito una vista nueva o modificar una existente?
- ¿Qué datos mostrar?
- ¿Qué formularios incluir?

```django
<!-- En show.html -->
<form method="POST" action="{% url 'posts_toggle_favorite' post.id %}">
    {% csrf_token %}
    {% if post.is_favorited_by request.user %}
        <button type="submit">⭐ Quitar de Favoritos</button>
    {% else %}
        <button type="submit">☆ Añadir a Favoritos</button>
    {% endif %}
</form>
```

#### ✅ 5. Añadir Ruta (`urls.py`)

- ¿Qué URL usar?
- ¿Sigue convención RESTful?

```python
urlpatterns = [
    # ... rutas existentes ...
    path('posts/<int:post_id>/favorite/',
         views.toggle_favorite,
         name='posts_toggle_favorite'),
]
```

#### ✅ 6. Migrar Base de Datos

```bash
python manage.py makemigrations
python manage.py migrate
```

#### ✅ 7. Añadir Estilos (`static/`)

```css
/* En styles.css */
.favorite-btn {
  background-color: gold;
  border: none;
  padding: 8px 16px;
  cursor: pointer;
}
```

---

## 💡 Ejemplos Prácticos

### Ejemplo 1: Sistema de Votos (Upvote/Downvote)

#### Modelo:

```python
class Post(models.Model):
    upvotes = models.ManyToManyField(User, related_name='upvoted_posts')
    downvotes = models.ManyToManyField(User, related_name='downvoted_posts')

    def total_votes(self):
        return self.upvotes.count() - self.downvotes.count()
```

#### Controlador:

```python
@login_required
def upvote(request, post_id):
    post = get_object_or_404(Post, id=post_id)
    user = request.user

    # Quitar downvote si existe
    if post.downvotes.filter(id=user.id).exists():
        post.downvotes.remove(user)

    # Toggle upvote
    if post.upvotes.filter(id=user.id).exists():
        post.upvotes.remove(user)
    else:
        post.upvotes.add(user)

    return redirect('posts_show', post_id=post.id)
```

#### Vista (Template):

```django
<div class="votes">
    <form method="POST" action="{% url 'posts_upvote' post.id %}">
        {% csrf_token %}
        <button type="submit">👍 {{ post.upvotes.count }}</button>
    </form>

    <span>{{ post.total_votes }} votos</span>

    <form method="POST" action="{% url 'posts_downvote' post.id %}">
        {% csrf_token %}
        <button type="submit">👎 {{ post.downvotes.count }}</button>
    </form>
</div>
```

---

### Ejemplo 2: API REST JSON

#### Controlador:

```python
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt

def api_index(request):
    """GET /api/posts/ → JSON con todos los posts"""
    posts = Post.find_all()

    data = {
        'posts': [
            {
                'id': post.id,
                'title': post.title,
                'url': post.url,
                'body': post.body,
                'votes': post.total_votes(),
                'created_at': post.created_at.isoformat(),
            }
            for post in posts
        ]
    }

    return JsonResponse(data, safe=False)

@csrf_exempt
def api_create(request):
    """POST /api/posts/create/ → Crear post desde JSON"""
    if request.method != 'POST':
        return JsonResponse({'error': 'Method not allowed'}, status=405)

    import json
    data = json.loads(request.body)

    # Validar datos
    if not data.get('title'):
        return JsonResponse({'error': 'Title required'}, status=400)

    # Crear post
    user = User.objects.first()
    post = Post.create_post(
        title=data['title'],
        user=user,
        url=data.get('url'),
        body=data.get('body')
    )

    return JsonResponse({
        'id': post.id,
        'title': post.title,
        'message': 'Post created successfully'
    }, status=201)
```

---

## 🎓 Buenas Prácticas

### ✅ DO - Hacer

1. **Separar responsabilidades**: Lógica de negocio en modelos, lógica de flujo en views
2. **Usar nombres descriptivos**: `create_post()` mejor que `create()`
3. **Validar siempre**: Usar formularios para validar entrada
4. **POST-REDIRECT-GET**: Después de POST exitoso, hacer redirect
5. **CSRF protection**: Siempre usar `{% csrf_token %}` en forms
6. **Mensajes al usuario**: Usar `messages` para feedback
7. **Autenticación**: Usar `@login_required` cuando sea necesario
8. **Dry code**: No repetir lógica, usar métodos del modelo

### ❌ DON'T - Evitar

1. **Lógica en templates**: No poner lógica de negocio en HTML
2. **SQL directo**: Usar ORM de Django, no queries manuales
3. **Hardcodear URLs**: Usar `{% url 'nombre' %}` en vez de `/posts/1/`
4. **Ignorar validaciones**: Siempre validar con formularios
5. **Mezclar HTML y JSON**: Crear vistas separadas para API
6. **Commits con secretos**: Usar `.env` para credenciales
7. **Ignorar migraciones**: Siempre hacer `makemigrations` tras cambios en models

---

## � Documentación Adicional

Para información específica sobre diferentes módulos del proyecto:

- **[AUTENTICACION_MVC.md](AUTENTICACION_MVC.md)**: Sistema completo de autenticación con Google OAuth2
- **[REFACTORIZACION_AUTH.md](REFACTORIZACION_AUTH.md)**: Resumen de cambios en autenticación

---

## �🔗 Referencias

- [Documentación Django](https://docs.djangoproject.com/)
- [Django MVC Pattern](https://docs.djangoproject.com/en/5.0/faq/general/#django-appears-to-be-a-mvc-framework-but-you-call-the-controller-the-view-and-the-view-the-template-how-come-you-don-t-use-the-standard-names)
- [RESTful routing](https://restfulapi.net/)
- [Django Best Practices](https://django-best-practices.readthedocs.io/)
- [django-allauth Documentation](https://django-allauth.readthedocs.io/)

---

## 👥 Contribuciones

Este documento debe actualizarse cuando:

- Se añadan nuevos componentes al proyecto
- Se cambien patrones de arquitectura
- Se implementen nuevas features significativas

---

**Última actualización**: 6 de noviembre de 2025  
**Versión**: 1.0  
**Equipo**: WASps - ASW 2025
