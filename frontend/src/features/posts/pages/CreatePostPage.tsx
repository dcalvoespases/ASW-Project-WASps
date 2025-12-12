import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CommunitySelector } from '../../communities/components/CommunitySelector';
import { postsService } from '../services/posts.service';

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
            setError('Please select a community.');
            return;
        }

        if (!title.trim()) {
            setError('Title is required.');
            return;
        }

        const formData = new FormData();
        formData.append('title', title);
        formData.append('community_slug', selectedCommunity);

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
            setError(err.response?.data?.message || 'Failed to create post.');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="max-w-3xl mx-auto py-8 px-4">
            <div className="border-b border-gray-200 pb-4 mb-6">
                <h1 className="text-2xl font-bold text-gray-900">Create a post</h1>
            </div>

            <div className="mb-6">
                <CommunitySelector
                    onSelect={setSelectedCommunity}
                    selectedCommunityId={selectedCommunity}
                />
            </div>

            <div className="bg-white shadow sm:rounded-lg overflow-hidden">
                <div className="border-b border-gray-200">
                    <nav className="-mb-px flex" aria-label="Tabs">
                        <button
                            onClick={() => setActiveTab('post')}
                            className={`${activeTab === 'post'
                                    ? 'border-indigo-500 text-indigo-600'
                                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                                } w-1/3 py-4 px-1 text-center border-b-2 font-medium text-sm flex items-center justify-center`}
                        >
                            <span className="mr-2">📝</span> Post
                        </button>
                        <button
                            onClick={() => setActiveTab('image')}
                            className={`${activeTab === 'image'
                                    ? 'border-indigo-500 text-indigo-600'
                                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                                } w-1/3 py-4 px-1 text-center border-b-2 font-medium text-sm flex items-center justify-center`}
                        >
                            <span className="mr-2">🖼️</span> Image & Video
                        </button>
                        <button
                            onClick={() => setActiveTab('link')}
                            className={`${activeTab === 'link'
                                    ? 'border-indigo-500 text-indigo-600'
                                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                                } w-1/3 py-4 px-1 text-center border-b-2 font-medium text-sm flex items-center justify-center`}
                        >
                            <span className="mr-2">🔗</span> Link
                        </button>
                    </nav>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-6">
                    {error && (
                        <div className="bg-red-50 border-l-4 border-red-400 p-4">
                            <div className="flex">
                                <div className="ml-3">
                                    <p className="text-sm text-red-700">{error}</p>
                                </div>
                            </div>
                        </div>
                    )}

                    <div>
                        <label htmlFor="title" className="sr-only">Title</label>
                        <input
                            type="text"
                            name="title"
                            id="title"
                            className="block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm p-2 border"
                            placeholder="Title"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            maxLength={300}
                        />
                        <p className="mt-1 text-right text-xs text-gray-500">{title.length}/300</p>
                    </div>

                    {activeTab === 'post' && (
                        <div>
                            <label htmlFor="body" className="sr-only">Body</label>
                            <textarea
                                id="body"
                                name="body"
                                rows={8}
                                className="block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm p-2 border"
                                placeholder="Text (optional)"
                                value={body}
                                onChange={(e) => setBody(e.target.value)}
                            />
                        </div>
                    )}

                    {activeTab === 'image' && (
                        <div className="flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-md">
                            <div className="space-y-1 text-center">
                                <svg
                                    className="mx-auto h-12 w-12 text-gray-400"
                                    stroke="currentColor"
                                    fill="none"
                                    viewBox="0 0 48 48"
                                    aria-hidden="true"
                                >
                                    <path
                                        d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02"
                                        strokeWidth={2}
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                    />
                                </svg>
                                <div className="flex text-sm text-gray-600">
                                    <label
                                        htmlFor="file-upload"
                                        className="relative cursor-pointer bg-white rounded-md font-medium text-indigo-600 hover:text-indigo-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-indigo-500"
                                    >
                                        <span>Upload a file</span>
                                        <input
                                            id="file-upload"
                                            name="file-upload"
                                            type="file"
                                            className="sr-only"
                                            accept="image/*"
                                            onChange={(e) => setImage(e.target.files ? e.target.files[0] : null)}
                                        />
                                    </label>
                                    <p className="pl-1">or drag and drop</p>
                                </div>
                                <p className="text-xs text-gray-500">PNG, JPG, GIF up to 10MB</p>
                                {image && <p className="text-sm text-green-600 mt-2">Selected: {image.name}</p>}
                            </div>
                        </div>
                    )}

                    {activeTab === 'link' && (
                        <div>
                            <label htmlFor="url" className="sr-only">URL</label>
                            <input
                                type="url"
                                name="url"
                                id="url"
                                className="block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm p-2 border"
                                placeholder="Url"
                                value={url}
                                onChange={(e) => setUrl(e.target.value)}
                            />
                        </div>
                    )}

                    <div className="flex justify-end space-x-3">
                        <button
                            type="button"
                            onClick={() => navigate('/')}
                            className="inline-flex justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-indigo-700 bg-indigo-100 hover:bg-indigo-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className={`inline-flex justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 ${isSubmitting ? 'opacity-75 cursor-not-allowed' : ''}`}
                        >
                            {isSubmitting ? 'Posting...' : 'Post'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};
