import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CommunitySelector } from '../../communities/components/CommunitySelector';
import { postsService } from '../services/posts.service';
import './CreatePostPage.css';

type TabType = 'post' | 'image' | 'link';

export const CreatePostPage: React.FC = () => {
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState<TabType>('post');
    const [selectedCommunity, setSelectedCommunity] = useState<string>('');
    const [title, setTitle] = useState('');
    const [body, setBody] = useState('');
    const [url, setUrl] = useState('');
    const [image, setImage] = useState<File | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);

        if (!selectedCommunity) {
            setError('Por favor selecciona una comunidad.');
            return;
        }

        if (!title.trim()) {
            setError('El título es obligatorio.');
            return;
        }

        const formData = new FormData();
        formData.append('title', title);
        formData.append('community', selectedCommunity);

        if (activeTab === 'post' && body) {
            formData.append('body', body);
        } else if (activeTab === 'image' && image) {
            formData.append('image', image);
        } else if (activeTab === 'link' && url) {
            formData.append('url', url);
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
        <div className="create-post-container">
            <div className="create-post-card">
                <div className="create-post-header">
                    <h1>Crear Nuevo Post</h1>
                    <p>Comparte algo interesante con la comunidad</p>
                </div>

                {error && (
                    <div className="error-message">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit}>
                    <div className="form-group community-selector-container">
                        <label>Comunidad</label>
                        <CommunitySelector
                            onSelect={setSelectedCommunity}
                            selectedCommunityId={selectedCommunity}
                        />
                    </div>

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
                            <input
                                type="file"
                                id="image"
                                className="form-file-input"
                                accept="image/*"
                                onChange={(e) => setImage(e.target.files ? e.target.files[0] : null)}
                            />
                            <p className="form-help-text">Sube una imagen para tu post (PNG, JPG, GIF)</p>
                            {image && <p className="form-help-text" style={{ color: 'var(--color-wasp-yellow)' }}>Seleccionado: {image.name}</p>}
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
                            <p className="form-help-text">Enlace a un sitio web externo</p>
                        </div>
                    )}

                    <div className="form-actions">
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="btn btn-primary"
                        >
                            {isSubmitting ? 'Publicando...' : '📝 Publicar Post'}
                        </button>
                        <button
                            type="button"
                            onClick={() => navigate('/')}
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
