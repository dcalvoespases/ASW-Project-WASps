import { useAuthStore } from '@/app/store'
import { UserSelector } from './UserSelector'
import { Link } from 'react-router-dom'
import waspsLogo from '../assets/images/wasps_logo.png'
import styles from '../styles/Navbar.module.css'

/**
 * Navbar con diseño WASps original (Django)
 * Logo con borde amarillo, selector de usuario, y navegación
 */
export const Navbar = () => {
  const { user } = useAuthStore()

  return (
    <header className={styles.header}>
      <div className={styles.headerContent}>
        {/* Logo y Título */}
        <Link to="/" className={styles.logoLink}>
          <img
            src={waspsLogo}
            alt="WASps Logo"
            className={styles.headerLogoImg}
          />
          <span className={styles.headerTitle}>WASps</span>
        </Link>

        {/* Acciones principales (Comunidades, Crear Post, etc.) */}
        <nav className={styles.headerActions}>
          
          {user ? (
            <>
              <Link to="/communities" className={`${styles.btn} ${styles.btnSecondary}`}>
                Comunidades
              </Link>
              <Link to="/posts/new" className={`${styles.btn} ${styles.btnPrimary}`}>
                Crear Post
              </Link>
              <Link to="/communities/new" className={`${styles.btn} ${styles.btnPrimary}`}>
                Crear Comunidad
              </Link>
            </>
          ) : null}
        </nav>
      </div>

      {/* Lado derecho: búsqueda y selector de usuario */}
      <div className={styles.headerRight}>
        <UserSelector />
      </div>
    </header>
  )
}

export default Navbar
