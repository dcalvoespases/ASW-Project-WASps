import { useAuthStore } from '@/app/store'
import { MOCK_USERS } from '@/shared/constants/mockUsers'
import { useRef, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import styles from '../styles/UserSelectorDropdown.module.css'

interface UserSelectorDropdownProps {
  direction?: 'up' | 'down'
}

export const UserSelectorDropdown = ({ direction = 'down' }: UserSelectorDropdownProps) => {
  const { user, loginWithMockUser } = useAuthStore()
  const userSelectorRef = useRef<HTMLDetailsElement>(null)
  const { t } = useTranslation()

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
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>
          {t('navbar.user')} {user ? `@${user.username}` : ''}
        </div>
      </summary>
      <div className={`${styles.menu} ${direction === 'up' ? styles.dropup : ''}`}>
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
