import { useAuthStore } from '@/app/store'
import { useNavigate } from 'react-router-dom'
import { useRef, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { accountsService } from '@/features/accounts/services/accountsService'
import styles from '../styles/ProfileDropdown.module.css'

interface ProfileDropdownProps {
  direction?: 'up' | 'down'
}

export const ProfileDropdown = ({ direction = 'down' }: ProfileDropdownProps) => {
  const { user, logoutUser } = useAuthStore()
  const navigate = useNavigate()
  const profileDropdownRef = useRef<HTMLDetailsElement>(null)
  const { t } = useTranslation()
  const [displayName, setDisplayName] = useState<string>('')

  useEffect(() => {
    const fetchProfile = async () => {
      if (user?.username) {
        // Set initial value to store name or username while fetching
        setDisplayName(user.name || user.username)
        try {
          const profile = await accountsService.getUserProfile(user.username)
          if (profile.name) {
            setDisplayName(profile.name)
          }
        } catch (error) {
          console.error('Failed to fetch user profile name', error)
        }
      }
    }
    fetchProfile()
  }, [user])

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
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
          {user ? displayName : t('navbar.choose_user')} 
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>
        </div>
      </summary>
      {user ? (
        <div className={`${styles.menu} ${direction === 'up' ? styles.dropup : ''}`}>
          <button className={styles.item} onClick={handleViewProfile}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '8px' }}><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
            {t('navbar.view_profile')}
          </button>
          <button className={styles.item} onClick={handleEditProfile}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '8px' }}><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
            {t('navbar.edit_profile_nav')}
          </button>
          <hr className={styles.divider} />
          <button onClick={handleLogout} className={`${styles.item} ${styles.logout}`}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '8px' }}><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>
            {t('navbar.logout')}
          </button>
        </div>
      ) : (
        <div className={`${styles.menu} ${styles.empty} ${direction === 'up' ? styles.dropup : ''}`}>
          <p className={styles.placeholder}>Selecciona un usuario para continuar</p>
        </div>
      )}
    </details>
  )
}

export default ProfileDropdown
