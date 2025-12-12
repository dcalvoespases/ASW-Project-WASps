import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Post, postsService } from '../services/posts.service';
import { useAuthStore } from '@/app/store';
import { PostCard } from '../components/PostCard';
import './FeedPage.css';

export const PostDetailPage: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { user } = useAuthStore();
    const [post, setPost] = useState<Post | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchPost = async () => {
            if (!id) return;
            try {
                const data = await postsService.getPost(parseInt(id));
                setPost(data);
            } catch (err) {
                console.error("Failed to fetch post", err);
                setError("Failed to load post");
            } finally {
                setLoading(false);
            }
        };

        fetchPost();
    }, [id]);

    const handleDelete = async (postId: number) => {
        try {
            await postsService.deletePost(postId);
            navigate('/');
        } catch (err) {
            console.error("Failed to delete post", err);
            alert("Failed to delete post");
        }
    };

    const handleVote = async (postId: number, direction: 'up' | 'down') => {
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

    if (loading) return <div className="loading">Loading post...</div>;
    if (error || !post) return <div className="no-posts">{error || "Post not found"}</div>;

    return (
        <div className="post-detail-container">
            <Link to="/" className="btn-back">← Volver a los posts</Link>

            <div className="post-detail-card">
                <PostCard
                    post={post}
                    onVote={handleVote}
                    onDelete={handleDelete}
                    isDetail={true}
                />

                {/* Comments section placeholder - to be implemented */}
                <div style={{ marginTop: '20px', padding: '20px', backgroundColor: 'var(--color-surface)', borderRadius: '8px', border: '1px solid var(--color-border)' }}>
                    <h3>Comments ({post.comment_count})</h3>
                    <p style={{ color: 'var(--color-text-secondary)' }}>Comments section coming soon...</p>
                </div>
            </div>
        </div>
    );
};
