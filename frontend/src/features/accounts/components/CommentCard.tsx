import { UserComment } from '../types'
import styles from '../styles/CommentCard.module.css'

interface CommentCardProps {
  comment: UserComment
  onVote?: (commentId: number, direction: 'up' | 'down') => void
  onDelete?: (commentId: number) => void
  onPostClick?: (postId: number) => void
}

export const CommentCard = ({ comment, onVote, onDelete, onPostClick }: CommentCardProps) => {
  const formatDate = (dateString: string): string => {
    try {
      const date = new Date(dateString)
      if (isNaN(date.getTime())) return ''
      const now = new Date()
      const diffMs = now.getTime() - date.getTime()
      const diffSecs = Math.floor(diffMs / 1000)
      const diffMins = Math.floor(diffSecs / 60)
      const diffHours = Math.floor(diffMins / 60)
      const diffDays = Math.floor(diffHours / 24)
      const diffWeeks = Math.floor(diffDays / 7)

      if (diffSecs < 60) return 'hace unos segundos'
      if (diffMins < 60) return `hace ${diffMins} min${diffMins > 1 ? 's' : ''}`
      if (diffHours < 24) return `hace ${diffHours} hora${diffHours > 1 ? 's' : ''}`
      if (diffDays < 7) return `hace ${diffDays} día${diffDays > 1 ? 's' : ''}`
      if (diffWeeks < 4) return `hace ${diffWeeks} semana${diffWeeks > 1 ? 's' : ''}`
      
      return date.toLocaleDateString('es-ES')
    } catch {
      return ''
    }
  }

  const handleVote = async (e: React.MouseEvent, direction: 'up' | 'down') => {
    e.preventDefault()
    e.stopPropagation()
    onVote?.(comment.id, direction)
  }

  const handleDelete = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (confirm('¿Deseas eliminar este comentario?')) {
      onDelete?.(comment.id)
    }
  }

  return (
    <div className={styles.comment}>
      <div className={styles.voteSection}>
        <button
          className={`${styles.voteButton} ${styles.upvote} ${comment.user_vote === 1 ? styles.voted : ''}`}
          onClick={(e) => handleVote(e, 'up')}
          aria-label="Upvote"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="18 15 12 9 6 15"></polyline></svg>
        </button>
        <span className={`${styles.voteCount} ${comment.user_vote === 1 ? styles.up : comment.user_vote === -1 ? styles.down : ''}`}>
          {comment.vote_score || 0}
        </span>
        <button
          className={`${styles.voteButton} ${styles.downvote} ${comment.user_vote === -1 ? styles.voted : ''}`}
          onClick={(e) => handleVote(e, 'down')}
          aria-label="Downvote"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>
        </button>
      </div>

      <div className={styles.commentContent}>
        <div className={styles.commentMeta}>
          <div className={styles.commentAuthorSection}>
            {comment.user.avatar_url && (
              <img src={comment.user.avatar_url} alt={comment.user.username} className={styles.commentUserAvatar} />
            )}
            <span className={styles.commentAuthor}><strong>{comment.user.username}</strong></span>
            <span className={styles.server}>@wasps</span>
          </div>
          <strong>·</strong>
          <span 
            className={styles.commentPostTitle}
            onClick={() => onPostClick?.(comment.post.id)}
          >
            {comment.post.title}
          </span>
          <span style={{ marginLeft: 'auto' }}></span>
          <span className={styles.commentTimestamp}>{formatDate(comment.created_at)}</span>
          {comment.editable && (
            <>
              <strong>·</strong>
              <button 
                className={styles.deleteButton}
                onClick={handleDelete}
                aria-label="Delete"
              >
                🗑️
              </button>
            </>
          )}
        </div>

        <div className={styles.commentBody}>
          <p>{comment.content}</p>
        </div>
      </div>
    </div>
  )
}
