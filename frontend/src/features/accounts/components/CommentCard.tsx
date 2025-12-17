import { UserComment } from '../types';
import { CommentItem } from '../../../features/comments/components/CommentCard';
import { Comment } from '../../../features/comments/types';

interface CommentCardProps {
  comment: UserComment;
  onVote?: (commentId: number, direction: 'up' | 'down') => void;
  onDelete?: (commentId: number) => void;
  onPostClick?: (postId: number) => void;
}

export const CommentCard = ({ comment, onDelete, onPostClick }: CommentCardProps) => {
  // Map UserComment to Comment
  const mappedComment: Comment = {
    id: comment.id,
    post: comment.post.id,
    content: comment.content,
    created_at: comment.created_at,
    vote_score: comment.vote_score || 0,
    user_vote: comment.user_vote || 0,
    is_saved: comment.is_saved || false,
    is_owner: comment.editable || false, // Assuming editable means owner
    user: {
      id: 0, // Not available in UserComment, but not critical for display
      username: comment.user.username,
      avatar_url: comment.user.avatar_url
    },
    replies: []
  };

  return (
    <CommentItem 
      comment={mappedComment}
      onDelete={onDelete}
      postTitle={comment.post.title}
      onPostClick={onPostClick}
    />
  );
};

