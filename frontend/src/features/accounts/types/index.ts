export interface UserProfile {
  id: number;
  username: string;
  email: string;
  name?: string;
  first_name?: string;
  last_name?: string;
  bio?: string;
  avatar_url?: string;
  banner_url?: string;
  created_at?: string;
  date_joined?: string;
  post_count?: number;
  comment_count?: number;
}

export interface UpdateProfileData {
  name?: string;
  bio?: string;
  avatar?: File;
  banner?: File;
  clear_avatar?: boolean;
  clear_banner?: boolean;
}

export interface UserPost {
  id: number;
  title: string;
  body?: string;
  content?: string;
  url?: string;
  image?: string;
  created_at: string;
  user: {
    username: string;
    avatar_url?: string;
  };
  upvotes_count?: number;
  downvotes_count?: number;
  vote_score?: number;
  comment_count?: number;
  comments_count?: number;
  community?: number | {
    id: number;
    name?: string;
    slug?: string;
    avatar_url_or_default?: string;
  };
  community_name?: string;
  community_slug?: string;
  is_saved?: boolean;
  user_vote?: number;
}

export interface UserComment {
  editable: boolean;
  [x: string]: number;
  is_saved: boolean;
  id: number;
  content: string;
  created_at: string;
  user: {
    username: string;
    avatar_url?: string;
  };
  post: {
    id: number;
    title: string;
  };
  upvotes_count?: number;
  downvotes_count?: number;
  vote_score?: number;
}

export interface SavedItem {
  id: number;
  post: UserPost;
  saved_at: string;
}
