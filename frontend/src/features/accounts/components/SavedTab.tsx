import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import styles from '../styles/ProfilePage.module.css'
import { SavedItem } from '../types'
import { PostCard } from '@/features/posts/components/PostCard'
import { Post } from '@/features/posts/services/posts.service'
import { postsService } from '@/features/posts/services/posts.service'

interface SavedTabProps {
  savedItems: SavedItem[]
  isLoading: boolean
  onPostClick: (postId: number) => void
  onSavedUpdate?: (items: SavedItem[]) => void
  onPostsUpdate?: (posts: any[]) => void
  allPosts?: any[]
}

export const SavedTab = ({ savedItems, isLoading, onPostClick, onSavedUpdate, onPostsUpdate, allPosts = [] }: SavedTabProps) => {
  const { t } = useTranslation()
  const [localSavedItems, setLocalSavedItems] = useState<SavedItem[]>(savedItems)
  const [localPosts, setLocalPosts] = useState<any[]>(allPosts)

  // Sincronizar items locales cuando cambian desde el padre
  useEffect(() => {
    setLocalSavedItems(savedItems)
  }, [savedItems])

  // Sincronizar posts locales
  useEffect(() => {
    setLocalPosts(allPosts)
  }, [allPosts])

  const handleVote = async (postId: number, direction: 'up' | 'down') => {
    try {
      const action = direction === 'up' ? 'upvote' : 'downvote'
      await postsService.votePost(postId, action)
      
      // Refetch del post para obtener datos actualizados
      const updatedPost = await postsService.getPost(postId)
      const updatedItems = localSavedItems.map(item =>
        item.post.id === postId ? { ...item, post: updatedPost as unknown as Post } : item
      )
      
      // También actualizar en los posts globales si existen
      const updatedPostsList = localPosts.map(p =>
        p.id === postId ? updatedPost : p
      )
      
      setLocalSavedItems(updatedItems)
      setLocalPosts(updatedPostsList)
      onSavedUpdate?.(updatedItems)
      onPostsUpdate?.(updatedPostsList)
    } catch (error) {
      console.error('Error voting on post:', error)
    }
  }

  const handleDelete = async (postId: number) => {
    try {
      await postsService.deletePost(postId)
      
      // Remover el item guardado
      const updatedItems = localSavedItems.filter(item => item.post.id !== postId)
      
      // También remover de posts globales
      const updatedPostsList = localPosts.filter(p => p.id !== postId)
      
      setLocalSavedItems(updatedItems)
      setLocalPosts(updatedPostsList)
      onSavedUpdate?.(updatedItems)
      onPostsUpdate?.(updatedPostsList)
    } catch (error) {
      console.error('Error deleting post:', error)
    }
  }

  const handleSave = async (postId: number) => {
    try {
      // El endpoint /save/ es un toggle que acepta POST (desguarda)
      await postsService.savePost(postId)
      
      // Refetch para obtener is_saved actualizado
      const updatedPost = await postsService.getPost(postId)
      
      // Remover de guardados
      const updatedItems = localSavedItems.filter(item => item.post.id !== postId)
      
      // Actualizar el post en la lista global para reflejar is_saved=false
      const updatedPostsList = localPosts.map(p =>
        p.id === postId ? updatedPost : p
      )
      
      setLocalSavedItems(updatedItems)
      setLocalPosts(updatedPostsList)
      onSavedUpdate?.(updatedItems)
      onPostsUpdate?.(updatedPostsList)
    } catch (error) {
      console.error('Error unsaving post:', error)
    }
  }

  if (isLoading) {
    return (
      <div className={styles.loadingContainer}>
        <div className={styles.spinner} />
      </div>
    )
  }

  if (!localSavedItems || localSavedItems.length === 0) {
    return (
      <div className={styles.emptyState}>
        <div className={styles.emptyIcon}>🔖</div>
        <div className={styles.emptyMessage}>{t('profile.no_saved')}</div>
      </div>
    )
  }

  return (
    <div className={styles.postsContainer}>
      {localSavedItems.map(item => (
        <PostCard
          key={item.id}
          post={item.post}
          onVote={handleVote}
          onDelete={handleDelete}
          onSave={handleSave}
        />
      ))}
    </div>
  )
}
