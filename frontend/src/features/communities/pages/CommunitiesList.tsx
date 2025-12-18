import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { communityService } from '../services/communityService'; 
import { Community } from '../types/types';
import { useAuthStore } from '@/app/store';
import styles from '../styles/CommunitiesList.module.css';
import defaultAvatar from '@/shared/assets/images/default_avatar.png';

export const CommunitiesList = () => {
  const { t } = useTranslation();
  const [communities, setCommunities] = useState<Community[]>([]);
  const [scope, setScope] = useState('local');
  const [sort, setSort] = useState<'alphabetical' | 'most_members' | 'most_posts' | 'newest'>('most_members');
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [limit, setLimit] = useState(10);
  const user = useAuthStore((state) => state.user);

  useEffect(() => {
    fetchData();
  }, [scope, sort, user, page, limit]);

  // Reset page when filters change
  useEffect(() => {
    setPage(1);
  }, [scope, sort, limit]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const data = await communityService.getAll({ 
        sort,
        subscribed: scope === 'suscritos',
        page,
        limit
      });
      setCommunities(data.results);
      setTotalPages(Math.ceil(data.count / limit));
    } catch (error) {
      console.error("Error cargando comunidades", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubscribe = async (slug: string) => {
    try {
      await communityService.subscribe(slug);
      fetchData(); // Recargar lista
    } catch (error) {
      console.error("Error al suscribirse", error);
    }
  };

  const handleUnsubscribe = async (slug: string) => {
    try {
      await communityService.unsubscribe(slug);
      fetchData(); // Recargar lista
    } catch (error) {
      console.error("Error al desuscribirse", error);
    }
  };

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setPage(newPage);
      window.scrollTo(0, 0);
    }
  };

  const handleLimitChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newLimit = parseInt(e.target.value, 10);
    setLimit(newLimit);
  };

  return (
    <div className={styles.container}>
        <div className={styles.pageHeader}> 
        <h1>{t('communities.title')}</h1>
        
        {/* Filtros */}
        <div className={styles.filtersBar}>
            <div className={styles.scopeButtons}>
            <button 
                type="button"
                className={`${styles.filterBtn} ${scope === 'local' ? styles.filterBtnActive : ''}`}
                onClick={() => setScope('local')}
            >
                {t('communities.local')}
            </button>
            <button 
                type="button"
                className={`${styles.filterBtn} ${scope === 'suscritos' ? styles.filterBtnActive : ''}`}
                onClick={() => setScope('suscritos')}
                disabled={!user}
                title={!user ? t('communities.login_to_subscribe') : ""}
            >
                {t('communities.subscribed')}
            </button>
            </div>

            <div className={styles.sortSelector}>
                <label htmlFor="sort">{t('communities.sort_by')}</label>
                <select 
                    id="sort"
                    className={styles.select}
                    name="sort"
                    value={sort}
                    onChange={(e) => setSort(e.target.value as any)}
                >
                    <option value="most_members">{t('communities.sort_most_members')}</option>
                    <option value="most_posts">{t('communities.sort_most_posts')}</option>
                    <option value="newest">{t('communities.sort_newest')}</option>
                    <option value="alphabetical">{t('communities.sort_alphabetical')}</option>
                </select>
            </div>
        </div>

        {/* Tabla */}
        <div className={styles.tableContainer}>
            {loading ? (
            <div className={styles.loadingContainer}>
                <p>{t('communities.loading')}</p>
            </div>
            ) : (
            <table className={styles.table}>
                <thead>
                <tr>
                    <th>{t('communities.table_name')}</th>
                    <th className={styles.centeredHeader}>{t('communities.table_subscribers')}</th>
                    <th className={styles.centeredHeader}>{t('communities.table_posts')}</th>
                    <th className={styles.centeredHeader}>{t('communities.table_comments')}</th>
                    <th className={styles.centeredHeader}>{t('communities.table_action')}</th>
                </tr>
                </thead>
                <tbody>
                {communities.length > 0 ? (
                    communities.map((community) => (
                    <tr key={community.id}>
                        <td className={styles.cellName}>
                        <img 
                            src={community.avatar_url || defaultAvatar} 
                            alt={`Avatar de ${community.name}`}
                            className={styles.avatar}
                            onError={(e) => {
                                e.currentTarget.src = defaultAvatar;
                            }}
                        />
                        <Link to={`/communities/${community.slug}`}>
                            <strong className={styles.blockStrong}>c/{community.name}</strong>
                            <span className={styles.displayName}>
                            {community.display_name}
                            </span>
                        </Link>
                        </td>

                        <td className={styles.centeredCell}>
                        {community.subscribers_count}
                        </td>

                        <td className={styles.centeredCell}>
                        {community.posts_count}
                        </td>

                        <td className={styles.centeredCell}>
                        {/* Asumo que post_count es correcto, o si tienes comments_count úsalo */}
                        {community.posts_count || 0} 
                        </td>

                        <td className={`${styles.cellAction} ${styles.centeredCell}`}>
                        {user && community.is_owner ? (
                            <button disabled className={`${styles.filterBtn} ${styles.adminBtn}`}>Admin</button>
                        ) : user && community.is_subscribed ? (
                            <button 
                            type="button"
                            className={`${styles.filterBtn} ${styles.subscribedBtn}`}
                            onClick={() => handleUnsubscribe(community.slug)}
                            >
                            {t('communities.joined')}
                            </button>
                        ) : user ? (
                            <button 
                            type="button"
                            className={`${styles.filterBtn} ${styles.subscribeBtn}`}
                            onClick={() => handleSubscribe(community.slug)}
                            >
                            {t('communities.join')}
                            </button>
                        ) : (
                            <Link to="/login" className={`${styles.filterBtn} ${styles.subscribeBtn}`}>
                            {t('communities.join')}
                            </Link>
                        )}
                        </td>
                    </tr>
                    ))
                ) : (
                    <tr>
                    <td colSpan={5}>
                        <div className={styles.emptyTableContainer}>
                        <p>{t('communities.no_communities')}</p>
                        </div>
                    </td>
                    </tr>
                )}
                </tbody>
            </table>
            )}
        </div>

        {/* Pagination */}
        {!loading && communities.length > 0 && (
          <div className={styles.pagination}>
            {totalPages > 1 && (
              <>
                <button
                  className={styles.paginationBtn}
                  disabled={page === 1}
                  onClick={() => handlePageChange(page - 1)}
                >
                  <span>←</span> <span className={styles.paginationText}>{t('common.previous')}</span>
                </button>
                <span className={styles.paginationInfo}>
                  {t('common.page')} {page} {t('common.of')} {totalPages}
                </span>
                <button
                  className={styles.paginationBtn}
                  disabled={page === totalPages}
                  onClick={() => handlePageChange(page + 1)}
                >
                  <span className={styles.paginationText}>{t('common.next')}</span> <span>→</span>
                </button>
              </>
            )}
            <div className={`${styles.paginationLimit} ${totalPages > 1 ? styles.withSeparator : ''}`}>
              <label htmlFor="limit-select">{t('communities.communities_per_page')}:</label>
              <select
                id="limit-select"
                value={limit}
                onChange={handleLimitChange}
                className={styles.limitSelect}
              >
                <option value="10">10</option>
                <option value="20">20</option>
                <option value="50">50</option>
              </select>
            </div>
          </div>
        )}
        </div>
    </div>
  );
};