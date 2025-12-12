import api from '@/shared/services/api';

export interface Post {
    id: number;
    title: string;
    slug: string;
    body?: string;
    url?: string;
    image?: string;
    community: {
        name: string;
        slug: string;
        avatar?: string;
    };
    author: {
        username: string;
        avatar?: string;
    };
    created_at: string;
    upvotes: number;
    downvotes: number;
    score: number;
    comments_count: number;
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
    }
};
