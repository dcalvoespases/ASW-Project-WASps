import { useEffect, useState, useCallback } from 'react'
import { commentService } from '@/features/comments/services/commentService'
import { Comment } from '../types'

type SortOption = 'newest' | 'oldest' | 'best' | 'most_comments'
type FilterOption = 'global' | 'subscribed' | 'community'

interface UseCommentsManagerOptions {
  initialPage?: number
  initialLimit?: number
  initialSort?: SortOption
  initialFilter?: FilterOption
  communitySlug?: string
  search?: string
  enabled?: boolean
}

export const useCommentsManager = ({
  initialPage = 1,
  initialLimit = 10,
  initialSort = 'newest',
  initialFilter = 'global',
  communitySlug,
  search,
  enabled = true,
}: UseCommentsManagerOptions = {}) => {
  const [comments, setComments] = useState<Comment[]>([])
  const [loading, setLoading] = useState(false)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [page, setPage] = useState(initialPage)
  const [limit, setLimit] = useState(initialLimit)
  const [totalPages, setTotalPages] = useState(1)
  const [sort, setSort] = useState<SortOption>(initialSort)
  const [filter, setFilter] = useState<FilterOption>(initialFilter)
  const fetchPage = useCallback(async (silent = false) => {
    if (!enabled) return

    if (silent) {
      setIsRefreshing(true)
    } else {
      setLoading(true)
    }
    setError(null)
    try {
      const subscribed = filter === 'subscribed'
      const res = await commentService.fetchAll({
        page,
        limit,
        sort,
        subscribed,
        community: filter === 'community' ? communitySlug : undefined,
        search: search || undefined,
      })

      const results: Comment[] = res?.results || []
      const count: number = typeof res?.count === 'number' ? res.count : results.length

      setComments(results)
      setTotalPages(Math.max(1, Math.ceil(count / limit)))
    } catch (err: any) {
      console.error('Error fetching comments', err)
      setError(err?.message ?? 'Error loading comments')
    } finally {
      setLoading(false)
      setIsRefreshing(false)
    }
  }, [page, limit, sort, filter, communitySlug, search, enabled])

  useEffect(() => {
    if (enabled) {
      fetchPage()
    }
  }, [fetchPage, enabled])

  const addComment = useCallback((newComment: Comment) => {
    setComments(prev => {
      if (prev.some(c => c.id === newComment.id)) return prev
      return [newComment, ...prev]
    })
  }, [])

  const removeComment = useCallback((id: number) => {
    setComments(prev => {
      const idsToRemove = new Set<number>([id]);
      
      // Aplanar todos los comentarios para encontrar descendientes en listas planas
      const allComments: Comment[] = [];
      const flatten = (l: Comment[]) => {
        l.forEach(c => {
          allComments.push(c);
          if (c.replies) flatten(c.replies);
        });
      };
      flatten(prev);

      // Encontrar recursivamente todos los IDs de descendientes
      const collectDescendants = (parentId: number) => {
        allComments.forEach(c => {
          if (c.parent === parentId && !idsToRemove.has(c.id)) {
            idsToRemove.add(c.id);
            collectDescendants(c.id);
          }
        });
      };
      collectDescendants(id);

      // Filtrar recursivamente en la estructura de árbol
      const filterRecursive = (l: Comment[]): Comment[] => {
        return l
          .filter(c => !idsToRemove.has(c.id))
          .map(c => ({
            ...c,
            replies: c.replies ? filterRecursive(c.replies) : []
          }));
      };

      return filterRecursive(prev);
    });
  }, []);

  const updateComment = useCallback((id: number, u: Partial<Comment>) => {
    const updateRecursive = (list: Comment[]): Comment[] => {
      return list.map(c => {
        if (c.id === id) {
          return { ...c, ...u };
        }
        if (c.replies && c.replies.length > 0) {
          return { ...c, replies: updateRecursive(c.replies) };
        }
        return c;
      });
    };
    setComments(prev => updateRecursive(prev));
  }, []);

  const setPageSize = (n: number) => {
    setLimit(n)
    setPage(1)
  }

  const changeSort = (s: SortOption) => {
    setSort(s)
    setPage(1)
  }

  const changeFilter = (f: FilterOption) => {
    setFilter(f)
    setPage(1)
  }

  return {
    comments,
    loading,
    isRefreshing,
    error,
    page,
    totalPages,
    limit,
    sort,
    filter,
    setPage,
    setPageSize,
    changeSort,
    changeFilter,
    updateComment,
    removeComment,
    addComment,
    refresh: fetchPage,
  }
}