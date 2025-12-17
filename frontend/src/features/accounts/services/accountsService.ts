import api from '@/shared/services/api'
import { UserProfile, UpdateProfileData, UserPost, UserComment, SavedItem } from '../types'
import { buildMediaUrl } from '../utils/urlHelpers'

export const accountsService = {
  /**
   * #285 - Fetch user profile
   */
  getUserProfile: async (username: string): Promise<UserProfile> => {
    const response = await api.get<UserProfile>(`/users/${username}/`)
    const profile = response.data
    
    // Construir URLs completas para las imágenes
    if (profile.avatar_url) {
      profile.avatar_url = buildMediaUrl(profile.avatar_url)
    }
    if (profile.banner_url) {
      profile.banner_url = buildMediaUrl(profile.banner_url)
    }
    
    return profile
  },

  /**
   * #285 - Update user profile (PUT /api/users/{username}/)
   */
  updateProfile: async (username: string, data: UpdateProfileData): Promise<UserProfile> => {
    const formData = new FormData()
    
    if (data.name) formData.append('name', data.name)
    if (data.bio) formData.append('bio', data.bio)
    if (data.avatar) formData.append('avatar', data.avatar)
    if (data.banner) formData.append('banner', data.banner)
    if (data.clear_avatar) formData.append('clear_avatar', 'true')
    if (data.clear_banner) formData.append('clear_banner', 'true')

    const response = await api.put<UserProfile>(`/users/${username}/`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    })
    
    // Construir URLs completas para las imágenes
    const profile = response.data
    if (profile.avatar_url) {
      profile.avatar_url = buildMediaUrl(profile.avatar_url)
    }
    if (profile.banner_url) {
      profile.banner_url = buildMediaUrl(profile.banner_url)
    }
    
    return profile
  },

  /**
   * #290 - Fetch user's posts (GET /api/users/{username}/posts/)
   */
  getUserPosts: async (username: string): Promise<UserPost[]> => {
    const response = await api.get<{ results: UserPost[] }>(`/users/${username}/posts/`)
    const posts = response.data.results || []
    
    // Construir URLs completas para las imágenes de los usuarios
    return posts.map(post => ({
      ...post,
      user: {
        ...post.user,
        avatar_url: post.user.avatar_url ? buildMediaUrl(post.user.avatar_url) : undefined
      },
      image: post.image ? buildMediaUrl(post.image) : undefined
    }))
  },

  /**
   * #291 - Fetch user's comments (GET /api/users/{username}/comments/)
   */
  getUserComments: async (username: string): Promise<UserComment[]> => {
    const response = await api.get<{ results: UserComment[] }>(`/users/${username}/comments/`)
    const comments = response.data.results || []
    
    // Construir URLs completas para las imágenes de los usuarios
    return comments.map(comment => ({
      ...comment,
      user: {
        ...comment.user,
        avatar_url: comment.user.avatar_url ? buildMediaUrl(comment.user.avatar_url) : undefined
      }
    }))
  },

  /**
   * #292 - Fetch user's saved items (GET /api/users/{username}/saved/)
   * Only available when viewing own profile
   */
  getUserSavedItems: async (username: string): Promise<SavedItem[]> => {
    const response = await api.get<{ saved_posts: any[], saved_comments: any[] }>(`/users/${username}/saved/`)
    
    const savedPosts = (response.data.saved_posts || []).map((post: any) => ({
      id: `post-${post.id}`,
      type: 'post' as const,
      post: {
        ...post,
        user: {
          ...post.user,
          avatar_url: post.user?.avatar_url ? buildMediaUrl(post.user.avatar_url) : undefined
        },
        image: post.image ? buildMediaUrl(post.image) : undefined
      },
      saved_at: post.created_at // Usamos created_at como fallback si no hay saved_at
    }))

    const savedComments = (response.data.saved_comments || []).map((comment: any) => ({
      id: `comment-${comment.id}`,
      type: 'comment' as const,
      comment: {
        ...comment,
        user: {
          ...comment.user,
          avatar_url: comment.user?.avatar_url ? buildMediaUrl(comment.user.avatar_url) : undefined
        }
      },
      saved_at: comment.created_at
    }))

    return [...savedPosts, ...savedComments]
  },

  /**
   * Vote on a comment (POST /api/comments/{id}/vote/)
   */
  voteComment: async (commentId: number, direction: 'up' | 'down'): Promise<void> => {
    await api.post(`/comments/${commentId}/vote/`, { direction })
  },

  /**
   * Delete a comment (DELETE /api/comments/{id}/)
   */
  deleteComment: async (commentId: number): Promise<void> => {
    await api.delete(`/comments/${commentId}/`)
  },
}
