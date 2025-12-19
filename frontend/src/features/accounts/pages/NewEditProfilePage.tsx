import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useAuthStore } from '@/app/store'
import { accountsService } from '../services/accountsService'

export const NewEditProfilePage = () => {
  console.log('🟢 NUEVA PÁGINA CARGADA - REVISÁ LA CONSOLA')
  const { username } = useParams<{ username: string }>()
  const navigate = useNavigate()
  const currentUser = useAuthStore(state => state.user)

  const [name, setName] = useState('')
  const [bio, setBio] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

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
        setError('')
      } catch (err: any) {
        setError('Error al cargar el perfil: ' + (err.message || 'Desconocido'))
        console.error(err)
      } finally {
        setLoading(false)
      }
    }

    loadProfile()
  }, [username, currentUser, navigate])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!currentUser?.username) return

    try {
      setSaving(true)
      setError('')
      
      console.log('Guardando perfil con:', { name, bio })
      
      await accountsService.updateProfile(currentUser.username, {
        name,
        bio,
      } as any)

      console.log('Perfil guardado exitosamente')
      navigate(`/users/${currentUser.username}`)
    } catch (err: any) {
      const errorMsg = err.message || 'Error desconocido'
      console.error('Error al guardar:', errorMsg)
      setError('Error al guardar: ' + errorMsg)
    } finally {
      setSaving(false)
    }
  }

  const handleCancel = () => {
    console.log('Cancelando edición')
    navigate(`/users/${currentUser?.username}`)
  }

  if (loading) {
    return <div style={{ padding: '2rem' }}>Cargando...</div>
  }

  return (
    <div style={{ 
      maxWidth: '700px', 
      margin: '2rem auto', 
      padding: '3rem', 
      backgroundColor: '#fff3cd', 
      border: '8px solid #ff0000', 
      borderRadius: '16px',
      boxShadow: '0 0 30px rgba(255, 0, 0, 0.8)'
    }}>
      <h1 style={{ color: '#ff0000', fontSize: '3rem', textAlign: 'center', marginBottom: '0.5rem' }}>
        🔴 PÁGINA NUEVA 🔴
      </h1>
      <p style={{ textAlign: 'center', color: '#ff0000', fontWeight: 'bold', fontSize: '1.5rem', marginBottom: '2rem' }}>
        ← ← ← MIRA EL BORDE ROJO ← ← ←
      </p>

      {error && (
        <div style={{ 
          padding: '1.5rem', 
          marginBottom: '2rem', 
          backgroundColor: '#ff0000', 
          color: '#ffffff',
          borderRadius: '8px',
          fontWeight: 'bold',
          fontSize: '1.1rem'
        }}>
          ❌ ERROR: {error}
        </div>
      )}

      <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
        <div style={{ backgroundColor: '#e8f4f8', padding: '1.5rem', borderRadius: '8px', border: '3px solid #0066cc' }}>
          <label style={{ display: 'block', marginBottom: '0.75rem', fontWeight: 'bold', fontSize: '1.2rem' }}>
            📝 NOMBRE:
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Tu nombre"
            maxLength={150}
            style={{
              width: '100%',
              padding: '1rem',
              border: '3px solid #0066cc',
              borderRadius: '6px',
              fontSize: '1.1rem',
              boxSizing: 'border-box',
              backgroundColor: '#ffffff'
            }}
          />
        </div>

        <div style={{ backgroundColor: '#f0e8f4', padding: '1.5rem', borderRadius: '8px', border: '3px solid #9933ff' }}>
          <label style={{ display: 'block', marginBottom: '0.75rem', fontWeight: 'bold', fontSize: '1.2rem' }}>
            ✍️ BIOGRAFÍA:
          </label>
          <textarea
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Tu biografía"
            maxLength={500}
            rows={6}
            style={{
              width: '100%',
              padding: '1rem',
              border: '3px solid #9933ff',
              borderRadius: '6px',
              fontSize: '1.1rem',
              boxSizing: 'border-box',
              fontFamily: 'Arial, sans-serif',
              backgroundColor: '#ffffff'
            }}
          />
          <p style={{ fontSize: '1.1rem', color: '#333', fontWeight: 'bold', marginTop: '0.5rem' }}>
            {bio.length}/500 caracteres
          </p>
        </div>

        <div style={{ display: 'flex', gap: '1.5rem', marginTop: '2rem' }}>
          <button
            type="submit"
            disabled={saving}
            style={{
              flex: 1,
              padding: '1.5rem',
              backgroundColor: saving ? '#999' : '#00dd00',
              color: '#ffffff',
              border: '4px solid #006600',
              borderRadius: '10px',
              fontSize: '1.3rem',
              fontWeight: 'bold',
              cursor: saving ? 'not-allowed' : 'pointer'
            }}
          >
            {saving ? '⏳ GUARDANDO...' : '💾 GUARDAR'}
          </button>
          <button
            type="button"
            onClick={handleCancel}
            disabled={saving}
            style={{
              flex: 1,
              padding: '1.5rem',
              backgroundColor: saving ? '#999' : '#ff9900',
              color: '#ffffff',
              border: '4px solid #cc6600',
              borderRadius: '10px',
              fontSize: '1.3rem',
              fontWeight: 'bold',
              cursor: saving ? 'not-allowed' : 'pointer'
            }}
          >
            ❌ CANCELAR
          </button>
        </div>
      </form>

      <div style={{ marginTop: '3rem', padding: '2rem', backgroundColor: '#e8e8ff', borderRadius: '8px', border: '3px solid #ff0000', fontSize: '1.1rem', color: '#000', textAlign: 'center' }}>
        <p style={{ fontWeight: 'bold', color: '#ff0000', fontSize: '1.3rem' }}>👤 {currentUser?.username}</p>
        <p style={{ marginTop: '1rem', fontStyle: 'italic', color: '#0066cc' }}>Abre consola (F12) para ver logs</p>
      </div>
    </div>
  )
}
