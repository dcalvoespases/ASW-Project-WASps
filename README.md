# Proyecto Django - Guía rápida para desarrolladores

Este archivo contiene los **comandos principales** y explicaciones para trabajar en este proyecto Django. Síguelos para configurar tu entorno, lanzar el servidor, gestionar la base de datos y usuarios.

---

## 1. Preparar el entorno de desarrollo

1. Clona el repositorio:
   ```
   git clone https://github.com/asw2526q1-pd13a/WASps.git
   cd backend
   ```
2. Crea y activa el entorno virtual:
   ```
   python3 -m venv env
   source env/bin/activate  # En Windows: env\Scripts\activate
   ```
3. Instala las dependencias:
   ```
   pip install -r requirements.txt
   ```

---

## 2. Crear el archivo .env para desarrollo local

Para trabajar de forma segura y cómoda en local, **crea tu propio archivo `.env` en la carpeta `backend`**.  
Este archivo contendrá las variables sensibles (clave secreta, base de datos, modo debug, credenciales OAuth) para que puedas arrancar Django correctamente.

### Pasos:

1. **Copia el archivo de ejemplo:**

   ```bash
   cp .env.example .env
   ```

2. **Edita `.env` y configura tus valores:**

   ```bash
   # Django
   DJANGO_SECRET_KEY=genera-una-clave-secreta-unica
   DEBUG=True

   # Base de datos (dejar comentado para usar SQLite en desarrollo)
   # DATABASE_URL=postgresql://user:password@localhost:5432/wasps_db

   # Google OAuth (obtener en console.cloud.google.com)
   GOOGLE_CLIENT_ID=tu-client-id.apps.googleusercontent.com
   GOOGLE_CLIENT_SECRET=tu-client-secret
   ```

3. **Genera tu clave secreta única** ejecutando:
   ```bash
   python -c 'from django.core.management.utils import get_random_secret_key; print(get_random_secret_key())'
   ```

### Configuración de Base de Datos:

- **Desarrollo**: Sin `DATABASE_URL` → usa SQLite automáticamente (db.sqlite3)
- **Producción**: Con `DATABASE_URL` → usa PostgreSQL

> **⚠️ Importante:**
>
> - El archivo `.env` ya está incluido en `.gitignore`, así que nunca se subirá al repositorio.
> - Cada desarrollador debe crear su propio `.env` con su propia clave secreta.
> - Nunca compartas tu archivo `.env` ni lo subas a ningún repositorio.

---

## 3. Gestionar la base de datos

1. Realizar migraciones iniciales (prepara las tablas en la BD):
   ```
   python manage.py makemigrations
   ```
2. Aplicar las migraciones (crea/modifica las tablas en la base de datos):
   ```
   python manage.py migrate
   ```
3. Ver el estado y las tablas de la BD (abrir la consola de base de datos):
   ```
   python manage.py dbshell
   # SQLite: .tables — muestra todas las tablas
   # SQLite: PRAGMA table_info(<nombre_tabla>) — muestra estructura de una tabla
   ```
4. Inspeccionar modelos en la BD real (útil para bases existentes):
   ```
   python manage.py inspectdb
   ```

---

## 4. Crear un superusuario (admin)

1. Crear un superusuario para acceder al panel de administración:
   ```
   python manage.py createsuperuser
   ```

---

## 5. Ejecutar la aplicación localmente

1. Arrancar el servidor de desarrollo:
   ```
   python manage.py runserver
   ```

Accede luego a [http://localhost:8000](http://localhost:8000)

---

## 6. Gestionar dependencias

1. Añadir un nuevo paquete:
   ```
   pip install <paquete>
   pip freeze > requirements.txt  # Actualiza el listado de dependencias
   ```
2. Instalar las dependencias desde requirements.txt:
   ```
   pip install -r requirements.txt
   ```

---

## 7. Panel de administración de Django

- Accede a: [http://localhost:8000/admin](http://localhost:8000/admin)
- Desde allí puedes gestionar usuarios, grupos, posts, y las apps registradas.

---

## 8. Migraciones y modelos

- ¿Modificas el modelo (`models.py`)?
  - Haz migraciones (`makemigrations`)
  - Aplica migraciones (`migrate`)
  - ¡Nunca olvides estos pasos tras cambiar los modelos!

---
