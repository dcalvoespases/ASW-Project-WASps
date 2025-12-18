import { useTranslation } from 'react-i18next'
import styles from '../styles/ProfilePage.module.css'
import { UserProfile } from '../types'

interface ProfileHeaderProps {
  profile: UserProfile
  isOwnProfile: boolean
  onEditClick?: () => void
  postsCount?: number
  commentsCount?: number
}

const calculateDaysSinceJoined = (created_at: string): number => {
  try {
    const joinDate = new Date(created_at)
    if (isNaN(joinDate.getTime())) return 0
    
    const today = new Date()
    const diffMs = today.getTime() - joinDate.getTime()
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))
    return diffDays >= 0 ? diffDays : 0
  } catch {
    return 0
  }
}

const formatDate = (dateString: string | null | undefined, t: any): string => {
  try {
    console.log('formatDate recibió:', dateString, 'Tipo:', typeof dateString)
    
    if (!dateString) {
      console.warn('formatDate: dateString vacío o nulo')
      return 'Fecha no disponible'
    }
    
    // Convierte a string si es necesario
    const dateStr = String(dateString).trim()
    console.log('Después de trim:', dateStr)
    
    // Intenta parsear como ISO string
    let date = new Date(dateStr)
    console.log('Fecha parseada:', date, 'Válida:', !isNaN(date.getTime()), 'TimeStamp:', date.getTime())
    
    // Si no es válida, intenta quitando la Z o timezone
    if (isNaN(date.getTime())) {
      const cleanStr = dateStr.replace('Z', '').split('+')[0].split('T').join(' ')
      console.log('Intentando formato limpio:', cleanStr)
      date = new Date(cleanStr)
    }
    
    // Si aún no es válida, intenta con formato DD/MM/YYYY
    if (isNaN(date.getTime())) {
      const parts = dateStr.split('/')
      if (parts.length === 3) {
        console.log('Intentando formato DD/MM/YYYY')
        date = new Date(`${parts[2]}-${parts[1]}-${parts[0]}`)
      }
    }
    
    // Si aún no es válida, devuelve el string tal cual
    if (isNaN(date.getTime())) {
      console.warn('No se pudo parsear la fecha:', dateStr)
      return dateStr
    }
    
    const day = date.getDate()
    const month = t(`months.${date.getMonth() + 1}`)
    const year = date.getFullYear()
    
    // Obtener el formato según el idioma actual
    const lang = t('_lang', { defaultValue: 'es' })
    let resultado = ''
    if (lang === 'en') {
      resultado = `${month} ${day}, ${year}`
    } else {
      resultado = `${day} de ${month} de ${year}`
    }
    
    console.log('Fecha formateada correctamente:', resultado)
    return resultado
  } catch (e) {
    console.error('Error formatting date:', dateString, e)
    return String(dateString) || 'Fecha no disponible'
  }
}

export const ProfileHeader = ({ profile, isOwnProfile, onEditClick, postsCount = 0, commentsCount = 0 }: ProfileHeaderProps) => {
  const { t } = useTranslation()
  // Usa date_joined si existe, si no usa created_at
  const dateToUse = profile.date_joined || profile.created_at
  const daysSinceJoined = calculateDaysSinceJoined(dateToUse || '')
  const formattedDate = formatDate(dateToUse, t)

  return (
    <div className={styles.profileHeader}>
      {profile.banner_url && (
        <img src={profile.banner_url} alt={`Banner de ${profile.username}`} className={styles.profileBanner} />
      )}
      
      <div className={`${styles.profileAvatarContainer} ${!profile.banner_url ? styles.noBanner : ''}`}>
        <img 
          src={profile.avatar_url || '/assets/avatar_def_wasps.png'} 
          alt={`Avatar de ${profile.username}`} 
          className={`${styles.profileAvatar} ${styles.profileAvatarImg}`} 
        />
      </div>

      <div className={styles.profileInfo}>
        <div className={styles.profileInfoHeader}>
          <div>
            <h1 className={styles.profileUsername}>
              {profile.name || profile.username}
            </h1>
            <p className={styles.profileNickname}>@{profile.username}</p>
          </div>
          {isOwnProfile && onEditClick && (
            <button 
              onClick={onEditClick}
              style={{
                padding: '0.5rem 1rem',
                backgroundColor: '#0066cc',
                color: 'white',
                border: 'none',
                borderRadius: '0.375rem',
                fontSize: '0.875rem',
                fontWeight: '600',
                cursor: 'pointer'
              }}
            >
              ✏️ Editar perfil
            </button>
          )}
        </div>

        {profile.bio && (
          <p className={styles.profileBio}>{profile.bio}</p>
        )}

        <div className={styles.profileMetadata}>
          <p className={styles.joinDate}>{t('profile.joined_days', { days: daysSinceJoined })}</p>
          <p className={styles.profileSignupDate}>
            <span>🎂</span>
            {t('profile.joined_date', { date: formattedDate })}
          </p>
          <p className={styles.profileStats}>
            {postsCount} {t('profile.posts')} · {commentsCount} {t('profile.comments')}
          </p>
        </div>
      </div>
    </div>
  )
}
