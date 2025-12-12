// src/features/comments/components/CommentItem.tsx
import { Comment } from '../types';
import styles from '../styles/CommentItem.module.css';

interface CommentItemProps {
  comment: Comment;
  onUpvote?: (commentId: number) => void;
  onDownvote?: (commentId: number) => void;
  upvotedComments?: Set<number>;
  downvotedComments?: Set<number>;
}

export const CommentItem = ({ 
  comment, 
  onUpvote, 
  onDownvote,
  upvotedComments = new Set(),
  downvotedComments = new Set()
}: CommentItemProps) => {
  
  // Helpers para formatear fecha (puedes moverlo a utils luego)
  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'hace unos segundos';
    if (diffMins < 60) return `hace ${diffMins}m`;
    if (diffHours < 24) return `hace ${diffHours}h`;
    if (diffDays < 7) return `hace ${diffDays}d`;
    return date.toLocaleDateString('es-ES');
  };

  return (
    <div className={`${styles.comment} ${styles.depthLevel0}`}>
      {/* Encabezado del comentario */}
      <div className={styles.commentHeaderTop}>
        <a href="#" className={styles.commentAuthorSection}>
          {comment.author.avatar && (
            <img
              src={comment.author.avatar}
              alt={comment.author.username}
              className={styles.commentUserAvatar}
            />
          )}
          <span className={styles.commentAuthor}>{comment.author.username}</span>
        </a>
        <span className={styles.commentMeta}>
          @wasps
        </span>
        <span style={{ marginLeft: 'auto' }}></span>
        {comment.upvotes > 0 && (
          <span className={styles.commentUpvotes} title={`Upvotes: ${comment.upvotes}`}>
            ▲ {comment.upvotes}
          </span>
        )}
        {comment.downvotes > 0 && (
          <span className={styles.commentDownvotes} title={`Downvotes: ${comment.downvotes}`}>
            ▼ {comment.downvotes}
          </span>
        )}
        <span>·</span>
        <span className={styles.commentTimestamp} title={comment.created_at}>
          {formatDate(comment.created_at)}
        </span>
      </div>

      {/* Cuerpo del comentario */}
      <div className={styles.commentBody}>
        <p>{comment.content}</p>
      </div>

      {/* Acciones del comentario - Layout horizontal */}
      <div className={styles.commentFooter}>
        {/* Sección izquierda: botones de votación */}
        <div className={styles.commentActions}>
          {/* Upvote */}
          <button
            className={`${styles.voteBtn} ${styles.upvote} ${
              upvotedComments.has(comment.id) ? styles.voted : ''
            }`}
            onClick={() => onUpvote?.(comment.id)}
            title="Upvote"
          >
            🐝
          </button>

          {/* Downvote */}
          <button
            className={`${styles.voteBtn} ${styles.downvote} ${
              downvotedComments.has(comment.id) ? styles.voted : ''
            }`}
            onClick={() => onDownvote?.(comment.id)}
            title="Downvote"
          >
            🐝
          </button>

          {/* Save */}
          <button className={styles.btnSave} title="Guardar">
            🔖
          </button>

          {/* Share */}
          <button className={styles.btnAction} title="Compartir">
            🔗
          </button>
        </div>

        {/* Sección derecha: botones de edición */}
        <div className={styles.rightSection}>
          <button className={styles.btnEdit} title="Editar">
            ✏️
          </button>
          <button className={styles.btnDelete} title="Eliminar">
            🗑️
          </button>
        </div>
      </div>

      {/* Respuestas anidadas */}
      {comment.replies && comment.replies.length > 0 && (
        <div className={styles.repliesSection}>
          {comment.replies.map((reply) => (
            <CommentItem 
              key={reply.id} 
              comment={reply}
              onUpvote={onUpvote}
              onDownvote={onDownvote}
              upvotedComments={upvotedComments}
              downvotedComments={downvotedComments}
            />
          ))}
        </div>
      )}
    </div>
  );
};
