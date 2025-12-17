import { Comment } from '../types';
import { commentService } from '../services/commentService';
import { useAuthStore } from '@/app/store';
import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { TimeAgo } from '@/shared/components/TimeAgo';
import { useScrollPreservation } from '@/shared/hooks/useScrollPreservation';
import styles from '../styles/CommentCard.module.css';

interface CommentItemProps {
  comment: Comment;
  onCommentRemove?: (commentId: number) => void;
  onCommentUpdate?: (commentId: number, updated: Partial<Comment>) => void;
  onDelete?: (commentId: number) => void;
  onEdit?: (commentId: number, newContent: string) => void;
  onSave?: (commentId: number) => void;
  postTitle?: string;
  postId?: number;
  onPostClick?: (postId: number) => void;
}

export const CommentItem = ({ 
  comment, 
  onDelete,
  onEdit,
  onSave,
  postTitle,
  postId,
  onPostClick,
}: CommentItemProps) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState(comment.content);
  const [isSaving, setIsSaving] = useState(false);
  const [avatarLoaded, setAvatarLoaded] = useState(!!comment.user?.avatar_url);
  
  // Estado local para optimismo y evitar refetch
  const [upvotesCount, setUpvotesCount] = useState(comment.upvotes_count);
  const [downvotesCount, setDownvotesCount] = useState(comment.downvotes_count);
  const [userVote, setUserVote] = useState(comment.user_vote);
  const [isSavedLocal, setIsSavedLocal] = useState(comment.is_saved);

  const { user } = useAuthStore();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { commentRef} = useScrollPreservation(comment.id);
  
  // Sincronizar estado local si las props cambian
  useEffect(() => {
    setUpvotesCount(comment.upvotes_count);
    setDownvotesCount(comment.downvotes_count);
    setUserVote(comment.user_vote);
    setIsSavedLocal(comment.is_saved);
    setEditContent(comment.content);
    setAvatarLoaded(!!comment.user?.avatar_url);
  }, [comment, postTitle]);

  // ========== VOTACIÓN ==========
  const handleUpvote = async () => {
    if (!user) return;
    
    const previousVote = userVote;
    const previousUpvotes = upvotesCount;
    const previousDownvotes = downvotesCount;

    let newVote = 0;
    let newUpvotes = upvotesCount;
    let newDownvotes = downvotesCount;

    if (userVote === 1) {
      newVote = 0;
      newUpvotes -= 1;
    } else if (userVote === -1) {
      newVote = 1;
      newUpvotes += 1;
      newDownvotes -= 1;
    } else {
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
      setUserVote(previousVote);
      setUpvotesCount(previousUpvotes);
      setDownvotesCount(previousDownvotes);
    }
  };

  const handleDownvote = async () => {
    if (!user) return;

    const previousVote = userVote;
    const previousUpvotes = upvotesCount;
    const previousDownvotes = downvotesCount;

    let newVote = 0;
    let newUpvotes = upvotesCount;
    let newDownvotes = downvotesCount;

    if (userVote === -1) {
      newVote = 0;
      newDownvotes -= 1;
    } else if (userVote === 1) {
      newVote = -1;
      newUpvotes -= 1;
      newDownvotes += 1;
    } else {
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
      setUserVote(previousVote);
      setUpvotesCount(previousUpvotes);
      setDownvotesCount(previousDownvotes);
    }
  };

  // ========== GUARDADO ==========
  const handleSave = async () => {
    if (!user) return;

    const previousSaved = isSavedLocal;
    setIsSavedLocal(!isSavedLocal);

    try {
      await commentService.saveComment(comment.id);
      onSave?.(comment.id);
    } catch (error) {
      console.error('Error saving:', error);
      setIsSavedLocal(previousSaved);
    }
  };

  // ========== ELIMINACIÓN ==========
  const handleDelete = async () => {
    if (!window.confirm(t('comments.deleteConfirm') || '¿Estás seguro de que quieres eliminar este comentario?')) {
      return;
    }

    try {
      await commentService.deleteComment(comment.id);
      onDelete?.(comment.id);
    } catch (error) {
      console.error('Error deleting:', error);
      alert(t('comments.deleteError') || 'Error al eliminar el comentario');
    }
  };

  // ========== EDICIÓN ==========
  const handleEditSave = async () => {
    if (!editContent.trim()) {
      alert(t('comments.emptyError') || 'El comentario no puede estar vacío');
      return;
    }

    if (editContent === comment.content) {
      setIsEditing(false);
      return;
    }

    setIsSaving(true);
    try {
      await commentService.updateComment(comment.id, editContent);
      onEdit?.(comment.id, editContent);
      setIsEditing(false);
    } catch (error) {
      console.error('Error updating:', error);
      alert(t('comments.updateError') || 'Error al actualizar el comentario');
    } finally {
      setIsSaving(false);
    }
  };

  const handleEditCancel = () => {
    setEditContent(comment.content);
    setIsEditing(false);
  };

  // ========== NAVEGACIÓN ==========
  const handleUserClick = (e: React.MouseEvent) => {
  e.preventDefault();
  if (!comment.user?.username) {
    return;
  }
  navigate(`/users/${comment.user.username}`);
};

  const handleCommunityClick = () => {
    if (comment.community_slug) {
      navigate(`/communities/${comment.community_slug}`);
    }
  };

  const handlePostClick = () => {
  if (postId) {
    onPostClick?.(postId);
  }
};

  return (
    <div 
      ref={commentRef}
      className={`${styles.comment} ${styles.depthLevel0}`}
      data-comment-id={comment.id}
    >
      {/* ========== ENCABEZADO PRINCIPAL ========== */}
      <div className={styles.commentHeaderTop}>
        {/* Usuario que comentó */}
        <button 
          className={styles.commentAuthorSection}
          onClick={handleUserClick}
          disabled={!comment.user?.username}
        >
          {comment.user?.avatar_url && avatarLoaded ? (
            <img
              src={comment.user.avatar_url}
              alt={comment.user?.username || 'Usuario'}
              className={styles.commentUserAvatar}
              onLoad={() => setAvatarLoaded(true)}
              onError={() => setAvatarLoaded(false)}
            />
          ) : (
            <div className={styles.commentAvatarPlaceholder}>
              {comment.user?.username?.charAt(0).toUpperCase() || '?'}
            </div>
          )}
          <span className={styles.commentAuthor}>
            {comment.user?.username || 'Usuario desconocido'}
          </span>
        </button>
        <span className={styles.wasps}>
          @wasps
        </span>

        {/* Separador */}
        <span className={styles.commentMetaSeparator}>•</span>

        {comment.post_title || postTitle ? (
          <>
            <button
              className={styles.commentPostTitle}
              onClick={handlePostClick}
              title={`Ver post: ${comment.post_title || postTitle}`}
            >
              {comment.post_title || postTitle}
            </button>
            <span className={styles.commentMetaSeparator}>•</span>
          </>
        ) : null}

        {comment.community_name && (
          <>
            <button
              className={styles.commentCommunitySection}
              onClick={handleCommunityClick}
              title={`Ver comunidad ${comment.community_name}`}
            >
              {comment.community_avatar_url && (
                <img
                  src={comment.community_avatar_url}
                  alt={comment.community_name}
                  className={styles.commentCommunityAvatar}
                  onError={(e) => {
                    (e.target as HTMLImageElement).style.display = 'none';
                  }}
                />
              )}
              <span className={styles.commentCommunityName}>
                r/{comment.community_name}
              </span>
            </button>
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
        {(downvotesCount > 0 || upvotesCount > 0) && (
          <span className={styles.commentMetaSeparator}>·</span>
        )}

        <span className={styles.commentTimestamp} title={new Date(comment.created_at).toLocaleString()}>
          <TimeAgo date={comment.created_at} />
        </span>
      </div>

      {/* ========== CUERPO DEL COMENTARIO ========== */}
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
            placeholder={t('comments.editPlaceholder') || 'Edita tu comentario...'}
            rows={4}
          />
          <div className={styles.editButtonsContainer}>
            <button
              className={styles.editSaveBtn}
              onClick={handleEditSave}
              disabled={isSaving}
            >
              {isSaving ? t('common.saving') || 'Guardando...' : t('common.save') || 'Guardar'}
            </button>
            <button
              className={styles.editCancelBtn}
              onClick={handleEditCancel}
              disabled={isSaving}
            >
              {t('common.cancel') || 'Cancelar'}
            </button>
          </div>
        </div>
      )}

      {!isEditing && <div className={styles.commentDivider} />}

      {/* ========== BARRA DE ACCIONES ========== */}
      {!isEditing && (
        <div className={styles.commentFooter}>
          {/* Upvote */}
          <button
            className={`${styles.commentActionBtn} ${styles.upvote} ${
              userVote === 1 ? styles.voted : ''
            }`}
            onClick={handleUpvote}
            title={t('comments.upvote') || 'Upvote'}
            disabled={!user}
            aria-label="Upvote"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="18 15 12 9 6 15"></polyline>
            </svg>
          </button>

          {/* Downvote */}
          <button
            className={`${styles.commentActionBtn} ${styles.downvote} ${
              userVote === -1 ? styles.voted : ''
            }`}
            onClick={handleDownvote}
            title={t('comments.downvote') || 'Downvote'}
            disabled={!user}
            aria-label="Downvote"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="6 9 12 15 18 9"></polyline>
            </svg>
          </button>

          {/* Save */}
          <button
            className={`${styles.commentActionBtn} ${styles.saveButton} ${isSavedLocal ? styles.saved : ''}`}
            onClick={handleSave}
            disabled={!user}
            title={isSavedLocal ? t('comments.unsave') || 'Desguardar' : t('comments.save') || 'Guardar'}
            aria-label="Save comment"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '4px' }}>
              <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path>
            </svg>
            <span className={styles.actionText}>
              {isSavedLocal ? t('comments.saved') || 'Guardado' : t('comments.save') || 'Guardar'}
            </span>
          </button>

          {/* Edit & Delete (si es owner) */}
          {comment.is_owner && (
            <>
              <button
                className={`${styles.commentActionBtn} ${styles.editButton}`}
                onClick={() => setIsEditing(true)}
                title={t('comments.edit') || 'Editar'}
                aria-label="Edit comment"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '4px' }}>
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                </svg>
                <span className={styles.actionText}>{t('comments.edit') || 'Editar'}</span>
              </button>

              <button
                className={`${styles.commentActionBtn} ${styles.deleteButton}`}
                onClick={handleDelete}
                title={t('comments.delete') || 'Eliminar'}
                aria-label="Delete comment"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '4px' }}>
                  <polyline points="3 6 5 6 21 6"></polyline>
                  <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                  <line x1="10" y1="11" x2="10" y2="17"></line>
                  <line x1="14" y1="11" x2="14" y2="17"></line>
                </svg>
                <span className={styles.actionText}>{t('comments.delete') || 'Eliminar'}</span>
              </button>
            </>
          )}
        </div>
      )}

      {/* ========== RESPUESTAS ANIDADAS ========== */}
      {comment.replies && comment.replies.length > 0 && (
        <div className={styles.repliesSection}>
          {comment.replies.map((reply) => (
            <CommentItem 
              key={reply.id} 
              comment={reply}
              onDelete={onDelete}
              onEdit={onEdit}
              onSave={onSave}
              postTitle={postTitle}
              postId={postId}
              onPostClick={onPostClick}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export const CommentCard = CommentItem;
export default CommentCard;
