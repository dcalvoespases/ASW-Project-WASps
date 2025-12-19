import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { communityService } from '../services/communityService';
import { Community } from '../types/types';
import '../styles/CommunitySelector.css';

interface CommunitySelectorProps {
    onSelect: (communityId: string, communityName?: string) => void;
    selectedCommunityId?: string;
}

export const CommunitySelector: React.FC<CommunitySelectorProps> = ({ onSelect, selectedCommunityId }) => {
    const { t } = useTranslation();
    const [communities, setCommunities] = useState<Community[]>([]);
    const [loading, setLoading] = useState(true);
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const [searchTerm, setSearchTerm] = useState('');    useEffect(() => {
        const fetchCommunities = async () => {
            try {
                const data = await communityService.getAll({ limit: 100 });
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
                onChange={(e) => {
                    const id = e.target.value;
                    const name = communities.find(c => c.id.toString() === id)?.name;
                    onSelect(id, name);
                }}
                disabled={loading}
                className="form-select"
            >
                <option value="" disabled>{t('community_selector.select_placeholder')}</option>
                {filteredCommunities.map((community) => (
                    <option key={community.id} value={community.id}>
                        {community.name}
                    </option>
                ))}
            </select>
            {loading && <span className="community-selector-loading">{t('community_selector.loading')}</span>}
        </div>
    );
};
