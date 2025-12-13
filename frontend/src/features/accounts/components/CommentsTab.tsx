import styles from '../styles/ProfilePage.module.css'
import commentStyles from '../styles/CommentCard.module.css'
import { UserComment } from '../types'

interface CommentsTabProps {
  comments: UserComment[]
  isLoading: boolean
  onPostClick: (postId: number) => void
}

export const CommentsTab = ({ comments, isLoading, onPostClick }: CommentsTabProps) => {
  if (isLoading) {
    return (
      <div className={styles.loadingContainer}>
        <div className={styles.spinner} />
      </div>
    )
  }

  if (!comments || comments.length === 0) {
    return (
      <div className={styles.emptyState}>
        <div className={styles.emptyIcon}>💬</div>
        <div className={styles.emptyMessage}>Actualmente no dispones de comments</div>
      </div>
    )
  }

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

  return (
    <div className={commentStyles.commentsContainer}>
      {comments.map(comment => (
        <div key={comment.id} className={commentStyles.comment}>
          <div className={commentStyles.commentMeta}>
            <div className={commentStyles.commentAuthorSection}>
              {comment.user.avatar_url && (
                <img src={comment.user.avatar_url} alt={comment.user.username} className={commentStyles.commentUserAvatar} />
              )}
              <span className={commentStyles.commentAuthor}><strong>{comment.user.username}</strong></span>
              <span className={commentStyles.server}>@wasps</span>
            </div>
            <strong>·</strong>
            <span 
              className={commentStyles.commentPostTitle}
              onClick={() => onPostClick(comment.post.id)}
            >
              {comment.post.title}
            </span>
            <span style={{ marginLeft: 'auto' }}></span>
            {comment.vote_score !== undefined && comment.vote_score > 0 && (
              <span className={commentStyles.commentUpvotes}>▲ {comment.vote_score}</span>
            )}
            {comment.vote_score !== undefined && comment.vote_score > 0 && <strong>·</strong>}
            <span className={commentStyles.commentTimestamp}>{formatDate(comment.created_at)}</span>
          </div>

          <div className={commentStyles.commentBody}>
            <p>{comment.content}</p>
          </div>
        </div>
      ))}
    </div>
  )
}
