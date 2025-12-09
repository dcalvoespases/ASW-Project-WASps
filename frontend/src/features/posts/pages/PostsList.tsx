import { useEffect, useState } from 'react'
import api from '@/shared/services/api'
import { useAuthStore } from '@/app/store'

interface Post {
  id: number
  title: string
}

export const PostsList = () => {
  const { user } = useAuthStore()
  const [posts, setPosts] = useState<Post[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!user) {
      setPosts([])
      return
    }

    let mounted = true
    const fetchPosts = async () => {
      setIsLoading(true)
      setError(null)
      try {
        const res = await api.get('posts/')
        if (!mounted) return

        // DRF puede devolver paginación: { count, next, previous, results: [...] }
        const data = res.data
        console.log('api posts response', data)

        if (Array.isArray(data)) {
          setPosts(data)
        } else {
          const results = (data as { results?: Post[] } | null)?.results
          if (Array.isArray(results)) {
            setPosts(results)
          } else {
            // Si no es un array esperado, convertir a array vacío para evitar crashes
            console.warn('Unexpected posts response shape, expected array or {results: []}', data)
            setPosts([])
          }
        }
      } catch (err: unknown) {
        console.error('Error fetching posts', err)
        if (!mounted) return
        setError(String(err) || 'Error fetching posts')
      } finally {
        if (mounted) setIsLoading(false)
      }
    }

    fetchPosts()

    return () => {
      mounted = false
    }
  }, [user])

  if (!user) {
    return <div className="p-8">selecciona usuario para ver posts y comentarios</div>
  }

  if (isLoading) {
    return <div className="p-8">Cargando posts...</div>
  }

  if (error) {
    return <div className="p-8 text-red-600">Error: {error}</div>
  }

  return (
    <div className="p-8">
      <h2 className="text-xl font-semibold mb-4">Posts</h2>
      {posts.length === 0 ? (
        <div>No hay posts disponibles.</div>
      ) : (
        <ul className="space-y-2">
          {posts.map((p) => (
            <li key={p.id} className="border-b pb-2">
              {p.title}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default PostsList
