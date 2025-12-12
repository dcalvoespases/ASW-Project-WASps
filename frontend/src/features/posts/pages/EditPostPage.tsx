import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { postsService } from '../services/posts.service';
import './CreatePostPage.css'; // Reusing styles

type TabType = 'post' | 'image' | 'link';

export const EditPostPage: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();

    const [activeTab, setActiveTab] = useState<TabType>('post');
    const [title, setTitle] = useState('');
    const [body, setBody] = useState('');
    const [url, setUrl] = useState('');
    const [image, setImage] = useState<File | null>(null);
    const [currentImageUrl, setCurrentImageUrl] = useState<string | null>(null);
    const [communityName, setCommunityName] = useState('');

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

                setTitle(post.title);
                setCommunityName(post.community_name);

                if (post.image) {
                    setActiveTab('image');
                    setCurrentImageUrl(post.image);
                } else if (post.url) {
                    setActiveTab('link');
                    setUrl(post.url);
                } else {
                    setActiveTab('post');
                    setBody(post.body || '');
                }
            } catch (err) {
                console.error("Failed to fetch post", err);
                setError("Failed to load post data.");
            } finally {
                setLoading(false);
            }
        };

        fetchPost();
    }, [id]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!id) return;

        setError(null);

        if (!title.trim()) {
            setError('El título es obligatorio.');
            return;
        }

        const formData = new FormData();
        formData.append('title', title);

        // We don't send community as it cannot be changed

        if (activeTab === 'post') {
            formData.append('body', body);
            // Clear others if backend supports it, or just send what's active
            formData.append('url', '');
        } else if (activeTab === 'image') {
            if (image) {
                formData.append('image', image);
            }
            // If no new image, backend should keep old one if we don't send 'image' key?
            // Or we might need to handle this specific backend logic.
            // For now assuming standard behavior: if file provided, update.
            formData.append('body', '');
            formData.append('url', '');
        } else if (activeTab === 'link') {
            formData.append('url', url);
            formData.append('body', '');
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
        <div className="create-post-container">
            <div className="create-post-card">
                <div className="create-post-header">
                    <h1>Editar Post</h1>
                    <p>Editando post en c/{communityName}</p>
                </div>

                <form onSubmit={handleSubmit}>
                    <div className="tabs-nav">
                        <button
                            type="button"
                            onClick={() => setActiveTab('post')}
                            className={`tab-btn ${activeTab === 'post' ? 'active' : ''}`}
                        >
                            📝 Post
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveTab('image')}
                            className={`tab-btn ${activeTab === 'image' ? 'active' : ''}`}
                        >
                            🖼️ Imagen/Video
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveTab('link')}
                            className={`tab-btn ${activeTab === 'link' ? 'active' : ''}`}
                        >
                            🔗 Enlace
                        </button>
                    </div>

                    <div className="form-group">
                        <label htmlFor="title">Título</label>
                        <input
                            type="text"
                            id="title"
                            className="form-input"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            maxLength={300}
                            placeholder="Un título descriptivo para tu post"
                        />
                        <p className="form-help-text">{title.length}/300</p>
                    </div>

                    {activeTab === 'post' && (
                        <div className="form-group">
                            <label htmlFor="body">Cuerpo (Opcional)</label>
                            <textarea
                                id="body"
                                className="form-textarea"
                                rows={8}
                                value={body}
                                onChange={(e) => setBody(e.target.value)}
                                placeholder="Contenido de texto para tu post"
                            />
                        </div>
                    )}

                    {activeTab === 'image' && (
                        <div className="form-group">
                            <label htmlFor="image">Imagen</label>
                            {currentImageUrl && !image && (
                                <div style={{ marginBottom: '10px' }}>
                                    <p className="form-help-text">Imagen actual:</p>
                                    <img src={currentImageUrl} alt="Current" style={{ maxHeight: '200px', borderRadius: '4px' }} />
                                </div>
                            )}
                            <input
                                type="file"
                                id="image"
                                className="form-file-input"
                                accept="image/*"
                                onChange={(e) => setImage(e.target.files ? e.target.files[0] : null)}
                            />
                            <p className="form-help-text">Sube una nueva imagen para reemplazar la actual (o deja vacío para mantenerla)</p>
                            {image && <p className="form-help-text" style={{ color: 'var(--color-wasp-yellow)' }}>Nueva imagen seleccionada: {image.name}</p>}
                        </div>
                    )}

                    {activeTab === 'link' && (
                        <div className="form-group">
                            <label htmlFor="url">URL</label>
                            <input
                                type="url"
                                id="url"
                                className="form-input"
                                value={url}
                                onChange={(e) => setUrl(e.target.value)}
                                placeholder="https://ejemplo.com"
                            />
                        </div>
                    )}

                    <div className="form-actions">
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="btn btn-primary"
                        >
                            {isSubmitting ? 'Guardando...' : '💾 Guardar Cambios'}
                        </button>
                        <button
                            type="button"
                            onClick={() => navigate(`/posts/${id}`)}
                            className="btn btn-secondary"
                        >
                            Cancelar
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};
