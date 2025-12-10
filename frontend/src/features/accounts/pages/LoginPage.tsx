import type { ReactElement } from 'react'
import { useNavigate } from 'react-router-dom'

export const LoginPage = (): ReactElement => {
  const navigate = useNavigate()

  return (
    <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="text-center bg-white rounded-lg shadow-lg p-8 max-w-md">
        <h1 className="text-4xl font-bold text-gray-800 mb-4">🐝 WASps</h1>
        
        <div className="mb-6">
          <p className="text-lg text-gray-700 font-semibold mb-2">
            Modo Demo
          </p>
          <p className="text-gray-600">
            Para iniciar sesión, utiliza el <strong>selector de usuarios (Dropdown)</strong> ubicado en la barra de navegación superior.
          </p>
        </div>

        <button
          onClick={() => navigate('/')}
          className="mt-8 px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-lg transition duration-200"
        >
          Volver al Inicio
        </button>
      </div>
    </div>
  )
}

export default LoginPage
