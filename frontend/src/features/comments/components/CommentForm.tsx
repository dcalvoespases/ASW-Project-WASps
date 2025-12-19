import { useState } from 'react';
import { useAuthStore } from '@/app/store';
import { useTranslation } from 'react-i18next';
import { commentService } from '../services/commentService';
import { Comment } from '../types';
import styles from '../styles/CommentForm.module.css';

interface CommentFormProps {
  postId?: number;
  parentCommentId?: number;
  onCommentCreated?: (comment: Comment) => void;
  onCancel?: () => void;
  isReply?: boolean;
}

export const CommentForm = ({ postId, parentCommentId, onCommentCreated, onCancel, isReply }: CommentFormProps) => {
  const [content, setContent] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { user } = useAuthStore();
  const { t } = useTranslation();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!user) {
      setError(t('comments.authRequired'));
      return;
    }

    if (!content.trim()) {
      setError(t('comments.emptyError'));
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      let newComment: Comment;
      if (parentCommentId) {
        // Crear una respuesta a un comentario
        newComment = await commentService.createReply(parentCommentId, content.trim());
      } else if (postId) {
        // Crear un comentario nuevo en un post
        newComment = await commentService.createComment({
          post: postId,
          content: content.trim(),
        });
      } else {
        throw new Error('postId o parentCommentId requerido');
      }

      if (onCommentCreated) {
        onCommentCreated(newComment);
      }
      setContent('');
    } catch (err) {
      console.error('Error creating comment:', err);
      setError(t('comments.createError'));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!user) {
    return (
      <div className={styles.commentFormContainer}>
        <p className={styles.authRequired}>
          {t('comments.authRequired')}
        </p>
      </div>
    );
  }

  return (
    <form className={styles.commentFormContainer} onSubmit={handleSubmit}>
      <div className={styles.formGroup}>
        <label className={styles.formLabel}>
          {isReply 
            ? t('comments.replyToComment')
            : t('comments.writeComment')}
        </label>
        <textarea
          className={styles.formTextarea}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder={isReply 
            ? t('comments.replyPlaceholder')
            : t('comments.placeholder')}
          rows={isReply ? 3 : 4}
          disabled={isSubmitting}
        />
      </div>

      {error && <div className={styles.errorMessage}>{error}</div>}

      <div className={styles.formActions}>
        {onCancel && (
          <button
            type="button"
            className={styles.cancelBtn}
            onClick={onCancel}
            disabled={isSubmitting}
          >
            {t('common.cancel')}
          </button>
        )}
        <button
          type="submit"
          className={styles.submitBtn}
          disabled={isSubmitting || !content.trim()}
        >
          {isSubmitting
            ? t('comments.saving')
            : (isReply ? t('comments.reply') : t('comments.save'))}
        </button>
      </div>
    </form>
  );
};
