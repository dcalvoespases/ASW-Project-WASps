import React, { useEffect, useState } from 'react';
import { communitiesService, Community } from '../services/communities.service';

interface CommunitySelectorProps {
    onSelect: (communityId: string) => void;
    selectedCommunityId?: string;
}

export const CommunitySelector: React.FC<CommunitySelectorProps> = ({ onSelect, selectedCommunityId }) => {
    const [communities, setCommunities] = useState<Community[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');

    useEffect(() => {
        const fetchCommunities = async () => {
            try {
                const data = await communitiesService.getCommunities({ limit: 100 }); // Fetch enough for now
                setCommunities(data.results);
            } catch (error) {
                console.error("Failed to fetch communities", error);
            } finally {
                setLoading(false);
            }
        };
        fetchCommunities();
    }, []);

    const filteredCommunities = communities.filter(c =>
        c.name.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="community-selector">
            <label htmlFor="community-select" className="block text-sm font-medium text-gray-700 mb-1">
                Choose a community
            </label>
            <select
                id="community-select"
                value={selectedCommunityId || ''}
                onChange={(e) => onSelect(e.target.value)}
                className="block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2 border"
                disabled={loading}
            >
                <option value="" disabled>Select a community</option>
                {filteredCommunities.map((community) => (
                    <option key={community.id} value={community.slug}>
                        {community.name}
                    </option>
                ))}
            </select>
            {loading && <span className="text-xs text-gray-500">Loading communities...</span>}
        </div>
    );
};
