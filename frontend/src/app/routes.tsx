import type { ReactNode } from 'react'
import { createBrowserRouter, RouteObject } from 'react-router-dom'
import ProtectedRoute from '@/shared/components/ProtectedRoute'
import { Navbar } from '@/shared/components/Navbar'
import PostsList from '@/features/posts/pages/PostsList'

// Layout principal con Navbar
// eslint-disable-next-line react-refresh/only-export-components
const MainLayout = ({ children }: { children: ReactNode }) => (
  <div>
    <Navbar />
    {children}
  </div>
)

const routes: RouteObject[] = [
  // ===== RUTAS PÚBLICAS =====
  {
    path: '/',
    element: (
      <MainLayout>
        <PostsList />
      </MainLayout>
    ),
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
    element: (
      <MainLayout>
        <div className="p-8"><h1>Communities Page (próximamente)</h1></div>
      </MainLayout>
    ),
  },
  {
    path: '/communities/:id',
    element: (
      <MainLayout>
        <div className="p-8"><h1>Community Detail Page (próximamente)</h1></div>
      </MainLayout>
    ),
  },
  {
    path: '/posts/:id',
    element: (
      <MainLayout>
        <div className="p-8"><h1>Post Detail Page (próximamente)</h1></div>
      </MainLayout>
    ),
  },

  // ===== RUTAS PROTEGIDAS =====
  {
    path: '/profile',
    element: (
      <MainLayout>
        <ProtectedRoute>
          <div className="p-8"><h1>Profile Page (próximamente)</h1></div>
        </ProtectedRoute>
      </MainLayout>
    ),
  },
  {
    path: '/profile/edit',
    element: (
      <MainLayout>
        <ProtectedRoute>
          <div className="p-8"><h1>Profile Edit Page (próximamente)</h1></div>
        </ProtectedRoute>
      </MainLayout>
    ),
  },
  {
    path: '/posts/new',
    element: (
      <MainLayout>
        <ProtectedRoute>
          <div className="p-8"><h1>Create Post Page (próximamente)</h1></div>
        </ProtectedRoute>
      </MainLayout>
    ),
  },
  {
    path: '/posts/:id/edit',
    element: (
      <MainLayout>
        <ProtectedRoute>
          <div className="p-8"><h1>Edit Post Page (próximamente)</h1></div>
        </ProtectedRoute>
      </MainLayout>
    ),
  },
  {
    path: '/communities/new',
    element: (
      <MainLayout>
        <ProtectedRoute>
          <div className="p-8"><h1>Create Community Page (próximamente)</h1></div>
        </ProtectedRoute>
      </MainLayout>
    ),
  },

  // ===== RUTA 404 =====
  {
    path: '*',
    element: <div className="p-8"><h1>404 - Página no encontrada</h1></div>,
  },
]

export const router = createBrowserRouter(routes)
