import { Comment } from '../types';
import { CommentCard } from '../components/CommentCard';
import { useNavigate } from 'react-router-dom';
import styles from '../styles/CommentList.module.css';

interface CommentsListProps {
  comments: Comment[];
  loading: boolean;
  error: string | null;
  page: number;
  totalPages: number;
  limit?: number;
  onPageChange: (page: number) => void;
  onLimitChange?: (limit: number) => void;
  onCommentDelete?: (commentId: number) => void;
  onCommentEdit?: (commentId: number, newContent: string) => void;
  onCommentSave?: (commentId: number) => void;
}

/**
 * CommentsGlobalList: Componente para listar comentarios globales (sin formulario)
 * Usado en FeedPage para mostrar todos los comentarios del sistema
 */
export const CommentsGlobalList = ({
  comments,
  loading,
  error,
  page,
  totalPages,
  limit = 10,
  onPageChange,
  onLimitChange,
  onCommentDelete,
  onCommentEdit,
  onCommentSave,
}: CommentsListProps) => {
  const navigate = useNavigate();
  
  const handlePostClick = (postId: number) => {
    navigate(`/posts/${postId}`);
  };

  return (
    <div className={styles.container}>
      {loading && <p className={styles.loading}>Cargando comentarios...</p>}

      {error && <div className={styles.error}>Error: {error}</div>}

      {!loading && !error && comments.length === 0 && (
        <p className={styles.noComments}>No hay comentarios aún. ¡Sé el primero!</p>
      )}

      {!loading && !error && comments.length > 0 && (
        <>
          <div className={styles.commentsList}>
            {comments.map((comment) => (
              <CommentCard
                key={comment.id}
                comment={comment}
                postTitle={comment.post_title}
                postId={comment.post}
                onDelete={onCommentDelete}
                onEdit={onCommentEdit}
                onSave={onCommentSave}
                onPostClick={handlePostClick}
              />
            ))}
          </div>

          {totalPages > 1 && (
            <div className={styles.pagination}>
              <button
                className={styles.paginationBtn}
                disabled={page === 1}
                onClick={() => onPageChange(page - 1)}
              >
                <span>←</span> <span className={styles.paginationText}>Anterior</span>
              </button>
              <span className={styles.paginationInfo}>
                Página {page} de {totalPages}
              </span>
              <button
                className={styles.paginationBtn}
                disabled={page === totalPages}
                onClick={() => onPageChange(page + 1)}
              >
                <span className={styles.paginationText}>Siguiente</span> <span>→</span>
              </button>
              {onLimitChange && (
                <div className={styles.paginationLimit} style={{ marginLeft: '16px', paddingLeft: '16px', borderLeft: '1px solid var(--color-border)' }}>
                  <label htmlFor="limit-select-comments">Comentarios por página:</label>
                  <select
                    id="limit-select-comments"
                    value={limit}
                    onChange={(e) => onLimitChange(parseInt(e.target.value, 10))}
                    className={styles.limitSelect}
                    style={{ marginLeft: '8px', padding: '6px 10px', borderRadius: '4px', border: '1px solid var(--color-border)', backgroundColor: 'var(--color-bg-dark)', color: 'var(--color-text-primary)', cursor: 'pointer' }}
                  >
                    <option value="10">10</option>
                    <option value="20">20</option>
                    <option value="50">50</option>
                  </select>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
};