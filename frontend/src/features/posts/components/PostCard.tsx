import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Post } from '../types/post.types';
import { postsService } from '../services/posts.service';
import { useTranslation } from 'react-i18next';
import { TimeAgo } from '@/shared/components/TimeAgo';
import styles from '../styles/PostCard.module.css';

interface PostCardProps {
    post: Post;
    onVote?: (postId: number, direction: 'up' | 'down') => void;
    onDelete?: (postId: number) => void;
    onSave?: (postId: number) => void;
    isDetail?: boolean;
    isPreview?: boolean;
}

export const PostCard: React.FC<PostCardProps> = ({ post, onVote, onDelete, onSave, isDetail = false, isPreview = false }) => {
    const navigate = useNavigate();
    const { t } = useTranslation();

    // In preview mode, we always show full detail
    const showDetail = isDetail || isPreview;

    const handleVote = (e: React.MouseEvent, direction: 'up' | 'down') => {
        e.preventDefault();
        e.stopPropagation();
        if (isPreview) return;
        if (onVote) {
            onVote(post.id, direction);
        }
    };

    const handleEdit = (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (isPreview) return;
        navigate(`/posts/${post.id}/edit`);
    };

    const handleDelete = (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (isPreview) return;
        if (onDelete && confirm(t('common.confirm_delete'))) {
            onDelete(post.id);
        }
    };

    const handleSave = async (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (isPreview) return;
        if (onSave) {
            onSave(post.id);
        }
    };

    const handleCardClick = (e: React.MouseEvent) => {
        if (showDetail || isPreview) return;

        // Check if click was on an interactive element
        const target = e.target as HTMLElement;
        if (target.closest('a') || target.closest('button')) return;

        navigate(`/posts/${post.id}`);
    };

    return (
        <div
            className={`${styles.postCard} ${showDetail ? styles.postCardDetail : ''} ${isPreview ? styles.previewMode : ''}`}
            onClick={handleCardClick}
            style={!showDetail && !isPreview ? { cursor: 'pointer' } : {}}
        >
            <div className={styles.voteSection}>
                <button
                    className={`${styles.voteButton} ${styles.upvote} ${post.user_vote === 1 ? styles.voted : ''}`}
                    onClick={(e) => handleVote(e, 'up')}
                    aria-label="Upvote"
                    disabled={isPreview}
                    style={isPreview ? { cursor: 'default', opacity: 0.5 } : {}}
                >
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="18 15 12 9 6 15"></polyline></svg>
                </button>
                <span className={`${styles.voteCount} ${post.user_vote === 1 ? styles.up : post.user_vote === -1 ? styles.down : ''}`}>
                    {post.vote_score}
                </span>
                <button
                    className={`${styles.voteButton} ${styles.downvote} ${post.user_vote === -1 ? styles.voted : ''}`}
                    onClick={(e) => handleVote(e, 'down')}
                    aria-label="Downvote"
                    disabled={isPreview}
                    style={isPreview ? { cursor: 'default', opacity: 0.5 } : {}}
                >
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>
                </button>
            </div>

            <div className={styles.postContent}>
                <div className={styles.postTextContent}>
                    <div className={styles.postHeader}>
                        {isPreview ? (
                            <div className={styles.postAvatarLink} style={{ pointerEvents: 'none', opacity: 0.6 }}>
                                {post.user.avatar_url ? (
                                    <img src={post.user.avatar_url} alt={post.user.username} className={styles.postAvatar} />
                                ) : (
                                    <div className={styles.postAvatarPlaceholder}>{post.user.username.charAt(0).toUpperCase()}</div>
                                )}
                            </div>
                        ) : (
                            <Link to={`/users/${post.user.username}`} className={styles.postAvatarLink}>
                                {post.user.avatar_url ? (
                                    <img src={post.user.avatar_url} alt={post.user.username} className={styles.postAvatar} />
                                ) : (
                                    <div className={styles.postAvatarPlaceholder}>{post.user.username.charAt(0).toUpperCase()}</div>
                                )}
                            </Link>
                        )}

                        {isPreview ? (
                            <span className={styles.postAuthorLink} style={{ pointerEvents: 'none', opacity: 0.6 }}>
                                {post.user.name || post.user.username}
                            </span>
                        ) : (
                            <Link to={`/users/${post.user.username}`} className={styles.postAuthorLink}>
                                {post.user.name || post.user.username}
                            </Link>
                        )}

                        {isPreview ? (
                            <span className={styles.postCommunityLink}>@{post.community_name}</span>
                        ) : (
                            <Link to={`/communities/${post.community_slug}`} className={styles.postCommunityLink}>
                                @{post.community_name}
                            </Link>
                        )}

                        <span className={styles.postMetaDate}>
                            • <TimeAgo date={post.created_at} />
                        </span>
                    </div>

                    <div className={styles.postBodyContainer}>
                        {showDetail ? (
                            <h1 className={styles.postTitle} style={{ fontSize: '24px' }}>{post.title}</h1>
                        ) : (
                            <Link to={`/posts/${post.id}`} className={styles.postTitleLink}>
                                <h3 className={styles.postTitle}>{post.title}</h3>
                            </Link>
                        )}

                        {post.body && (
                            showDetail ? (
                                <div className={styles.postBody} style={{ whiteSpace: 'pre-wrap', marginBottom: '16px' }}>
                                    {post.body}
                                </div>
                            ) : (
                                <p className={styles.postPreview}>{post.body.substring(0, 150)}{post.body.length > 150 ? '...' : ''}</p>
                            )
                        )}

                        {post.url && (
                            isPreview ? (
                                <span className={styles.postLink} style={{ cursor: 'default' }}>{post.url}</span>
                            ) : (
                                <a href={post.url} target="_blank" rel="noopener noreferrer" className={styles.postLink}>{post.url}</a>
                            )
                        )}

                        {showDetail && post.image && (
                            <div className={styles.postImageFull} style={{ marginTop: '16px' }}>
                                <img src={post.image} alt={post.title} style={{ maxWidth: '100%', borderRadius: '8px' }} />
                            </div>
                        )}
                    </div>

                    <div className={styles.postFooter} style={isPreview ? { opacity: 0.6, pointerEvents: 'none' } : {}}>
                        {isPreview ? (
                            <button className={styles.commentsBtn} disabled>
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '4px' }}><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path></svg>
                                <span className={styles.commentCount}>{post.comment_count}</span>
                                <span className={styles.actionText}> {t('post.comments')}</span>
                            </button>
                        ) : (
                            <Link to={`/posts/${post.id}`} className={styles.commentsBtn}>
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '4px' }}><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path></svg>
                                <span className={styles.commentCount}>{post.comment_count}</span>
                                <span className={styles.actionText}> {t('post.comments')}</span>
                            </Link>
                        )}

                        <button className={`${styles.postAction} ${styles.saveButton} ${post.is_saved ? styles.saved : ''}`} onClick={handleSave} disabled={isPreview}>
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '4px' }}><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path></svg>
                            <span className={styles.actionText}>{post.is_saved ? t('post.saved') : t('post.save')}</span>
                        </button>

                        {post.is_owner && (
                            <>
                                <button
                                    className={`${styles.postAction} ${styles.editButton}`}
                                    onClick={handleEdit}
                                    disabled={isPreview}
                                >
                                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '4px' }}><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
                                    <span className={styles.actionText}>{t('post.edit')}</span>
                                </button>
                                <button
                                    className={`${styles.postAction} ${styles.deleteButton}`}
                                    onClick={handleDelete}
                                    disabled={isPreview}
                                >
                                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '4px' }}><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>
                                    <span className={styles.actionText}>{t('post.delete')}</span>
                                </button>
                            </>
                        )}
                    </div>
                </div>

                {!showDetail && post.image && (
                    <div className={styles.postThumbnail}>
                        <img src={post.image} alt={post.title} />
                    </div>
                )}
            </div>
        </div>
    );
};

