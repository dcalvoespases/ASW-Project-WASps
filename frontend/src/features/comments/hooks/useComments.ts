import { useState, useEffect, useCallback } from 'react';
import { Comment } from '../types/index';
import { commentService } from '../services/commentService';

/**
 * Hook para cargar comentarios de un post específico
 */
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

  return { comments, loading, error, refetch };
};
