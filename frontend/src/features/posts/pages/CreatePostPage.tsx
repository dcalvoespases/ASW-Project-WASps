import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { postsService } from '../services/posts.service';
import { PostForm } from '../components/PostForm';

export const CreatePostPage: React.FC = () => {
    const navigate = useNavigate();
    const [error, setError] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmit = async (formData: FormData) => {
        setError(null);

        // Validate community is selected (PostForm handles title validation implicitly via required, but we can double check)
        if (!formData.get('community')) {
            setError('Por favor selecciona una comunidad.');
            return;
        }

        if (!formData.get('title')?.toString().trim()) {
            setError('El título es obligatorio.');
            return;
        }

        try {
            setIsSubmitting(true);
            const newPost = await postsService.createPost(formData);
            navigate(`/posts/${newPost.id}`);
        } catch (err: any) {
            console.error(err);
            const data = err.response?.data;
            if (data?.errors) {
                const errorMessages = Object.entries(data.errors)
                    .map(([key, val]) => `${key}: ${Array.isArray(val) ? val.join(', ') : val}`)
                    .join('\n');
                setError(errorMessages);
            } else {
                setError(data?.message || 'Error al crear el post.');
            }
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <PostForm 
            mode="create"
            onSubmit={handleSubmit}
            isSubmitting={isSubmitting}
            error={error}
        />
    );
};
