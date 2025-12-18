import { useState, useEffect } from 'react';
import styles from '../styles/ProfilePage.module.css';
import { CommentCard } from '@/features/comments/components/CommentCard';
import { Comment } from '@/features/comments/types';
import { SavedItem } from '../types';
import { useNavigate } from 'react-router-dom';
import { commentService } from '@/features/comments/services/commentService';

interface CommentsTabProps {
  comments: Comment[];  // ← Directamente Comment, no UserComment
  isLoading: boolean;
  onPostClick: (postId: number) => void;
  onCommentsUpdate?: (comments: Comment[]) => void;
  onCommentSaved?: () => void;
  savedItems?: SavedItem[];
  onSavedUpdate?: (items: SavedItem[]) => void;
  onRefresh?: () => void;
}

export const CommentsTab = ({
  comments,
  isLoading,
  onPostClick,
  onCommentsUpdate,
  onCommentSaved,
  savedItems = [],
  onSavedUpdate,
  onRefresh,
}: CommentsTabProps) => {
  const [localComments, setLocalComments] = useState<Comment[]>(comments);
  const navigate = useNavigate();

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

    // Refrescar para actualizar contadores en el perfil
    onRefresh?.();
  };

  const handleEdit = (commentId: number, newContent: string) => {
    const updatedComments = localComments.map(c =>
      c.id === commentId ? { ...c, content: newContent } : c
    );
    setLocalComments(updatedComments);
    onCommentsUpdate?.(updatedComments);

    // Refrescar si es necesario
    onRefresh?.();
  };

  const handleSave = async (commentId: number) => {
    const scrollPos = window.scrollY;
    const comment = localComments.find(c => c.id === commentId);
    if (!comment) return;

    try {
      if (comment.is_saved) {
        await commentService.unsaveComment(commentId);
      } else {
        await commentService.saveComment(commentId);
      }

      // Actualizar estado local de forma optimista
      const updatedComments = localComments.map(c =>
        c.id === commentId ? { ...c, is_saved: !c.is_saved } : c
      );
      setLocalComments(updatedComments);
      onCommentsUpdate?.(updatedComments);

      // Optimistic update for savedItems
      const updatedComment = updatedComments.find(c => c.id === commentId);
      if (updatedComment) {
        if (updatedComment.is_saved) {
             const exists = savedItems.some(item => item.comment?.id === commentId);
             if (!exists) {
                 const newSavedItem: SavedItem = {
                     id: `saved_comment_${commentId}`,
                     comment: updatedComment,
                     type: 'comment',
                     saved_at: new Date().toISOString()
                 };
                 onSavedUpdate?.([...savedItems, newSavedItem]);
             }
        } else {
             const filteredSaved = savedItems.filter(item => item.comment?.id !== commentId);
             onSavedUpdate?.(filteredSaved);
        }
      }

      // Notificar al padre para que refresque la pestaña de Saved si es necesario
      onCommentSaved?.();

      // Refrescar perfil si es necesario
      onRefresh?.();

      requestAnimationFrame(() => {
        window.scrollTo(0, scrollPos);
      });
    } catch (error) {
      console.error('Error saving comment:', error);
    }
  };

  const handleCommentCreated = (newComment: Comment) => {
    const updatedComments = [newComment, ...localComments];
    setLocalComments(updatedComments);
    onCommentsUpdate?.(updatedComments);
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
        <div className={styles.emptyMessage}>
          Actualmente no dispones de comments
        </div>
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
          onCommentCreated={handleCommentCreated}
        />
      ))}
    </div>
  );
};
