import { ReactNode, useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'

interface ProtectedRouteProps {
  children: ReactNode
}

/**
 * Componente que protege rutas requiriendo autenticación
 * Verifica el token en tiempo real
 */
export const ProtectedRoute = ({ children }: ProtectedRouteProps) => {
  const [token, setToken] = useState<string | null>(localStorage.getItem('access_token'))
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    // Función para verificar token cuando cambia
    const checkToken = () => {
      const currentToken = localStorage.getItem('access_token')
      setToken(currentToken)
      setIsLoading(false)
    }

    // Verificar inmediatamente
    checkToken()

    // Escuchar cambios en localStorage
    const handleStorageChange = () => {
      console.log('📝 localStorage cambió, verificando token...')
      checkToken()
    }

    window.addEventListener('storage', handleStorageChange)
    return () => window.removeEventListener('storage', handleStorageChange)
  }, [])

  if (isLoading) {
    return <div className="p-8 text-center">Cargando...</div>
  }

  if (!token) {
    console.log('⚠️ Acceso denegado: No hay token. Redirigiendo a /login')
    return <Navigate to="/login" replace />
  }

  console.log('✅ Acceso permitido: Token encontrado')
  return <>{children}</>
}

export default ProtectedRoute
