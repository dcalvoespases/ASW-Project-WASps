import { useAuthStore } from '@/app/store'
import { MOCK_USERS } from '@/shared/constants/mockUsers'
import { useRef, useEffect } from 'react'
import styles from '../styles/UserSelectorDropdown.module.css'

export const UserSelectorDropdown = () => {
  const { user, loginWithMockUser } = useAuthStore()
  const userSelectorRef = useRef<HTMLDetailsElement>(null)

  // Cerrar dropdown al hacer click fuera
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node

      if (userSelectorRef.current && !userSelectorRef.current.contains(target)) {
        userSelectorRef.current.open = false
      }
    }

    document.addEventListener('click', handleClickOutside)
    return () => document.removeEventListener('click', handleClickOutside)
  }, [])

  const handleUserSelect = (username: string) => {
    const selectedUser = MOCK_USERS.find(u => u.username === username)
    if (selectedUser && user?.username !== username) {
      loginWithMockUser(selectedUser)
    }
    // Cerrar dropdown después de seleccionar
    if (userSelectorRef.current) {
      userSelectorRef.current.open = false
    }
  }

  return (
    <details className={styles.dropdown} ref={userSelectorRef}>
      <summary className={styles.button}>
        👥 Usuario {user ? `@${user.username}` : ''}
      </summary>
      <div className={styles.menu}>
        {MOCK_USERS.map(u => (
          <button
            key={u.id}
            onClick={() => handleUserSelect(u.username)}
            className={`${styles.item} ${user?.username === u.username ? styles.active : ''}`}
          >
            {u.name} (@{u.username})
          </button>
        ))}
      </div>
    </details>
  )
}

export default UserSelectorDropdown
