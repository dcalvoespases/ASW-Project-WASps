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

Hemos añadido un JSON con usuarios de desarrollo y un comando Django que crea/actualiza esos usuarios con `api_key` predefinidos. Esto permite que el frontend (que usa tokens mock) y el backend coincidan en cualquier entorno local o en el deploy de la demo.

1) Archivo con tokens de ejemplo: `dev/mock_users.json` (en la raíz del repo).

2) Comando Django para sincronizar los usuarios:

```bash
# desde la carpeta `backend` (ruta ejemplo)
python manage.py sync_mock_users --file ../dev/mock_users.json
```

3) Cómo ejecutar automáticamente en Railway (opcional):

- En Railway puedes añadir un "Release Command" para la aplicación backend. Usa este comando (ejecutado desde el directorio raíz del repo):

```bash
cd backend && python manage.py migrate && python manage.py sync_mock_users --file ../dev/mock_users.json
```

Esto hará que, tras desplegar, los usuarios de demo se creen/actualicen automáticamente y los `api_key` definidos en `dev/mock_users.json` funcionen con el frontend.

4) Probar localmente:

```bash
# activar virtualenv si aplica
cd backend
source env/bin/activate
pip install -r requirements.txt
python manage.py migrate
python manage.py sync_mock_users --file ../dev/mock_users.json
python manage.py runserver
```

Luego abre el frontend, selecciona un usuario mock en el selector y prueba endpoints protegidos; el backend debería aceptar `Authorization: Api-Key <token>`.

Nota: Mantén estos tokens solo para entornos de demo/desarrollo. No uses tokens de producción en el repositorio.


