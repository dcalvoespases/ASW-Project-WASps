import { useState, useEffect, useCallback } from 'react';
import { Comment } from '../types/index';
import { commentService } from '../services/commentService';

export const useComments = (postId: number | undefined, initialSort: string = 'newest') => {
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sort, setSort] = useState(initialSort);

  const refetch = useCallback(async () => {
    if (!postId) {
      setComments([]);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const data = await commentService.fetchComments(postId, sort);
      setComments(data || []);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Error al cargar comentarios';
      setError(errorMessage);
      setComments([]);
    } finally {
      setLoading(false);
    }
  }, [postId, sort]);

  useEffect(() => {
    refetch();
  }, [refetch]);

  const changeSort = (newSort: string) => {
    setSort(newSort);
  };

  const removeComment = useCallback((commentId: number) => {
    const removeRecursive = (list: Comment[]): Comment[] => {
      return list
        .filter(c => c.id !== commentId)
        .map(c => ({
          ...c,
          replies: c.replies ? removeRecursive(c.replies) : []
        }));
    };
    setComments(prevComments => removeRecursive(prevComments));
  }, []);

  const updateComment = useCallback((commentId: number, updates: Partial<Comment>) => {
    const updateRecursive = (list: Comment[]): Comment[] => {
      return list.map(c => {
        if (c.id === commentId) {
          return { ...c, ...updates };
        }
        if (c.replies && c.replies.length > 0) {
          return { ...c, replies: updateRecursive(c.replies) };
        }
        return c;
      });
    };
    setComments(prevComments => updateRecursive(prevComments));
  }, []);

  const addComment = useCallback((newComment: Comment) => {
    setComments(prevComments => [newComment, ...prevComments]);
  }, []);

  return {
    comments,
    setComments,
    loading,
    error,
    sort,
    changeSort,
    refetch,
    removeComment,
    updateComment,
    addComment,
  };
};
