import { useAuthStore } from '@/app/store'
import { useNavigate } from 'react-router-dom'
import { useRef, useEffect } from 'react'
import styles from '../styles/ProfileDropdown.module.css'

export const ProfileDropdown = () => {
  const { user, logoutUser } = useAuthStore()
  const navigate = useNavigate()
  const profileDropdownRef = useRef<HTMLDetailsElement>(null)

  // Cerrar dropdown de perfil al hacer click fuera
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node

      if (profileDropdownRef.current && !profileDropdownRef.current.contains(target)) {
        profileDropdownRef.current.open = false
      }
    }

    document.addEventListener('click', handleClickOutside)
    return () => document.removeEventListener('click', handleClickOutside)
  }, [])

  const handleLogout = () => {
    logoutUser()
    navigate('/')
    // Cerrar dropdown
    if (profileDropdownRef.current) {
      profileDropdownRef.current.open = false
    }
  }

  const handleViewProfile = () => {
    if (user?.username) {
      navigate(`/profile/${user.username}`)
      if (profileDropdownRef.current) {
        profileDropdownRef.current.open = false
      }
    }
  }

  const handleEditProfile = () => {
    if (user?.username) {
      navigate(`/profile/${user.username}/edit`)
      if (profileDropdownRef.current) {
        profileDropdownRef.current.open = false
      }
    }
  }

  return (
    <details className={styles.dropdown} ref={profileDropdownRef}>
      <summary className={styles.summary}>
        👤 {user ? user.name : 'Elige usuario'} ▾
      </summary>
      {user ? (
        <div className={styles.menu}>
          <button className={styles.item} onClick={handleViewProfile}>
            👁️ Ver Perfil
          </button>
          <button className={styles.item} onClick={handleEditProfile}>
            ✏️ Editar Perfil
          </button>
          <hr className={styles.divider} />
          <button onClick={handleLogout} className={`${styles.item} ${styles.logout}`}>
            🚪 Cerrar Sesión
          </button>
        </div>
      ) : (
        <div className={`${styles.menu} ${styles.empty}`}>
          <p className={styles.placeholder}>Selecciona un usuario para continuar</p>
        </div>
      )}
    </details>
  )
}

export default ProfileDropdown
