import styles from '../styles/ProfilePage.module.css'
import postStyles from '../styles/PostCard.module.css'
import { UserPost } from '../types'

interface PostsTabProps {
  posts: UserPost[]
  isLoading: boolean
  onPostClick: (postId: number) => void
}

export const PostsTab = ({ posts, isLoading, onPostClick }: PostsTabProps) => {
  if (isLoading) {
    return (
      <div className={styles.loadingContainer}>
        <div className={styles.spinner} />
      </div>
    )
  }

  if (!posts || posts.length === 0) {
    return (
      <div className={styles.emptyState}>
        <div className={styles.emptyIcon}>📝</div>
        <div className={styles.emptyMessage}>Actualmente no dispones de posts</div>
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
    <div className={postStyles.postsContainer}>
      {posts.map(post => (
        <div key={post.id} className={postStyles.postCard} onClick={() => onPostClick(post.id)}>
          <div className={postStyles.postContent}>
            <div className={postStyles.postThumbnail}>
              {post.image ? (
                <img src={post.image} alt={post.title} />
              ) : (
                <div className={postStyles.postThumbnailPlaceholder}>
                  <svg xmlns="http://www.w3.org/2000/svg" width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
                    <line x1="8" y1="11" x2="16" y2="11" />
                    <line x1="8" y1="15" x2="13" y2="15" />
                  </svg>
                </div>
              )}
            </div>

            <div className={postStyles.postMain}>
              <div className={postStyles.postHeader}>
                <h3 className={postStyles.postTitle}>{post.title}</h3>
                <div className={postStyles.postStatsTopright}>
                  {post.vote_score !== undefined && post.vote_score > 0 && (
                    <span className={postStyles.postUpvotes}>▲ {post.vote_score}</span>
                  )}
                </div>
              </div>

              {post.url && (
                <a href={post.url} className={postStyles.postLink} target="_blank" rel="noopener noreferrer">
                  🔗 {post.url}
                </a>
              )}

              <div className={postStyles.postMeta}>
                <div className={postStyles.postAuthorSection}>
                  {post.user.avatar_url && (
                    <img src={post.user.avatar_url} alt={post.user.username} className={postStyles.postUserAvatar} />
                  )}
                  <span className={postStyles.postAuthor}><strong>{post.user.username}</strong></span>
                  <span className={postStyles.server}>@wasps</span>
                </div>
                <strong>·</strong>
                <span className={postStyles.postTimestamp}>{formatDate(post.created_at)}</span>
              </div>

              {(post.body || post.content) && (
                <div className={postStyles.postBody}>
                  <p>{post.body || post.content}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
