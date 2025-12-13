import api from '@/shared/services/api';

export interface Post {
    id: number;
    title: string;
    body?: string;
    url?: string;
    image?: string;
    community: number; // ID of the community
    community_name: string;
    community_slug: string;
    user: {
        id: number;
        username: string;
        avatar?: string;
    };
    created_at: string;
    vote_score: number;
    comment_count: number;
    is_owner: boolean;
    user_vote: number; // 1 (up), -1 (down), 0 (none)
    is_saved: boolean;
}

export const postsService = {
    createPost: async (formData: FormData) => {
        const response = await api.post<Post>('/posts/', formData, {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        });
        return response.data;
    },

    getPost: async (id: number) => {
        const response = await api.get<Post>(`/posts/${id}/`);
        return response.data;
    },

    getPosts: async (params?: { sort?: string; subscribed?: boolean; search?: string; limit?: number; page?: number }) => {
        const response = await api.get<{ count: number; next: string | null; previous: string | null; results: Post[] }>('/posts/', { params });
        // Return object with results and pagination info if available, otherwise just results array (for backward compatibility if needed, though we should standardize)
        if (response.data.results) {
            return {
                posts: response.data.results,
                count: response.data.count,
                next: response.data.next,
                previous: response.data.previous
            };
        }
        // Fallback for non-paginated response
        return { posts: response.data as any as Post[], count: (response.data as any).length || 0, next: null, previous: null };
    },

    votePost: async (id: number, action: 'upvote' | 'downvote') => {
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
        return response.data;
    },

    savePost: async (id: number) => {
        const response = await api.post(`/posts/${id}/save/`);
        return response.data;
    },

    unsavePost: async (id: number) => {
        // El endpoint /save/ es un toggle, también usa POST
        const response = await api.post(`/posts/${id}/save/`);
        return response.data;
    }
};
