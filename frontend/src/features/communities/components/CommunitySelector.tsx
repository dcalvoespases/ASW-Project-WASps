import React, { useEffect, useState } from 'react';
import { communitiesService, Community } from '../services/communities.service';

interface CommunitySelectorProps {
    onSelect: (communityId: string) => void;
    selectedCommunityId?: string;
}

export const CommunitySelector: React.FC<CommunitySelectorProps> = ({ onSelect, selectedCommunityId }) => {
    const [communities, setCommunities] = useState<Community[]>([]);
    const [loading, setLoading] = useState(true);
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const [searchTerm, setSearchTerm] = useState('');

    useEffect(() => {
        const fetchCommunities = async () => {
            try {
                const data = await communitiesService.getCommunities({ limit: 100 });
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
            <select
                id="community-select"
                value={selectedCommunityId || ''}
                onChange={(e) => onSelect(e.target.value)}
                disabled={loading}
                className="form-select" // Added class for potential global styling if needed, but parent handles it mostly
            >
                <option value="" disabled>Selecciona una comunidad</option>
                {filteredCommunities.map((community) => (
                    <option key={community.id} value={community.id}>
                        {community.name}
                    </option>
                ))}
            </select>
            {loading && <span style={{ fontSize: '12px', color: 'var(--color-text-secondary)' }}>Cargando comunidades...</span>}
        </div>
    );
};
