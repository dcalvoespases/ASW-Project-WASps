import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Post } from '../services/posts.service';
import './PostCard.css';

interface PostCardProps {
    post: Post;
    onVote?: (postId: number, direction: 'up' | 'down') => void;
    onDelete?: (postId: number) => void;
    isDetail?: boolean;
}

export const PostCard: React.FC<PostCardProps> = ({ post, onVote, onDelete, isDetail = false }) => {
    const navigate = useNavigate();

    const handleVote = (e: React.MouseEvent, direction: 'up' | 'down') => {
        e.preventDefault();
        e.stopPropagation();
        if (onVote) {
            onVote(post.id, direction);
        }
    };

    const handleEdit = (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        navigate(`/posts/${post.id}/edit`);
    };

    const handleDelete = (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (onDelete && confirm("Are you sure you want to delete this post? This action cannot be undone.")) {
            onDelete(post.id);
        }
    };

    return (
        <div className={`post-card ${isDetail ? 'post-card-detail' : ''}`}>
            <div className="vote-section">
                <button
                    className={`vote-button upvote ${post.user_vote === 1 ? 'voted' : ''}`}
                    onClick={(e) => handleVote(e, 'up')}
                    aria-label="Upvote"
                >
                    ▲
                </button>
                <span className={`vote-count ${post.user_vote === 1 ? 'up' : post.user_vote === -1 ? 'down' : ''}`}>
                    {post.vote_score}
                </span>
                <button
                    className={`vote-button downvote ${post.user_vote === -1 ? 'voted' : ''}`}
                    onClick={(e) => handleVote(e, 'down')}
                    aria-label="Downvote"
                >
                    ▼
                </button>
            </div>

            <div className="post-content">
                <div className="post-header">
                    <Link to={`/communities/${post.community_slug}`} className="post-community">
                        c/{post.community_name}
                    </Link>
                    <span className="post-meta">
                        • Posted by <span className="post-author">u/{post.user.username}</span>
                        • {new Date(post.created_at).toLocaleDateString()}
                    </span>
                </div>

                <div className="post-main">
                    <div className="post-body-container">
                        {isDetail ? (
                            <h1 className="post-title" style={{ fontSize: '24px' }}>{post.title}</h1>
                        ) : (
                            <Link to={`/posts/${post.id}`} className="post-title-link">
                                <h3 className="post-title">{post.title}</h3>
                            </Link>
                        )}

                        {post.body && (
                            isDetail ? (
                                <div className="post-body" style={{ whiteSpace: 'pre-wrap', marginBottom: '16px' }}>
                                    {post.body}
                                </div>
                            ) : (
                                <p className="post-preview">{post.body.substring(0, 150)}{post.body.length > 150 ? '...' : ''}</p>
                            )
                        )}

                        {post.url && <a href={post.url} target="_blank" rel="noopener noreferrer" className="post-link">{post.url}</a>}

                        {isDetail && post.image && (
                            <div className="post-image-full" style={{ marginTop: '16px' }}>
                                <img src={post.image} alt={post.title} style={{ maxWidth: '100%', borderRadius: '8px' }} />
                            </div>
                        )}
                    </div>

                    {!isDetail && post.image && (
                        <div className="post-thumbnail">
                            <img src={post.image} alt={post.title} />
                        </div>
                    )}
                </div>

                <div className="post-footer">
                    <Link to={`/posts/${post.id}`} className="comments-btn">
                        💬 {post.comment_count} Comments
                    </Link>
                    <button className="post-action share-button">
                        Share
                    </button>
                    <button className={`post-action save-button ${post.is_saved ? 'saved' : ''}`}>
                        {post.is_saved ? 'Saved' : 'Save'}
                    </button>

                    {post.is_owner && (
                        <>
                            <button
                                className="post-action edit-button"
                                onClick={handleEdit}
                            >
                                ✎ Edit
                            </button>
                            <button
                                className="post-action delete-button"
                                onClick={handleDelete}
                            >
                                🗑 Delete
                            </button>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
};
