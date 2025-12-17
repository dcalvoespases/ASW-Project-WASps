
// Definimos un tipo User mínimo localmente para no depender de 'accounts' todavía
export interface CommentAuthor {
  id: number;
  username: string;
  name?: string;
  avatar_url?: string;
}

export interface Comment {
  id: number;
  post: number;
  user?: CommentAuthor;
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
}

