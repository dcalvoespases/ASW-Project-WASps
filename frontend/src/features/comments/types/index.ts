
// Definimos un tipo User mínimo localmente para no depender de 'accounts' todavía
export interface CommentAuthor {
  id: number;
  username: string;
  avatar?: string;
}

export interface Comment {
  id: number;
  post_id: number;
  author: CommentAuthor;
  content: string;
  created_at: string;
  upvotes: number;
  downvotes: number;
  replies?: Comment[];
}
