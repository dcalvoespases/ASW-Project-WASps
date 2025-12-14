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
        name?: string;
        avatar_url?: string;
    };
    created_at: string;
    vote_score: number;
    comment_count: number;
    is_owner: boolean;
    user_vote: number; // 1 (up), -1 (down), 0 (none)
    is_saved: boolean;
}
}
