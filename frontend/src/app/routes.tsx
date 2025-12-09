import { createBrowserRouter, RouteObject } from 'react-router-dom'
import ProtectedRoute from '@/shared/components/ProtectedRoute'

// Rutas públicas (sin importar aún, las crearemos después)
// Por ahora usamos placeholders para testing

const routes: RouteObject[] = [
  // ===== RUTAS PÚBLICAS =====
  {
    path: '/',
    element: <div className="p-8"><h1>Home Page (próximamente)</h1></div>,
  },
  {
    path: '/login',
    element: <div className="p-8"><h1>Login Page (próximamente)</h1></div>,
  },
  {
    path: '/register',
    element: <div className="p-8"><h1>Register Page (próximamente)</h1></div>,
  },
  {
    path: '/communities',
    element: <div className="p-8"><h1>Communities Page (próximamente)</h1></div>,
  },
  {
    path: '/communities/:id',
    element: <div className="p-8"><h1>Community Detail Page (próximamente)</h1></div>,
  },
  {
    path: '/posts/:id',
    element: <div className="p-8"><h1>Post Detail Page (próximamente)</h1></div>,
  },

  // ===== RUTAS PROTEGIDAS =====
  {
    path: '/profile',
    element: (
      <ProtectedRoute>
        <div className="p-8"><h1>Profile Page (próximamente)</h1></div>
      </ProtectedRoute>
    ),
  },
  {
    path: '/profile/edit',
    element: (
      <ProtectedRoute>
        <div className="p-8"><h1>Profile Edit Page (próximamente)</h1></div>
      </ProtectedRoute>
    ),
  },
  {
    path: '/posts/new',
    element: (
      <ProtectedRoute>
        <div className="p-8"><h1>Create Post Page (próximamente)</h1></div>
      </ProtectedRoute>
    ),
  },
  {
    path: '/posts/:id/edit',
    element: (
      <ProtectedRoute>
        <div className="p-8"><h1>Edit Post Page (próximamente)</h1></div>
      </ProtectedRoute>
    ),
  },
  {
    path: '/communities/new',
    element: (
      <ProtectedRoute>
        <div className="p-8"><h1>Create Community Page (próximamente)</h1></div>
      </ProtectedRoute>
    ),
  },

  // ===== RUTA 404 =====
  {
    path: '*',
    element: <div className="p-8"><h1>404 - Página no encontrada</h1></div>,
  },
]

export const router = createBrowserRouter(routes)
