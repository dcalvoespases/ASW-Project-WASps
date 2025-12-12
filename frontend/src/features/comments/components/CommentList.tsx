// src/features/comments/components/CommentList.tsx
import { useState } from 'react';
import { MOCK_COMMENTS } from '../constants/mockComments';
import { useAuthStore } from '@/app/store';
import { CommentItem } from './CommentItem';
import styles from '../styles/CommentList.module.css';

interface CommentListProps {
  /**
   * Si se proporciona un postId, filtra comentarios solo de ese post.
   * Si no se proporciona, muestra todos los comentarios.
   */
  postId?: number;
}

/**
 * CommentList: Contenedor que renderiza una lista plana de comentarios.
 * - Solo visible si el usuario está autenticado
 * - Muestra los datos mockeados con estilos CSS Modules
 * - Soporta votación, responder, y otras acciones (mock por ahora)
 */
export const CommentList = ({ postId }: CommentListProps) => {
  const { user } = useAuthStore();
  const [upvotedComments, setUpvotedComments] = useState<Set<number>>(new Set());
  const [downvotedComments, setDownvotedComments] = useState<Set<number>>(new Set());

  // Si no hay usuario autenticado, no mostrar nada
  if (!user) {
    return null;
  }

  // Obtener comentarios raíz: si hay postId, filtrar; si no, mostrar todos
  const displayComments = postId
    ? MOCK_COMMENTS.filter((comment) => comment.post_id === postId)
    : MOCK_COMMENTS;

  // Handlers de votación
  const handleUpvote = (commentId: number) => {
    setUpvotedComments((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(commentId)) {
        newSet.delete(commentId);
      } else {
        newSet.add(commentId);
        setDownvotedComments((d) => {
          const dNew = new Set(d);
          dNew.delete(commentId);
          return dNew;
        });
      }
      return newSet;
    });
  };

  const handleDownvote = (commentId: number) => {
    setDownvotedComments((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(commentId)) {
        newSet.delete(commentId);
      } else {
        newSet.add(commentId);
        setUpvotedComments((u) => {
          const uNew = new Set(u);
          uNew.delete(commentId);
          return uNew;
        });
      }
      return newSet;
    });
  };

  // Estado vacío
  if (displayComments.length === 0) {
    return (
      <div className={styles.container}>
        <div className={styles.noComments}>
          <p>No hay comentarios aún. ¡Sé el primero en compartir tu opinión!</p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      {displayComments.map((comment) => (
        <CommentItem
          key={comment.id}
          comment={comment}
          onUpvote={handleUpvote}
          onDownvote={handleDownvote}
          upvotedComments={upvotedComments}
          downvotedComments={downvotedComments}
        />
      ))}
    </div>
  );
};

export default CommentList;
