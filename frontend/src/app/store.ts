import { create } from 'zustand'
import { MockUser, getMockUserByToken } from '@/shared/constants/mockUsers'

interface AuthStore {
  user: MockUser | null
  isLoading: boolean
  error: string | null
  
  // Acciones
  setUser: (user: MockUser | null) => void
  updateUser: (updates: Partial<MockUser>) => void
  loginWithMockUser: (user: MockUser) => void
  logoutUser: () => void
  loadUserFromToken: (token: string) => void
  clearError: () => void
}

/**
 * Store global de autenticación con Zustand
 * Gestiona el usuario actual y su token
 */
export const useAuthStore = create<AuthStore>((set) => ({
  user: null,
  isLoading: false,
  error: null,

  setUser: (user: MockUser | null) => {
    set({ user })
    if (user) {
      // Guardar token en localStorage
      localStorage.setItem('access_token', user.token)
      console.log(`✅ Usuario establecido: ${user.username}`)
    } else {
      // Remover token al logout
      localStorage.removeItem('access_token')
      console.log('❌ Usuario removido')
    }
  },

  updateUser: (updates: Partial<MockUser>) => {
    set((state) => {
      if (!state.user) return state
      const updatedUser = { ...state.user, ...updates }
      return { user: updatedUser }
    })
  },

  loginWithMockUser: (user: MockUser) => {
    set({ isLoading: true, error: null })
    
    // Login inmediato sin delay artificial para evitar race conditions
    set({ user, isLoading: false })
    localStorage.setItem('access_token', user.token)
    console.log(`✅ Login con usuario mock: ${user.username}`)
  },

  logoutUser: () => {
    set({ user: null, error: null })
    localStorage.removeItem('access_token')
    console.log('❌ Logout realizado')
  },

  loadUserFromToken: (token: string) => {
    const user = getMockUserByToken(token)
    if (user) {
      set({ user, error: null })
      console.log(`✅ Usuario cargado desde token: ${user.username}`)
    } else {
      set({ user: null, error: 'Token inválido' })
      console.log('❌ Token inválido')
    }
  },

  clearError: () => set({ error: null }),
}))
