import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import styles from '../styles/ProfilePage.module.css'
import { UserComment } from '../types'
import { CommentCard } from './CommentCard'
import { accountsService } from '../services/accountsService'

interface CommentsTabProps {
  comments: UserComment[]
  isLoading: boolean
  onPostClick: (postId: number) => void
  onCommentsUpdate?: (comments: UserComment[]) => void
}

export const CommentsTab = ({ comments, isLoading, onPostClick, onCommentsUpdate }: CommentsTabProps) => {
  const { t } = useTranslation()
  const [localComments, setLocalComments] = useState<UserComment[]>(comments)

  // Actualizar comments locales cuando cambian desde el padre
  if (comments !== localComments && comments.length > 0) {
    setLocalComments(comments)
  }

  const handleVote = async (commentId: number, direction: 'up' | 'down') => {
    try {
      await accountsService.voteComment(commentId, direction)
      // Aquí podrías refetch o actualizar localmente
    } catch (error) {
      console.error('Error voting on comment:', error)
    }
  }

  const handleDelete = async (commentId: number) => {
    // La eliminación en backend la realiza el propio CommentCard.
    // Aquí solo actualizamos el estado local para remover el comentario.
    const updatedComments = localComments.filter(comment => comment.id !== commentId)
    setLocalComments(updatedComments)
    onCommentsUpdate?.(updatedComments)
  }

  const handleEdit = async (commentId: number, newContent: string) => {
    const updatedComments = localComments.map(c => c.id === commentId ? { ...c, content: newContent } : c)
    setLocalComments(updatedComments)
    onCommentsUpdate?.(updatedComments)
  }
  if (isLoading) {
    return (
      <div className={styles.loadingContainer}>
        <div className={styles.spinner} />
      </div>
    )
  }

  if (!localComments || localComments.length === 0) {
    return (
      <div className={styles.emptyState}>
        <div className={styles.emptyIcon}>💬</div>
        <div className={styles.emptyMessage}>{t('profile.no_comments')}</div>
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      {localComments.map(comment => (
        <CommentCard
          key={comment.id}
          comment={comment}
          onDelete={handleDelete}
          onEdit={handleEdit}
          onPostClick={onPostClick}
        />
      ))}
    </div>
  )
}
