# 🔐 Sistema de Autenticación - Solo Google OAuth2

## ⚠️ IMPORTANTE

Este proyecto usa **EXCLUSIVAMENTE Google OAuth2** para autenticación.

❌ **NO se permite**:

- Registro con email/contraseña
- Login con email/contraseña
- Creación manual de usuarios (excepto superuser para admin)

✅ **Solo se permite**:

- Login con Google OAuth2
- Registro automático desde Google

---

## 🎯 Configuración Simplificada

### Autenticación MVC - Solo Google

```
┌─────────────────────────────────────────────────────────┐
│         AUTENTICACIÓN SOLO GOOGLE OAUTH2                 │
└─────────────────────────────────────────────────────────┘

Usuario → Botón "Login con Google" → Google OAuth → Callback → Crear/Login Usuario
                                         ↓
                              CustomSocialAccountAdapter
                                         ↓
                                   CustomUser
                                         ↓
                                 Redirigir a Home
```

---

## 📁 Estructura de Archivos

```
backend/accounts/
├── models.py              # 🗄️ MODELO: CustomUser (solo para Google OAuth)
├── views.py               # 🎮 CONTROLADOR: login_view, logout_view, profile_view
├── forms.py               # 📝 FORMULARIO: Solo ProfileUpdateForm
├── adapters.py            # 🔌 ADAPTER: CustomSocialAccountAdapter (Google OAuth)
├── admin.py               # 👨‍💼 ADMIN: Panel de administración
├── urls.py                # 🛣️ RUTAS: login, logout, profile (NO register)
└── templates/accounts/
    ├── base_auth.html     # Template base
    ├── login.html         # Solo botón de Google OAuth
    ├── profile.html       # Perfil de usuario
    └── logout_confirm.html
```

**Archivos eliminados**:

- ❌ `register.html` - No hay registro manual
- ❌ `CustomUserCreationForm` - No se usa
- ❌ `CustomAuthenticationForm` - No se usa
- ❌ `register_view()` - No existe

---

## 🛣️ Rutas Disponibles

### Rutas de accounts/urls.py

| Método   | URL                  | Vista          | Descripción                   |
| -------- | -------------------- | -------------- | ----------------------------- |
| GET      | `/accounts/login/`   | `login_view`   | Muestra botón de Google OAuth |
| GET/POST | `/accounts/logout/`  | `logout_view`  | Cierra sesión                 |
| GET/POST | `/accounts/profile/` | `profile_view` | Ver/editar perfil             |

### Rutas de django-allauth (Google OAuth)

| Método | URL                                | Descripción                      |
| ------ | ---------------------------------- | -------------------------------- |
| GET    | `/accounts/google/login/`          | Inicia OAuth con Google          |
| GET    | `/accounts/google/login/callback/` | Callback después de autorización |

---

## 🔄 Flujo de Autenticación

### Único flujo: Login con Google OAuth2

```
1. Usuario accede a /accounts/login/
   ↓
2. Ve página con botón "Iniciar Sesión con Google"
   ↓
3. Click en botón
   ↓
4. Redirige a /accounts/google/login/
   ↓
5. django-allauth redirige a Google OAuth consent screen
   ↓
6. Usuario autoriza la aplicación en Google
   ↓
7. Google redirige a /accounts/google/login/callback/?code=...
   ↓
8. django-allauth procesa callback:
   a) Intercambia code por access_token
   b) Obtiene datos del usuario de Google API
   c) CustomSocialAccountAdapter.pre_social_login()
      - Busca usuario existente por email
      - Si existe y no tiene google_id → Vincula cuenta
      - Si no existe → Continúa con creación
   d) CustomSocialAccountAdapter.populate_user()
      - Extrae: email, first_name, last_name, google_id, avatar_url
   e) CustomSocialAccountAdapter.save_user()
      - Guarda CustomUser en BD con datos de Google
   f) login(request, user)
   ↓
9. Redirige a HOME (/)
   ↓
10. Usuario autenticado con datos de Google
```

**Diagrama simplificado**:

```
Usuario → Login Page → Google OAuth → Callback → CustomUser creado → Home
          (solo botón)                            (auto-signup)
```

---

## ⚙️ Configuración (settings.py)

```python
# Usuario personalizado
AUTH_USER_MODEL = 'accounts.CustomUser'

# IMPORTANTE: Solo Google OAuth2
SOCIALACCOUNT_AUTO_SIGNUP = True  # Auto-crear cuenta desde Google
SOCIALACCOUNT_ONLY = True  # Solo login social
ACCOUNT_EMAIL_VERIFICATION = 'none'  # Google ya verifica

# Adapter personalizado
SOCIALACCOUNT_ADAPTER = 'accounts.adapters.CustomSocialAccountAdapter'

# Configuración de Google
SOCIALACCOUNT_PROVIDERS = {
    'google': {
        'APP': {
            'client_id': os.getenv('GOOGLE_CLIENT_ID'),
            'secret': os.getenv('GOOGLE_CLIENT_SECRET'),
        },
        'SCOPE': ['profile', 'email'],
        'AUTH_PARAMS': {'access_type': 'online'},
    }
}

# Redirecciones
LOGIN_REDIRECT_URL = '/'
ACCOUNT_LOGOUT_REDIRECT_URL = '/'
LOGIN_URL = '/accounts/login/'
```

---

## 🗄️ Modelo CustomUser

Solo campos relevantes para Google OAuth:

```python
class CustomUser(AbstractUser):
    email = models.EmailField(unique=True)  # De Google
    google_id = models.CharField(unique=True)  # ID de Google
    avatar_url = models.URLField()  # Foto de perfil de Google
    first_name = models.CharField()  # De Google
    last_name = models.CharField()  # De Google

    USERNAME_FIELD = 'email'

    # Métodos útiles
    def has_google_auth(self):
        return bool(self.google_id)

    def get_display_name(self):
        return f"{self.first_name} {self.last_name}" or self.email
```

**Todos los usuarios tienen**:

- ✅ `google_id` (obligatorio)
- ✅ `avatar_url` (de Google)
- ✅ Email verificado por Google

---

## 🖼️ Template de Login

Simplificado al máximo:

```django
<!-- login.html -->
<h1>Bienvenido a WASps 🐝</h1>
<p>Inicia sesión con tu cuenta de Google</p>

<!-- Solo un botón -->
<a href="{% url 'google_login' %}" class="btn-google">
    <svg><!-- Logo de Google --></svg>
    Iniciar Sesión con Google
</a>

<p>🔒 Autenticación Segura con Google OAuth 2.0</p>
```

**No hay**:

- ❌ Formularios de email/password
- ❌ Link a "Registrarse"
- ❌ Opción de "Olvidé mi contraseña"

---

## 👨‍💼 Crear Superuser (Solo para Admin)

El superuser es la **única excepción** que se crea manualmente:

```bash
python manage.py createsuperuser
# Email: admin@example.com
# Password: ******
```

⚠️ **Importante**: El superuser NO tiene `google_id`, por lo que:

- ✅ Puede acceder a `/admin/`
- ❌ NO puede acceder a la aplicación normal (requiere Google OAuth)

---

## 🎨 Perfil de Usuario

El perfil permite editar:

- ✅ `first_name` (nombre)
- ✅ `last_name` (apellido)

**NO se puede editar**:

- ❌ `email` (viene de Google, readonly)
- ❌ `avatar_url` (se sincroniza automáticamente de Google)
- ❌ `google_id` (readonly)

---

## 🔒 Seguridad

### Ventajas de Solo Google OAuth

1. **Sin contraseñas**: No almacenamos contraseñas
2. **Autenticación delegada**: Google gestiona la seguridad
3. **Email verificado**: Google ya verificó el email
4. **2FA gratuito**: Si el usuario tiene 2FA en Google
5. **Menos superficie de ataque**: No hay endpoints de registro/login vulnerable

### Protecciones Implementadas

- ✅ `SOCIALACCOUNT_ONLY = True`: Solo login social
- ✅ `is_open_for_signup()`: Solo permite Google
- ✅ `is_auto_signup_allowed()`: Solo permite Google
- ✅ CSRF protection en todos los formularios
- ✅ HTTPS en producción

---

## 🧪 Testing

### Test Manual

1. **Iniciar servidor**

   ```bash
   python manage.py runserver
   ```

2. **Ir a login**

   ```
   http://127.0.0.1:8000/accounts/login/
   ```

3. **Verificar**

   - ✅ Solo se ve botón de Google
   - ❌ No hay formularios de email/password
   - ❌ No hay link a "Registrarse"

4. **Click en "Iniciar Sesión con Google"**

   - Redirige a Google
   - Autorizar aplicación
   - Redirige a home
   - Usuario creado automáticamente

5. **Verificar en /accounts/profile/**
   - Email (readonly)
   - Nombre y apellido (editables)
   - Avatar de Google (readonly)
   - Badge "Conectado con Google"

---

## 📊 Comparación: Antes vs Después

### ❌ ANTES (Sistema Completo)

```
Opciones de autenticación:
- Registro con email/password
- Login con email/password
- Login con Google OAuth
- Recuperación de contraseña
- Verificación de email

Archivos:
- CustomUserCreationForm
- CustomAuthenticationForm
- register_view()
- login_view() (con formulario)
- register.html
- login.html (con formulario)

Complejidad: ALTA
Mantenimiento: COMPLEJO
Seguridad: Responsabilidad propia
```

### ✅ DESPUÉS (Solo Google OAuth)

```
Opciones de autenticación:
- Login con Google OAuth (único método)

Archivos:
- ProfileUpdateForm (solo perfil)
- login_view() (solo muestra botón)
- logout_view()
- profile_view()
- login.html (solo botón)
- profile.html

Complejidad: BAJA
Mantenimiento: SIMPLE
Seguridad: Delegada a Google
```

---

## 🎯 Ventajas del Enfoque Actual

1. **Simplicidad**: Menos código, menos bugs
2. **Seguridad**: Google gestiona autenticación
3. **UX**: Un solo botón, menos fricción
4. **Mantenimiento**: Sin gestión de contraseñas
5. **Confianza**: Los usuarios confían en Google
6. **Móvil-friendly**: OAuth funciona bien en móviles

---

## 🚀 Despliegue en Railway

### Variables de entorno necesarias

```bash
# .env
GOOGLE_CLIENT_ID=tu-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=tu-client-secret
DJANGO_SECRET_KEY=tu-secret-key
DEBUG=False
DATABASE_URL=postgresql://...
```

### Authorized redirect URIs en Google Cloud Console

```
Desarrollo:
http://127.0.0.1:8000/accounts/google/login/callback/

Producción:
https://tu-app.up.railway.app/accounts/google/login/callback/
```

---

## 📚 Uso en el Código

### Verificar autenticación en templates

```django
{% if user.is_authenticated %}
    <p>Bienvenido, {{ user.get_display_name }}</p>
    <img src="{{ user.avatar_url }}" alt="Avatar">
    <a href="{% url 'accounts_profile' %}">Mi Perfil</a>
    <a href="{% url 'accounts_logout' %}">Cerrar Sesión</a>
{% else %}
    <a href="{% url 'accounts_login' %}">Iniciar Sesión con Google</a>
{% endif %}
```

### Requerir autenticación en vistas

```python
from django.contrib.auth.decorators import login_required

@login_required  # Redirige a /accounts/login/ si no autenticado
def create_post(request):
    user = request.user  # Usuario autenticado con Google
    # user.google_id siempre existe
    # user.avatar_url siempre existe
    # ...
```

---

## 🔗 Referencias

- [Google OAuth2](https://developers.google.com/identity/protocols/oauth2)
- [django-allauth Google Provider](https://django-allauth.readthedocs.io/en/latest/providers.html#google)
- [Social Authentication Best Practices](https://www.oauth.com/oauth2-servers/oauth-best-practices/)

---

**Última actualización**: 6 de noviembre de 2025  
**Versión**: 2.0 - Solo Google OAuth  
**Equipo**: WASps - ASW 2025
