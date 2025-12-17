import { UserProfile } from '@/features/accounts/types';

export interface Comment {
  id: number;
  post: number;
  parent?: number | null;
  user?: UserProfile;
  content: string;
  created_at: string;
  updated_at?: string;
  vote_score: number;
  upvotes_count: number;
  downvotes_count: number;
  user_vote: number;
  is_owner: boolean;
  is_saved: boolean;
  replies?: Comment[];

  post_title?: string;
  community_name?: string;
  community_avatar_url?: string;
  community_slug?: string;
}

export interface CommentWithPostData extends Comment {
  post_title: string;
  post_id: number;
}