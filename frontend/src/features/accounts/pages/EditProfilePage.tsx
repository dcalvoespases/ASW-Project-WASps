import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuthStore } from '@/app/store'
import { accountsService } from '../services/accountsService'
import '../styles/EditProfilePage.css'

export const EditProfilePage = () => {
  const { username } = useParams<{ username: string }>()
  const navigate = useNavigate()
  const currentUser = useAuthStore(state => state.user)
  const { t } = useTranslation()

  const [name, setName] = useState('')
  const [bio, setBio] = useState('')
  const [avatarFile, setAvatarFile] = useState<File | null>(null)
  const [bannerFile, setBannerFile] = useState<File | null>(null)
  const [avatarPreview, setAvatarPreview] = useState<string>('')
  const [bannerPreview, setBannerPreview] = useState<string>('')
  const [clearAvatarFlag, setClearAvatarFlag] = useState(false)
  const [clearBannerFlag, setClearBannerFlag] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  // Cargar perfil
  useEffect(() => {
    if (!currentUser?.username) {
      navigate('/login')
      return
    }

    if (currentUser.username !== username) {
      navigate(`/users/${currentUser.username}`)
      return
    }

    const loadProfile = async () => {
      try {
        setLoading(true)
        const profile = await accountsService.getUserProfile(username || '')
        setName(profile.name || '')
        setBio(profile.bio || '')
        if (profile.avatar_url) {
          setAvatarPreview(profile.avatar_url)
        }
        if (profile.banner_url) {
          setBannerPreview(profile.banner_url)
        }
        setError('')
      } catch (err: any) {
        setError(t('edit_profile.failed_to_load'))
      } finally {
        setLoading(false)
      }
    }

    loadProfile()
  }, [username, currentUser, navigate, t])

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, type: 'avatar' | 'banner') => {
    const file = e.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = () => {
      const preview = reader.result as string
      if (type === 'avatar') {
        setAvatarFile(file)
        setAvatarPreview(preview)
      } else {
        setBannerFile(file)
        setBannerPreview(preview)
      }
    }
    reader.readAsDataURL(file)
  }

  const handleClearAvatarToggle = (e: React.ChangeEvent<HTMLInputElement>) => {
    setClearAvatarFlag(e.target.checked)
  }

  const handleClearBannerToggle = (e: React.ChangeEvent<HTMLInputElement>) => {
    setClearBannerFlag(e.target.checked)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!currentUser?.username) return

    try {
      setSaving(true)
      setError('')

      const updateData = new FormData()
      updateData.append('name', name)
      updateData.append('bio', bio)

      if (avatarFile) {
        updateData.append('avatar', avatarFile)
      }
      if (bannerFile) {
        updateData.append('banner', bannerFile)
      }
      if (clearAvatarFlag) {
        updateData.append('clear_avatar', 'true')
      }
      if (clearBannerFlag) {
        updateData.append('clear_banner', 'true')
      }

      await accountsService.updateProfile(currentUser.username, updateData as any)

      // Limpiar estados después de guardar exitosamente
      if (clearAvatarFlag) {
        setAvatarFile(null)
        setAvatarPreview('')
        setClearAvatarFlag(false)
        const fileInput = document.getElementById('avatar') as HTMLInputElement
        if (fileInput) fileInput.value = ''
      }
      if (clearBannerFlag) {
        setBannerFile(null)
        setBannerPreview('')
        setClearBannerFlag(false)
        const fileInput = document.getElementById('banner') as HTMLInputElement
        if (fileInput) fileInput.value = ''
      }

      navigate(`/users/${currentUser.username}`)
    } catch (err: any) {
      setError(t('edit_profile.failed_to_update'))
    } finally {
      setSaving(false)
    }
  }

  const handleCancel = () => {
    navigate(`/users/${currentUser?.username}`)
  }

  if (loading) {
    return <div className="create-post-container" style={{ textAlign: 'center', padding: '2rem' }}>{t('common.loading')}</div>
  }

  return (
    <div className="create-post-container">
      <h1 style={{ marginBottom: '2rem', fontSize: '2rem', fontWeight: 'bold' }}>{t('edit_profile.title')}</h1>

      <div className="edit-profile-card">
        {error && (
          <div className="error-message">
            {error}
          </div>
        )}

        <form onSubmit={handleSave}>
        <div className="form-group">
          <label htmlFor="name">{t('edit_profile.display_name')}</label>
          <input
            id="name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t('edit_profile.display_name')}
            maxLength={150}
            className="form-input"
          />
          <p className="form-help-text">{t('edit_profile.display_name_help')}</p>
        </div>

        <div className="form-group">
          <label htmlFor="bio">{t('edit_profile.bio')}</label>
          <textarea
            id="bio"
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder={t('edit_profile.bio_placeholder')}
            maxLength={500}
            className="form-textarea"
          />
          <p className="form-help-text">{bio.length}/500 {t('edit_profile.characters')}</p>
        </div>

        <div className="form-group">
          <label>{t('edit_profile.avatar')}</label>
          <div className="media-container">
            {avatarPreview && (
              <>
                <div className={`profile-preview-container ${clearAvatarFlag ? 'will-be-removed' : ''}`}>
                  <img 
                    src={avatarPreview} 
                    alt="Avatar preview" 
                    className="profile-preview avatar-preview"
                  />
                  <p className="preview-label">{t('edit_profile.avatar_preview')}</p>
                </div>
                <div className="checkbox-group">
                  <input
                    type="checkbox"
                    id="clear-avatar"
                    checked={clearAvatarFlag}
                    onChange={handleClearAvatarToggle}
                    className="checkbox-input"
                  />
                  <label htmlFor="clear-avatar" className="checkbox-label">
                    {t('edit_profile.clear_avatar')}
                  </label>
                </div>
              </>
            )}
            <div className="file-input-wrapper">
              <input
                id="avatar"
                type="file"
                accept="image/*"
                onChange={(e) => handleFileChange(e, 'avatar')}
                className="form-input"
              />
              <label htmlFor="avatar" className="file-input-label">
                {t('edit_profile.select_file')}
              </label>
            </div>
          </div>
        </div>

        <div className="form-group">
          <label>{t('edit_profile.banner')}</label>
          <div className="media-container">
            {bannerPreview && (
              <>
                <div className={`profile-preview-container ${clearBannerFlag ? 'will-be-removed' : ''}`}>
                  <img 
                    src={bannerPreview} 
                    alt="Banner preview" 
                    className="profile-preview banner-preview"
                  />
                  <p className="preview-label">{t('edit_profile.banner_preview')}</p>
                </div>
                <div className="checkbox-group">
                  <input
                    type="checkbox"
                    id="clear-banner"
                    checked={clearBannerFlag}
                    onChange={handleClearBannerToggle}
                    className="checkbox-input"
                  />
                  <label htmlFor="clear-banner" className="checkbox-label">
                    {t('edit_profile.clear_banner')}
                  </label>
                </div>
              </>
            )}
            <div className="file-input-wrapper">
              <input
                id="banner"
                type="file"
                accept="image/*"
                onChange={(e) => handleFileChange(e, 'banner')}
                className="form-input"
              />
              <label htmlFor="banner" className="file-input-label">
                {t('edit_profile.select_file')}
              </label>
            </div>
          </div>
        </div>

        <div className="form-actions">
          <button
            type="submit"
            disabled={saving}
            className="btn btn-primary"
            style={{ cursor: saving ? 'not-allowed' : 'pointer', opacity: saving ? 0.6 : 1 }}
          >
            💾 {saving ? t('edit_profile.saving') : t('edit_profile.save')}
          </button>
          <button
            type="button"
            onClick={handleCancel}
            disabled={saving}
            className="btn btn-secondary"
            style={{ cursor: saving ? 'not-allowed' : 'pointer', opacity: saving ? 0.6 : 1 }}
          >
            {t('edit_profile.cancel')}
          </button>
        </div>
      </form>
      </div>
    </div>
  )
}
