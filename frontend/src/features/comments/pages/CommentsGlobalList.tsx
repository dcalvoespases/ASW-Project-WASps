import { Comment } from '../types';
import { CommentCard } from '../components/CommentCard';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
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
  onCommentVote?: (commentId: number, direction: 'up' | 'down') => void;
  onCommentCreated?: (comment: Comment) => void; // ✅ Asegurar que está aquí
}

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
  onCommentVote,
  onCommentCreated,
}: CommentsListProps) => {
  const navigate = useNavigate();
  const { t } = useTranslation();

  const handlePostClick = (postId: number) => {
    navigate(`/posts/${postId}`);
  };

  return (
    <div className={styles.container}>
      {loading && <p className={styles.loading}>{t('comments.loading')}</p>}

      {error && <div className={styles.error}>{t('common.error')}: {error}</div>}

      {!loading && !error && comments.length === 0 && (
        <div className={styles.noCommentsContainer}>
          <p className={styles.noComments}>{t('comments.noComments')}</p>
        </div>
      )}

      {!loading && !error && (
        <>
          {comments.length > 0 && (
            <div className={styles.commentsList}>
              {comments.map((comment) => (
                <CommentCard
                  key={comment.id}
                  comment={{
                    ...comment,
                    replies: [],
                  }}
                  postTitle={comment.post_title}
                  postId={comment.post}
                  onDelete={onCommentDelete}
                  onEdit={onCommentEdit}
                  onSave={onCommentSave}
                  onVote={onCommentVote}
                  onPostClick={handlePostClick}
                  onCommentCreated={onCommentCreated}
                  showReplies={false}
                />
              ))}
            </div>
          )}

          <div className={styles.pagination}>
            {totalPages > 1 && (
              <>
                <button
                  className={styles.paginationBtn}
                  disabled={page === 1}
                  onClick={() => onPageChange(page - 1)}
                  type="button"
                >
                  <span>←</span> <span className={styles.paginationText}>{t('common.previous')}</span>
                </button>
                <span className={styles.paginationInfo}>
                  {t('common.page')} {page} {t('common.of')} {totalPages}
                </span>
                <button
                  className={styles.paginationBtn}
                  disabled={page === totalPages}
                  onClick={() => onPageChange(page + 1)}
                  type="button"
                >
                  <span className={styles.paginationText}>{t('common.next')}</span> <span>→</span>
                </button>
              </>
            )}
            {onLimitChange && (
              <div className={`${styles.paginationLimit} ${totalPages > 1 ? styles.withSeparator : ''}`}>
                <label htmlFor="limit-select-comments">{t('comments.perPage')}:</label>
                <select
                  id="limit-select-comments"
                  value={limit}
                  onChange={(e) => onLimitChange(parseInt(e.target.value, 10))}
                  className={styles.limitSelect}
                >
                  <option value="10">10</option>
                  <option value="20">20</option>
                  <option value="50">50</option>
                </select>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};
