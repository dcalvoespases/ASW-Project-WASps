import { useAuthStore } from '@/app/store'
import { UserSelector } from './UserSelector'
import { Link } from 'react-router-dom'

/**
 * Navbar con selector de usuario para testing
 */
export const Navbar = () => {
  const { user } = useAuthStore()

  return (
    <nav className="bg-white border-b border-gray-200 px-8 py-4">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        {/* Logo */}
        <Link to="/" className="text-xl font-bold text-blue-600">
          📱 MyApp
        </Link>

        {/* Links */}
        <div className="flex items-center gap-6">
          <Link to="/" className="text-gray-700 hover:text-blue-600">
            Home
          </Link>
          <Link to="/communities" className="text-gray-700 hover:text-blue-600">
            Communities
          </Link>
          {user && (
            <Link to="/profile" className="text-gray-700 hover:text-blue-600">
              Profile
            </Link>
          )}
        </div>

        {/* User Selector */}
        <UserSelector />
      </div>
    </nav>
  )
}

export default Navbar
