# 📚 Frontend

## 🗂️ Estructura del Proyecto

### 📌 Qué va en cada carpeta de la estructura

| Carpeta/Archivo | Contenido | Función |
|---------|-----------|---------|
| **src/app/** | Configuración global | Punto de control central de la aplicación |
| **App.tsx** | Componente raíz | Envuelve toda la aplicación con Router |
| **App.css** | Estilos globales | Estilos generales de la app |
| **routes.tsx** | Definición de rutas | Configuración del router y rutas principales |
| **store.ts** | State global (Zustand) | Gestión de estado compartido (usuario, auth, etc) |
| **src/features/** | Features independientes | Cada feature es una mini-app (posts, comments, etc) |
| **src/shared/** | Código compartido | Componentes, hooks, servicios reutilizables |
| **src/main.tsx** | Punto de entrada | Renderiza la app en el DOM |
| **src/index.css** | Estilos base | CSS base y variables de color/tamaño |
| **shared/components/** | Componentes reutilizables | Button, Input, Modal, Navbar, Layout, etc |
| **shared/hooks/** | Custom hooks globales | useFetch, useApi, useLocalStorage, etc |
| **shared/services/** | Servicios compartidos | api.ts (cliente HTTP con axios e interceptores) |
| **shared/utils/** | Funciones de utilidad | Funciones puras y helpers (formatters, validators) |
| **shared/types/** | Tipos globales | Interfaces compartidas entre features |
| **shared/styles/** | CSS global | Variables, reset, tipografía global |
| **shared/assets/** | Recursos estáticos | Imágenes, iconos, fuentes |
| **vite.config.ts** | Configuración Vite | Alias, proxy, puerto, plugins |
| **tsconfig.json** | Configuración TypeScript | Tipos, strict mode, paths alias |
| **package.json** | Dependencias | Lista de paquetes y scripts |

---

## 📁 Estructura de un Feature
### 📌 Qué va en cada carpeta del feature

| Carpeta | Contenido | Ejemplos |
|---------|-----------|----------|
| **components/** | Componentes React reutilizables del feature | `PostCard.tsx`, `PostForm.tsx`, `CommentList.tsx` |
| **pages/** | Páginas completas del feature | `HomePage.tsx`, `PostDetailPage.tsx`, `EditPostPage.tsx` |
| **hooks/** | Custom hooks con lógica de negocio | `usePosts.ts`, `usePostForm.ts`, `useComments.ts` |
| **services/** | Llamadas a API (requests HTTP) | `postService.ts`, `commentService.ts` |
| **types/** | Tipos e interfaces TypeScript | `index.ts` exportando `Post`, `Comment`, interfaces |

### 📝 Ejemplo: Feature `posts`

```
features/posts/
├── components/
│   ├── PostCard.tsx           # Componente que muestra un post
│   ├── PostList.tsx           # Lista de posts
│   └── PostForm.tsx           # Formulario para crear/editar
├── pages/
│   ├── HomePage.tsx           # Página inicio (lista de posts)
│   ├── PostDetailPage.tsx     # Página detalle de un post
│   ├── CreatePostPage.tsx     # Página crear post
│   └── EditPostPage.tsx       # Página editar post
├── hooks/
│   ├── usePosts.ts            # Hook para obtener lista de posts
│   ├── usePost.ts             # Hook para obtener un post específico
│   └── usePostForm.ts         # Hook para lógica del formulario
├── services/
│   └── postService.ts         # Llamadas API: GET, POST, PUT, DELETE posts
├── types/
│   └── index.ts               # Exporta: Post, PostForm, etc
└── README.md
```

---

## 🚀 Cómo ejecutar la aplicación

### Instalación inicial (primera vez)

```bash
# Clonar/descargar el proyecto
cd frontend

# Instalar dependencias
npm install
```

### Ejecutar en desarrollo

```bash
# Desde la carpeta frontend/
npm run dev
```

**Output esperado:**
```
VITE v5.0.0  ready in 234 ms

➜  Local:   http://localhost:3000/
➜  Network: use --host to expose
```

**Abre en tu navegador:** `http://localhost:3000`

### Otros comandos útiles

```bash
# Ver errores de TypeScript
npm run type-check

# Formatear código
npm run format

# Build para producción
npm run build

# Ver preview de producción
npm run preview
```

---

## 📋 Checklist de desarrollo

Cuando crees un nuevo feature, sigue este orden:

1. **types/index.ts** - Define los tipos TypeScript (Post, User, etc)
2. **services/[feature]Service.ts** - Implementa llamadas a API
3. **hooks/use[Feature].ts** - Crea hooks con lógica de datos
4. **components/[Component].tsx** - Componentes visuales
5. **pages/[Page]Page.tsx** - Páginas que usan los componentes
6. **app/routes.tsx** - Añade las rutas en el router principal

---

## 🔗 Conexión con Backend

El backend Django debe estar corriendo en `http://localhost:8000`

Variables de entorno (en `.env.local`):
```env
VITE_API_BASE_URL=http://localhost:8000/api
VITE_API_TIMEOUT=10000
```

**Ejemplo:** Para obtener posts, usamos:
```bash
GET http://localhost:8000/api/posts/
```

---

## 💡 Tips rápidos

- **Importes limpios:** Usa `@/` en lugar de `../../../`
  - ✅ `import { PostCard } from '@/features/posts/components'`
  - ❌ `import { PostCard } from '../../../features/posts/components'`

- **Componentes reutilizables:** Ponlos en `shared/components`
- **Tipos globales:** En `shared/types`
- **Servicios API:** Cada feature tiene su `postService.ts`, `commentService.ts`, etc
- **HMR:** Cambios en código se reflejan automáticamente en el navegador

---

## 📞 Troubleshooting rápido

| Error | Solución |
|-------|----------|
| "Cannot find module '@/...'" | Verifica que `vite.config.ts` tiene alias configurado |
| "API connection refused" | Verifica que Django está corriendo en `localhost:8000` |
| Cambios no se reflejan | Reinicia con `npm run dev` |
| TypeScript errors | Ejecuta `npm run type-check` para ver los errores |
