import { useAuthStore } from '@/app/store'
import { UserSelector } from './UserSelector'
import { Link } from 'react-router-dom'

/**
 * Navbar con diseño WASps original (Django)
 * Logo con borde amarillo, selector de usuario, y navegación
 */
export const Navbar = () => {
  const { user } = useAuthStore()

  return (
    <header className="header">
      <div className="header-content">
        {/* Logo y Título */}
        <Link to="/" className="logo-link">
          <img
            src="/wasps_logo.png"
            alt="WASps Logo"
            className="header-logo-img"
          />
          <span className="header-title">WASps</span>
        </Link>

        {/* Acciones principales (Comunidades, Crear Post, etc.) */}
        <nav className="header-actions">
          <Link to="/communities" className="btn btn-secondary">
            Comunidades
          </Link>
          {user ? (
            <>
              <Link to="/posts/new" className="btn btn-primary">
                Crear Post
              </Link>
              <Link to="/communities/new" className="btn btn-primary">
                Crear Comunidad
              </Link>
            </>
          ) : null}
        </nav>
      </div>

      {/* Lado derecho: búsqueda y selector de usuario */}
      <div className="header-right">
        <UserSelector />
      </div>

      <style>{`
        .header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0 24px;
          height: 58px;
          background: linear-gradient(135deg, #1A1A1B 0%, #0A0A0A 100%);
          border-bottom: 3px solid var(--color-wasp-yellow);
          box-shadow: var(--shadow-soft);
          position: sticky;
          top: 0;
          z-index: 100;
        }

        .header-content {
          display: flex;
          align-items: center;
          gap: 10px;
          height: 100%;
          flex: 1;
        }

        .logo-link {
          display: flex;
          align-items: center;
          gap: 10px;
          text-decoration: none;
          color: inherit;
        }

        .header-logo-img {
          height: 38px;
          width: auto;
          object-fit: contain;
        }

        .header-title {
          color: var(--color-wasp-yellow);
          font-size: 32px;
          font-weight: 900;
          letter-spacing: 2px;
          text-shadow: 0 0 20px rgba(245, 184, 0, 0.3);
        }

        .header-actions {
          display: flex;
          align-items: center;
          gap: 10px;
          margin-left: 16px;
        }

        .header-right {
          display: flex;
          align-items: center;
          gap: 12px;
          position: relative;
        }

        .btn {
          padding: 8px 14px;
          border: none;
          border-radius: 6px;
          font-weight: 600;
          font-size: 12px;
          cursor: pointer;
          transition: all 0.2s;
          text-decoration: none;
          display: inline-block;
          white-space: nowrap;
        }

        .btn-primary {
          background-color: var(--color-wasp-yellow);
          color: #000;
        }

        .btn-primary:hover {
          background-color: var(--color-wasp-yellow-light);
          transform: translateY(-2px);
          box-shadow: 0 4px 12px rgba(245, 184, 0, 0.3);
        }

        .btn-secondary {
          background-color: transparent;
          color: var(--color-text-primary);
          border: 2px solid var(--color-border);
          padding: 6px 12px;
          font-size: 12px;
        }

        .btn-secondary:hover {
          border-color: var(--color-wasp-yellow-dark);
          color: var(--color-wasp-yellow);
        }
      `}</style>
    </header>
  )
}

export default Navbar
