import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { communityService } from '../services/communityService';
import { Community } from '../types';
import { Post } from '@/features/posts/types';
import { useAuthStore } from '@/app/store';

import styles from '../styles/CommunityDetail.module.css';
import defaultAvatar from '@/shared/assets/images/default_avatar.png'; // Ajusta ruta si es necesario
import defaultBanner from '@/shared/assets/images/default_banner.png'; // Ajusta ruta si es necesario

export const CommunityDetail = () => {
  const { slug } = useParams<{ slug: string }>();
  const [community, setCommunity] = useState<Community | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [view, setView] = useState<'posts' | 'comments'>('posts');
  const [sort, setSort] = useState<'newest' | 'oldest' | 'most_comments' | 'best'>('newest');
  const [loading, setLoading] = useState(true);
  const [subscribing, setSubscribing] = useState(false);
  const user = useAuthStore((state) => state.user);

  useEffect(() => {
    if (slug) fetchCommunityData();
  }, [slug, sort]);

  const fetchCommunityData = async () => {
    if (!slug) return;
    setLoading(true);
    try {
      // #302: Obtener detalles
      const communityData = await communityService.getBySlug(slug);
      setCommunity(communityData);

      // #304: Obtener feed
      if (view === 'posts') {
        const postsData = await communityService.getPosts(slug, { sort });
        setPosts(postsData.results);
      }
    } catch (error) {
      console.error('❌ Error cargando datos:', error);
    } finally {
      setLoading(false);
    }
  };

  // #303 & #305: Lógica de suscripción optimista
  const handleSubscribeToggle = async () => {
    if (!community || !slug) return;
    setSubscribing(true);
    
    // Guardar estado previo por si falla
    const previousIsSubscribed = community.is_subscribed;
    const previousCount = community.subscribers_count;
    
    // Actualización Optimista
    setCommunity({
      ...community,
      is_subscribed: !previousIsSubscribed,
      subscribers_count: previousIsSubscribed ? previousCount - 1 : previousCount + 1
    });

    try {
      if (previousIsSubscribed) {
        await communityService.unsubscribe(slug);
      } else {
        await communityService.subscribe(slug);
      }
    } catch (error) {
      // Revertir si hay error
      console.error('Error suscripción:', error);
      setCommunity({
        ...community,
        is_subscribed: previousIsSubscribed,
        subscribers_count: previousCount
      });
    } finally {
      setSubscribing(false);
    }
  };

  if (loading) return <div className={styles.container}><p style={{padding: '20px'}}>Cargando...</p></div>;
  if (!community) return <div className={styles.container}><p style={{padding: '20px'}}>Comunidad no encontrada</p></div>;

  return (
    <>
      {/* === HEADER (Equivalente a .c-header en tu HTML) === */}
      <div className={styles.header}>
        <div className={styles.banner}>
          <img
            src={community.banner_url || defaultBanner}
            alt="Banner"
            className={styles.bannerImg}
            onError={(e) => { e.currentTarget.src = defaultBanner; }}
          />
        </div>

        <div className={styles.headerContent}>
          <div className={styles.titleWrapper}>
            <div className={styles.avatarContainer}>
              <img
                src={community.avatar_url || defaultAvatar}
                alt="Avatar"
                className={styles.avatarImg}
                onError={(e) => { e.currentTarget.src = defaultAvatar; }}
              />
            </div>
            
            <div className={styles.titleText}>
              <h1 className={styles.displayName}>{community.display_name || community.name}</h1>
              <div className={styles.slug}>c/{community.slug}</div>
            </div>
            
             {/* Botón de suscripción */}
             <div style={{marginLeft: 'auto'}}>
                {user && !community.is_owner && (
                  <button
                    onClick={handleSubscribeToggle}
                    disabled={subscribing}
                    className={community.is_subscribed ? styles.subscribedBtn : styles.subscribeBtn}
                  >
                    {community.is_subscribed ? 'Unido ✓' : 'Unirse'}
                  </button>
                )}
                {!user && (
                    <Link to="/login" className={styles.subscribeBtn}>Unirse</Link>
                )}
             </div>
          </div>

          <div className={styles.actions}>
             {/* Badges de contadores */}
            <span className={styles.badge}>
              {community.subscribers_count} Miembros
            </span>
            <span className={styles.badge}>
              {community.posts_count} Publicaciones
            </span>
          </div>
        </div>
      </div>

      {/* === CONTENEDOR PRINCIPAL === */}
      <div className={styles.container}>
        
        {/* === BARRA DE FILTROS (Equivalente a .filters-bar) === */}
        <div className={styles.filtersBar}>
          <div className={styles.tabs}>
            <button
              className={`${styles.tabBtn} ${view === 'posts' ? styles.activeTab : ''}`}
              onClick={() => setView('posts')}
            >
              Publicaciones
            </button>
            <button
              className={`${styles.tabBtn} ${view === 'comments' ? styles.activeTab : ''}`}
              onClick={() => setView('comments')}
            >
              Comentarios
            </button>
          </div>

          <div className={styles.sortSelector}>
            <select
                value={sort}
                onChange={(e) => setSort(e.target.value as any)}
            >
                {/* El 'value' es lo que se envía a la API, el texto es lo que ve el usuario */}
                <option value="newest">Nuevo</option>
                <option value="oldest">Antiguo</option>
                <option value="most_comments">Más Comentado</option>
                <option value="best">El mejor de todos los tiempos</option>
            </select>
        </div>
        </div>

        {/* === LISTA DE POSTS === */}
        {view === 'posts' && (
          <div>
            {posts.length > 0 ? (
              posts.map((post) => (
                // Aquí iría tu componente <PostCard /> extraído
                <div key={post.id} className={styles.postCard}>
                  <div style={{ padding: '8px 16px' }}>
                     <p style={{fontSize: '12px', color: '#888', marginBottom: '4px'}}>
                        Publicado por u/{post.author_username} hace ...
                     </p>
                     <h3 style={{ margin: '0 0 8px 0', fontSize: '18px' }}>
                      <Link to={`/posts/${post.id}`} style={{ color: '#fff', textDecoration: 'none' }}>
                        {post.title}
                      </Link>
                    </h3>
                    <div style={{ display: 'flex', gap: '8px' }}>
                        {post.image && <img src={post.image} style={{maxHeight: '300px', borderRadius: '4px'}} />}
                    </div>
                    {post.content && <p style={{color: '#ccc', fontSize: '14px'}}>{post.content.substring(0, 150)}...</p>}
                    
                    <div style={{marginTop: '12px', fontSize: '12px', color: '#888', fontWeight: 'bold'}}>
                        💬 {post.comment_count} Comentarios
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className={styles.noPosts}>
                <p>No hay publicaciones en esta comunidad todavía.</p>
                <Link to="/posts/new" style={{color: '#f5b800', fontWeight: 'bold'}}>¡Sé el primero en publicar!</Link>
              </div>
            )}
          </div>
        )}

        {view === 'comments' && (
          <div className={styles.noPosts}>
            <p>Vista de comentarios en desarrollo 🚧</p>
          </div>
        )}
      </div>
    </>
  );
};