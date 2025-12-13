import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAuthStore } from '@/app/store'
import styles from '../styles/EditProfilePage.module.css'
import { UserProfile, UpdateProfileData } from '../types'
import { accountsService } from '../services/accountsService'

export const EditProfilePage = () => {
  const { username } = useParams<{ username: string }>()
  const navigate = useNavigate()
  const currentUser = useAuthStore(state => state.user)
  const updateUser = useAuthStore(state => state.updateUser)

  const [profile, setProfile] = useState<UserProfile | null>(null)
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
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  // Verificar que sea el usuario actual
  useEffect(() => {
    if (currentUser?.username !== username) {
      navigate('/login')
      return
    }

    const fetchProfile = async () => {
      if (!username) return

      try {
        setLoading(true)
        const profileData = await accountsService.getUserProfile(username)
        setProfile(profileData)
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
        setError(err.message || 'Failed to load profile')
      } finally {
        setLoading(false)
      }
    }

    fetchProfile()
  }, [username, currentUser, navigate])

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
    if (fieldErrors[name]) {
      setFieldErrors(prev => ({ ...prev, [name]: '' }))
    }
  }

  const handleFileChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    type: 'avatar' | 'banner'
  ) => {
    const file = e.target.files?.[0]
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setError('File size must be less than 5MB')
        return
      }

      if (!['image/jpeg', 'image/png', 'image/gif', 'image/webp'].includes(file.type)) {
        setError('Only image files are allowed (JPEG, PNG, GIF, WebP)')
        return
      }

      const preview = URL.createObjectURL(file)

      if (type === 'avatar') {
        setAvatarFile(file)
        setAvatarPreview(preview)
      } else {
        setBannerFile(file)
        setBannerPreview(preview)
      }

      setError(null)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setError(null)
    setFieldErrors({})

    try {
      if (formData.bio && formData.bio.length > 500) {
        setFieldErrors({ bio: 'Bio must be less than 500 characters' })
        setSubmitting(false)
        return
      }

      const updateData: UpdateProfileData = {
        name: formData.name,
        bio: formData.bio,
        ...(avatarFile && { avatar: avatarFile }),
        ...(bannerFile && { banner: bannerFile }),
        ...(clearAvatar && { clear_avatar: true }),
        ...(clearBanner && { clear_banner: true }),
      }

      await accountsService.updateProfile(username || '', updateData)

      // Update global store with new name if changed
      if (formData.name) {
        updateUser({ name: formData.name })
      }

      if (avatarPreview) URL.revokeObjectURL(avatarPreview)
      if (bannerPreview) URL.revokeObjectURL(bannerPreview)

      navigate(`/profile/${username}`)
    } catch (err: any) {
      if (err.response?.status === 400) {
        const errorData = err.response.data
        if (typeof errorData === 'object') {
          setFieldErrors(errorData)
        } else {
          setError(errorData?.detail || 'Validation error. Please check your input.')
        }
      } else {
        setError(err.message || 'Failed to update profile')
      }
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className={styles.container}>
        <div style={{ textAlign: 'center', padding: '40px' }}>Loading...</div>
      </div>
    )
  }

  if (!profile) {
    return (
      <div className={styles.container}>
        <div style={{ textAlign: 'center', padding: '40px', color: '#e74c3c' }}>
          Profile not found
        </div>
      </div>
    )
  }

  return (
    <div className={styles.container}>
      <form onSubmit={handleSubmit} className={styles.formContainer}>
        <h1 className={styles.title}>Editar Perfil</h1>

        {/* Avatar Upload */}
        <div className={styles.formGroup}>
          <label htmlFor="avatar" className={styles.label}>
            Avatar
          </label>
          {profile.avatar_url && (
            <div className={styles.currentImagePreview}>
              <img src={profile.avatar_url} alt="Avatar actual" className={styles.avatarPreviewSmall} />
              <span className={styles.previewLabel}>Avatar actual</span>
            </div>
          )}
          <input
            type="file"
            id="avatar"
            accept="image/*"
            onChange={e => handleFileChange(e, 'avatar')}
            className={styles.fileInput}
          />
          {avatarPreview && (
            <div className={styles.currentImagePreview}>
              <img src={avatarPreview} alt="Avatar preview" className={styles.avatarPreviewSmall} />
              <span className={styles.previewLabel}>Nuevo avatar</span>
            </div>
          )}
          {fieldErrors.avatar && <div className={styles.errorMessage}>{fieldErrors.avatar}</div>}
        </div>

        {/* Banner Upload */}
        <div className={styles.formGroup}>
          <label htmlFor="banner" className={styles.label}>
            Banner
          </label>
          {profile.banner_url && (
            <div className={styles.currentImagePreview}>
              <img src={profile.banner_url} alt="Banner actual" className={styles.bannerPreviewSmall} />
              <span className={styles.previewLabel}>Banner actual</span>
            </div>
          )}
          <input
            type="file"
            id="banner"
            accept="image/*"
            onChange={e => handleFileChange(e, 'banner')}
            className={styles.fileInput}
          />
          {bannerPreview && (
            <div className={styles.currentImagePreview}>
              <img src={bannerPreview} alt="Banner preview" className={styles.bannerPreviewSmall} />
              <span className={styles.previewLabel}>Nuevo banner</span>
            </div>
          )}
          {fieldErrors.banner && <div className={styles.errorMessage}>{fieldErrors.banner}</div>}
        </div>

        {/* Name */}
        <div className={styles.formGroup}>
          <label htmlFor="name" className={styles.label}>
            Nombre para mostrar
          </label>
          <input
            type="text"
            id="name"
            name="name"
            value={formData.name}
            onChange={handleInputChange}
            className={styles.input}
            placeholder="Tu nombre para mostrar"
            maxLength={55}
          />
          <small style={{ color: '#a0a0a0' }}>Este nombre se mostrará en tu perfil. Si está vacío, se mostrará tu username.</small>
          {fieldErrors.name && (
            <div className={styles.errorMessage}>{fieldErrors.name}</div>
          )}
        </div>

        {/* Bio */}
        <div className={styles.formGroup}>
          <label htmlFor="bio" className={styles.label}>
            Biografía
          </label>
          <textarea
            id="bio"
            name="bio"
            value={formData.bio}
            onChange={handleInputChange}
            className={`${styles.input} ${styles.textarea}`}
            placeholder="Cuéntanos sobre ti..."
            maxLength={500}
          />
          <div className={styles.formHelpText}>
            {formData.bio.length}/500
          </div>
          {fieldErrors.bio && <div className={styles.errorMessage}>{fieldErrors.bio}</div>}
        </div>

        {/* Clear Avatar Checkbox */}
        <div className={styles.checkboxGroup}>
          <input
            type="checkbox"
            id="clear_avatar"
            checked={clearAvatar}
            onChange={(e) => setClearAvatar(e.target.checked)}
            className={styles.checkbox}
          />
          <label htmlFor="clear_avatar" className={styles.checkboxLabel}>
            Eliminar avatar actual
          </label>
        </div>

        {/* Clear Banner Checkbox */}
        <div className={styles.checkboxGroup}>
          <input
            type="checkbox"
            id="clear_banner"
            checked={clearBanner}
            onChange={(e) => setClearBanner(e.target.checked)}
            className={styles.checkbox}
          />
          <label htmlFor="clear_banner" className={styles.checkboxLabel}>
            Eliminar banner actual
          </label>
        </div>

        {/* General Error */}
        {error && <div className={styles.errorMessage}>{error}</div>}

        {/* Form Actions */}
        <div className={styles.formActions}>
          <button type="submit" className={styles.btnPrimary} disabled={submitting}>
            {submitting ? 'Guardando...' : '💾 Guardar cambios'}
          </button>
          <button
            type="button"
            className={styles.btnSecondary}
            onClick={() => navigate(`/profile/${username}`)}
            disabled={submitting}
          >
            Cancelar
          </button>
        </div>
      </form>
    </div>
  )
}
