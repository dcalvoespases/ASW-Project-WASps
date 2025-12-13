import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { postsService } from '../services/posts.service';
import { PostForm, PostFormValues } from '../components/PostForm';

export const EditPostPage: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();

    const [initialValues, setInitialValues] = useState<PostFormValues | undefined>(undefined);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        const fetchPost = async () => {
            if (!id) return;
            try {
                const post = await postsService.getPost(parseInt(id));

                if (!post.is_owner) {
                    setError("You don't have permission to edit this post.");
                    return;
                }

                setInitialValues({
                    title: post.title,
                    body: post.body || '',
                    url: post.url || '',
                    image: post.image || null,
                    communityId: post.community.toString(),
                    communityName: post.community_name
                });

            } catch (err) {
                console.error("Failed to fetch post", err);
                setError("Failed to load post data.");
            } finally {
                setLoading(false);
            }
        };

        fetchPost();
    }, [id]);

    const handleSubmit = async (formData: FormData) => {
        if (!id) return;
        setError(null);

        if (!formData.get('title')?.toString().trim()) {
            setError('El título es obligatorio.');
            return;
        }

        try {
            setIsSubmitting(true);
            await postsService.updatePost(parseInt(id), formData);
            navigate(`/posts/${id}`);
        } catch (err: any) {
            console.error(err);
            const data = err.response?.data;
            setError(data?.message || 'Error al actualizar el post.');
        } finally {
            setIsSubmitting(false);
        }
    };

    if (loading) return <div className="loading">Loading post data...</div>;
    if (error) return <div className="error-message">{error}</div>;

    return (
        <PostForm 
            mode="edit"
            initialValues={initialValues}
            onSubmit={handleSubmit}
            isSubmitting={isSubmitting}
            error={error}
        />
    );
};
