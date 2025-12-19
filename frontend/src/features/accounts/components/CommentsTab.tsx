import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import styles from '../styles/ProfilePage.module.css';
import { CommentCard } from '@/features/comments/components/CommentCard';
import { Comment } from '@/features/comments/types';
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
    
    setLocalComments(currentComments => {
      const idsToRemove = new Set<number>([commentId]);
      const collectDescendants = (parentId: number) => {
        currentComments.forEach(c => {
          if (c.parent === parentId && !idsToRemove.has(c.id)) {
            idsToRemove.add(c.id);
            collectDescendants(c.id);
          }
        });
      };
      collectDescendants(commentId);

      const updatedComments = currentComments.filter(
        comment => !idsToRemove.has(comment.id)
      );
      
      onCommentsUpdate?.(updatedComments);
      return updatedComments;
    });
    
    // Refrescar para actualizar contadores en el perfil
    onRefresh?.();

    requestAnimationFrame(() => {
      window.scrollTo(0, scrollPos);
    });
  };

  const handleEdit = (commentId: number, newContent: string) => {
    const scrollPos = window.scrollY;
    
    setLocalComments(currentComments => {
      const updatedComments = currentComments.map(c =>
        c.id === commentId ? { ...c, content: newContent } : c
      );
      onCommentsUpdate?.(updatedComments);
      return updatedComments;
    });
    
    // Refrescar si es necesario
    onRefresh?.();

    requestAnimationFrame(() => {
      window.scrollTo(0, scrollPos);
    });
  };

  const handleSave = (commentId: number) => {
    const scrollPos = window.scrollY;
    
    setLocalComments(currentComments => {
      const comment = currentComments.find(c => c.id === commentId);
      if (!comment) return currentComments;

      const newSavedStatus = !comment.is_saved;

      // Actualizar estado local de forma optimista
      const updatedComments = currentComments.map(c =>
        c.id === commentId ? { ...c, is_saved: newSavedStatus } : c
      );
      
      // Notificar al padre para que refresque la pestaña de Saved si es necesario
      // Nota: Esto podría tener condiciones de carrera si onCommentsUpdate depende del estado anterior
      // pero para efectos visuales locales, esto soluciona el problema de UI
      onCommentsUpdate?.(updatedComments);
      onCommentSaved?.(comment, newSavedStatus);
      
      return updatedComments;
    });
    
    // Refrescar perfil si es necesario
    onRefresh?.();

    requestAnimationFrame(() => {
      window.scrollTo(0, scrollPos);
    });
  };

  const handleCommentCreated = (newComment: Comment) => {
    setLocalComments(currentComments => {
      const updatedComments = [newComment, ...currentComments];
      onCommentsUpdate?.(updatedComments);
      return updatedComments;
    });
    
    // Refrescar contadores del perfil
    onRefresh?.();
  };

  const handleVote = (commentId: number, direction: 'up' | 'down') => {
    const scrollPos = window.scrollY;
    
    setLocalComments(currentComments => {
      // Actualizar el contador localmente para que el ordenamiento sea correcto
      const updatedComments = currentComments.map(c => {
        if (c.id === commentId) {
          const isUp = direction === 'up';
          const currentVote = c.user_vote;
          let newUpvotes = c.upvotes_count;
          let newDownvotes = c.downvotes_count;
          let newVote = 0;

          if (isUp) {
            if (currentVote === 1) {
              newUpvotes -= 1;
              newVote = 0;
            } else if (currentVote === -1) {
              newUpvotes += 1;
              newDownvotes -= 1;
              newVote = 1;
            } else {
              newUpvotes += 1;
              newVote = 1;
            }
          } else {
            if (currentVote === -1) {
              newDownvotes -= 1;
              newVote = 0;
            } else if (currentVote === 1) {
              newUpvotes -= 1;
              newDownvotes += 1;
              newVote = -1;
            } else {
              newDownvotes += 1;
              newVote = -1;
            }
          }

          return {
            ...c,
            upvotes_count: newUpvotes,
            downvotes_count: newDownvotes,
            vote_score: newUpvotes - newDownvotes,
            user_vote: newVote
          };
        }
        return c;
      });

      onCommentsUpdate?.(updatedComments);
      return updatedComments;
    });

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
    <div className={styles.commentsList}>
      {localComments.map((comment) => (
        <CommentCard
          key={comment.id}
          comment={{
            ...comment,
            replies: [],
          }}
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
          showReplies={false}
        />
      ))}
    </div>
  );
};
