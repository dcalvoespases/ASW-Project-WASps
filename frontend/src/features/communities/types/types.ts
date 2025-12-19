// src/features/communities/types.ts

export interface Community {
  id: number;
  name: string;         
  display_name: string; 
  slug: string;
  avatar_url: string | null;
  banner_url: string | null;
  created_at: string;
  owner_username: string;
  subscribers_count: number;
  posts_count: number;
  comments_count: number;
  is_subscribed: boolean;
  is_owner: boolean;
}

export interface PaginatedCommunityList {
  count: number;
  next: string | null;
  previous: string | null;
  results: Community[];
}

export interface CommunityFilters {
  sort?: 'newest' | 'oldest' | 'top' | 'most_members' | 'most_posts' | 'alphabetical';
  subscribed?: boolean;
  page?: number;
  limit?: number;
}