import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { postsService } from '../services/posts.service';
import { Post } from '../types/post.types';
import { PostCard } from '../components/PostCard';
import { useTranslation } from 'react-i18next';
import { CommentsGlobalList } from '@/features/comments/pages/CommentsGlobalList';
import { useCommentsManager } from '@/features/comments/hooks/useCommentsManager';
import { useAuthStore } from '@/app/store';
import styles from '../styles/FeedPage.module.css';

export const FeedPage: React.FC = () => {
    const [posts, setPosts] = useState<Post[]>([]);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [limit, setLimit] = useState(10);
    const [searchParams, setSearchParams] = useSearchParams();
    const [viewType, setViewType] = useState<'posts' | 'comments'>('posts');
    const { user } = useAuthStore();
    const { t } = useTranslation();

    // Get params from URL or defaults
    const sort = searchParams.get('sort') || 'newest';
    const subscribed = searchParams.get('subscribed') === 'true';

    useEffect(() => {
        const fetchPosts = async () => {
            setLoading(true);
            try {
                const data = await postsService.getPosts({
                    sort,
                    subscribed: subscribed && !!user,
                    page,
                    limit
                });
                console.log('Posts fetched:', data);
                setPosts(data.posts);
                setTotalPages(Math.ceil(data.count / limit));
            } catch (error: unknown) {
                console.error("Failed to fetch posts", error);
                if (error instanceof Error && 'response' in error) {
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    console.error("Error response:", (error as any).response?.data);
                }
            } finally {
                setLoading(false);
            }
        };

        fetchPosts();
    }, [sort, subscribed, user, page, limit]);

    // Comments manager for global / subscribed comments listing
    const sortParamStr = searchParams.get('sort') || 'newest'
    const sortParam = ['newest', 'oldest', 'best', 'most_comments'].includes(sortParamStr)
        ? (sortParamStr as 'newest' | 'oldest' | 'best' | 'most_comments')
        : 'newest'
    const filterParam = searchParams.get('subscribed') === 'true' ? 'subscribed' : 'global'
    const commentsManager = useCommentsManager({
        initialLimit: 10,
        initialSort: sortParam,
        initialFilter: filterParam
    })

    // Sync comments manager with URL search params
    useEffect(() => {
        const sortParamStr = searchParams.get('sort') || 'newest'
        const sortParam = ['newest', 'oldest', 'best', 'most_comments'].includes(sortParamStr)
            ? (sortParamStr as 'newest' | 'oldest' | 'best' | 'most_comments')
            : 'newest'
        const subscribedParam = searchParams.get('subscribed') === 'true'
        if (sortParam !== commentsManager.sort) commentsManager.changeSort(sortParam)
        if ((subscribedParam ? 'subscribed' : 'global') !== commentsManager.filter) {
            commentsManager.changeFilter(subscribedParam ? 'subscribed' : 'global')
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [searchParams])

    // Reset page when filters or limit change
    useEffect(() => {
        setPage(1);
    }, [sort, subscribed, limit]);

    const handleFeedTypeChange = (type: 'global' | 'subscribed') => {
        setSearchParams(prev => {
            if (type === 'subscribed') {
                prev.set('subscribed', 'true');
            } else {
                prev.delete('subscribed');
            }
            return prev;
        });
    };

    const handleSortChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const newSort = e.target.value;
        setSearchParams(prev => {
            prev.set('sort', newSort);
            return prev;
        });
    };

    const handlePageChange = (newPage: number) => {
        if (newPage >= 1 && newPage <= totalPages) {
            setPage(newPage);
            window.scrollTo(0, 0);
        }
    };

    const handleLimitChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const newLimit = parseInt(e.target.value, 10);
        if (viewType === 'comments') {
            commentsManager.setPageSize(newLimit);
        } else {
            setLimit(newLimit);
        }
    };

    const handleVote = async (postId: number, direction: 'up' | 'down') => {
        if (!user) return;

        const post = posts.find(p => p.id === postId);
        if (!post) return;
        const voteValue = direction === 'up' ? 1 : -1;
        const remove = post.user_vote === voteValue;

        // Optimistic update
        setPosts(currentPosts =>
            currentPosts.map(post => {
                if (post.id === postId) {
                    const isUp = direction === 'up';
                    const voteValue = isUp ? 1 : -1;

                    let newVote = voteValue;
                    let scoreDiff = 0;

                    if (post.user_vote === voteValue) {
                        // Toggling off
                        newVote = 0;
                        scoreDiff = -voteValue;
                    } else if (post.user_vote === 0) {
                        // New vote
                        newVote = voteValue;
                        scoreDiff = voteValue;
                    } else {
                        // Changing vote (e.g. up to down)
                        newVote = voteValue;
                        scoreDiff = 2 * voteValue;
                    }

                    return {
                        ...post,
                        user_vote: newVote,
                        vote_score: post.vote_score + scoreDiff
                    };
                }
                return post;
            })
        );

        try {
            const action = direction === 'up' ? 'upvote' : 'downvote';
            await postsService.votePost(postId, action, remove);
        } catch (error) {
            console.error('Failed to vote:', error);
        }
    };

    const handleDelete = async (postId: number) => {
        try {
            await postsService.deletePost(postId);
            // Remove post from the list
            setPosts(currentPosts => currentPosts.filter(p => p.id !== postId));
        } catch (error) {
            console.error('Failed to delete post:', error);
            alert('Failed to delete post');
        }
    };

    const handleSave = async (postId: number) => {
        if (!user) return;

        const post = posts.find(p => p.id === postId);
        if (!post) return;

        const wasSaved = post.is_saved;

        // Optimistic update
        setPosts(currentPosts =>
            currentPosts.map(p => {
                if (p.id === postId) {
                    return {
                        ...p,
                        is_saved: !wasSaved
                    };
                }
                return p;
            })
        );

        try {
            if (wasSaved) {
                await postsService.unsavePost(postId);
            } else {
                await postsService.savePost(postId);
            }
        } catch (error) {
            console.error('Failed to save/unsave post:', error);
            // Revert
            setPosts(currentPosts =>
                currentPosts.map(p => {
                    if (p.id === postId) {
                        return {
                            ...p,
                            is_saved: wasSaved
                        };
                    }
                    return p;
                })
            );
        }
    };

    // ========== MANEJADORES COMENTARIOS ==========
    const handleCommentDelete = (commentId: number) => {
        commentsManager.removeComment(commentId);
    };

    const handleCommentEdit = (commentId: number, newContent: string) => {
        commentsManager.updateComment(commentId, { content: newContent });
    };

    const handleCommentSave = (commentId: number) => {
        const comment = commentsManager.comments.find(c => c.id === commentId);
        if (comment) {
            commentsManager.updateComment(commentId, { is_saved: !comment.is_saved });
        }
    };

    const handleCommentCreated = (newComment: Comment) => {
        console.log('Adding new comment/reply to list:', newComment);
        commentsManager.addComment(newComment);
    };

    return (
        <div className={styles.feedPage}>
            <div className={styles.feedHeader}>
                <div className={styles.feedFilters}>
                    <div className={styles.feedTypeToggles}>
                        <button
                            className={`${styles.feedToggle} ${viewType === 'posts' ? styles.active : ''}`}
                            onClick={() => setViewType('posts')}
                        >
                            Publicaciones
                        </button>
                        <button
                            className={`${styles.feedToggle} ${viewType === 'comments' ? styles.active : ''}`}
                            onClick={() => setViewType('comments')}
                        >
                            Comentarios
                        </button>
                        {viewType === 'posts' && (
                            <>
                                <button
                                    className={`${styles.feedToggle} ${!subscribed ? styles.active : ''}`}
                                    onClick={() => handleFeedTypeChange('global')}
                                >
                                    {t('feed.global')}
                                </button>
                                {user && (
                                    <button
                                        className={`${styles.feedToggle} ${subscribed ? styles.active : ''}`}
                                        onClick={() => handleFeedTypeChange('subscribed')}
                                    >
                                        {t('feed.subscribed')}
                                    </button>
                                )}
                            </>
                        )}
                        {viewType === 'comments' && (
                            <>
                                <button
                                    className={`${styles.feedToggle} ${!(searchParams.get('subscribed') === 'true') ? styles.active : ''}`}
                                    onClick={() => { setSearchParams(prev => { prev.delete('subscribed'); return prev }) }}
                                >
                                    {t('feed.global')}
                                </button>
                                {user && (
                                    <button
                                        className={`${styles.feedToggle} ${searchParams.get('subscribed') === 'true' ? styles.active : ''}`}
                                        onClick={() => { setSearchParams(prev => { prev.set('subscribed', 'true'); return prev }) }}
                                    >
                                        {t('feed.subscribed')}
                                    </button>
                                )}
                            </>
                        )}
                    </div>

                    {viewType === 'posts' && (
                        <div className={styles.sortSelector}>
                            <span className={styles.sortLabel}>{t('feed.sort_by')}:</span>
                            <select
                                value={sort}
                                onChange={handleSortChange}
                                className={styles.sortSelect}
                            >
                                <option value="newest">{t('feed.sort_newest')}</option>
                                <option value="oldest">{t('feed.sort_oldest')}</option>
                                <option value="most_comments">{t('feed.sort_most_comments')}</option>
                                <option value="best">{t('feed.sort_best')}</option>
                            </select>
                        </div>
                    )}

                    {viewType === 'comments' && (
                        <div className={styles.sortSelector}>
                            <span className={styles.sortLabel}>{t('feed.sort_by')}:</span>
                            <select
                                value={searchParams.get('sort') || 'newest'}
                                onChange={(e) => { setSearchParams(prev => { prev.set('sort', e.target.value); return prev }) }}
                                className={styles.sortSelect}
                            >
                                <option value="newest">{t('feed.sort_newest')}</option>
                                <option value="oldest">{t('feed.sort_oldest')}</option>
                                <option value="most_comments">{t('feed.sort_most_comments')}</option>
                                <option value="best">{t('feed.sort_best')}</option>
                            </select>
                        </div>
                    )}
                </div>
            </div>

            <div className={styles.feedContent}>
                {viewType === 'posts' ? (
                    <>
                        {loading ? (
                            <div className={styles.loading}>{t('common.loading')}</div>
                        ) : (
                            <>
                                {posts.length === 0 ? (
                                    <div className={styles.noPosts}>{t('feed.no_posts')}</div>
                                ) : (
                                    <div className={styles.postsList}>
                                        {posts.map(post => (
                                            <PostCard
                                                key={post.id}
                                                post={post}
                                                onVote={handleVote}
                                                onDelete={handleDelete}
                                                onSave={handleSave}
                                            />
                                        ))}
                                    </div>
                                )}

                                <div className={styles.pagination}>
                                    {totalPages > 1 && (
                                        <>
                                            <button
                                                className={styles.paginationBtn}
                                                disabled={page === 1}
                                                onClick={() => handlePageChange(page - 1)}
                                            >
                                                <span>←</span> <span className={styles.paginationText}>{t('common.previous')}</span>
                                            </button>
                                            <span className={styles.paginationInfo}>
                                                {t('common.page')} {page} {t('common.of')} {totalPages}
                                            </span>
                                            <button
                                                className={styles.paginationBtn}
                                                disabled={page === totalPages}
                                                onClick={() => handlePageChange(page + 1)}
                                            >
                                                <span className={styles.paginationText}>{t('common.next')}</span> <span>→</span>
                                            </button>
                                        </>
                                    )}
                                    <div className={`${styles.paginationLimit} ${totalPages > 1 ? styles.withSeparator : ''}`}>
                                        <label htmlFor="limit-select">{t('feed.posts_per_page')}:</label>
                                        <select
                                            id="limit-select"
                                            value={limit}
                                            onChange={handleLimitChange}
                                            className={styles.limitSelect}
                                        >
                                            <option value="10">10</option>
                                            <option value="20">20</option>
                                            <option value="50">50</option>
                                        </select>
                                    </div>
                                </div>
                            </>
                        )}
                    </>
                ) : (
                    <CommentsGlobalList
                        comments={commentsManager.comments}
                        loading={commentsManager.loading}
                        error={commentsManager.error}
                        page={commentsManager.page}
                        totalPages={commentsManager.totalPages}
                        limit={commentsManager.limit}
                        onPageChange={(p) => { commentsManager.setPage(p); window.scrollTo(0, 0); }}
                        onLimitChange={(newLimit) => commentsManager.setPageSize(newLimit)}
                        onCommentDelete={handleCommentDelete}
                        onCommentEdit={handleCommentEdit}
                        onCommentSave={handleCommentSave}
                        onCommentCreated={(newComment) => {
                            console.log('Nuevo comentario recibido en FeedPage:', newComment);
                            commentsManager.addComment(newComment);
                        }}
                    />
                )}
            </div>
        </div>
    );
};
