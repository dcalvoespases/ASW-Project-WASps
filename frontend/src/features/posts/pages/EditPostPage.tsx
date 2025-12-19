import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { postsService } from '../services/posts.service';
import { PostForm, PostFormValues } from '../components/PostForm';

export const EditPostPage: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { t } = useTranslation();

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
                    setError(t('post_form.error_no_permission'));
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
                setError(t('post_form.error_load_failed'));
            } finally {
                setLoading(false);
            }
        };

        fetchPost();
    }, [id, t]);

    const handleSubmit = async (formData: FormData) => {
        if (!id) return;
        setError(null);

        if (!formData.get('title')?.toString().trim()) {
            setError(t('post_form.error_title_required'));
            return;
        }

        try {
            setIsSubmitting(true);
            await postsService.updatePost(parseInt(id), formData);
            navigate(`/posts/${id}`);
        } catch (err: any) {
            console.error(err);
            const data = err.response?.data;
            setError(data?.message || t('post_form.error_update_failed'));
        } finally {
            setIsSubmitting(false);
        }
    };

    if (loading) return <div className="loading">{t('post_form.loading_data')}</div>;
    if (error && !initialValues) return <div className="error-message">{error}</div>;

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
