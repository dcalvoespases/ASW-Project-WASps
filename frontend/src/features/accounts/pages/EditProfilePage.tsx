import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuthStore } from '@/app/store'
import styles from '../styles/EditProfilePage.module.css'
import { UserProfile } from '../types'
import { accountsService } from '../services/accountsService'

export const EditProfilePage = () => {
  const navigate = useNavigate()
  const currentUser = useAuthStore(state => state.user)
  const { t } = useTranslation()

  const [formData, setFormData] = useState({
    name: '',
    bio: '',
  })
  const [avatarFile, setAvatarFile] = useState<File | null>(null)
  const [bannerFile, setBannerFile] = useState<File | null>(null)
  const [clearAvatar, setClearAvatar] = useState(false)
  const [clearBanner, setClearBanner] = useState(false)
  const [avatarPreview, setAvatarPreview] = useState<string>('')
  const [bannerPreview, setBannerPreview] = useState<string>('')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Fetch user profile
  useEffect(() => {
    if (!currentUser?.username) {
      navigate('/login')
      return
    }

    const fetchProfile = async () => {
      try {
        setLoading(true)
        const profileData = await accountsService.getUserProfile(currentUser.username)
        setFormData({
          name: profileData.name || '',
          bio: profileData.bio || '',
        })
        if (profileData.avatar_url) {
          setAvatarPreview(profileData.avatar_url)
        }
        if (profileData.banner_url) {
          setBannerPreview(profileData.banner_url)
        }
      } catch (err: any) {
        setError(err.message || t('edit_profile.failed_to_load'))
      } finally {
        setLoading(false)
      }
    }

    fetchProfile()
  }, [currentUser, navigate, t])

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, type: 'avatar' | 'banner') => {
    const file = e.target.files?.[0]
    if (!file) return

    if (type === 'avatar') {
      setAvatarFile(file)
      const reader = new FileReader()
      reader.onload = () => {
        setAvatarPreview(reader.result as string)
      }
      reader.readAsDataURL(file)
    } else {
      setBannerFile(file)
      const reader = new FileReader()
      reader.onload = () => {
        setBannerPreview(reader.result as string)
      }
      reader.readAsDataURL(file)
    }
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value,
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!currentUser?.username) return

    try {
      setSubmitting(true)
      setError(null)

      const updateData = new FormData()
      updateData.append('name', formData.name)
      updateData.append('bio', formData.bio)

      if (avatarFile) {
        updateData.append('avatar', avatarFile)
      }

      if (bannerFile) {
        updateData.append('banner', bannerFile)
      }

      if (clearAvatar) {
        updateData.append('clear_avatar', 'true')
      }

      if (clearBanner) {
        updateData.append('clear_banner', 'true')
      }

      await accountsService.updateProfile(currentUser.username, updateData as any)
      navigate(`/profile/${currentUser.username}`)
    } catch (err: any) {
      setError(err.message || t('edit_profile.failed_to_update'))
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return <div className={styles.container}>{t('common.loading')}</div>
  }

  return (
    <div className={styles.container}>
      <div className={styles.formContainer}>
        <h1 className={styles.title}>{t('edit_profile.title')}</h1>

        {error && <div className={styles.errorMessage}>{error}</div>}

        <form onSubmit={handleSubmit}>
          {/* Name */}
          <div className={styles.formGroup}>
            <label htmlFor="name" className={styles.label}>
              {t('edit_profile.display_name')}
            </label>
            <input
              type="text"
              id="name"
              name="name"
              value={formData.name}
              onChange={handleInputChange}
              className={styles.input}
              maxLength={150}
            />
          </div>

          {/* Bio */}
          <div className={styles.formGroup}>
            <label htmlFor="bio" className={styles.label}>
              {t('edit_profile.bio')}
            </label>
            <textarea
              id="bio"
              name="bio"
              value={formData.bio}
              onChange={handleInputChange}
              className={`${styles.input} ${styles.textarea}`}
              maxLength={500}
            />
            <p className={styles.formHelpText}>{t('edit_profile.character_count', { current: formData.bio.length, max: 500 })}</p>
          </div>

          {/* Avatar */}
          <div className={styles.formGroup}>
            <label htmlFor="avatar" className={styles.label}>
              {t('edit_profile.avatar')}
            </label>
            {avatarPreview && (
              <div className={styles.currentImagePreview}>
                <img src={avatarPreview} alt="Avatar actual" className={styles.avatarPreviewSmall} />
                <span className={styles.previewLabel}>{t('edit_profile.avatar_preview')}</span>
              </div>
            )}
            {avatarPreview && (
              <div style={{ margin: '8px 0' }}>
                <input
                  type="checkbox"
                  id="clear_avatar"
                  checked={clearAvatar}
                  onChange={(e) => setClearAvatar(e.target.checked)}
                />
                <label htmlFor="clear_avatar" style={{ display: 'inline', fontWeight: 'normal', marginLeft: '8px' }}>
                  {t('edit_profile.clear_avatar')}
                </label>
              </div>
            )}
            <input
              type="file"
              id="avatar"
              accept="image/*"
              onChange={(e) => handleFileChange(e, 'avatar')}
              className={styles.fileInput}
            />
          </div>

          {/* Banner */}
          <div className={styles.formGroup}>
            <label htmlFor="banner" className={styles.label}>
              {t('edit_profile.banner')}
            </label>
            {bannerPreview && (
              <div className={styles.currentImagePreview}>
                <img src={bannerPreview} alt="Banner actual" className={styles.bannerPreviewSmall} />
                <span className={styles.previewLabel}>{t('edit_profile.banner_preview')}</span>
              </div>
            )}
            {bannerPreview && (
              <div style={{ margin: '8px 0' }}>
                <input
                  type="checkbox"
                  id="clear_banner"
                  checked={clearBanner}
                  onChange={(e) => setClearBanner(e.target.checked)}
                />
                <label htmlFor="clear_banner" style={{ display: 'inline', fontWeight: 'normal', marginLeft: '8px' }}>
                  {t('edit_profile.clear_banner')}
                </label>
              </div>
            )}
            <input
              type="file"
              id="banner"
              accept="image/*"
              onChange={(e) => handleFileChange(e, 'banner')}
              className={styles.fileInput}
            />
          </div>

          {/* Form Actions */}
          <div className={styles.formActions}>
            <button type="submit" className={`${styles.btn} ${styles.btnPrimary}`} disabled={submitting}>
              💾 {submitting ? t('edit_profile.saving') : t('edit_profile.save')}
            </button>
            <button
              type="button"
              className={`${styles.btn} ${styles.btnSecondary}`}
              onClick={() => navigate(`/profile/${currentUser?.username}`)}
              disabled={submitting}
            >
              {t('edit_profile.cancel')}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
