import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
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
  const { t } = useTranslation()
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
    // Optimistic update
    setLocalPosts(currentPosts => {
      const updatedPostsOptimistic = currentPosts.map(p => {
        if (p.id === postId) {
          const isUp = direction === 'up';
          const currentVote = p.user_vote || 0;
          let newScore = p.vote_score || 0;
          let newVote = 0;

          if (isUp) {
            if (currentVote === 1) {
              newScore -= 1;
              newVote = 0;
            } else if (currentVote === -1) {
              newScore += 2;
              newVote = 1;
            } else {
              newScore += 1;
              newVote = 1;
            }
          } else {
            if (currentVote === -1) {
              newScore += 1;
              newVote = 0;
            } else if (currentVote === 1) {
              newScore -= 2;
              newVote = -1;
            } else {
              newScore -= 1;
              newVote = -1;
            }
          }
          return { ...p, vote_score: newScore, user_vote: newVote };
        }
        return p;
      });
      return updatedPostsOptimistic;
    });

    try {
      const action = direction === 'up' ? 'upvote' : 'downvote'
      await postsService.votePost(postId, action)
      
      // Refetch del post para obtener datos actualizados (votos, etc)
      const updatedPost = await postsService.getPost(postId)
      
      setLocalPosts(currentPosts => {
        const updatedPosts = currentPosts.map(post =>
          post.id === postId ? (updatedPost as unknown as UserPost) : post
        )
        onPostsUpdate?.(updatedPosts)
        return updatedPosts
      })
      
      // Si el post está guardado, actualizar también en saved items
      updateSavedItemsIfExists(updatedPost as UserPost)
    } catch (error) {
      console.error('Error voting on post:', error)
      // Revert logic would be complex with functional updates, 
      // but since we refetch on success, we might just refetch on error too or handle it better.
      // For now, let's just refetch to ensure consistency
      try {
          const originalPost = await postsService.getPost(postId)
          setLocalPosts(currentPosts => currentPosts.map(p => p.id === postId ? (originalPost as unknown as UserPost) : p))
      } catch (e) { console.error("Failed to revert vote", e) }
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
    
    // Optimistic update
    setLocalPosts(currentPosts => {
        const updatedPosts = currentPosts.map(p => 
          p.id === postId ? { ...p, is_saved: !p.is_saved } : p
        )
        onPostsUpdate?.(updatedPosts)
        
        // Check if we need to update saved items optimistically
        const post = currentPosts.find(p => p.id === postId)
        if (post) {
            const isNowSaved = !post.is_saved
            if (isNowSaved) {
                 // Add to saved items if not exists
                 const exists = savedItems.some(item => item.type === 'post' && item.post?.id === postId)
                 if (!exists) {
                     const newSavedItem = {
                        id: `post-${postId}`,
                        type: 'post' as const,
                        post: { ...post, is_saved: true },
                        saved_at: new Date().toISOString()
                     }
                     // We can't easily update savedItems prop, but we can call onSavedUpdate
                     onSavedUpdate?.([newSavedItem, ...savedItems])
                 }
            } else {
                // Remove from saved items
                const filteredSaved = savedItems.filter(item => !(item.type === 'post' && item.post?.id === postId))
                onSavedUpdate?.(filteredSaved)
            }
        }
        return updatedPosts
    })

    try {
      // El endpoint /save/ es un toggle que acepta POST
      await postsService.savePost(postId)
      
      // Notificar que se ha guardado un post para actualizar la lista de guardados
      // y refrescar los datos del perfil manteniendo el scroll
      onPostSaved?.()
      onRefresh?.()

      requestAnimationFrame(() => {
        window.scrollTo(0, scrollPos)
      })
    } catch (error) {
      console.error('Error saving post:', error)
      // Revert by refetching
      try {
          const originalPost = await postsService.getPost(postId)
          setLocalPosts(currentPosts => currentPosts.map(p => p.id === postId ? (originalPost as unknown as UserPost) : p))
          // Revert saved items too (complex, maybe just refetch profile)
          onRefresh?.()
      } catch (e) { console.error("Failed to revert save", e) }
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
        <div className={styles.emptyMessage}>{t('profile.no_posts')}</div>
      </div>
    )
  }

  return (
    <div className={styles.postsList}>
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
