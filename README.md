# 🐝 WASps — Web Application Sharing Posts  
### ASW · Q1 (2025)


## 🧑‍💻 Equipo de desarrollo

- **David Lozano García**
- **Arnau Costa Serra**
- **David Calvo Espases**
- **Hajweria Hussain Shaheen**

---

## 🚀 Enlaces del proyecto

- **Aplicación desplegada:**  
   https://wasps.up.railway.app/

- **Taiga (gestión del proyecto):**  
   https://tree.taiga.io/project/dcalvoespases-asw2526q1-pd13a/timeline

---

## ⚙️ Instrucciones para demo local y deploy en Railway

Hemos implementado un sistema de sincronización automática de usuarios Mock entre frontend y backend. El flujo es el siguiente:

### 📋 Flujo de Sincronización de Mock Users

- **Fuente única de verdad**: `dev/mock_users.json` (en la raíz del repo)
  - Contiene definiciones de usuarios: `email`, `username`, `name`, `api_key`
  
- **Frontend** (`npm run gen:mock-users`):
  - Genera automáticamente `src/shared/constants/mockUsers.ts` desde `dev/mock_users.json`
  - Se ejecuta automáticamente al correr `npm run dev` o `npm run build`
  - El archivo generado incluye helpers (`getMockUserByUsername`, `getMockUserByToken`)
  
- **Backend** (`python manage.py sync_mock_users`):
  - Lee `dev/mock_users.json` y crea/actualiza usuarios en la BD con los `api_key` predefinidos
  - Comando: `python manage.py sync_mock_users --file ../dev/mock_users.json`

### 🚀 Setup Local

#### Backend

```bash
cd backend
source env/bin/activate  # o tu venv
pip install -r requirements.txt
python manage.py migrate
python manage.py sync_mock_users
python manage.py runserver
```

#### Frontend

```bash
cd frontend
npm install
npm run dev
```

- Esto ejecuta `npm run gen:mock-users` automáticamente (genera `mockUsers.ts`)
- Abre http://localhost:3000
- Selecciona un usuario mock en el **Dropdown de la Navbar**
- El token se guarda en `localStorage` y se envía como `Authorization: Api-Key <token>` en cada request

### 🌐 Deploy en Railway

Configuramos un `Procfile` en la raíz del repo que ejecuta automáticamente:

```
web: python backend/manage.py migrate && python backend/manage.py sync_mock_users && gunicorn reddit_project.wsgi:application --chdir backend
```

Esto asegura que en cada deploy:
1. Se ejecuten las migraciones
2. Los usuarios mock se sincronicen desde `dev/mock_users.json`
3. La aplicación se inicie correctamente

### ✅ Verificación

Para probar que todo funciona:

```bash
# Terminal 1: Backend
cd backend && python manage.py runserver

# Terminal 2: Frontend
cd frontend && npm run dev
```

Luego en la UI:
1. Abre http://localhost:3000
2. Selecciona un usuario en el Dropdown
3. Navega a cualquier endpoint (ej: `/`) 
4. Backend debería aceptar el `Authorization: Api-Key <token>`

### 📝 Nota de Seguridad

Estos tokens Mock son **solo para desarrollo/demo**. No uses tokens de producción en el repositorio. En producción, usar Google OAuth o JWT de verdad.


