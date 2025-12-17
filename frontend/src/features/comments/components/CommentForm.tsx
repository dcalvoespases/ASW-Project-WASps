import { useState } from 'react';
import { useAuthStore } from '@/app/store';
import { useTranslation } from 'react-i18next';
import { commentService } from '../services/commentService';
import styles from '../styles/CommentForm.module.css';

interface CommentFormProps {
  postId: number;
  onCommentCreated?: () => void;
}

export const CommentForm = ({ postId, onCommentCreated }: CommentFormProps) => {
  const [content, setContent] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { user } = useAuthStore();
  const { t } = useTranslation();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!user) {
      setError(t('comments.auth_required') || 'Debes estar autenticado para comentar');
      return;
    }

    if (!content.trim()) {
      setError(t('comments.emptyError') || 'El comentario no puede estar vacío');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      await commentService.createComment({
        post: postId,
        content: content.trim(),
      });

      setContent('');
      onCommentCreated?.();
    } catch (err) {
      console.error('Error creating comment:', err);
      setError(t('comments.createError') || 'Error al crear el comentario');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!user) {
    return (
      <div className={styles.commentFormContainer}>
        <p className={styles.authRequired}>
          {t('comments.auth_required') || 'Debes estar autenticado para comentar'}
        </p>
      </div>
    );
  }

  return (
    <form className={styles.commentFormContainer} onSubmit={handleSubmit}>
      <div className={styles.formGroup}>
        <label className={styles.formLabel}>
          {t('comments.write_comment') || 'Escribe un comentario'}
        </label>
        <textarea
          className={styles.formTextarea}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder={t('comments.comment_placeholder') || 'Comparte tu opinión...'}
          rows={4}
          disabled={isSubmitting}
        />
      </div>

      {error && <div className={styles.errorMessage}>{error}</div>}

      <div className={styles.formActions}>
        <button
          type="submit"
          className={styles.submitBtn}
          disabled={isSubmitting || !content.trim()}
        >
          {isSubmitting
            ? t('common.posting') || 'Publicando...'
            : t('comments.post_comment') || 'Publicar'}
        </button>
      </div>
    </form>
  );
};
