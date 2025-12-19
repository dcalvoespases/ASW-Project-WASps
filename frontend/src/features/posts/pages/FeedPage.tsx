import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { postsService } from '../services/posts.service';
import { Post } from '../types/post.types';
import { PostCard } from '../components/PostCard';
import { useTranslation } from 'react-i18next';
import { CommentsGlobalList } from '@/features/comments/pages/CommentsGlobalList';
import { useCommentsManager } from '@/features/comments/hooks/useCommentsManager';
import { Comment } from '@/features/comments/types';
import { useAuthStore } from '@/app/store';
import { useCacheStore } from '@/app/cacheStore';
import '../styles/FeedPage.css';

export const FeedPage: React.FC = () => {
    const [posts, setPosts] = useState<Post[]>([]);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [limit, setLimit] = useState(10);
    const [searchParams, setSearchParams] = useSearchParams();
    const [viewType, setViewType] = useState<'posts' | 'comments'>('posts');
    const { user } = useAuthStore();
    const { getCache, setCache } = useCacheStore();
    const { t } = useTranslation();    // Get params from URL or defaults
    const sort = searchParams.get('sort') || 'newest';
    const subscribed = searchParams.get('subscribed') === 'true';
    const search = searchParams.get('search') || '';

    useEffect(() => {
        let mounted = true;
        const fetchPosts = async () => {
            const cacheKey = `feed_${sort}_${subscribed}_${user?.username || 'anon'}_${page}_${limit}_${search}`;
            const cachedData = getCache(cacheKey);

            if (cachedData) {
                setPosts(cachedData.posts);
                setTotalPages(Math.ceil(cachedData.count / limit));
                setLoading(false);
            } else {
                setLoading(true);
            }

            try {
                const data = await postsService.getPosts({
                    sort,
                    subscribed: subscribed && !!user,
                    search: search || undefined,
                    page,
                    limit
                });
                
                if (!mounted) return;

                console.log('Posts fetched:', data);
                setPosts(data.posts);
                setTotalPages(Math.ceil(data.count / limit));
                setCache(cacheKey, data);
            } catch (error: unknown) {
                if (!mounted) return;
                console.error("Failed to fetch posts", error);
                if (error instanceof Error && 'response' in error) {
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    console.error("Error response:", (error as any).response?.data);
                }
            } finally {
                if (mounted) setLoading(false);
            }        };

        fetchPosts();
        
        return () => { mounted = false; };
    }, [sort, subscribed, user, page, limit, search, getCache, setCache]);// Comments manager for global / subscribed comments listing
    const sortParamStr = searchParams.get('sort') || 'newest'
    const sortParam = ['newest', 'oldest', 'best', 'most_comments'].includes(sortParamStr) 
        ? (sortParamStr as 'newest' | 'oldest' | 'best' | 'most_comments')
        : 'newest'
    const filterParam = searchParams.get('subscribed') === 'true' ? 'subscribed' : 'global'
    const commentsManager = useCommentsManager({ 
        initialLimit: 10, 
        initialSort: sortParam, 
        initialFilter: filterParam,
        search: search || undefined,
        enabled: viewType === 'comments'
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
    }, [sort, subscribed, search, limit, user]);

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
            await postsService.votePost(postId, action);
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

        // Optimistic update
        setPosts(currentPosts =>
            currentPosts.map(post => {
                if (post.id === postId) {
                    return {
                        ...post,
                        is_saved: !post.is_saved
                    };
                }
                return post;
            })
        );

        try {
            // Llamar a la API para guardar/desguardar
            await postsService.savePost(postId);
        } catch (error) {
            console.error('Failed to save/unsave post:', error);
            // Revert optimistic update on error
            setPosts(currentPosts =>
                currentPosts.map(post => {
                    if (post.id === postId) {
                        return {
                            ...post,
                            is_saved: !post.is_saved
                        };
                    }
                    return post;
                })
            );
        }
    };

    // ========== MANEJADORES COMENTARIOS ==========
    const handleCommentDelete = (commentId: number) => {
        const scrollPos = window.scrollY;
        commentsManager.removeComment(commentId);
        requestAnimationFrame(() => {
            window.scrollTo(0, scrollPos);
        });
    };

    const handleCommentEdit = (commentId: number, newContent: string) => {
        const scrollPos = window.scrollY;
        commentsManager.updateComment(commentId, { content: newContent });
        requestAnimationFrame(() => {
            window.scrollTo(0, scrollPos);
        });
    };

    const handleCommentSave = (commentId: number) => {
        const scrollPos = window.scrollY;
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

        const comment = findComment(commentsManager.comments);
        if (comment) {
            commentsManager.updateComment(commentId, { is_saved: !comment.is_saved });
        }

        requestAnimationFrame(() => {
            window.scrollTo(0, scrollPos);
        });
    };

    const handleCommentCreated = (newComment: Comment) => {
        console.log('Adding new comment/reply to list:', newComment);
        commentsManager.addComment(newComment);
    };

    return (
        <div className="feed-page">
            <div className="feed-header">
                {search && (
                    <div style={{
                        padding: '12px 16px',
                        backgroundColor: 'rgba(245, 184, 0, 0.1)',
                        borderRadius: '8px',
                        marginBottom: '16px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px'
                    }}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <circle cx="11" cy="11" r="8"></circle>
                            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                        </svg>
                        <span>{t('feed.search_results')} <strong>{search}</strong></span>
                        <button
                            onClick={() => {
                                setSearchParams(prev => {
                                    prev.delete('search');
                                    return prev;
                                });
                            }}
                            style={{
                                marginLeft: 'auto',
                                background: 'transparent',
                                border: 'none',
                                color: 'var(--color-text-secondary)',
                                cursor: 'pointer',
                                padding: '4px 8px'
                            }}
                            title={t('feed.clear_search')}
                        >
                            ✕
                        </button>
                    </div>
                )}
                <div className="feed-filters">
                    <div className="feed-type-toggles">
                        <button
                            className={`feed-toggle ${viewType === 'posts' ? 'active' : ''}`}
                            onClick={() => setViewType('posts')}
                        >
                            {t('feed.posts')}
                        </button>
                        <button
                            className={`feed-toggle ${viewType === 'comments' ? 'active' : ''}`}
                            onClick={() => setViewType('comments')}
                        >
                            {t('feed.comments')}
                        </button>
                        {viewType === 'posts' && (
                            <>
                                <button
                                    className={`feed-toggle ${!subscribed ? 'active' : ''}`}
                                    onClick={() => handleFeedTypeChange('global')}
                                >
                                    {t('feed.global')}
                                </button>
                                {user && (
                                    <button
                                        className={`feed-toggle ${subscribed ? 'active' : ''}`}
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
                              className={`feed-toggle ${!(searchParams.get('subscribed') === 'true') ? 'active' : ''}`}
                              onClick={() => { setSearchParams(prev => { prev.delete('subscribed'); return prev }) }}
                            >
                              {t('feed.global')}
                            </button>
                            {user && (
                              <button
                                className={`feed-toggle ${searchParams.get('subscribed') === 'true' ? 'active' : ''}`}
                                onClick={() => { setSearchParams(prev => { prev.set('subscribed', 'true'); return prev }) }}
                              >
                                {t('feed.subscribed')}
                              </button>
                            )}
                          </>
                        )}
                    </div>

                    {viewType === 'posts' && (
                        <div className="sort-selector">
                            <span className="sort-label">{t('feed.sort_by')}:</span>
                            <select
                                value={sort}
                                onChange={handleSortChange}
                                className="sort-select"
                            >
                                <option value="newest">{t('feed.sort_newest')}</option>
                                <option value="oldest">{t('feed.sort_oldest')}</option>
                                <option value="most_comments">{t('feed.sort_most_comments')}</option>
                                <option value="best">{t('feed.sort_best')}</option>
                            </select>
                        </div>
                    )}

                    {viewType === 'comments' && (
                        <div className="sort-selector">
                            <span className="sort-label">{t('feed.sort_by')}:</span>
                            <select
                                value={searchParams.get('sort') || 'newest'}
                                onChange={(e) => { setSearchParams(prev => { prev.set('sort', e.target.value); return prev }) }}
                                className="sort-select"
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

            <div className="feed-content">
                {viewType === 'posts' ? (
                    <>
                        {loading ? (
                            <div className="loading">{t('common.loading')}</div>
                        ) : (
                            <>
                                {posts.length === 0 ? (
                                    <div className="no-posts">{t('feed.no_posts')}</div>
                                ) : (
                                    <div className="posts-list">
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

                                <div className="pagination">
                                    {totalPages > 1 && (
                                        <>
                                            <button
                                                className="pagination-btn"
                                                disabled={page === 1}
                                                onClick={() => handlePageChange(page - 1)}
                                            >
                                                <span>←</span> <span className="pagination-text">{t('common.previous')}</span>
                                            </button>
                                            <span className="pagination-info">
                                                {t('common.page')} {page} {t('common.of')} {totalPages}
                                            </span>
                                            <button
                                                className="pagination-btn"
                                                disabled={page === totalPages}
                                                onClick={() => handlePageChange(page + 1)}
                                            >
                                                <span className="pagination-text">{t('common.next')}</span> <span>→</span>
                                            </button>
                                        </>
                                    )}
                                    <div className={`pagination-limit ${totalPages > 1 ? 'with-separator' : ''}`}>
                                        <label htmlFor="limit-select">{t('feed.posts_per_page')}:</label>
                                        <select
                                            id="limit-select"
                                            value={limit}
                                            onChange={handleLimitChange}
                                            className="limit-select"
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
                        onPageChange={(p) => { commentsManager.setPage(p); window.scrollTo(0,0); }}
                        onLimitChange={(newLimit) => commentsManager.setPageSize(newLimit)}
                        onCommentDelete={handleCommentDelete}
                        onCommentEdit={handleCommentEdit}
                        onCommentSave={handleCommentSave}
                        onCommentVote={() => {
                            // Solo para preservar scroll si fuera necesario, 
                            // pero CommentCard ya es optimista.
                        }}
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
