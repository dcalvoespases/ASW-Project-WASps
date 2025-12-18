import api from '@/shared/services/api';
import { buildMediaUrl } from '@/features/accounts/utils/urlHelpers';
import { Post } from '../types/post.types';

const transformPost = (post: Post): Post => {
    if (post.user && post.user.avatar_url) {
        post.user.avatar_url = buildMediaUrl(post.user.avatar_url);
    }
    return post;
};

export const postsService = {
    createPost: async (formData: FormData) => {
        const response = await api.post<Post>('/posts/', formData, {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        });
        return transformPost(response.data);
    },

    getPost: async (id: number) => {
        const response = await api.get<Post>(`/posts/${id}/`);
        return transformPost(response.data);
    },

    getPosts: async (params?: { sort?: string; subscribed?: boolean; search?: string; limit?: number; page?: number }) => {
        const response = await api.get<{ count: number; next: string | null; previous: string | null; results: Post[] }>('/posts/', { params });
        // Return object with results and pagination info if available, otherwise just results array (for backward compatibility if needed, though we should standardize)
        if (response.data.results) {
            return {
                posts: response.data.results.map(transformPost),
                count: response.data.count,
                next: response.data.next,
                previous: response.data.previous
            };
        }
        // Fallback for non-paginated response
        const posts = response.data as any as Post[];
        return { posts: posts.map(transformPost), count: posts.length || 0, next: null, previous: null };
    },

    votePost: async (id: number, action: 'upvote' | 'downvote', remove: boolean = false) => {
        if (remove) {
            const response = await api.delete(`/posts/${id}/${action}/`);
            return response.data;
        }
        const response = await api.post(`/posts/${id}/${action}/`);
        return response.data;
    },

    deletePost: async (id: number) => {
        await api.delete(`/posts/${id}/`);
    },

    updatePost: async (id: number, formData: FormData) => {
        const response = await api.put<Post>(`/posts/${id}/`, formData, {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        });
        return transformPost(response.data);
    },

    savePost: async (id: number) => {
        const response = await api.post(`/posts/${id}/save/`);
        return response.data;
    },

    unsavePost: async (id: number) => {
        const response = await api.delete(`/posts/${id}/save/`);
        return response.data;
    },
};
