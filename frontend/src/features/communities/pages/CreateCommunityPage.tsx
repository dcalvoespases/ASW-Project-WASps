import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { communityService } from '../services/communityService';
import styles from '../styles/CreateCommunityPage.module.css';
import defaultBanner from '@/shared/assets/images/default_banner.png';
import defaultAvatar from '@/shared/assets/images/default_avatar.png';

export const CreateCommunityPage = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  
  // Estados para los campos
  const [name, setName] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [avatar, setAvatar] = useState<File | null>(null);
  const [banner, setBanner] = useState<File | null>(null);
  
  // Estados para preview de imágenes
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [bannerPreview, setBannerPreview] = useState<string | null>(null);
  
  // Estados para feedback
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  
  // Estados para validación en tiempo real
  const [nameError, setNameError] = useState<string | null>(null);
  const [nameValid, setNameValid] = useState<boolean>(false);

  // Validación en tiempo real del nombre
  useEffect(() => {
    if (name.length === 0) {
      setNameError(null);
      setNameValid(false);
      return;
    }

    const nameRegex = /^[a-zA-Z0-9_]+$/;
    if (!nameRegex.test(name)) {
      setNameError(t('create_community.error_invalid_chars'));
      setNameValid(false);
    } else if (name.length < 3) {
      setNameError(t('create_community.error_min_chars'));
      setNameValid(false);
    } else if (name.length > 21) {
      setNameError(t('create_community.error_max_chars'));
      setNameValid(false);
    } else {
      setNameError(null);
      setNameValid(true);
    }
  }, [name]);

  // Preview de avatar
  useEffect(() => {
    if (!avatar) {
      setAvatarPreview(null);
      return;
    }

    const objectUrl = URL.createObjectURL(avatar);
    setAvatarPreview(objectUrl);

    return () => URL.revokeObjectURL(objectUrl);
  }, [avatar]);

  // Preview de banner
  useEffect(() => {
    if (!banner) {
      setBannerPreview(null);
      return;
    }

    const objectUrl = URL.createObjectURL(banner);
    setBannerPreview(objectUrl);

    return () => URL.revokeObjectURL(objectUrl);
  }, [banner]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Validación final
    const nameRegex = /^[a-zA-Z0-9_]+$/;
    if (!nameRegex.test(name)) {
      setError(t('create_community.error_spaces'));
      return;
    }

    if (name.length < 3) {
      setError(t('create_community.error_min_chars'));
      return;
    }

    setLoading(true);

    try {
      const formData = new FormData();
      formData.append('name', name);
      formData.append('display_name', displayName);
      
      if (avatar) formData.append('avatar_url', avatar); 
      if (banner) formData.append('banner_url', banner);

      // Log para debugging
      console.log('📤 Creando comunidad con datos:');
      console.log('  - name:', name);
      console.log('  - display_name:', displayName);
      console.log('  - avatar:', avatar?.name);
      console.log('  - banner:', banner?.name);

      await communityService.create(formData);
      
      console.log('✅ Comunidad creada exitosamente');
      navigate(`/communities/${name}`); 

    } catch (err: any) {
      console.error('❌ Error al crear comunidad:', err);
      console.error('Response data:', err.response?.data);
      console.error('Response status:', err.response?.status);
      
      // Intentar obtener el mensaje de error específico del backend
      let msg = t('create_community.error_creating');
      
      if (err.response?.data) {
        // Si hay errores de campo específicos (validación)
        if (err.response.data.name) {
          const nameError = Array.isArray(err.response.data.name) ? err.response.data.name[0] : err.response.data.name;
          // Mensaje más amigable si la comunidad ya existe
          if (nameError.toLowerCase().includes('unique') || nameError.toLowerCase().includes('already exists')) {
            msg = t('create_community.error_already_exists', { name });
          } else {
            msg = `Error en ID: ${nameError}`;
          }
        } else if (err.response.data.display_name) {
          msg = `Error en Nombre: ${Array.isArray(err.response.data.display_name) ? err.response.data.display_name[0] : err.response.data.display_name}`;
        } else if (err.response.data.detail) {
          msg = err.response.data.detail;
        } else if (err.response.data.message) {
          msg = err.response.data.message;
        } else if (typeof err.response.data === 'string') {
          msg = err.response.data;
        } else {
          // Si hay múltiples errores, mostrar el primero
          const firstError = Object.values(err.response.data)[0];
          if (firstError) {
            msg = Array.isArray(firstError) ? firstError[0] : firstError;
          }
        }
      } else if (err.response?.status === 401) {
        msg = "No estás autenticado. Por favor, inicia sesión nuevamente.";
      } else if (err.response?.status === 403) {
        msg = "No tienes permisos para crear comunidades.";
      } else if (err.message) {
        msg = `Error de conexión: ${err.message}`;
      }
      
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.container}>
      {/* Page Header */}
      <div className={styles.pageHeader}>
        <h1>{t('create_community.page_title')}</h1>
        <p>{t('create_community.page_subtitle')}</p>
      </div>

      {/* Two Column Layout */}
      <div className={styles.layout}>
        {/* Form Section */}
        <div className={styles.formSection}>
          <div className={styles.previewLabel}>{t('create_community.editor')}</div>
          <div className={styles.card}>
            {error && (
              <div className={styles.errorMessage}>
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit}>
          
          {/* Input: ID (Name) */}
          <div className={styles.formGroup}>
            <label htmlFor="name" className={styles.label}>
              {t('create_community.community_id')}
              {nameValid && <span style={{ color: 'var(--color-upvote)', marginLeft: '8px' }}>✓</span>}
            </label>
            <div style={{ position: 'relative' }}>
              <input 
                id="name"
                type="text" 
                value={name}
                onChange={(e) => setName(e.target.value.toLowerCase())}
                // CAMBIO 4: Usar styles.input
                // Nota: Mantenemos estilos en línea para el color del borde (error/valid) porque no están en el CSS module
                className={styles.input}
                style={{ 
                    borderColor: nameError ? '#ff4444' : nameValid ? 'var(--color-upvote)' : '',
                    paddingRight: '40px' 
                }}
                placeholder={t('create_community.community_id_placeholder')}
                required
              />
              {name && (
                <span style={{
                  position: 'absolute',
                  right: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: nameValid ? 'var(--color-upvote)' : '#ff6666',
                  fontSize: '12px'
                }}>
                  c/{name}
                </span>
              )}
            </div>
            {nameError && <p className={styles.errorText}>{nameError}</p>}
            
            {!nameError && name && (
              <p className={styles.helpText}>
                ✓ {t('create_community.community_id_format', { name })}
              </p>
            )}
            {!name && (
              <p className={styles.helpText}>
                {t('create_community.community_id_help')}
              </p>
            )}
          </div>

          {/* Input: Nombre Público */}
          <div className={styles.formGroup}>
            <label htmlFor="displayName" className={styles.label}>{t('create_community.display_name')}</label>
            <input 
              id="displayName"
              type="text" 
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className={styles.input}
              placeholder={t('create_community.display_name_placeholder')}
            />
            <p className={styles.helpText}>{t('create_community.display_name_help')}</p>
          </div>

          {/* Input: Avatar */}
          <div className={styles.formGroup}>
            <label htmlFor="avatar" className={styles.label}>{t('create_community.avatar')}</label>
            {avatarPreview && (
              <div style={{ 
                marginBottom: '12px', 
                display: 'flex', 
                alignItems: 'center', 
                gap: '12px',
                padding: '12px',
                backgroundColor: 'rgba(255,255,255,0.05)',
                borderRadius: '8px',
                border: '1px solid var(--color-border)'
              }}>
                <img 
                  src={avatarPreview} 
                  alt="Vista previa" 
                  style={{ 
                    width: '60px', 
                    height: '60px', 
                    borderRadius: '50%', 
                    objectFit: 'cover',
                    border: '2px solid var(--color-wasp-yellow)'
                  }} 
                />
                <button
                  type="button"
                  onClick={() => { setAvatar(null); setAvatarPreview(null); }}
                  style={{ marginLeft: 'auto', color: '#ff6666', background: 'transparent', border: 'none', cursor: 'pointer' }}
                >
                  {t('create_community.remove')}
                </button>
              </div>
            )}
            <input 
              id="avatar"
              type="file" 
              accept="image/*"
              onChange={(e) => setAvatar(e.target.files ? e.target.files[0] : null)}
              className={styles.fileInput}
            />
          </div>

          {/* Input: Banner */}
          <div className={styles.formGroup}>
            <label htmlFor="banner" className={styles.label}>{t('create_community.banner')}</label>
            {bannerPreview && (
              <div style={{ 
                marginBottom: '12px',
                padding: '12px',
                backgroundColor: 'rgba(255,255,255,0.05)',
                borderRadius: '8px',
                border: '1px solid var(--color-border)'
              }}>
                <img 
                  src={bannerPreview} 
                  alt="Vista previa" 
                  style={{ 
                    width: '100%', 
                    height: '100px', 
                    borderRadius: '4px', 
                    objectFit: 'cover',
                    marginBottom: '8px'
                  }} 
                />
                <button
                  type="button"
                  onClick={() => { setBanner(null); setBannerPreview(null); }}
                  style={{ color: '#ff6666', background: 'transparent', border: 'none', cursor: 'pointer' }}
                >
                  {t('create_community.remove')}
                </button>
              </div>
            )}
            <input 
              id="banner"
              type="file" 
              accept="image/*"
              onChange={(e) => setBanner(e.target.files ? e.target.files[0] : null)}
              className={styles.fileInput}
            />
          </div>

          {/* Botones */}
          <div className={styles.actions}>
            <button 
              type="submit" 
              disabled={loading || !nameValid}
              className={styles.submitBtn}
            >
              {loading ? t('create_community.creating') : t('create_community.create_button')}
            </button>
            <button 
              type="button" 
              onClick={() => navigate('/communities')}
              className={styles.cancelBtn}
              disabled={loading}
            >
              {t('create_community.cancel')}
            </button>
          </div>

        </form>
          </div>
        </div>

        {/* Preview Section */}
        <div className={styles.previewSection}>
          <div className={styles.previewLabel}>{t('create_community.preview')}</div>
          <div className={styles.previewCard}>
            {/* Banner Preview */}
            <div className={styles.previewBanner}>
              {bannerPreview ? (
                <img 
                  src={bannerPreview} 
                  alt="Banner Preview" 
                  className={styles.previewBannerImg}
                />
              ) : (
                <img 
                  src={defaultBanner} 
                  alt="Banner por defecto" 
                  className={styles.previewBannerImg}
                />
              )}
            </div>

            {/* Header con Avatar y Título */}
            <div className={styles.previewHeader}>
              <div className={styles.previewAvatarContainer}>
                {avatarPreview ? (
                  <img 
                    src={avatarPreview} 
                    alt="Avatar Preview" 
                    className={styles.previewAvatarImg}
                  />
                ) : (
                  <img 
                    src={defaultAvatar} 
                    alt="Avatar por defecto" 
                    className={styles.previewAvatarImg}
                  />
                )}
              </div>
              
              <div className={styles.previewInfo}>
                <h1 className={styles.previewDisplayName}>
                  {displayName || name || t('create_community.preview_name_default')}
                </h1>
                <div className={styles.previewSlug}>
                  c/{name || t('create_community.preview_slug_default')}
                </div>
              </div>

              {/* Botón de Unido */}
              <div className={styles.previewButtonWrapper}>
                <button className={styles.previewSubscribedBtn}>
                  {t('communities.joined')} ✓
                </button>
              </div>
            </div>

            {/* Stats debajo del header */}
            <div className={styles.previewStats}>
              <span className={styles.previewBadge}>
                <strong>0</strong> {t('communities.members')}
              </span>
              <span className={styles.previewBadge}>
                <strong>0</strong> {t('communities.publications')}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};