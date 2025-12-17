import { Comment } from '../types';
import { commentService } from '../services/commentService';
import { useAuthStore } from '@/app/store';
import { useState, useEffect } from 'react';
import styles from '../styles/CommentCard.module.css';

interface CommentItemProps {
  comment: Comment;
  onDelete?: (commentId: number) => void;
  onEdit?: (commentId: number, newContent: string) => void;
  onSave?: (commentId: number) => void;
  postTitle?: string;
  onPostClick?: (postId: number) => void;
}

export const CommentItem = ({ 
  comment, 
  onDelete,
  onEdit,
  onSave,
  postTitle,
  onPostClick,
}: CommentItemProps) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState(comment.content);
  const [isSaving, setIsSaving] = useState(false);
  
  // Estado local para optimismo y evitar refetch
  const [upvotesCount, setUpvotesCount] = useState(comment.upvotes_count);
  const [downvotesCount, setDownvotesCount] = useState(comment.downvotes_count);
  const [userVote, setUserVote] = useState(comment.user_vote); // 1, 0, -1
  const [isSaved, setIsSaved] = useState(comment.is_saved);

  const { user } = useAuthStore();
  
  // Sincronizar estado local si las props cambian (ej. navegación)
  useEffect(() => {
    setUpvotesCount(comment.upvotes_count);
    setDownvotesCount(comment.downvotes_count);
    setUserVote(comment.user_vote);
    setIsSaved(comment.is_saved);
    setEditContent(comment.content);
  }, [comment]);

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

  const handleUpvote = async () => {
    if (!user) return;
    
    // Optimistic update
    const previousVote = userVote;
    const previousUpvotes = upvotesCount;
    const previousDownvotes = downvotesCount;

    let newVote = 0;
    let newUpvotes = upvotesCount;
    let newDownvotes = downvotesCount;

    if (userVote === 1) {
      // Remove upvote
      newVote = 0;
      newUpvotes -= 1;
    } else if (userVote === -1) {
      // Change downvote to upvote
      newVote = 1;
      newUpvotes += 1;
      newDownvotes -= 1;
    } else {
      // Add upvote
      newVote = 1;
      newUpvotes += 1;
    }

    setUserVote(newVote);
    setUpvotesCount(newUpvotes);
    setDownvotesCount(newDownvotes);

    try {
      await commentService.upvoteComment(comment.id);
    } catch (error) {
      console.error('Error upvoting:', error);
      // Revert
      setUserVote(previousVote);
      setUpvotesCount(previousUpvotes);
      setDownvotesCount(previousDownvotes);
    }
  };

  const handleDownvote = async () => {
    if (!user) return;

    // Optimistic update
    const previousVote = userVote;
    const previousUpvotes = upvotesCount;
    const previousDownvotes = downvotesCount;

    let newVote = 0;
    let newUpvotes = upvotesCount;
    let newDownvotes = downvotesCount;

    if (userVote === -1) {
      // Remove downvote
      newVote = 0;
      newDownvotes -= 1;
    } else if (userVote === 1) {
      // Change upvote to downvote
      newVote = -1;
      newUpvotes -= 1;
      newDownvotes += 1;
    } else {
      // Add downvote
      newVote = -1;
      newDownvotes += 1;
    }

    setUserVote(newVote);
    setUpvotesCount(newUpvotes);
    setDownvotesCount(newDownvotes);

    try {
      await commentService.downvoteComment(comment.id);
    } catch (error) {
      console.error('Error downvoting:', error);
      // Revert
      setUserVote(previousVote);
      setUpvotesCount(previousUpvotes);
      setDownvotesCount(previousDownvotes);
    }
  };

  const handleSave = async () => {
    if (!user) return;

    // Optimistic update
    const previousSaved = isSaved;
    setIsSaved(!isSaved);

    try {
      await commentService.saveComment(comment.id);
      try {
        window.dispatchEvent(new CustomEvent('commentSaved', { detail: { commentId: comment.id } }));
      } catch { /* Ignore event dispatch errors */ }
      onSave?.(comment.id);
    } catch (error) {
      console.error('Error saving:', error);
      setIsSaved(previousSaved);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('¿Estás seguro de que quieres eliminar este comentario?')) {
      return;
    }
    try {
      await commentService.deleteComment(comment.id);
      try {
        window.dispatchEvent(new CustomEvent('commentDeleted', { detail: { commentId: comment.id } }));
      } catch { /* Ignore event dispatch errors */ }
      onDelete?.(comment.id);
    } catch (error) {
      console.error('Error deleting:', error);
      alert('Error al eliminar el comentario');
    }
  };

  const handleEditSave = async () => {
    if (!editContent.trim()) {
      alert('El comentario no puede estar vacío');
      return;
    }

    if (editContent === comment.content) {
      setIsEditing(false);
      return;
    }

    setIsSaving(true);
    try {
      await commentService.updateComment(comment.id, editContent);
      try {
        window.dispatchEvent(new CustomEvent('commentEdited', { detail: { commentId: comment.id, content: editContent } }));
      } catch { /* Ignore event dispatch errors */ }
      onEdit?.(comment.id, editContent);
      setIsEditing(false);
    } catch (error) {
      console.error('Error updating:', error);
      alert('Error al actualizar el comentario');
    } finally {
      setIsSaving(false);
    }
  };

  const handleEditCancel = () => {
    setEditContent(comment.content);
    setIsEditing(false);
  };

  return (
    <div className={`${styles.comment} ${styles.depthLevel0}`}>
      {/* Encabezado del comentario */}
      <div className={styles.commentHeaderTop}>
        <a href="#" className={styles.commentAuthorSection}>
          {comment.user?.avatar_url && (
            <img
              src={comment.user.avatar_url}
              alt={comment.user?.username || 'Usuario'}
              className={styles.commentUserAvatar}
            />
          )}
          <span className={styles.commentAuthor}>{comment.user?.username || 'Usuario desconocido'}</span>
        </a>
        <span className={styles.commentMeta}>
          @wasps
        </span>
        {postTitle && (
          <>
            <span>·</span>
            <span 
              className={styles.commentPostTitle} 
              onClick={() => onPostClick?.(comment.post)}
              style={{ cursor: onPostClick ? 'pointer' : 'default', fontWeight: 600 }}
            >
              {postTitle}
            </span>
          </>
        )}
        <span style={{ marginLeft: 'auto' }}></span>
        {upvotesCount > 0 && (
          <span className={styles.commentUpvotes} title={`${upvotesCount} upvotes`}>
            ▲ {upvotesCount}
          </span>
        )}
        {downvotesCount > 0 && (
          <span className={styles.commentDownvotes} title={`${downvotesCount} downvotes`}>
            ▼ {downvotesCount}
          </span>
        )}
        <span>·</span>
        <span className={styles.commentTimestamp} title={comment.created_at}>
          {formatDate(comment.created_at)}
        </span>
      </div>

      {/* Cuerpo del comentario */}
      {!isEditing ? (
        <div className={styles.commentBody}>
          <p>{comment.content}</p>
        </div>
      ) : (
        <div className={styles.commentEditContainer}>
          <textarea
            className={styles.commentEditTextarea}
            value={editContent}
            onChange={(e) => setEditContent(e.target.value)}
            placeholder="Edita tu comentario..."
            rows={4}
          />
          <div className={styles.editButtonsContainer}>
            <button
              className={styles.editSaveBtn}
              onClick={handleEditSave}
              disabled={isSaving}
            >
              {isSaving ? 'Guardando...' : 'Guardar'}
            </button>
            <button
              className={styles.editCancelBtn}
              onClick={handleEditCancel}
              disabled={isSaving}
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      {/* Acciones del comentario - Layout horizontal */}
      {!isEditing && (
        <div className={styles.commentFooter}>
          {/* Botones de votación */}
          <button
            className={`${styles.commentActionBtn} ${styles.upvote} ${
              userVote === 1 ? styles.voted : ''
            }`}
            onClick={handleUpvote}
            title="Upvote"
            disabled={!user}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="18 15 12 9 6 15"></polyline></svg>
          </button>

          <button
            className={`${styles.commentActionBtn} ${styles.downvote} ${
              userVote === -1 ? styles.voted : ''
            }`}
            onClick={handleDownvote}
            title="Downvote"
            disabled={!user}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>
          </button>

          {/* Save Button */}
          <button
            className={`${styles.commentActionBtn} ${styles.saveButton} ${isSaved ? styles.saved : ''}`}
            onClick={handleSave}
            title={isSaved ? 'Desguardar' : 'Guardar'}
            disabled={!user}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path></svg>
          </button>

          {/* Edit & Delete Buttons */}
          {comment.is_owner && (
            <>
              <button
                className={styles.commentActionBtn}
                onClick={() => setIsEditing(true)}
                title="Editar"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
              </button>
              <button
                className={styles.commentActionBtn}
                onClick={handleDelete}
                title="Eliminar"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>
              </button>
            </>
          )}
        </div>
      )}

      {/* Respuestas anidadas */}
      {comment.replies && comment.replies.length > 0 && (
        <div className={styles.repliesSection}>
          {comment.replies.map((reply) => (
            <CommentItem 
              key={reply.id} 
              comment={reply}
              onDelete={onDelete}
              onEdit={onEdit}
            />
          ))}
        </div>
      )}
    </div>
  );
};

// Provide alternate export name expected by other modules
export const CommentCard = CommentItem;
export default CommentCard;
