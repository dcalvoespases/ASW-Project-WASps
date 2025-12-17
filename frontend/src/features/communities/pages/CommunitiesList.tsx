import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { communityService } from '../services/communityService'; 
import { Community } from '../types/types';
import { useAuthStore } from '@/app/store';
import { CommunityCard } from '../components/CommunityCard';
import '../styles/CommunitiesList.css';

export const CommunitiesList = () => {
  const { t } = useTranslation();
  const [communities, setCommunities] = useState<Community[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchParams, setSearchParams] = useSearchParams();
  const user = useAuthStore((state) => state.user);

  // Get params from URL or defaults
  const sort = searchParams.get('sort') || 'newest';
  const subscribed = searchParams.get('subscribed') === 'true';

  useEffect(() => {
    fetchData();
  }, [sort, subscribed, user]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const data = await communityService.getAll({ 
        sort: sort as any,
        subscribed: subscribed && !!user
      });
      setCommunities(data.results);
    } catch (error) {
      console.error("Error cargando comunidades", error);
    } finally {
      setLoading(false);
    }
  };

  const handleFeedTypeChange = (type: 'local' | 'subscribed') => {
    setSearchParams(prev => {
      if (type === 'subscribed') {
        prev.set('subscribed', 'true');
      } else {
        prev.delete('subscribed');
      }
      return prev;
    });
  };

  const handleSortChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newSort = e.target.value;
    setSearchParams(prev => {
      prev.set('sort', newSort);
      return prev;
    });
  };

  const handleSubscribe = async (slug: string) => {
    try {
      await communityService.subscribe(slug);
      fetchData();
    } catch (error) {
      console.error("Error al suscribirse", error);
    }
  };

  const handleUnsubscribe = async (slug: string) => {
    try {
      await communityService.unsubscribe(slug);
      fetchData();
    } catch (error) {
      console.error("Error al desuscribirse", error);
    }
  };

  return (
    <div className="communities-page">
      <div className="communities-header">
        <h1 className="communities-title">{t('communities.title')}</h1>
        
        <div className="communities-filters">
          <div className="feed-type-toggles">
            <button
              className={`feed-toggle ${!subscribed ? 'active' : ''}`}
              onClick={() => handleFeedTypeChange('local')}
            >
              {t('communities.local')}
            </button>
            {user && (
              <button
                className={`feed-toggle ${subscribed ? 'active' : ''}`}
                onClick={() => handleFeedTypeChange('subscribed')}
              >
                {t('communities.subscribed')}
              </button>
            )}
          </div>

          <div className="sort-selector">
            <span className="sort-label">{t('communities.sort_by')}</span>
            <select
              value={sort}
              onChange={handleSortChange}
              className="sort-select"
            >
              <option value="newest">{t('communities.sort_newest')}</option>
              <option value="oldest">{t('communities.sort_oldest')}</option>
              <option value="most_comments">{t('communities.sort_most_comments')}</option>
              <option value="best">{t('communities.sort_best')}</option>
            </select>
          </div>
        </div>
      </div>

      <div className="communities-content">
        {loading ? (
          <div className="loading">{t('communities.loading')}</div>
        ) : communities.length === 0 ? (
          <div className="no-communities">{t('communities.no_communities')}</div>
        ) : (
          <div className="communities-grid">
            {communities.map((community) => (
              <CommunityCard
                key={community.id}
                community={community}
                onSubscribe={handleSubscribe}
                onUnsubscribe={handleUnsubscribe}
                isAuthenticated={!!user}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};