import type { ReactElement } from 'react'
import { createBrowserRouter, RouteObject, Outlet } from 'react-router-dom'
import ProtectedRoute from '@/shared/components/ProtectedRoute'
import { Navbar } from '@/shared/components/Navbar'
import { Footer } from '@/shared/components/Footer'

// Importaciones de páginas (simuladas o reales)
import { FeedPage } from '@/features/posts/pages/FeedPage'
import { CreatePostPage } from '@/features/posts/pages/CreatePostPage'
import { PostDetailPage } from '@/features/posts/pages/PostDetailPage'
import { EditPostPage } from '@/features/posts/pages/EditPostPage'
import LoginPage from '@/features/accounts/pages/LoginPage'
import PostsList from '@/features/posts/pages/PostsList'
import { CreatePostPage } from '@/features/posts/pages/CreatePostPage'
import { PostDetailPage } from '@/features/posts/pages/PostDetailPage'
import { EditPostPage } from '@/features/posts/pages/EditPostPage'
import LoginPage from '@/features/accounts/pages/LoginPage'
import { CommunitiesList } from '@/features/communities/pages/CommunitiesList'
import { CreateCommunityPage } from '@/features/communities/pages/CreateCommunityPage'; 
import { CommunityDetail } from '@/features/communities/pages/CommunityDetail'
import { ProfilePage, EditProfilePage } from '@/features/accounts'

// 1. Layout Principal: Contiene el Navbar, contenido, y Footer
// eslint-disable-next-line react-refresh/only-export-components
const MainLayout = (): ReactElement => (
  <div className="app-container">
    <Navbar />
    <div className="main-layout">
      <main>
        {/* Las rutas hijas se renderizan aquí dinámicamente */}
        <Outlet />
      </main>
    </div>
    <Footer />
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
        element: <FeedPage />,
      },
      {
        path: '/communities',
        element: <CommunitiesList />, // <-- Aquí conectas tu componente real
      },
      {
        // Nota: Cambiado a :slug como recomendación, pero puedes dejar :id si prefieres
        path: '/communities/:slug',
        element: <div className="p-8"><h1>Community Detail Page</h1></div>,
      },
      {
        path: '/posts/:id',
        element: <PostDetailPage />,
      },
      {
        path: '/users/:username/edit',
        element: (
          <ProtectedRoute>
            <EditProfilePage />
          </ProtectedRoute>
        ),
      },
      {
        path: '/users/:username',
        element: <ProfilePage />,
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
            path: '/posts/new',
            element: <CreatePostPage />,
          },
          {
            path: '/posts/:id/edit',
            element: <EditPostPage />,
          },
          {
            path: '/communities/new',
            element: <CreateCommunityPage />, 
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
