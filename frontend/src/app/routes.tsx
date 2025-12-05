import { createBrowserRouter, RouteObject } from 'react-router-dom'

const routes: RouteObject[] = [
  {
    path: '/',
    element: <div>Home Page (próximamente)</div>,
  },
  {
    path: '/login',
    element: <div>Login Page (próximamente)</div>,
  },
]

export const router = createBrowserRouter(routes)