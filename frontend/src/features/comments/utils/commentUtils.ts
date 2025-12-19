import { Comment } from '../types';

/**
 * Reconstruye la jerarquía de comentarios desde una lista plana
 * Agrupa las replies con sus comentarios padre
 */
export const buildCommentHierarchy = (flatComments: Comment[]): Comment[] => {
  // Crear un mapa de comentarios por ID
  const commentMap = new Map<number, Comment>();
  
  flatComments.forEach(comment => {
    commentMap.set(comment.id, { ...comment, replies: [] });
  });

  const rootComments: Comment[] = [];

  flatComments.forEach(comment => {
    const commentWithReplies = commentMap.get(comment.id)!;
    
    if (comment.parent) {
      // Es una reply, agrégala al comentario padre
      const parentComment = commentMap.get(comment.parent);
      if (parentComment) {
        if (!parentComment.replies) {
          parentComment.replies = [];
        }
        parentComment.replies.push(commentWithReplies);
      }
    } else {
      // Es un comentario raíz
      rootComments.push(commentWithReplies);
    }
  });

  return rootComments;
};
