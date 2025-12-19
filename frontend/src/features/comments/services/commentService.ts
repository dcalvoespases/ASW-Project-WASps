import api from '@/shared/services/api';
import { Comment } from '../types/index';
import { buildMediaUrl } from '@/features/accounts/utils/urlHelpers';

/**
 * CommentService: Gestiona todas las operaciones de comentarios con el backend
 * Endpoints esperados:
 * - GET /api/posts/:postId/comments/
 * - POST /api/comments/
 * - POST /api/comments/:id/upvote/
 * - POST /api/comments/:id/downvote/
 */

interface CommentResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: Comment[];
}

interface CreateCommentPayload {
  post: number;
  parent?: number;
  content: string;
}

interface VoteResponse {
  success: boolean;
  message?: string;
}

/**
 * Transforma un comentario asegurando que todos los URLs de imágenes sean completos
 */
const transformComment = (comment: Comment): Comment => {
  const transformed = {
    ...comment,
    user: {
      ...comment.user,
      avatar_url: comment.user?.avatar_url ? buildMediaUrl(comment.user.avatar_url) : undefined
    },
    community_avatar_url: comment.community_avatar_url ? buildMediaUrl(comment.community_avatar_url) : undefined,
  };

  // Aplicar transformación recursivamente a replies si existen
  if (transformed.replies && Array.isArray(transformed.replies)) {
    transformed.replies = transformed.replies.map(transformComment);
  }

  return transformed;
};

/**
 * Transforma un array de comentarios
 */
const transformComments = (comments: Comment[]): Comment[] => {
  return comments.map(transformComment);
};

export const commentService = {
  /**
   * Obtiene todos los comentarios de un post (solo raíz, sin replies)
   * El backend devuelve comentarios anidados dentro de cada uno
   */
  fetchComments: async (postId: number, sort: string = 'newest'): Promise<Comment[]> => {
    try {
      const response = await api.get<CommentResponse>(`/posts/${postId}/comments/`, {
        params: { sort }
      });
      
      let comments: Comment[] = [];
      
      // Si la respuesta tiene structure paginada con results
      if (response.data.results) {
        comments = response.data.results;
      }
      // Si es un array directo
      else if (Array.isArray(response.data)) {
        comments = response.data as Comment[];
      }
      
      // Transformar URLs de imágenes
      return transformComments(comments);
    } catch (error) {
      console.error(`Error fetching comments for post ${postId}:`, error);
      throw error;
    }
  },

  /**
   * Obtiene comentarios globales (paginados) o filtrados
   * params: page, limit, sort, subscribed, community
   */
  fetchAll: async (params: { 
    page?: number; 
    limit?: number; 
    sort?: string; 
    subscribed?: boolean;
    community?: string;
  }): Promise<{ count: number; results: Comment[] }> => {
    try {
      const response = await api.get<CommentResponse>('/comments/', { params });
      const data = response.data as any;
      
      if (data.results) {
        return { 
          count: data.count || 0, 
          results: transformComments(data.results as Comment[])
        };
      }
      // fallback if backend returns array
      if (Array.isArray(data)) {
        return { count: data.length, results: transformComments(data) };
      }
      return { count: 0, results: [] };
    } catch (error) {
      console.error('Error fetching all comments:', error);
      throw error;
    }
  },

  /**
   * Crea un nuevo comentario en un post
   */
  createComment: async (payload: CreateCommentPayload): Promise<Comment> => {
    try {
      const response = await api.post<Comment>(`/posts/${payload.post}/comments/`, {
        content: payload.content,
      });
      return transformComment(response.data);
    } catch (error) {
      console.error('Error creating comment:', error);
      throw error;
    }
  },

  /**
   * Crea una respuesta a un comentario (reply)
   */
  createReply: async (parentCommentId: number, content: string): Promise<Comment> => {
    try {
      const response = await api.post<Comment>('/comments/', 
        { content: content },
        { params: { parent: parentCommentId } }
      );
      return transformComment(response.data);
    } catch (error) {
      console.error('Error creating reply:', error);
      throw error;
    }
  },

  /**
   * Vota positivamente un comentario
   */
  upvoteComment: async (commentId: number): Promise<VoteResponse> => {
    try {
      const response = await api.post<VoteResponse>(`/comments/${commentId}/upvote/`);
      return response.data;
    } catch (error) {
      console.error(`Error upvoting comment ${commentId}:`, error);
      throw error;
    }
  },

  /**
   * Vota negativamente un comentario
   */
  downvoteComment: async (commentId: number): Promise<VoteResponse> => {
    try {
      const response = await api.post<VoteResponse>(`/comments/${commentId}/downvote/`);
      return response.data;
    } catch (error) {
      console.error(`Error downvoting comment ${commentId}:`, error);
      throw error;
    }
  },

  /**
   * Guarda/deguarda un comentario
   */
  saveComment: async (commentId: number): Promise<VoteResponse> => {
    try {
      const response = await api.post<VoteResponse>(`/comments/${commentId}/save/`);
      return response.data;
    } catch (error) {
      console.error(`Error saving comment ${commentId}:`, error);
      throw error;
    }
  },

  /**
   * Elimina un comentario
   */
  deleteComment: async (commentId: number): Promise<void> => {
    try {
      await api.delete(`/comments/${commentId}/`);
    } catch (error) {
      console.error(`Error deleting comment ${commentId}:`, error);
      throw error;
    }
  },

  /**
   * Actualiza un comentario
   */
  updateComment: async (commentId: number, content: string): Promise<Comment> => {
    try {
      const response = await api.put<Comment>(`/comments/${commentId}/`, { content });
      return transformComment(response.data);
    } catch (error) {
      console.error(`Error updating comment ${commentId}:`, error);
      throw error;
    }
  },
};
