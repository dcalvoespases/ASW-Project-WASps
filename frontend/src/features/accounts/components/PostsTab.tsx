import { useState, useEffect } from 'react'
import styles from '../styles/ProfilePage.module.css'
import { UserPost } from '../types'
import { PostCard } from '@/features/posts/components/PostCard'
import { Post } from '@/features/posts/services/posts.service'
import { postsService } from '@/features/posts/services/posts.service'

interface PostsTabProps {
  posts: UserPost[]
  isLoading: boolean
  onPostClick: (postId: number) => void
  onPostsUpdate?: (posts: UserPost[]) => void
  onPostSaved?: () => void
  savedItems?: any[]
  onSavedUpdate?: (items: any[]) => void
  onRefresh?: () => void
}

export const PostsTab = ({ posts, isLoading, onPostClick, onPostsUpdate, onPostSaved, savedItems = [], onSavedUpdate, onRefresh }: PostsTabProps) => {
  const [localPosts, setLocalPosts] = useState<UserPost[]>(posts)

  // Sincronizar posts locales cuando cambian desde el padre
  useEffect(() => {
    setLocalPosts(posts)
  }, [posts])

  // Cuando se vota desde aquí, actualizar los saved items si el post está guardado
  const updateSavedItemsIfExists = (updatedPost: UserPost) => {
    const savedItemIndex = savedItems.findIndex(item => item.post.id === updatedPost.id)
    if (savedItemIndex !== -1) {
      const updatedSaved = [...savedItems]
      updatedSaved[savedItemIndex] = { ...updatedSaved[savedItemIndex], post: updatedPost }
      onSavedUpdate?.(updatedSaved)
    }
  }

  const handleVote = async (postId: number, direction: 'up' | 'down') => {
    const post = localPosts.find(p => p.id === postId);
    const voteValue = direction === 'up' ? 1 : -1;
    const remove = post ? post.user_vote === voteValue : false;

    try {
      const action = direction === 'up' ? 'upvote' : 'downvote'
      await postsService.votePost(postId, action, remove)

      // Refetch del post para obtener datos actualizados (votos, etc)
      const updatedPost = await postsService.getPost(postId)
      const updatedPosts = localPosts.map(post =>
        post.id === postId ? (updatedPost as unknown as UserPost) : post
      )

      setLocalPosts(updatedPosts)
      onPostsUpdate?.(updatedPosts)

      // Si el post está guardado, actualizar también en saved items
      updateSavedItemsIfExists(updatedPost as UserPost)
    } catch (error) {
      console.error('Error voting on post:', error)
    }
  }

  const handleDelete = async (postId: number) => {
    try {
      await postsService.deletePost(postId)

      // Remover el post del listado
      const updatedPosts = localPosts.filter(post => post.id !== postId)
      setLocalPosts(updatedPosts)
      onPostsUpdate?.(updatedPosts)

      // Refrescar para actualizar contadores en el perfil
      onRefresh?.()
    } catch (error) {
      console.error('Error deleting post:', error)
    }
  }

  const handleSave = async (postId: number) => {
    const scrollPos = window.scrollY
    const post = localPosts.find(p => p.id === postId);
    if (!post) return;

    try {
      if (post.is_saved) {
        await postsService.unsavePost(postId);
      } else {
        await postsService.savePost(postId);
      }

      // Refetch para actualizar is_saved
      const updatedPost = await postsService.getPost(postId)
      const updatedPosts = localPosts.map(p =>
        p.id === postId ? (updatedPost as unknown as UserPost) : p
      )

      setLocalPosts(updatedPosts)
      onPostsUpdate?.(updatedPosts)

      // Sincronizar con saved items
      if (updatedPost.is_saved) {
        // Si se guardó, verificar si ya existe en saved
        const exists = savedItems.some(item => item.post?.id === postId)
        if (!exists) {
          const newSavedItem = {
            id: `saved_${postId}`,
            post: updatedPost,
            type: 'post',
            saved_at: new Date().toISOString()
          }
          onSavedUpdate?.([...savedItems, newSavedItem])
        }
      } else {
        // Si se desgurdó, remover de saved items
        const filteredSaved = savedItems.filter(item => item.post?.id !== postId)
        onSavedUpdate?.(filteredSaved)
      }
      
      onPostSaved?.()

      requestAnimationFrame(() => {
        window.scrollTo(0, scrollPos)
      })
    } catch (error) {
      console.error('Error saving post:', error)
    }
  }
  if (isLoading && (!localPosts || localPosts.length === 0)) {
    return (
      <div className={styles.loadingContainer}>
        <div className={styles.spinner} />
      </div>
    )
  }

  if (!localPosts || localPosts.length === 0) {
    return (
      <div className={styles.emptyState}>
        <div className={styles.emptyIcon}>📝</div>
        <div className={styles.emptyMessage}>Actualmente no dispones de posts</div>
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      {localPosts.map(post => (
        <PostCard
          key={post.id}
          post={post as unknown as Post}
          isDetail={false}
          onVote={handleVote}
          onDelete={handleDelete}
          onSave={handleSave}
        />
      ))}
    </div>
  )
}
