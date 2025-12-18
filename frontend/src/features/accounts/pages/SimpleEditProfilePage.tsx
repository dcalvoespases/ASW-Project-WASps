import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useAuthStore } from '@/app/store'
import { accountsService } from '../services/accountsService'

export const SimpleEditProfilePage = () => {
  const { username } = useParams<{ username: string }>()
  const navigate = useNavigate()
  const currentUser = useAuthStore(state => state.user)

  const [name, setName] = useState('')
  const [bio, setBio] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  // Cargar datos del perfil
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
    <div style={{ maxWidth: '600px', margin: '2rem auto', padding: '2rem', border: '1px solid #ccc', borderRadius: '8px' }}>
      <h1>Editar Perfil Simple</h1>

      {error && (
        <div style={{ 
          padding: '1rem', 
          marginBottom: '1rem', 
          backgroundColor: '#ffcccc', 
          color: '#cc0000',
          borderRadius: '4px'
        }}>
          ❌ {error}
        </div>
      )}

      <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div>
          <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>
            Nombre:
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Tu nombre"
            maxLength={150}
            style={{
              width: '100%',
              padding: '0.75rem',
              border: '1px solid #999',
              borderRadius: '4px',
              fontSize: '1rem',
              boxSizing: 'border-box'
            }}
          />
        </div>

        <div>
          <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>
            Biografía:
          </label>
          <textarea
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Tu biografía"
            maxLength={500}
            rows={5}
            style={{
              width: '100%',
              padding: '0.75rem',
              border: '1px solid #999',
              borderRadius: '4px',
              fontSize: '1rem',
              boxSizing: 'border-box',
              fontFamily: 'Arial, sans-serif'
            }}
          />
          <p style={{ fontSize: '0.875rem', color: '#666' }}>
            {bio.length}/500 caracteres
          </p>
        </div>

        <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
          <button
            type="submit"
            disabled={saving}
            style={{
              flex: 1,
              padding: '0.75rem',
              backgroundColor: saving ? '#ccc' : '#0066cc',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              fontSize: '1rem',
              fontWeight: 'bold',
              cursor: saving ? 'not-allowed' : 'pointer'
            }}
          >
            {saving ? '⏳ Guardando...' : '💾 Guardar'}
          </button>
          <button
            type="button"
            onClick={handleCancel}
            disabled={saving}
            style={{
              flex: 1,
              padding: '0.75rem',
              backgroundColor: '#f0f0f0',
              color: '#333',
              border: '1px solid #999',
              borderRadius: '4px',
              fontSize: '1rem',
              fontWeight: 'bold',
              cursor: saving ? 'not-allowed' : 'pointer'
            }}
          >
            ❌ Cancelar
          </button>
        </div>
      </form>

      <div style={{ marginTop: '2rem', padding: '1rem', backgroundColor: '#f9f9f9', borderRadius: '4px', fontSize: '0.875rem', color: '#666' }}>
        <p><strong>Usuario:</strong> {currentUser?.username}</p>
        <p><strong>Username en URL:</strong> {username}</p>
        <p style={{ marginTop: '0.5rem', fontStyle: 'italic' }}>Abre la consola (F12) para ver los logs</p>
      </div>
    </div>
  )
}
