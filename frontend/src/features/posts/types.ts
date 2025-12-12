// src/features/posts/types.ts

export interface Post {
  id: number;
  title: string;
  content: string;
  author_username: string;
  community_name: string;
  community_slug: string;
  created_at: string;
  updated_at: string;
  upvotes: number;
  downvotes: number;
  score: number;
  comment_count: number;
  user_vote: 'upvote' | 'downvote' | null;
  image_url?: string;
}

export interface PaginatedPostList {
  count: number;
  next: string | null;
  previous: string | null;
  results: Post[];
}

export interface PostFilters {
  page?: number;
  sort?: 'newest' | 'oldest' | 'most_commented' | 'top';
  view?: 'posts' | 'comments';
}
