import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import styles from '../styles/ProfilePage.module.css';
import { CommentCard } from '@/features/comments/components/CommentCard';
import { Comment } from '@/features/comments/types';
import { useNavigate } from 'react-router-dom';
import { commentService } from '@/features/comments/services/commentService';

interface CommentsTabProps {
  comments: Comment[];
  isLoading: boolean;
  onPostClick: (postId: number) => void;
  onCommentsUpdate?: (comments: Comment[]) => void;
  onCommentSaved?: (comment: Comment, isSaved: boolean) => void;
  onRefresh?: () => void;
}

export const CommentsTab = ({
  comments,
  isLoading,
  onPostClick,
  onCommentsUpdate,
  onCommentSaved,
  onRefresh,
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
    const scrollPos = window.scrollY;
    const updatedComments = localComments.filter(
      comment => comment.id !== commentId
    );
    setLocalComments(updatedComments);
    onCommentsUpdate?.(updatedComments);
    
    // Refrescar para actualizar contadores en el perfil
    onRefresh?.();

    requestAnimationFrame(() => {
      window.scrollTo(0, scrollPos);
    });
  };

  const handleEdit = (commentId: number, newContent: string) => {
    const scrollPos = window.scrollY;
    const updatedComments = localComments.map(c =>
      c.id === commentId ? { ...c, content: newContent } : c
    );
    setLocalComments(updatedComments);
    onCommentsUpdate?.(updatedComments);
    
    // Refrescar si es necesario
    onRefresh?.();

    requestAnimationFrame(() => {
      window.scrollTo(0, scrollPos);
    });
  };

  const handleSave = (commentId: number) => {
    const scrollPos = window.scrollY;
    const comment = localComments.find(c => c.id === commentId);
    if (!comment) return;

    const newSavedStatus = !comment.is_saved;

    // Actualizar estado local de forma optimista
    const updatedComments = localComments.map(c =>
      c.id === commentId ? { ...c, is_saved: newSavedStatus } : c
    );
    setLocalComments(updatedComments);
    onCommentsUpdate?.(updatedComments);
    
    // Notificar al padre para que refresque la pestaña de Saved si es necesario
    onCommentSaved?.(comment, newSavedStatus);
    
    // Refrescar perfil si es necesario
    onRefresh?.();

    requestAnimationFrame(() => {
      window.scrollTo(0, scrollPos);
    });
  };

  const handleCommentCreated = (newComment: Comment) => {
    const updatedComments = [newComment, ...localComments];
    setLocalComments(updatedComments);
    onCommentsUpdate?.(updatedComments);
    
    // Refrescar contadores del perfil
    onRefresh?.();
  };

  const handleVote = () => {
    const scrollPos = window.scrollY;
    // Solo refrescamos para actualizar contadores globales
    onRefresh?.();
    requestAnimationFrame(() => {
      window.scrollTo(0, scrollPos);
    });
  };

  // ========== RENDER ==========
  if (isLoading && (!localComments || localComments.length === 0)) {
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
          onVote={handleVote}
          onPostClick={(postId) => {
            navigate(`/posts/${postId}`);
            onPostClick(postId);
          }}
          onCommentCreated={handleCommentCreated}
          showReplies={true}
        />
      ))}
    </div>
  );
};
