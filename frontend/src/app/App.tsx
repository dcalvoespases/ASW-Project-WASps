import { useEffect } from 'react'
import { RouterProvider } from 'react-router-dom'
import { router } from './routes'
import { useAuthStore } from './store'
import './App.css'
import '../shared/styles/search.css'

function App() {
  // Cargar usuario desde localStorage al iniciar
  useEffect(() => {
    const token = localStorage.getItem('access_token')
    if (token) {
      const { loadUserFromToken } = useAuthStore.getState()
      loadUserFromToken(token)
      console.log('📝 Usuario cargado desde localStorage')
    }
  }, [])

  return <RouterProvider router={router} />
}

export default App
