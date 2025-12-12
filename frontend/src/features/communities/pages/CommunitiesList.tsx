import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { communityService } from '../services/communityService'; 
import { Community } from '../types';
import { useAuthStore } from '@/app/store';
import styles from '../styles/CommunitiesList.module.css';
import defaultAvatar from '@/shared/assets/images/default_avatar.png';

export const CommunitiesList = () => {
  const [communities, setCommunities] = useState<Community[]>([]);
  const [scope, setScope] = useState('local');
  const [sort, setSort] = useState('miembros');
  const [loading, setLoading] = useState(true);
  const user = useAuthStore((state) => state.user);

  useEffect(() => {
    fetchData();
  }, [scope, sort]);

  const fetchData = async () => {
    setLoading(true);
    try {
      let sortParam: string;
      switch(sort) {
        case 'miembros':
          sortParam = 'most_members';
          break;
        case 'publicaciones':
          sortParam = 'most_posts';
          break;
        case 'nuevo':
          sortParam = 'newest';
          break;
        case 'alfabetico':
          sortParam = 'alphabetical';
          break;
        default:
          sortParam = 'most_members';
      }

      const data = await communityService.getAll({ 
        sort: sortParam as any,
        subscribed: scope === 'suscritos'
      });
      setCommunities(data.results);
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

  return (
    // CAMBIO 1: Usar styles.pageHeader en lugar de "page-header"
    <div className={styles.container}>
        <div className={styles.pageHeader}> 
        <h1>Explorar Comunidades</h1>
        
        {/* Filtros */}
        <div className={styles.filtersBar}>
            <div className={styles.scopeButtons}>
            <button 
                type="button"
                // CAMBIO 2: Lógica condicional con estilos modulares
                className={`${styles.filterBtn} ${scope === 'local' ? styles.filterBtnActive : ''}`}
                onClick={() => setScope('local')}
            >
                Local
            </button>
            <button 
                type="button"
                className={`${styles.filterBtn} ${scope === 'suscritos' ? styles.filterBtnActive : ''}`}
                onClick={() => setScope('suscritos')}
                disabled={!user}
                title={!user ? "Inicia sesión para ver tus suscripciones" : ""}
            >
                Suscrito
            </button>
            </div>

            <div className={styles.sortSelector}>
                <label htmlFor="sort">Ordenar:</label>
                <select 
                id="sort"
                className={styles.select}
                name="sort"
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                >
                <option value="miembros">Más Miembros</option>
                <option value="publicaciones">Más Publicaciones</option>
                <option value="nuevo">Nuevas</option>
                <option value="alfabetico">Alfabético (A-Z)</option>
                </select>
            </div>
        </div>

        {/* Tabla */}
        <div className={styles.tableContainer}>
            {loading ? (
            <div style={{ padding: '20px', textAlign: 'center', color: '#aaa' }}>
                <p>Cargando comunidades...</p>
            </div>
            ) : (
            <table className={styles.table}>
                <thead>
                <tr>
                    <th>Nombre</th>
                    <th style={{ textAlign: 'center' }}>Suscriptores</th>
                    <th style={{ textAlign: 'center' }}>Publicaciones</th>
                    <th style={{ textAlign: 'center' }}>Comentarios</th>
                    <th style={{ textAlign: 'center' }}>Acción</th>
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
                            <strong style={{ display: 'block' }}>c/{community.name}</strong>
                            <span className={styles.displayName}>
                            {community.display_name}
                            </span>
                        </Link>
                        </td>

                        <td style={{ textAlign: 'center' }}>
                        {community.subscribers_count}
                        </td>

                        <td style={{ textAlign: 'center' }}>
                        {community.posts_count}
                        </td>

                        <td style={{ textAlign: 'center' }}>
                        {/* Asumo que post_count es correcto, o si tienes comments_count úsalo */}
                        {community.posts_count || 0} 
                        </td>

                        <td className={styles.cellAction} style={{ textAlign: 'center' }}>
                        {user && community.is_owner ? (
                            <button disabled className={styles.filterBtn} style={{ opacity: 0.5, cursor: 'default' }}>Admin</button>
                        ) : user && community.is_subscribed ? (
                            <button 
                            type="button"
                            className={`${styles.filterBtn} ${styles.subscribedBtn}`}
                            onClick={() => handleUnsubscribe(community.slug)}
                            >
                            Suscrito
                            </button>
                        ) : user ? (
                            <button 
                            type="button"
                            className={`${styles.filterBtn} ${styles.subscribeBtn}`}
                            onClick={() => handleSubscribe(community.slug)}
                            >
                            Unirse
                            </button>
                        ) : (
                            <Link to="/login" className={`${styles.filterBtn} ${styles.subscribeBtn}`}>
                            Unirse
                            </Link>
                        )}
                        </td>
                    </tr>
                    ))
                ) : (
                    <tr>
                    <td colSpan={5}>
                        <div style={{ padding: '40px', textAlign: 'center', color: '#aaa' }}>
                        <p>No se encontraron comunidades que coincidan con tus filtros.</p>
                        </div>
                    </td>
                    </tr>
                )}
                </tbody>
            </table>
            )}
        </div>
        </div>
    </div>
  );
};