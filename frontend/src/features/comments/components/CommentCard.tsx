import { Comment } from '../types';
import { commentService } from '../services/commentService';
import { useAuthStore } from '@/app/store';
import { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { TimeAgo } from '@/shared/components/TimeAgo';
import { useScrollPreservation } from '@/shared/hooks/useScrollPreservation';
import { CommentForm } from './CommentForm';
import styles from '../styles/CommentCard.module.css';

interface CommentItemProps {
  comment: Comment;
  onDelete?: (commentId: number) => void;
  onEdit?: (commentId: number, newContent: string) => void;
  onSave?: (commentId: number) => void;
  onVote?: (commentId: number, direction: 'up' | 'down') => void;
  postTitle?: string;
  postId?: number;
  onPostClick?: (postId: number) => void;
  showReplies?: boolean;
  onCommentCreated?: (comment: Comment) => void; // ✅ CORRECCIÓN: Prop necesaria
}

export const CommentCard = ({ 
  comment, 
  onDelete,
  onEdit,
  onSave,
  onVote,
  postTitle,
  postId,
  onPostClick,
  showReplies = false,
  onCommentCreated, // ✅ CORRECCIÓN: Recibimos la función
}: CommentItemProps) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState(comment.content);
  const [isSaving, setIsSaving] = useState(false);
  const [avatarLoaded, setAvatarLoaded] = useState(!!comment.user?.avatar_url);
  const [isReplyingTo, setIsReplyingTo] = useState(false);
  
  // Estado local para optimismo y evitar refetch
  const [upvotesCount, setUpvotesCount] = useState(comment.upvotes_count);
  const [downvotesCount, setDownvotesCount] = useState(comment.downvotes_count);
  const [userVote, setUserVote] = useState(comment.user_vote);
  const [isSavedLocal, setIsSavedLocal] = useState(comment.is_saved);
  const [localReplies, setLocalReplies] = useState<Comment[]>(comment.replies || []);
  const prevCommentRef = useRef(comment);

  const { user } = useAuthStore();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { commentRef} = useScrollPreservation(comment.id);
  
  // Sincronizar estado local si las props cambian de verdad
  useEffect(() => {
    const hasIdChanged = prevCommentRef.current.id !== comment.id;
    
    if (hasIdChanged) {
      // Si el ID cambia, reseteamos todo al nuevo comentario
      setUpvotesCount(comment.upvotes_count);
      setDownvotesCount(comment.downvotes_count);
      setUserVote(comment.user_vote);
      setIsSavedLocal(comment.is_saved);
      setEditContent(comment.content);
      setAvatarLoaded(!!comment.user?.avatar_url);
      setLocalReplies(comment.replies || []);
    } else {
      // Si el ID es el mismo, actualizamos cada campo SOLO si ha cambiado en las props
      // Y si es diferente de nuestro estado local (para no machacar cambios optimistas)
      
      if (comment.content !== prevCommentRef.current.content) {
        setEditContent(comment.content);
      }
      
      if (comment.is_saved !== prevCommentRef.current.is_saved) {
        setIsSavedLocal(comment.is_saved);
      }

      // Para los votos, solo actualizamos si el valor de la prop ha cambiado respecto a la prop anterior
      // Esto indica que ha habido un cambio externo real (ej. refresco de página o actualización de otro componente)
      if (comment.user_vote !== prevCommentRef.current.user_vote) {
        setUserVote(comment.user_vote);
      }
      if (comment.upvotes_count !== prevCommentRef.current.upvotes_count) {
        setUpvotesCount(comment.upvotes_count);
      }
      if (comment.downvotes_count !== prevCommentRef.current.downvotes_count) {
        setDownvotesCount(comment.downvotes_count);
      }

      if (comment.replies !== prevCommentRef.current.replies) {
        setLocalReplies(comment.replies || []);
      }
    }
    
    prevCommentRef.current = comment;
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
      onVote?.(comment.id, 'up');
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
      onVote?.(comment.id, 'down');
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
    if (!window.confirm(t('comments.deleteConfirm'))) {
      return;
    }

    try {
      await commentService.deleteComment(comment.id);
      onDelete?.(comment.id);
    } catch (error) {
      console.error('Error deleting:', error);
      alert(t('comments.deleteError'));
    }
  };

  // ========== EDICIÓN ==========
  const handleEditSave = async () => {
    if (!editContent.trim()) {
      alert(t('comments.emptyError'));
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
      alert(t('comments.updateError'));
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

  const handleReplySuccess = (newReply: Comment) => {
    setIsReplyingTo(false);
    // Añadir a respuestas locales para feedback inmediato
    setLocalReplies(prev => [newReply, ...prev]);
    // Propagamos hacia arriba inmediatamente
    if (onCommentCreated) {
      onCommentCreated(newReply);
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
              alt={comment.user?.username || t('comments.unknownUser')}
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
            {comment.user?.username || t('comments.unknownUser')}
          </span>
        </button>
        <span className={styles.wasps}>
          @wasps
        </span>

        {comment.community_name && (
          <>
            <button
              className={styles.commentCommunitySection}
              onClick={handleCommunityClick}
              title={t('comments.viewCommunity', { name: comment.community_name })}
            >
              {comment.community_avatar_url ? (
                <img
                  src={comment.community_avatar_url}
                  alt={comment.community_name}
                  className={styles.commentCommunityAvatar}
                  onError={(e) => {
                    (e.target as HTMLImageElement).style.display = 'none';
                  }}
                />
              ) : (
                <div className={styles.commentCommunityAvatarPlaceholder}>
                  {comment.community_name?.charAt(0).toUpperCase() || 'C'}
                </div>
              )}
              <span className={styles.commentCommunityName}>
                {comment.community_name}
              </span>
            </button>
          </>
        )}


        <span className={styles.commentMetaSeparator}>•</span>

        {comment.post_title || postTitle ? (
          <>
            <button
              className={styles.commentPostTitle}
              onClick={handlePostClick}
              title={t('comments.viewPost', { title: comment.post_title || postTitle })}
            >
              {comment.post_title || postTitle}
            </button>
          </>
        ) : null}

        

        <span className={styles.spacer}></span>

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
          <span className={styles.commentMetaSeparator}>•</span>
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
            placeholder={t('comments.editPlaceholder')}
            rows={4}
          />
          <div className={styles.editButtonsContainer}>
            <button
              className={styles.editSaveBtn}
              onClick={handleEditSave}
              disabled={isSaving}
            >
              {isSaving ? t('comments.saving') : t('comments.save')}
            </button>
            <button
              className={styles.editCancelBtn}
              onClick={handleEditCancel}
              disabled={isSaving}
            >
              {t('comments.cancel')}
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
            title={t('comments.upvote')}
            disabled={!user}
            aria-label={t('comments.upvote')}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="18 15 12 9 6 15"></polyline>
            </svg>
          </button>

          {/* Downvote */}
          <button
            className={`${styles.commentActionBtn} ${styles.downvote} ${
              userVote === -1 ? styles.voted : ''
            }`}
            onClick={handleDownvote}
            title={t('comments.downvote')}
            disabled={!user}
            aria-label={t('comments.downvote')}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="6 9 12 15 18 9"></polyline>
            </svg>
          </button>

          {/* Save */}
          <button
            className={`${styles.commentActionBtn} ${styles.saveButton} ${isSavedLocal ? styles.saved : ''}`}
            onClick={handleSave}
            disabled={!user}
            title={isSavedLocal ? t('comments.unsave') : t('comments.save')}
            aria-label={isSavedLocal ? t('comments.unsave') : t('comments.save')}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={styles.iconWithMargin}>
              <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path>
            </svg>
            <span className={styles.actionText}>
              {isSavedLocal ? t('comments.saved') : t('comments.save')}
            </span>
          </button>

          {/* Edit & Delete (si es owner) */}
          {comment.is_owner && (
            <>
              <button
                className={`${styles.commentActionBtn} ${styles.editButton}`}
                onClick={() => setIsEditing(true)}
                title={t('comments.edit')}
                aria-label={t('comments.edit')}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={styles.iconWithMargin}>
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                </svg>
                <span className={styles.actionText}>{t('comments.edit')}</span>
              </button>

              <button
                className={`${styles.commentActionBtn} ${styles.deleteButton}`}
                onClick={handleDelete}
                title={t('comments.delete')}
                aria-label={t('comments.delete')}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={styles.iconWithMargin}>
                  <polyline points="3 6 5 6 21 6"></polyline>
                  <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                  <line x1="10" y1="11" x2="10" y2="17"></line>
                  <line x1="14" y1="11" x2="14" y2="17"></line>
                </svg>
                <span className={styles.actionText}>{t('comments.delete')}</span>
              </button>
            </>
          )}

          {/* Reply */}
          <button
            className={`${styles.commentActionBtn} ${styles.replyButton}`}
            onClick={() => setIsReplyingTo(!isReplyingTo)}
            title={t('comments.reply')}
            aria-label={t('comments.reply')}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={styles.iconWithMargin}>
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
            </svg>
            <span className={styles.actionText}>{t('comments.reply')}</span>
          </button>
        </div>
      )}

      {/* ========== RESPUESTAS ANIDADAS (Formulario) ========== */}
      {isReplyingTo && (
        <div className={styles.replyFormSection}>
          <CommentForm
            parentCommentId={comment.id}
            onCommentCreated={handleReplySuccess}
            onCancel={() => setIsReplyingTo(false)}
            isReply={true}
          />
        </div>
      )}

      {showReplies && localReplies && localReplies.length > 0 && (
        <div className={styles.repliesSection}>
          {localReplies.map((reply) => (
            <CommentCard 
              key={reply.id} 
              comment={reply}
              onDelete={(id) => {
                setLocalReplies(prev => prev.filter(r => r.id !== id));
                onDelete?.(id);
              }}
              onEdit={onEdit}
              onSave={onSave}
              postTitle={postTitle}
              postId={postId}
              onPostClick={onPostClick}
              showReplies={true}
              onCommentCreated={onCommentCreated} // ✅ CORRECCIÓN: Propagamos recursivamente a los hijos
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default CommentCard;
