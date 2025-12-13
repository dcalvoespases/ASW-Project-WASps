import api from '@/shared/services/api';

export interface Community {
    id: number;
    name: string;
    slug: string;
    description: string;
    members_count: number;
    posts_count: number;
    avatar?: string;
    banner?: string;
    is_subscribed?: boolean;
}

export interface CommunityListResponse {
    count: number;
    next: string | null;
    previous: string | null;
    results: Community[];
}

export const communitiesService = {
    getCommunities: async (params?: { search?: string; limit?: number; page?: number }) => {
        const response = await api.get<CommunityListResponse>('/communities/', { params });
        return response.data;
    },

    getCommunity: async (slug: string) => {
        const response = await api.get<Community>(`/communities/${slug}/`);
        return response.data;
    }
};
