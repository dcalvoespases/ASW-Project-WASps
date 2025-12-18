import { useState, useEffect } from 'react'
import styles from '../styles/ProfilePage.module.css'
import { SavedItem } from '../types'
import { PostCard } from '@/features/posts/components/PostCard'
import { Post } from '@/features/posts/services/posts.service'
import { postsService } from '@/features/posts/services/posts.service'
import { CommentCard } from '@/features/comments/components/CommentCard'
import { commentService } from '@/features/comments/services/commentService'

import { Comment } from '@/features/comments/types'

interface SavedTabProps {
  savedItems: SavedItem[]
  isLoading: boolean
  onPostClick: (postId: number) => void
  onSavedUpdate?: (items: SavedItem[]) => void
  onPostsUpdate?: (posts: any[]) => void
  allPosts?: any[]
  onCommentsUpdate?: (comments: Comment[]) => void
  allComments?: Comment[]
  onRefresh?: () => void
}

export const SavedTab = ({ 
  savedItems, 
  isLoading, 
  onPostClick, 
  onSavedUpdate, 
  onPostsUpdate, 
  allPosts = [], 
  onCommentsUpdate,
  allComments = [],
  onRefresh 
}: SavedTabProps) => {
  const [localSavedItems, setLocalSavedItems] = useState<SavedItem[]>(savedItems)
  const [localPosts, setLocalPosts] = useState<any[]>(allPosts)
  const [localComments, setLocalComments] = useState<Comment[]>(allComments)

  // Sincronizar items locales cuando cambian desde el padre
  useEffect(() => {
    setLocalSavedItems(savedItems)
  }, [savedItems])

  // Sincronizar posts locales
  useEffect(() => {
    setLocalPosts(allPosts)
  }, [allPosts])

  // Sincronizar comentarios locales
  useEffect(() => {
    setLocalComments(allComments)
  }, [allComments])

  const handleVote = async (postId: number, direction: 'up' | 'down') => {
    let post = localSavedItems.find(i => i.type === 'post' && i.post?.id === postId)?.post;
    if (!post) {
      post = localPosts.find(p => p.id === postId);
    }
    const voteValue = direction === 'up' ? 1 : -1;
    const remove = post ? post.user_vote === voteValue : false;

    try {
      const action = direction === 'up' ? 'upvote' : 'downvote'
      await postsService.votePost(postId, action, remove)

      // Refetch del post para obtener datos actualizados
      const updatedPost = await postsService.getPost(postId)
      const updatedItems = localSavedItems.map(item =>
        (item.type === 'post' && item.post?.id === postId)
          ? { ...item, post: updatedPost as unknown as Post }
          : item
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
      const updatedItems = localSavedItems.filter(item => !(item.type === 'post' && item.post?.id === postId))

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
    const scrollPos = window.scrollY
    try {
      // El endpoint /save/ es un toggle que acepta POST (desguarda)
      await postsService.unsavePost(postId)

      // Remover de guardados localmente para feedback inmediato
      const updatedItems = localSavedItems.filter(item => !(item.type === 'post' && item.post?.id === postId))
      setLocalSavedItems(updatedItems)
      onSavedUpdate?.(updatedItems)

      // Actualizar estado global de posts
      const updatedPostsList = localPosts.map(p => 
        p.id === postId ? { ...p, is_saved: false } : p
      )
      setLocalPosts(updatedPostsList)
      onPostsUpdate?.(updatedPostsList)

      // El usuario pidió que se vuelvan a cargar
      onRefresh?.()

      // Restaurar posición de scroll en el siguiente frame
      requestAnimationFrame(() => {
        window.scrollTo(0, scrollPos)
      })
    } catch (error) {
      console.error('Error unsaving post:', error)
    }
  }

  const handleCommentVote = async (commentId: number, direction: 'up' | 'down') => {
    const scrollPos = window.scrollY
    try {
      if (direction === 'up') {
        await commentService.upvoteComment(commentId)
      } else {
        await commentService.downvoteComment(commentId)
      }
      // Refrescar para ver cambios
      onRefresh?.()

      requestAnimationFrame(() => {
        window.scrollTo(0, scrollPos)
      })
    } catch (error) {
      console.error('Error voting on comment:', error)
    }
  }

  const handleCommentSave = async (commentId: number) => {
    const scrollPos = window.scrollY
    try {
      await commentService.unsaveComment(commentId)
      // Al desguardar, simplemente lo quitamos de la lista local
      const updatedItems = localSavedItems.filter(item => !(item.type === 'comment' && item.comment?.id === commentId))
      setLocalSavedItems(updatedItems)
      onSavedUpdate?.(updatedItems)

      // Actualizar estado global de comentarios
      const updatedCommentsList = localComments.map(c => 
        c.id === commentId ? { ...c, is_saved: false } : c
      )
      setLocalComments(updatedCommentsList)
      onCommentsUpdate?.(updatedCommentsList)

      // El usuario pidió que se vuelvan a cargar
      onRefresh?.()

      requestAnimationFrame(() => {
        window.scrollTo(0, scrollPos)
      })
    } catch (error) {
      console.error('Error unsaving comment:', error)
    }
  }

  const handleCommentDelete = (commentId: number) => {
    const updatedItems = localSavedItems.filter(item => !(item.type === 'comment' && item.comment?.id === commentId))
    setLocalSavedItems(updatedItems)
    onSavedUpdate?.(updatedItems)

    // Refrescar para actualizar contadores en el perfil
    onRefresh?.()
  }

  const handleCommentEdit = (commentId: number, newContent: string) => {
    const updatedItems = localSavedItems.map(item => {
      if (item.type === 'comment' && item.comment?.id === commentId) {
        return { ...item, comment: { ...item.comment, content: newContent } }
      }
      return item
    })
    setLocalSavedItems(updatedItems)
    onSavedUpdate?.(updatedItems)

    // Opcional: refrescar si la edición afecta algo global
    onRefresh?.()
  }

  if (isLoading && (!localSavedItems || localSavedItems.length === 0)) {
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
        <div className={styles.emptyMessage}>Actualmente no dispones de saved</div>
      </div>
    )
  }

  return (
    <div className={styles.savedItemsGrid}>
      {localSavedItems.map(item => {
        if (item.type === 'post' && item.post) {
          return (
            <div key={item.id} style={{ marginBottom: '1rem' }}>
              <PostCard
                post={item.post}
                onVote={handleVote}
                onDelete={handleDelete}
                onSave={handleSave}
              />
            </div>
          )
        } else if (item.type === 'comment' && item.comment) {
          return (
            <div key={item.id} style={{ marginBottom: '1rem' }}>
              <CommentCard
                comment={item.comment}
                onVote={handleCommentVote}
                onSave={handleCommentSave}
                onDelete={handleCommentDelete}
                onEdit={handleCommentEdit}
                onPostClick={onPostClick}
                postId={item.comment.post}
              />
            </div>
          )
        }
        return null
      })}
    </div>
  )
}
