import { useAuthStore } from '@/app/store'
import { useNavigate } from 'react-router-dom'
import { MOCK_USERS } from '@/shared/constants/mockUsers'

/**
 * Dropdown para cambiar entre usuarios mock
 * Componente de testing que aparece en el Navbar
 */
export const UserSelector = () => {
  const { user, loginWithMockUser, logoutUser } = useAuthStore()
  const navigate = useNavigate()

  const handleUserChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const username = e.target.value
    
    if (username === 'logout') {
      logoutUser()
      navigate('/')
      return
    }

    const selectedUser = MOCK_USERS.find(u => u.username === username)
    if (selectedUser) {
      loginWithMockUser(selectedUser)
    }
  }

  return (
    <div className="flex items-center gap-4">
      {user ? (
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">👤 {user.name}</span>
          <select
            value={user.username}
            onChange={handleUserChange}
            className="px-3 py-1 border rounded text-sm bg-white border-gray-300 hover:border-gray-500 cursor-pointer"
          >
            {MOCK_USERS.map(u => (
              <option key={u.id} value={u.username}>
                {u.name} (@{u.username})
              </option>
            ))}
            <option value="logout" className="text-red-600">
              ❌ Logout
            </option>
          </select>
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-500">No autenticado</span>
          <select
            value=""
            onChange={handleUserChange}
            className="px-3 py-1 border rounded text-sm bg-white border-gray-300 hover:border-gray-500 cursor-pointer"
          >
            <option value="">Selecciona un usuario...</option>
            {MOCK_USERS.map(u => (
              <option key={u.id} value={u.username}>
                {u.name} (@{u.username})
              </option>
            ))}
          </select>
        </div>
      )}
    </div>
  )
}

export default UserSelector
