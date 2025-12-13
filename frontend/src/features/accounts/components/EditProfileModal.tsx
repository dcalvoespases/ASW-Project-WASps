import { useState } from 'react'
import styles from '../styles/EditProfileModal.module.css'
import { UserProfile, UpdateProfileData } from '../types'
import { accountsService } from '../services/accountsService'

interface EditProfileModalProps {
  profile: UserProfile
  isOpen: boolean
  onClose: () => void
  onSave: (updatedProfile: UserProfile) => void
}

export const EditProfileModal = ({ profile, isOpen, onClose, onSave }: EditProfileModalProps) => {
  const [formData, setFormData] = useState({
    first_name: profile.first_name || '',
    last_name: profile.last_name || '',
    bio: profile.bio || '',
  })
  const [avatarFile, setAvatarFile] = useState<File | null>(null)
  const [bannerFile, setBannerFile] = useState<File | null>(null)
  const [avatarPreview, setAvatarPreview] = useState<string>('')
  const [bannerPreview, setBannerPreview] = useState<string>('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  if (!isOpen) return null

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
    // Clear field error when user starts typing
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
      // #287 - Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        setError('File size must be less than 5MB')
        return
      }

      // #287 - Validate file type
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
    setLoading(true)
    setError(null)
    setFieldErrors({})

    try {
      // #286 - Validate bio length
      if (formData.bio && formData.bio.length > 500) {
        setFieldErrors({ bio: 'Bio must be less than 500 characters' })
        setLoading(false)
        return
      }

      // #287 - Prepare FormData with file input handling
      const updateData: UpdateProfileData = {
        first_name: formData.first_name,
        last_name: formData.last_name,
        bio: formData.bio,
        ...(avatarFile && { avatar: avatarFile }),
        ...(bannerFile && { banner: bannerFile }),
      }

      const updatedProfile = await accountsService.updateProfile(profile.username, updateData)

      // Cleanup previews
      if (avatarPreview) URL.revokeObjectURL(avatarPreview)
      if (bannerPreview) URL.revokeObjectURL(bannerPreview)

      onSave(updatedProfile)
      onClose()
    } catch (err: any) {
      // #288 - Handle validation errors from API
      if (err.response?.status === 400) {
        const errorData = err.response.data
        if (typeof errorData === 'object') {
          // Map field-specific errors
          setFieldErrors(errorData)
        } else {
          setError(errorData?.detail || 'Validation error. Please check your input.')
        }
      } else {
        setError(err.message || 'Failed to update profile')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className={styles.editModal} onClick={onClose}>
      <div className={styles.modalContent} onClick={e => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <h2 className={styles.modalTitle}>Edit Profile</h2>
          <button className={styles.closeButton} onClick={onClose}>
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          {/* #287 - Avatar upload */}
          <div className={styles.fileInputGroup}>
            <div className={styles.fileInputWrapper}>
              <label htmlFor="avatar-input" className={styles.fileInputLabel}>
                📷 Upload Avatar
              </label>
              <input
                id="avatar-input"
                type="file"
                className={styles.fileInput}
                accept="image/*"
                onChange={e => handleFileChange(e, 'avatar')}
              />
              {avatarPreview && (
                <div className={styles.filePreview}>
                  <img src={avatarPreview} alt="Avatar preview" className={styles.previewImage} />
                </div>
              )}
            </div>

            {/* #287 - Banner upload */}
            <div className={styles.fileInputWrapper}>
              <label htmlFor="banner-input" className={styles.fileInputLabel}>
                🖼️ Upload Banner
              </label>
              <input
                id="banner-input"
                type="file"
                className={styles.fileInput}
                accept="image/*"
                onChange={e => handleFileChange(e, 'banner')}
              />
              {bannerPreview && (
                <div className={styles.filePreview}>
                  <img src={bannerPreview} alt="Banner preview" className={styles.previewImage} />
                </div>
              )}
            </div>
          </div>

          {/* First Name */}
          <div className={styles.formGroup}>
            <label htmlFor="first_name" className={styles.label}>
              First Name
            </label>
            <input
              type="text"
              id="first_name"
              name="first_name"
              className={styles.input}
              value={formData.first_name}
              onChange={handleInputChange}
              placeholder="Your first name"
            />
            {fieldErrors.first_name && (
              <div className={styles.errorMessage}>{fieldErrors.first_name}</div>
            )}
          </div>

          {/* Last Name */}
          <div className={styles.formGroup}>
            <label htmlFor="last_name" className={styles.label}>
              Last Name
            </label>
            <input
              type="text"
              id="last_name"
              name="last_name"
              className={styles.input}
              value={formData.last_name}
              onChange={handleInputChange}
              placeholder="Your last name"
            />
            {fieldErrors.last_name && (
              <div className={styles.errorMessage}>{fieldErrors.last_name}</div>
            )}
          </div>

          {/* Bio */}
          <div className={styles.formGroup}>
            <label htmlFor="bio" className={styles.label}>
              Bio
            </label>
            <textarea
              id="bio"
              name="bio"
              className={`${styles.input} ${styles.textarea}`}
              value={formData.bio}
              onChange={handleInputChange}
              placeholder="Tell us about yourself (max 500 characters)"
              maxLength={500}
            />
            <div style={{ fontSize: '12px', color: '#999', marginTop: '5px' }}>
              {formData.bio.length}/500
            </div>
            {fieldErrors.bio && <div className={styles.errorMessage}>{fieldErrors.bio}</div>}
          </div>

          {/* Error message */}
          {error && <div className={styles.errorMessage}>{error}</div>}

          {/* Form buttons */}
          <div className={styles.formButtons}>
            <button type="button" className={styles.cancelButton} onClick={onClose}>
              Cancel
            </button>
            <button
              type="submit"
              className={styles.submitButton}
              disabled={loading}
            >
              {loading ? (
                <>
                  <span className={styles.loadingSpinner} />
                  Saving...
                </>
              ) : (
                'Save Changes'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
