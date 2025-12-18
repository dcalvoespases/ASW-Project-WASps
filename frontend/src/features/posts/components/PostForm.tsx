import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { CommunitySelector } from '../../communities/components/CommunitySelector';
import { Post } from '../types/post.types';
import { PostCard } from './PostCard';
import { useAuthStore } from '@/app/store';
import styles from '../styles/PostForm.module.css';

type TabType = 'post' | 'image' | 'link';

export interface PostFormValues {
    title: string;
    body: string;
    url: string;
    image: string | null; // URL of existing image
    communityId: string;
    communityName: string;
}

interface PostFormProps {
    mode: 'create' | 'edit';
    initialValues?: PostFormValues;
    onSubmit: (formData: FormData) => Promise<void>;
    isSubmitting: boolean;
    error: string | null;
}

export const PostForm: React.FC<PostFormProps> = ({
    mode,
    initialValues,
    onSubmit,
    isSubmitting,
    error
}) => {
    const navigate = useNavigate();
    const { user } = useAuthStore();
    const { t } = useTranslation();
    const fileInputRef = useRef<HTMLInputElement>(null);

    const [activeTab, setActiveTab] = useState<TabType>('post');
    const [selectedCommunity, setSelectedCommunity] = useState<string>('');
    const [selectedCommunityName, setSelectedCommunityName] = useState<string>('');
    const [title, setTitle] = useState('');
    const [body, setBody] = useState('');
    const [url, setUrl] = useState('');
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [previewImage, setPreviewImage] = useState<string | undefined>(undefined);
    const [currentImageUrl, setCurrentImageUrl] = useState<string | null>(null);

    // Initialize form with initialValues
    useEffect(() => {
        if (initialValues) {
            setTitle(initialValues.title || '');
            setBody(initialValues.body || '');
            setUrl(initialValues.url || '');
            setSelectedCommunity(initialValues.communityId || '');
            setSelectedCommunityName(initialValues.communityName || '');
            setCurrentImageUrl(initialValues.image || null);

            if (initialValues.image) {
                setActiveTab('image');
            } else if (initialValues.url) {
                setActiveTab('link');
            } else {
                setActiveTab('post');
            }
        }
    }, [initialValues]);

    // Handle image preview
    useEffect(() => {
        if (imageFile) {
            const objectUrl = URL.createObjectURL(imageFile);
            setPreviewImage(objectUrl);
            return () => URL.revokeObjectURL(objectUrl);
        } else if (currentImageUrl) {
            setPreviewImage(currentImageUrl);
        } else {
            setPreviewImage(undefined);
        }
    }, [imageFile, currentImageUrl]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        const formData = new FormData();
        formData.append('title', title);

        // Always append community, for both create and edit
        formData.append('community', selectedCommunity);

        if (body) formData.append('body', body);
        if (imageFile) formData.append('image', imageFile);
        if (url) formData.append('url', url);

        onSubmit(formData);
    };

    const previewPost: Post = {
        id: 0,
        title: title || t('post_form.preview_title'),
        body: body,
        image: previewImage,
        url: url,
        created_at: new Date().toISOString(),
        community: parseInt(selectedCommunity) || 0,
        community_name: selectedCommunityName || t('post_form.community_placeholder'),
        community_slug: 'preview',
        user: user ? { id: user.id, username: user.username, avatar: user.avatar } : { id: 0, username: 'usuario' },
        vote_score: 0,
        user_vote: 0,
        comment_count: 0,
        is_owner: true,
        is_saved: false
    };

    return (
        <div className={styles.postFormContainer}>
            <div className={styles.postFormHeader}>
                <h1>{mode === 'create' ? t('post_form.create_title') : t('post_form.edit_title')}</h1>
                <p>{mode === 'create' ? t('post_form.create_subtitle') : t('post_form.edit_subtitle', { community: selectedCommunityName })}</p>
            </div>

            <div className={styles.postFormLayout}>
                <div className={styles.formSection}>
                    <div className={styles.previewLabel}>{t('post_form.editor')}</div>
                    <div className={styles.postFormCard}>
                        {error && (
                            <div className={styles.errorMessage}>
                                {error}
                            </div>
                        )}

                        <form onSubmit={handleSubmit}>
                            <div className={`${styles.formGroup} ${styles.communitySelectorContainer}`}>
                                <label>{t('post_form.community')}</label>
                                <CommunitySelector
                                    onSelect={(id, name) => {
                                        setSelectedCommunity(id);
                                        if (name) setSelectedCommunityName(name);
                                    }}
                                    selectedCommunityId={selectedCommunity}
                                />
                            </div>

                            <div className={styles.tabsNav}>
                                <button
                                    type="button"
                                    onClick={() => setActiveTab('post')}
                                    className={`${styles.tabBtn} ${activeTab === 'post' ? styles.active : ''}`}
                                >
                                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                                        <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                                    </svg>
                                    {t('post_form.tab_post')}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setActiveTab('image')}
                                    className={`${styles.tabBtn} ${activeTab === 'image' ? styles.active : ''}`}
                                >
                                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                        <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                                        <circle cx="8.5" cy="8.5" r="1.5"></circle>
                                        <polyline points="21 15 16 10 5 21"></polyline>
                                    </svg>
                                    {t('post_form.tab_image')}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setActiveTab('link')}
                                    className={`${styles.tabBtn} ${activeTab === 'link' ? styles.active : ''}`}
                                >
                                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path>
                                        <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path>
                                    </svg>
                                    {t('post_form.tab_link')}
                                </button>
                            </div>

                            <div className={styles.formGroup}>
                                <label htmlFor="title">{t('post_form.title')}</label>
                                <input
                                    type="text"
                                    id="title"
                                    className={styles.formInput}
                                    value={title}
                                    onChange={(e) => setTitle(e.target.value)}
                                    maxLength={300}
                                    placeholder={t('post_form.title_placeholder')}
                                />
                                <p className={styles.formCharCount}>{title.length}/300</p>
                            </div>

                            {activeTab === 'post' && (
                                <div className={styles.formGroup}>
                                    <label htmlFor="body">{t('post_form.body')}</label>
                                    <textarea
                                        id="body"
                                        className={styles.formTextarea}
                                        rows={8}
                                        value={body}
                                        onChange={(e) => setBody(e.target.value)}
                                        placeholder={t('post_form.body_placeholder')}
                                    />
                                </div>
                            )}

                            {activeTab === 'image' && (
                                <div className={styles.formGroup}>
                                    <label htmlFor="image">{t('post_form.image')}</label>
                                    {currentImageUrl && !imageFile && (
                                        <div style={{ marginBottom: '10px' }}>
                                            <p className={styles.formHelpText}>{t('post_form.current_image')}</p>
                                            <img src={currentImageUrl} alt="Current" style={{ maxHeight: '200px', borderRadius: '4px' }} />
                                        </div>
                                    )}
                                    <input
                                        type="file"
                                        id="image"
                                        ref={fileInputRef}
                                        className={styles.formFileInput}
                                        accept="image/*"
                                        onChange={(e) => setImageFile(e.target.files ? e.target.files[0] : null)}
                                    />
                                    <p className={styles.formHelpText}>
                                        {mode === 'edit' && currentImageUrl
                                            ? t('post_form.replace_image_help')
                                            : t('post_form.upload_image_help')}
                                    </p>
                                    {imageFile && (
                                        <div style={{ marginTop: '10px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                                            <p className={styles.formHelpText} style={{ color: 'var(--color-wasp-yellow)', margin: 0 }}>{t('post_form.selected')}: {imageFile.name}</p>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setImageFile(null);
                                                    if (fileInputRef.current) fileInputRef.current.value = '';
                                                }}
                                                className={`${styles.btn} ${styles.btnDanger} ${styles.btnSm}`}
                                            >
                                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                                    <line x1="18" y1="6" x2="6" y2="18"></line>
                                                    <line x1="6" y1="6" x2="18" y2="18"></line>
                                                </svg>
                                                {t('common.remove')}
                                            </button>
                                        </div>
                                    )}
                                </div>
                            )}

                            {activeTab === 'link' && (
                                <div className={styles.formGroup}>
                                    <label htmlFor="url">{t('post_form.url')}</label>
                                    <input
                                        type="url"
                                        id="url"
                                        className={styles.formInput}
                                        value={url}
                                        onChange={(e) => setUrl(e.target.value)}
                                        placeholder="https://example.com"
                                    />
                                    <p className={styles.formHelpText}>{t('post_form.url_help')}</p>
                                </div>
                            )}

                            <div className={styles.formActions}>
                                <button
                                    type="submit"
                                    disabled={isSubmitting}
                                    className={`${styles.btn} ${styles.btnPrimary}`}
                                >
                                    {isSubmitting ? (mode === 'create' ? t('common.saving') : t('common.saving')) : (
                                        <>
                                            {mode === 'create' ? (
                                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                                    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                                                    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                                                </svg>
                                            ) : (
                                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                                    <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"></path>
                                                    <polyline points="17 21 17 13 7 13 7 21"></polyline>
                                                    <polyline points="7 3 7 8 15 8"></polyline>
                                                </svg>
                                            )}
                                            {mode === 'create' ? t('post_form.submit') : t('common.save')}
                                        </>
                                    )}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => navigate(mode === 'create' ? '/' : -1)}
                                    className={`${styles.btn} ${styles.btnSecondary}`}
                                >
                                    {t('common.cancel')}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>

                <div className={styles.previewSection}>
                    <div className={styles.previewLabel}>{t('post_form.preview')}</div>
                    <PostCard post={previewPost} isPreview={true} />
                </div>
            </div>
        </div>
    );
};

