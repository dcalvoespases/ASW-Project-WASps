import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { postsService } from '../services/posts.service';
import { Post } from '../types/post.types';
import { useAuthStore } from '@/app/store';
import { PostCard } from '../components/PostCard';
import { useComments } from '@/features/comments/hooks/useComments';
import { CommentCard } from '@/features/comments/components/CommentCard';
import { CommentForm } from '@/features/comments/components/CommentForm';
import { useTranslation } from 'react-i18next';
import styles from '../styles/FeedPage.module.css';

export const PostDetailPage: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { user } = useAuthStore();
    const { t } = useTranslation();
    const [post, setPost] = useState<Post | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const {
        comments,
        loading: commentsLoading,
        removeComment,
        updateComment,
        refetch: refetchComments,
    } = useComments(post?.id);

    const totalCommentsCount = React.useMemo(() => {
        const countRecursive = (list: any[]): number => {
            return list.reduce((acc, comment) => {
                return acc + 1 + (comment.replies ? countRecursive(comment.replies) : 0);
            }, 0);
        };
        return countRecursive(comments);
    }, [comments]);

    useEffect(() => {
        const fetchPost = async () => {
            if (!id) return;
            try {
                const data = await postsService.getPost(parseInt(id));
                setPost(data);
            } catch (err) {
                console.error("Failed to fetch post", err);
                setError(t('common.error_loading'));
            } finally {
                setLoading(false);
            }
        };

        fetchPost();
    }, [id, t]);

    const handleDelete = async (postId: number) => {
        try {
            await postsService.deletePost(postId);
            navigate('/');
        } catch (err) {
            console.error("Failed to delete post", err);
            alert(t('common.error_deleting'));
        }
    };

    const handleVote = async (_postId: number, direction: 'up' | 'down') => {
        if (!post || !user) return;

        // Optimistic update
        const isUp = direction === 'up';
        const voteValue = isUp ? 1 : -1;
        const remove = post.user_vote === voteValue;
        let newVote = voteValue;
        let scoreDiff = 0;

        if (post.user_vote === voteValue) {
            newVote = 0;
            scoreDiff = -voteValue;
        } else if (post.user_vote === 0) {
            newVote = voteValue;
            scoreDiff = voteValue;
        } else {
            newVote = voteValue;
            scoreDiff = 2 * voteValue;
        }

        setPost(prev => prev ? ({
            ...prev,
            user_vote: newVote,
            vote_score: prev.vote_score + scoreDiff
        }) : null);

        try {
            const action = direction === 'up' ? 'upvote' : 'downvote';
            await postsService.votePost(post.id, action, remove);
        } catch (error) {
            console.error('Failed to vote:', error);
            // Revert could be implemented here
        }
    };

    const handleSave = async () => {
        if (!post) return;

        const wasSaved = post.is_saved;

        // Optimistic update
        setPost(prev => prev ? ({
            ...prev,
            is_saved: !wasSaved
        }) : null);

        try {
            if (wasSaved) {
                await postsService.unsavePost(post.id);
            } else {
                await postsService.savePost(post.id);
            }
        } catch (error) {
            console.error('Failed to save/unsave post:', error);
            // Revert the optimistic update on error
            setPost(prev => prev ? ({
                ...prev,
                is_saved: !wasSaved
            }) : null);
        }
    };

    const handleCommentDelete = (commentId: number) => {
        removeComment(commentId);
    };

    const handleCommentEdit = (commentId: number, newContent: string) => {
        updateComment(commentId, { content: newContent });
    };

    const handleCommentSave = (commentId: number) => {
        const comment = comments.find(c => c.id === commentId);
        if (comment) {
            updateComment(commentId, { is_saved: !comment.is_saved });
        }
    };

    if (loading) return <div className={styles.loading}>{t('common.loading')}</div>;
    if (error || !post) return <div className={styles.noPosts}>{error || t('post.not_found')}</div>;

    return (
        <div className={styles.postDetailContainer}>
            <Link to="/" className={styles.btnBack}>← {t('common.back_to_posts')}</Link>

            <div className="post-detail-card">
                <PostCard
                    post={post}
                    onVote={handleVote}
                    onDelete={handleDelete}
                    onSave={handleSave}
                    isDetail={true}
                />

                <div style={{ marginTop: '32px', padding: '24px', backgroundColor: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: '12px' }}>
                    <h3 style={{ marginTop: 0, marginBottom: '20px', fontSize: '20px', fontWeight: '600', paddingBottom: '12px', borderBottom: '1px solid var(--color-border)', color: 'var(--color-wasp-yellow)' }}>
                        {t('post.comments')} ({totalCommentsCount})
                    </h3>

                    {post && (
                        <CommentForm
                            postId={post.id}
                            onCommentCreated={refetchComments}
                        />
                    )}

                    {commentsLoading && comments.length === 0 && <p>{t('common.loading')}</p>}

                    {comments.length === 0 && !commentsLoading && (
                        <p style={{ color: 'var(--color-text-secondary)' }}>{t('no comments')}</p>
                    )}

                    {comments.length > 0 && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                            {comments.map(comment => (
                                <CommentCard
                                    key={comment.id}
                                    comment={comment}
                                    postTitle={post.title}
                                    postId={post.id}
                                    onDelete={handleCommentDelete}
                                    onEdit={handleCommentEdit}
                                    onSave={handleCommentSave}
                                    onPostClick={() => navigate(`/posts/${post.id}`)}
                                    onCommentCreated={refetchComments}
                                    showReplies={true}
                                />
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};
