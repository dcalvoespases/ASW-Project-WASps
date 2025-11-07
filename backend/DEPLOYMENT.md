# 🚀 Guía de Despliegue en Producción

## Configuración de Base de Datos

### Desarrollo (SQLite)

Por defecto, el proyecto usa SQLite en desarrollo. No necesitas configurar nada adicional.

```bash
# En .env (o sin DATABASE_URL)
DEBUG=True
# DATABASE_URL no configurado = usa SQLite automáticamente
```

### Producción (PostgreSQL)

1. **Instalar psycopg2** (ya incluido en requirements.txt)

2. **Configurar variables de entorno**:

```bash
# .env en producción
DEBUG=False
DATABASE_URL=postgresql://usuario:contraseña@host:puerto/nombre_bd
DJANGO_SECRET_KEY=tu-clave-secreta-de-produccion
GOOGLE_CLIENT_ID=tu-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=tu-client-secret
ALLOWED_HOSTS=tu-dominio.com,www.tu-dominio.com
```

3. **Ejemplo con Railway/Render/Heroku**:

```bash
# La variable DATABASE_URL se genera automáticamente
# Solo necesitas configurar:
DEBUG=False
DJANGO_SECRET_KEY=clave-segura-aleatoria
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
```

## Configuración de Google OAuth en Producción

1. Ve a [Google Cloud Console](https://console.cloud.google.com/apis/credentials)
2. Edita tu Client ID OAuth 2.0
3. Agrega en **Authorized JavaScript origins**:
   - `https://tu-dominio.com`
4. Agrega en **Authorized redirect URIs**:
   - `https://tu-dominio.com/accounts/google/login/callback/`

## Migraciones de Base de Datos

```bash
# En producción, después de desplegar
python manage.py migrate

# Crear superusuario (opcional)
python manage.py createsuperuser
```

## Checklist de Producción

- [ ] `DEBUG=False` en variables de entorno
- [ ] `DATABASE_URL` configurado con PostgreSQL
- [ ] `DJANGO_SECRET_KEY` diferente al de desarrollo
- [ ] `ALLOWED_HOSTS` configurado con tu dominio
- [ ] Google OAuth configurado con dominio de producción
- [ ] Archivos estáticos recolectados: `python manage.py collectstatic`
- [ ] Migraciones aplicadas: `python manage.py migrate`
- [ ] Usar servidor WSGI (gunicorn) configurado en Procfile

## Verificar Configuración

```bash
# Verificar que está usando PostgreSQL
python manage.py dbshell
# Deberías ver el prompt de PostgreSQL (postgres=#)

# Verificar variables de entorno
python -c "import os; from dotenv import load_dotenv; load_dotenv(); print('DEBUG:', os.getenv('DEBUG')); print('DATABASE_URL:', os.getenv('DATABASE_URL')[:30]+'...')"
```
