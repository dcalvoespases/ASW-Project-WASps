# 🚀 Pasos para Desplegar en Railway

## Después de cada despliegue en producción:

### 1. Ejecutar migraciones

```bash
python manage.py migrate
```

### 2. Actualizar el Site con el dominio correcto

```bash
python manage.py update_site
```

Este comando actualizará el Site de Django con el dominio de Railway (`wasps.up.railway.app`).

### 3. Recolectar archivos estáticos

```bash
python manage.py collectstatic --noinput
```

## Variables de entorno necesarias en Railway:

- `DEBUG=False`
- `DJANGO_SECRET_KEY=tu-clave-secreta-de-produccion`
- `RAILWAY_PUBLIC_DOMAIN=wasps.up.railway.app`
- `DATABASE_URL=postgresql://...` (Railway lo crea automáticamente)
- `GOOGLE_CLIENT_ID=299728983088-...apps.googleusercontent.com`
- `GOOGLE_CLIENT_SECRET=GOCSPX-...`

## Configuración de Google OAuth:

En [Google Cloud Console](https://console.cloud.google.com/apis/credentials):

### Authorized redirect URIs:

```
https://wasps.up.railway.app/accounts/google/login/callback/
```

### Authorized JavaScript origins:

```
https://wasps.up.railway.app
```

⚠️ **IMPORTANTE**: Las URLs deben ser exactamente como se muestran (con HTTPS y barra final en callback).

## Verificar configuración:

Ejecuta en el shell de Django (producción):

```bash
python manage.py shell
```

```python
from django.contrib.sites.models import Site
site = Site.objects.get_current()
print(f"Domain: {site.domain}")
print(f"Name: {site.name}")
# Debe mostrar: Domain: wasps.up.railway.app
```

## Troubleshooting:

Si el login de Google sigue fallando con `redirect_uri_mismatch`:

1. Verifica que el Site esté actualizado: `python manage.py update_site`
2. Verifica las URLs en Google Cloud Console (copia-pega exactas)
3. Espera 1-2 minutos después de cambiar en Google Cloud Console
4. Limpia caché del navegador e intenta en ventana incógnito
