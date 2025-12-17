import { useEffect, useState, useCallback } from 'react'
import { commentService } from '@/features/comments/services/commentService'
import { Comment } from '../types'

type SortOption = 'newest' | 'oldest' | 'best' | 'most_comments'
type FilterOption = 'global' | 'subscribed'

interface UseCommentsManagerOptions {
  initialPage?: number
  initialLimit?: number
  initialSort?: SortOption
  initialFilter?: FilterOption
}

export const useCommentsManager = ({
  initialPage = 1,
  initialLimit = 10,
  initialSort = 'newest',
  initialFilter = 'global',
}: UseCommentsManagerOptions = {}) => {
  const [comments, setComments] = useState<Comment[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [page, setPage] = useState(initialPage)
  const [limit, setLimit] = useState(initialLimit)
  const [totalPages, setTotalPages] = useState(1)
  const [sort, setSort] = useState<SortOption>(initialSort)
  const [filter, setFilter] = useState<FilterOption>(initialFilter)

  // Memoized helper: count replies recursively
  const countReplies = useCallback((c: Comment): number => {
    if (!c.replies || c.replies.length === 0) return 0
    let sum = c.replies.length
    c.replies.forEach(r => { sum += countReplies(r) })
    return sum
  }, [])

  // Memoized flatten: walk tree and flatten while attaching reply_count
  const flatten = useCallback((items: Comment[]): Comment[] => {
    const flattened: Comment[] = []
    const walk = (list: Comment[]) => {
      if (!list) return
      list.forEach((c) => {
        const shallow: any = { ...c, replies: [] }
        shallow.reply_count = countReplies(c)
        flattened.push(shallow)
        if (c.replies && c.replies.length > 0) walk(c.replies)
      })
    }
    walk(items)
    return flattened
  }, [countReplies])

  // Main fetch logic: triggered when page, limit, sort, or filter changes
  useEffect(() => {
    const fetchComments = async () => {
      setLoading(true)
      setError(null)
      try {
        const subscribed = filter === 'subscribed'
        const backendSupportedSorts = ['newest', 'oldest']

        if (backendSupportedSorts.includes(sort)) {
          // Backend pagination + sorting (e.g., newest, oldest)
          const res = await commentService.fetchAll({
            page,
            limit,
            sort,
            subscribed,
          })
          const flattened = flatten(res.results || [])
          setComments(flattened)
          setTotalPages(Math.max(1, Math.ceil((res.count || 0) / limit)))
        } else {
          // Client-side sorting (best, most_comments)
          // Fetch a large batch for client-side operations, then paginate
          const res = await commentService.fetchAll({
            page: 1,
            limit: 10000, // fetch many to have full data for sorting
            sort: 'newest', // backend sort doesn't matter; we'll sort client-side
            subscribed,
          })

          const allComments = flatten(res.results || [])

          // Sort by the requested criteria
          if (sort === 'best') {
            allComments.sort((a, b) => (b.vote_score || 0) - (a.vote_score || 0))
          } else if (sort === 'most_comments') {
            allComments.sort((a, b) => (b.reply_count || 0) - (a.reply_count || 0))
          }

          // Apply client-side pagination
          const totalCount = allComments.length
          const start = (page - 1) * limit
          const end = start + limit
          const paginated = allComments.slice(start, end)

          setComments(paginated)
          setTotalPages(Math.max(1, Math.ceil(totalCount / limit)))
        }
      } catch (err: any) {
        console.error('useCommentsManager fetch error', err)
        setError(err?.message || 'Error loading comments')
      } finally {
        setLoading(false)
      }
    }

    fetchComments()
  }, [page, limit, sort, filter, flatten])

  // Helpers
  const setPageSize = (newLimit: number) => {
    setLimit(newLimit)
    setPage(1)
  }

  const changeSort = (newSort: SortOption) => {
    setSort(newSort)
    setPage(1) // Reset to page 1 when sort changes
  }

  const changeFilter = (newFilter: FilterOption) => {
    setFilter(newFilter)
    setPage(1) // Reset to page 1 when filter changes
  }

  const mutateComment = (id: number, patch: Partial<Comment>) => {
    setComments((prev) => prev.map(c => c.id === id ? { ...c, ...patch } : c))
  }

  const removeComment = (id: number) => {
    setComments((prev) => prev.filter(c => c.id !== id))
  }

  const updateComment = (id: number, updates: Partial<Comment>) => {
    setComments((prev) =>
      prev.map(c =>
        c.id === id
          ? { ...c, ...updates }
          : c
      )
    )
  }

  return {
    comments,
    loading,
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
    mutateComment,
    removeComment,
    updateComment,
  }
}
