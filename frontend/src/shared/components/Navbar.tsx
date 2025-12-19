import { useAuthStore } from '@/app/store'
import { useState } from 'react'
import { UserSelector } from './UserSelector'
import { LanguageSelector } from './LanguageSelector'
import { Link, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { SearchBar } from './SearchBar';
import waspsLogo from '../assets/images/wasps_logo.png'
import styles from '../styles/Navbar.module.css'

/**
 * Navbar con diseño WASps original (Django)
 * Logo con borde amarillo, selector de usuario, y navegación
 */
export const Navbar = () => {
  const { user } = useAuthStore()
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const location = useLocation()
  const { t } = useTranslation()

  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen)
  }

  const closeMenu = () => {
    setIsMenuOpen(false)
  }

  // Determinar la URL a ir al hacer clic en el logo
  const getLogoLinkPath = () => {
    // Si estamos en una página con query params, ir a la misma página pero en página 1
    const currentPath = location.pathname
    const searchParams = new URLSearchParams(location.search)
    const hasPageParam = searchParams.has('page')
    
    // Rutas donde queremos mantener la sección pero resetear a página 1
    const pathsWithPagination = ['/', '/posts', '/communities', '/comments']
    const isPathWithPagination = pathsWithPagination.some(path => currentPath === path || currentPath.includes(path))
    
    if (isPathWithPagination && hasPageParam) {
      return `${currentPath}?page=1`
    }
    
    // Si estamos en / (inicio) pero con query params (como view=comments), ir a / sin params
    if (currentPath === '/' && location.search) {
      return '/'
    }
    
    return '/'
  }

  return (
    <header className={styles.header}>
      <div className={styles.headerContent}>
        {/* Logo y Título */}
        <Link to={getLogoLinkPath()} className={styles.logoLink} onClick={closeMenu}>
          <img
            src={waspsLogo}
            alt={t('navbar.logo_alt')}
            className={styles.headerLogoImg}
          />
          <span className={styles.headerTitle}>WASps</span>
        </Link>        {/* Acciones principales (Desktop) */}
        <nav className={styles.headerActions}>
          <Link
            to={getLogoLinkPath()}
            className={`${styles.btn} ${styles.btnSecondary} ${location.pathname === '/' ? styles.btnActive : ''}`}
            aria-label={t('navbar.home')}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
              <polyline points="9 22 9 12 15 12 15 22"></polyline>
            </svg>
          </Link>
          <Link
            to="/communities"
            className={`${styles.btn} ${styles.btnSecondary} ${location.pathname === '/communities' ? styles.btnActive : ''}`}
          >
            {t('navbar.communities')}
          </Link>
          {user ? (
            <>
              <Link
                to="/posts/new"
                className={`${styles.btn} ${styles.btnPrimary}`}
              >
                {t('navbar.create_post')}
              </Link>
              <Link
                to="/communities/new"
                className={`${styles.btn} ${styles.btnPrimary}`}
              >
                {t('navbar.create_community')}
              </Link>
            </>
          ) : null}
        </nav>

        {/* SearchBar */}
        <SearchBar />
      </div>

      {/* Lado derecho: búsqueda y selector de usuario */}
      <div className={styles.headerRight}>
        <LanguageSelector className={styles.desktopLanguageSelector} />
        <UserSelector className={styles.desktopUserSelector} />

        {/* Hamburger Button (Mobile) */}
        <button
          className={styles.hamburgerBtn}
          onClick={toggleMenu}
          aria-label={t('navbar.menu')}
        >
          {isMenuOpen ? (
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          ) : (
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="3" y1="12" x2="21" y2="12"></line>
              <line x1="3" y1="6" x2="21" y2="6"></line>
              <line x1="3" y1="18" x2="21" y2="18"></line>
            </svg>
          )}
        </button>
      </div>

      {/* Side Menu Overlay */}
      <div
        className={`${styles.sideMenuOverlay} ${isMenuOpen ? styles.open : ''}`}
        onClick={closeMenu}
      />

      {/* Side Menu Content */}
      <div className={`${styles.sideMenu} ${isMenuOpen ? styles.open : ''}`}>
        <nav className={styles.mobileNavLinks}>
          <Link
            to="/"
            className={`${styles.mobileNavLink} ${location.pathname === '/' ? styles.mobileNavLinkActive : ''}`}
            onClick={closeMenu}
          >
            {t('navbar.home')}
          </Link>
          <Link
            to="/communities"
            className={`${styles.mobileNavLink} ${location.pathname === '/communities' ? styles.mobileNavLinkActive : ''}`}
            onClick={closeMenu}
          >
            {t('navbar.communities')}
          </Link>
          {user && (
            <>
              <Link
                to="/posts/new"
                className={`${styles.mobileNavLink} ${location.pathname === '/posts/new' ? styles.mobileNavLinkActive : ''}`}
                onClick={closeMenu}
              >
                {t('navbar.create_post')}
              </Link>
              <Link
                to="/communities/new"
                className={`${styles.mobileNavLink} ${location.pathname === '/communities/new' ? styles.mobileNavLinkActive : ''}`}
                onClick={closeMenu}
              >
                {t('navbar.create_community')}
              </Link>
            </>
          )}
        </nav>

        <div className={styles.mobileUserSelectorContainer}>
          <div className={styles.mobileLanguageSelectorWrapper}>
            <LanguageSelector className={styles.mobileLanguageSelector} />
          </div>
          <hr className={styles.mobileDivider} />
          <UserSelector className={styles.mobileUserSelector} dropDirection="up" />
        </div>
      </div>
    </header>
  )
}

export default Navbar
