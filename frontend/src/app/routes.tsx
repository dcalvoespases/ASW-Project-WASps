import type { ReactElement } from 'react'
import { createBrowserRouter, RouteObject, Outlet } from 'react-router-dom'
import ProtectedRoute from '@/shared/components/ProtectedRoute'
import { Navbar } from '@/shared/components/Navbar'

// Importaciones de páginas (simuladas o reales)
import PostsList from '@/features/posts/pages/PostsList'
import LoginPage from '@/features/accounts/pages/LoginPage'

// 1. Layout Principal: Contiene el Navbar y el Outlet donde se cargan las páginas
// eslint-disable-next-line react-refresh/only-export-components
const MainLayout = (): ReactElement => (
  <div className="min-h-screen bg-gray-50">
    <Navbar />
    <main className="container mx-auto py-4">
      {/* Las rutas hijas se renderizan aquí dinámicamente */}
      <Outlet />
    </main>
  </div>
)

const routes: RouteObject[] = [
  {
    // RUTA PADRE: Aplica el Layout a todos sus hijos
    element: <MainLayout />,
    children: [
      // ===== RUTAS PÚBLICAS (Hijas directas del Layout) =====
      {
        path: '/',
        element: <PostsList />,
      },
      {
        path: '/communities',
        element: <div className="p-8"><h1>Communities Page</h1></div>,
      },
      {
        // Nota: Cambiado a :slug como recomendación, pero puedes dejar :id si prefieres
        path: '/communities/:slug', 
        element: <div className="p-8"><h1>Community Detail Page</h1></div>,
      },
      {
        path: '/posts/:id',
        element: <div className="p-8"><h1>Post Detail Page</h1></div>,
      },

      // ===== RUTAS PROTEGIDAS (Hijas del Layout + Protegidas) =====
      // Creamos un "grupo" intermedio que verifica la autenticación
      {
        element: (
          <ProtectedRoute>
            <Outlet />
          </ProtectedRoute>
        ),
        children: [
          {
            path: '/profile',
            element: <div className="p-8"><h1>Profile Page</h1></div>,
          },
          {
            path: '/profile/edit',
            element: <div className="p-8"><h1>Profile Edit Page</h1></div>,
          },
          {
            path: '/posts/new',
            element: <div className="p-8"><h1>Create Post Page</h1></div>,
          },
          {
            path: '/posts/:id/edit',
            element: <div className="p-8"><h1>Edit Post Page</h1></div>,
          },
          {
            path: '/communities/new',
            element: <div className="p-8"><h1>Create Community Page</h1></div>,
          },
        ],
      },
    ],
  },

  // ===== RUTAS EXTERNAS (Sin Navbar) =====
  // Estas quedan fuera del bloque de MainLayout
  {
    path: '/login',
    element: <LoginPage />,
  },
  {
    path: '/register',
    element: <div className="p-8"><h1>Register Page (Redirección a Login)</h1></div>,
  },
  {
    path: '*',
    element: <div className="p-8 text-center text-red-500"><h1>404 - Página no encontrada</h1></div>,
  },
]

export const router = createBrowserRouter(routes)
