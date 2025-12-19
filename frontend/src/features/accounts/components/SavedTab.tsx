import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import styles from '../styles/ProfilePage.module.css'
import { SavedItem } from '../types'
import { PostCard } from '@/features/posts/components/PostCard'
import { Post } from '@/features/posts/services/posts.service'
import { postsService } from '@/features/posts/services/posts.service'
import { CommentCard } from '@/features/comments/components/CommentCard'
import { commentService } from '@/features/comments/services/commentService'

interface SavedTabProps {
  savedItems: SavedItem[]
  isLoading: boolean
  onPostClick: (postId: number) => void
  onSavedUpdate?: (items: SavedItem[]) => void
  onPostsUpdate?: (posts: any[]) => void
  allPosts?: any[]
  onCommentsUpdate?: (comments: any[]) => void
  allComments?: any[]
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
  const { t } = useTranslation()
  const [localSavedItems, setLocalSavedItems] = useState<SavedItem[]>(savedItems)
  const [localPosts, setLocalPosts] = useState<any[]>(allPosts)
  const [localComments, setLocalComments] = useState<any[]>(allComments)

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
    // Optimistic update
    setLocalSavedItems(currentItems => {
        const updatedItemsOptimistic = currentItems.map(item => {
          if (item.type === 'post' && item.post?.id === postId) {
            const p = item.post;
            const isUp = direction === 'up';
            const currentVote = p.user_vote;
            let newScore = p.vote_score;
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
            return { ...item, post: { ...p, vote_score: newScore, user_vote: newVote } };
          }
          return item;
        });
        return updatedItemsOptimistic;
    });

    try {
      const action = direction === 'up' ? 'upvote' : 'downvote'
      await postsService.votePost(postId, action)
      
      // Refetch del post para obtener datos actualizados reales
      const updatedPost = await postsService.getPost(postId)
      
      setLocalSavedItems(currentItems => {
          const updatedItems = currentItems.map(item =>
            (item.type === 'post' && item.post?.id === postId) 
              ? { ...item, post: updatedPost as unknown as Post } 
              : item
          )
          onSavedUpdate?.(updatedItems)
          return updatedItems
      })
      
      // También actualizar en los posts globales si existen
      setLocalPosts(currentPosts => {
          const updatedPostsList = currentPosts.map(p =>
            p.id === postId ? updatedPost : p
          )
          onPostsUpdate?.(updatedPostsList)
          return updatedPostsList
      })

    } catch (error) {
      console.error('Error voting on post:', error)
      // Revert logic: refetch
      onRefresh?.()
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
    
    // Optimistic update
    setLocalSavedItems(currentItems => {
        // In SavedTab, clicking save usually means unsaving (removing from list)
        // Remove from local saved items immediately
        const updatedItems = currentItems.filter(item => !(item.type === 'post' && item.post?.id === postId))
        onSavedUpdate?.(updatedItems)
        return updatedItems
    })

    // Update global posts list state
    setLocalPosts(currentPosts => {
        const updatedPostsList = currentPosts.map(p =>
          p.id === postId ? { ...p, is_saved: false } : p
        )
        onPostsUpdate?.(updatedPostsList)
        return updatedPostsList
    })

    try {
      // El endpoint /save/ es un toggle que acepta POST (desguarda)
      await postsService.savePost(postId)
      
      // El usuario pidió que se vuelvan a cargar los datos del perfil
      onRefresh?.()
      
      // Restaurar posición de scroll en el siguiente frame
      requestAnimationFrame(() => {
        window.scrollTo(0, scrollPos)
      })
    } catch (error) {
      console.error('Error unsaving post:', error)
      // Revert: refetch
      onRefresh?.()
    }
  }

  const handleCommentVote = async (commentId: number, direction: 'up' | 'down') => {
    const scrollPos = window.scrollY
    
    // Actualizar localmente para que el ordenamiento sea correcto
    const updatedItems = localSavedItems.map(item => {
      if (item.type === 'comment' && item.comment?.id === commentId) {
        const c = item.comment;
        const isUp = direction === 'up';
        const currentVote = c.user_vote;
        let newUpvotes = c.upvotes_count;
        let newDownvotes = c.downvotes_count;
        let newVote = 0;

        if (isUp) {
          if (currentVote === 1) {
            newUpvotes -= 1;
            newVote = 0;
          } else if (currentVote === -1) {
            newUpvotes += 1;
            newDownvotes -= 1;
            newVote = 1;
          } else {
            newUpvotes += 1;
            newVote = 1;
          }
        } else {
          if (currentVote === -1) {
            newDownvotes -= 1;
            newVote = 0;
          } else if (currentVote === 1) {
            newUpvotes -= 1;
            newDownvotes += 1;
            newVote = -1;
          } else {
            newDownvotes += 1;
            newVote = -1;
          }
        }

        return {
          ...item,
          comment: {
            ...c,
            upvotes_count: newUpvotes,
            downvotes_count: newDownvotes,
            vote_score: newUpvotes - newDownvotes,
            user_vote: newVote
          }
        };
      }
      return item;
    });

    setLocalSavedItems(updatedItems);
    onSavedUpdate?.(updatedItems);

    // También actualizar en la lista de comentarios global si existe
    const updatedCommentsList = localComments.map(c => {
      if (c.id === commentId) {
        const isUp = direction === 'up';
        const currentVote = c.user_vote;
        let newUpvotes = c.upvotes_count;
        let newDownvotes = c.downvotes_count;
        let newVote = 0;

        if (isUp) {
          if (currentVote === 1) {
            newUpvotes -= 1;
            newVote = 0;
          } else if (currentVote === -1) {
            newUpvotes += 1;
            newDownvotes -= 1;
            newVote = 1;
          } else {
            newUpvotes += 1;
            newVote = 1;
          }
        } else {
          if (currentVote === -1) {
            newDownvotes -= 1;
            newVote = 0;
          } else if (currentVote === 1) {
            newUpvotes -= 1;
            newDownvotes += 1;
            newVote = -1;
          } else {
            newDownvotes += 1;
            newVote = -1;
          }
        }

        return {
          ...c,
          upvotes_count: newUpvotes,
          downvotes_count: newDownvotes,
          vote_score: newUpvotes - newDownvotes,
          user_vote: newVote
        };
      }
      return c;
    });
    setLocalComments(updatedCommentsList);
    onCommentsUpdate?.(updatedCommentsList);

    // Solo refrescamos para actualizar contadores globales (karma, etc)
    onRefresh?.()
    
    requestAnimationFrame(() => {
      window.scrollTo(0, scrollPos)
    })
  }

  const handleCommentSave = (commentId: number) => {
    const scrollPos = window.scrollY
    // Al desguardar, simplemente lo quitamos de la lista local
    const updatedItems = localSavedItems.filter(item => !(item.type === 'comment' && item.comment?.id === commentId))
    setLocalSavedItems(updatedItems)
    onSavedUpdate?.(updatedItems)
    
    // También actualizar en la lista de comentarios global si existe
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
  }

  const handleCommentDelete = (commentId: number) => {
    const scrollPos = window.scrollY
    
    const idsToRemove = new Set<number>([commentId]);
    const collectDescendants = (parentId: number) => {
      localSavedItems.forEach(item => {
        if (item.type === 'comment' && item.comment?.parent === parentId && !idsToRemove.has(item.comment.id)) {
          idsToRemove.add(item.comment.id);
          collectDescendants(item.comment.id);
        }
      });
    };
    collectDescendants(commentId);

    const updatedItems = localSavedItems.filter(item => 
      !(item.type === 'comment' && idsToRemove.has(item.comment?.id || -1))
    )
    
    setLocalSavedItems(updatedItems)
    onSavedUpdate?.(updatedItems)
    
    // Refrescar para actualizar contadores en el perfil
    onRefresh?.()

    requestAnimationFrame(() => {
      window.scrollTo(0, scrollPos)
    })
  }

  const handleCommentEdit = (commentId: number, newContent: string) => {
    const scrollPos = window.scrollY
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

    requestAnimationFrame(() => {
      window.scrollTo(0, scrollPos)
    })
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
        <div className={styles.emptyMessage}>{t('profile.no_saved')}</div>
      </div>
    )
  }

  return (
    <div className={styles.savedItemsGrid}>
      {localSavedItems.map(item => {
        if (item.type === 'post' && item.post) {
          return (
            <div key={item.id} className={styles.savedItemWrapper}>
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
            <div key={item.id} className={styles.savedItemWrapper}>
              <CommentCard
                comment={{
                  ...item.comment,
                  replies: [],
                }}
                onVote={handleCommentVote}
                onSave={handleCommentSave}
                onDelete={handleCommentDelete}
                onEdit={handleCommentEdit}
                onPostClick={onPostClick}
                postId={item.comment.post}
                onCommentCreated={(newComment) => {
                  // Actualizar la lista de comentarios local para que aparezca en la otra pestaña
                  const updatedComments = [newComment, ...localComments];
                  setLocalComments(updatedComments);
                  onCommentsUpdate?.(updatedComments);
                  
                  // Refrescar contadores del perfil
                  onRefresh?.();
                }}
                showReplies={false}
              />
            </div>
          )
        }
        return null
      })}
    </div>
  )
}
