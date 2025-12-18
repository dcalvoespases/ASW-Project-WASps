import axios, { AxiosInstance, AxiosError } from 'axios'
import { useAuthStore } from '@/app/store'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api'
const API_TIMEOUT = parseInt(import.meta.env.VITE_API_TIMEOUT || '10000', 10)

// Crear instancia de axios
const api: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: API_TIMEOUT,
  headers: {
    'Content-Type': 'application/json',
  },
})

// ============================================
// INTERCEPTOR DE REQUEST (Inyectar token)
// ============================================
api.interceptors.request.use(
  (config) => {
    // Si el data es FormData, dejar que el navegador establezca Content-Type automáticamente
    if (config.data instanceof FormData) {
      delete config.headers['Content-Type']
    }
    
    // Obtener token del store o localStorage
    const store = useAuthStore.getState()
    const token = store.user?.token || localStorage.getItem('access_token')
    
    if (token) {
        // El backend espera el token en formato "Api-Key <key>" (o como query param `api_key`).
        // Enviar el header con ese prefijo para que la autenticación por Api Key funcione.
        config.headers.Authorization = `Api-Key ${token}`
      console.log(`✅ Token inyectado en request: ${config.url}`)
      console.log(`   Usuario: ${store.user?.username || 'desconocido'}`)
    } else {
      console.log('⚠️ No hay token - request sin Authorization header')
    }
    
    return config
  },
  (error: AxiosError) => {
    return Promise.reject(error)
  }
)

// ============================================
// INTERCEPTOR DE RESPONSE (Manejar errores)
// ============================================
api.interceptors.response.use(
  (response) => {
    console.log(`✅ Response exitoso: ${response.status}`)
    return response
  },
  (error: AxiosError) => {
    if (error.response?.status === 401) {
      console.error('❌ No autorizado - Token inválido o expirado')
      const store = useAuthStore.getState()
      store.logoutUser()
      window.location.href = '/login'
    }
    
    if (error.response?.status === 403) {
      console.error('❌ Acceso denegado')
    }
    
    return Promise.reject(error)
  }
)

export default api
