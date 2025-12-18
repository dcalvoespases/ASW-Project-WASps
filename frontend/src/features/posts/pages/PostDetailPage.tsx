import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { postsService } from '../services/posts.service';
import { Post } from '../types/post.types';
import { useAuthStore } from '@/app/store';
import { PostCard } from '../components/PostCard';
import { useComments } from '@/features/comments/hooks/useComments';
import { CommentCard } from '@/features/comments/components/CommentCard';
import { CommentForm } from '@/features/comments/components/CommentForm';
import { Comment } from '@/features/comments/types';
import { useTranslation } from 'react-i18next';
import '../styles/FeedPage.css';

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
        sort,
        changeSort,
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
            await postsService.votePost(post.id, action);
        } catch (error) {
            console.error('Failed to vote:', error);
            // Revert could be implemented here
        }
    };

    const handleSave = async () => {
        if (!post) return;
        
        // Optimistic update
        setPost(prev => prev ? ({
            ...prev,
            is_saved: !prev.is_saved
        }) : null);

        try {
            await postsService.savePost(post.id);
        } catch (error) {
            console.error('Failed to save/unsave post:', error);
            // Revert the optimistic update on error
            setPost(prev => prev ? ({
                ...prev,
                is_saved: !prev.is_saved
            }) : null);
        }
    };

    const handleCommentDelete = (commentId: number) => {
        const scrollPos = window.scrollY;
        removeComment(commentId);
        requestAnimationFrame(() => {
            window.scrollTo(0, scrollPos);
        });
    };

    const handleCommentEdit = (commentId: number, newContent: string) => {
        const scrollPos = window.scrollY;
        updateComment(commentId, { content: newContent });
        requestAnimationFrame(() => {
            window.scrollTo(0, scrollPos);
        });
    };

    const handleCommentSave = (commentId: number) => {
        const scrollPos = window.scrollY;
        // Encontrar el comentario para saber su estado actual
        const findComment = (list: Comment[]): Comment | null => {
            for (const c of list) {
                if (c.id === commentId) return c;
                if (c.replies) {
                    const found = findComment(c.replies);
                    if (found) return found;
                }
            }
            return null;
        };

        const comment = findComment(comments);
        if (comment) {
            updateComment(commentId, { is_saved: !comment.is_saved });
        }

        requestAnimationFrame(() => {
            window.scrollTo(0, scrollPos);
        });
    };

    if (loading) return <div className="loading">{t('common.loading')}</div>;
    if (error || !post) return <div className="no-posts">{error || t('post.not_found')}</div>;

    return (
        <div className="post-detail-container">
            <Link to="/" className="btn-back">← {t('common.back_to_posts')}</Link>

            <div className="post-detail-card">
                <PostCard
                    post={post}
                    onVote={handleVote}
                    onDelete={handleDelete}
                    onSave={handleSave}
                    isDetail={true}
                />

                <div style={{ marginTop: '32px', padding: '24px', backgroundColor: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: '12px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', paddingBottom: '12px', borderBottom: '1px solid var(--color-border)' }}>
                        <h3 style={{ margin: 0, fontSize: '20px', fontWeight: '600', color: 'var(--color-wasp-yellow)' }}>
                            {t('post.comments')} ({totalCommentsCount})
                        </h3>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{ fontSize: '14px', color: 'var(--color-text-secondary)' }}>{t('feed.sort_by')}:</span>
                            <select 
                                value={sort} 
                                onChange={(e) => changeSort(e.target.value)}
                                style={{ 
                                    backgroundColor: 'var(--color-bg)', 
                                    color: 'var(--color-text)', 
                                    border: '1px solid var(--color-border)', 
                                    borderRadius: '4px', 
                                    padding: '4px 8px',
                                    fontSize: '14px',
                                    cursor: 'pointer'
                                }}
                            >
                                <option value="newest">{t('feed.sort_newest')}</option>
                                <option value="oldest">{t('feed.sort_oldest')}</option>
                                <option value="popular">{t('feed.sort_best')}</option>
                            </select>
                        </div>
                    </div>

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
                            onVote={() => {}}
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
