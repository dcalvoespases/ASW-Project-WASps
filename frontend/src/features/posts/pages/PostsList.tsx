import { useEffect, useState } from 'react'
import api from '@/shared/services/api'
import { useAuthStore } from '@/app/store'
import { useTranslation } from 'react-i18next'

interface Post {
  id: number
  title: string
}

export const PostsList = () => {
  const { user } = useAuthStore()
  const { t } = useTranslation()
  const [posts, setPosts] = useState<Post[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<'posts' | 'comments'>('posts')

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
    return <div className="p-8">{t('posts_list.select_user')}</div>
  }

  if (isLoading) {
    return <div className="p-8">{t('feed.loading_posts')}</div>
  }

  if (error) {
    return <div className="p-8 text-red-600">{t('common.error')}: {error}</div>
  }

  return (
    <div className="p-8">
      <h2 className="text-xl font-semibold mb-4">{t('posts_list.title')}</h2>
      {posts.length === 0 ? (
        <div>{t('posts_list.no_posts')}</div>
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
