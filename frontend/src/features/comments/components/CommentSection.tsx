import { useState } from 'react';
import { CommentItem } from './CommentItem';
import { MOCK_COMMENTS } from '../constants/mockComments';
import styles from '../styles/CommentSection.module.css';

interface CommentSectionProps {
  postId: number;
}

export const CommentSection = ({ postId }: CommentSectionProps) => {
  const [upvotedComments, setUpvotedComments] = useState<Set<number>>(new Set());
  const [downvotedComments, setDownvotedComments] = useState<Set<number>>(new Set());

  // Filtrar comentarios por postId
  const postComments = MOCK_COMMENTS.filter(comment => comment.post_id === postId);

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

  return (
    <div className={styles.container}>
      <h3 className={styles.title}>
        Comentarios ({postComments.length})
      </h3>
      
      {/* Aquí irá el formulario principal de comentario más tarde */}
      
      <div className={styles.commentsList}>
        {postComments.length > 0 ? (
          postComments.map((comment) => (
            <CommentItem 
              key={comment.id} 
              comment={comment}
              onUpvote={handleUpvote}
              onDownvote={handleDownvote}
              upvotedComments={upvotedComments}
              downvotedComments={downvotedComments}
            />
          ))
        ) : (
          <p className={styles.noComments}>No hay comentarios aún. ¡Sé el primero!</p>
        )}
      </div>
    </div>
  );
};
