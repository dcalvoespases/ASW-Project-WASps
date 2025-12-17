import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import styles from '../styles/ProfilePage.module.css';
import { CommentCard } from '@/features/comments/components/CommentCard';
import { Comment } from '@/features/comments/types';

interface CommentsTabProps {
  comments: Comment[];
  isLoading: boolean;
  onPostClick: (postId: number) => void;
  onCommentsUpdate?: (comments: Comment[]) => void;
}

export const CommentsTab = ({
  comments,
  isLoading,
  onPostClick,
  onCommentsUpdate,
}: CommentsTabProps) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [localComments, setLocalComments] = useState<Comment[]>(comments);

  // Sincronizar comentarios cuando cambian desde el padre
  useEffect(() => {
    setLocalComments(comments);
  }, [comments]);

  // ========== MANEJADORES ==========
  const handleDelete = (commentId: number) => {
    const updatedComments = localComments.filter(
      comment => comment.id !== commentId
    );
    setLocalComments(updatedComments);
    onCommentsUpdate?.(updatedComments);
  };

  const handleEdit = (commentId: number, newContent: string) => {
    const updatedComments = localComments.map(c =>
      c.id === commentId ? { ...c, content: newContent } : c
    );
    setLocalComments(updatedComments);
    onCommentsUpdate?.(updatedComments);
  };

  const handleSave = (commentId: number) => {
    console.log('Comment saved:', commentId);
  };

  // ========== RENDER ==========
  if (isLoading) {
    return (
      <div className={styles.loadingContainer}>
        <div className={styles.spinner} />
      </div>
    );
  }

  if (!localComments || localComments.length === 0) {
    return (
      <div className={styles.emptyState}>
        <div className={styles.emptyIcon}>💬</div>
        <div className={styles.emptyMessage}>{t('profile.no_comments')}</div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      {localComments.map((comment) => (
        <CommentCard
          key={comment.id}
          comment={comment}
          postTitle={comment.post_title}
          postId={comment.post}
          onDelete={handleDelete}
          onEdit={handleEdit}
          onSave={handleSave}
          onPostClick={(postId) => {
            navigate(`/posts/${postId}`);
            onPostClick(postId);
          }}
        />
      ))}
    </div>
  );
};
