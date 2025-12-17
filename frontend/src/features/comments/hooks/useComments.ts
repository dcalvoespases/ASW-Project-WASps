import { useState, useEffect, useCallback } from 'react';
import { Comment } from '../types/index';
import { commentService } from '../services/commentService';

export const useComments = (postId: number | undefined) => {
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refetch = useCallback(async () => {
    if (!postId) {
      setComments([]);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const data = await commentService.fetchComments(postId);
      setComments(data || []);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Error al cargar comentarios';
      setError(errorMessage);
      setComments([]);
    } finally {
      setLoading(false);
    }
  }, [postId]);

  useEffect(() => {
    refetch();
  }, [refetch]);

  const removeComment = useCallback((commentId: number) => {
    setComments(prevComments =>
      prevComments.filter(c => c.id !== commentId)
    );
  }, []);

  const updateComment = useCallback((commentId: number, updates: Partial<Comment>) => {
    setComments(prevComments =>
      prevComments.map(c =>
        c.id === commentId
          ? { ...c, ...updates }
          : c
      )
    );
  }, []);

  const addComment = useCallback((newComment: Comment) => {
    setComments(prevComments => [newComment, ...prevComments]);
  }, []);

  return {
    comments,
    setComments,
    loading,
    error,
    refetch,
    removeComment,
    updateComment,
    addComment,
  };
};
