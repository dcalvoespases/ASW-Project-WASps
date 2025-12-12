import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { communityService } from '../services/communityService';
import { Community } from '../types';
import { Post } from '@/features/posts/types';
import { useAuthStore } from '@/app/store';

export const CommunityDetail = () => {
  const { slug } = useParams<{ slug: string }>();
  const [community, setCommunity] = useState<Community | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [view, setView] = useState<'posts' | 'comments'>('posts');
  const [sort, setSort] = useState<'newest' | 'oldest' | 'most_commented' | 'top'>('newest');
  const [loading, setLoading] = useState(true);
  const [subscribing, setSubscribing] = useState(false);
  const user = useAuthStore((state) => state.user);

  useEffect(() => {
    if (slug) {
      fetchCommunityData();
    }
  }, [slug, sort]);

  const fetchCommunityData = async () => {
    if (!slug) return;
    
    setLoading(true);
    try {
      // #302: Fetch community details
      const communityData = await communityService.getBySlug(slug);
      setCommunity(communityData);

      // #304: Display the community's specific feed
      if (view === 'posts') {
        const postsData = await communityService.getPosts(slug, { sort });
        setPosts(postsData.results);
      }
    } catch (error) {
      console.error('❌ Error cargando datos de la comunidad:', error);
    } finally {
      setLoading(false);
    }
  };

  // #303 & #305: Implement Subscribe/Unsubscribe with optimistic UI update
  const handleSubscribeToggle = async () => {
    if (!community || !slug) return;

    setSubscribing(true);
    
    // #305: Update UI optimistically
    const previousState = community.is_subscribed;
    const previousCount = community.subscribers_count;
    
    setCommunity({
      ...community,
      is_subscribed: !previousState,
      subscribers_count: previousState 
        ? previousCount - 1 
        : previousCount + 1
    });

    try {
      // #303: POST/DELETE .../subscribe/
      if (previousState) {
        await communityService.unsubscribe(slug);
        console.log('✅ Desuscrito exitosamente');
      } else {
        await communityService.subscribe(slug);
        console.log('✅ Suscrito exitosamente');
      }
    } catch (error) {
      console.error('❌ Error al cambiar suscripción:', error);
      // Revert optimistic update on error
      setCommunity({
        ...community,
        is_subscribed: previousState,
        subscribers_count: previousCount
      });
    } finally {
      setSubscribing(false);
    }
  };

  if (loading) {
    return (
      <div className="container">
        <div className="no-posts">
          <p>Cargando comunidad...</p>
        </div>
      </div>
    );
  }

  if (!community) {
    return (
      <div className="container">
        <div className="no-posts">
          <p>Comunidad no encontrada</p>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Community Header */}
      <div className="c-header">
        <div className="c-banner">
          <img
            src={community.banner_url || '/img/default_avatar.png'}
            alt={`${community.name} banner`}
            className="c-banner__img"
            onError={(e) => {
              e.currentTarget.src = '/img/default_banner.png';
            }}
          />
        </div>

        <div className="c-header__content">
          <div className="c-title">
            <div className="c-avatar">
              <img
                src={community.avatar_url || '/img/default_avatar.png'}
                alt={`${community.name} avatar`}
                className="c-avatar__img"
                onError={(e) => {
                  e.currentTarget.src = '/img/default_avatar.png';
                }}
              />
            </div>

            <h1 className="c-title__name">{community.display_name}</h1>
            <div className="c-title__slug">c/{community.slug}</div>
          </div>

          {/* Subscribe/Unsubscribe Button */}
          <div className="c-actions">
            <div className="c-badge">
              {community.subscribers_count} {community.subscribers_count === 1 ? 'suscriptor' : 'suscriptores'}
            </div>
            <div className="c-badge">
              {community.posts_count} {community.posts_count === 1 ? 'publicación' : 'publicaciones'}
            </div>

            {user && !community.is_owner && (
              <button
                onClick={handleSubscribeToggle}
                disabled={subscribing}
                className={`btn ${community.is_subscribed ? 'btn-secondary' : 'btn-primary'}`}
                style={{ marginLeft: 'auto' }}
              >
                {subscribing ? (
                  <>
                    <span className="spinner"></span>
                    {community.is_subscribed ? 'Desinscribiendo...' : 'Suscribiendo...'}
                  </>
                ) : (
                  <>
                    {community.is_subscribed ? 'Suscrito ✓' : 'Unirse'}
                  </>
                )}
              </button>
            )}

            {!user && (
              <Link to="/login" className="btn btn-primary" style={{ marginLeft: 'auto' }}>
                Unirse
              </Link>
            )}

            {community.is_owner && (
              <div className="btn btn-disabled" style={{ marginLeft: 'auto' }}>
                Admin
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="container">
        <div className="filters-bar">
          {/* View Tabs */}
          <div className="scope-form">
            <div className="scope-buttons">
              <button
                type="button"
                className={`btn ${view === 'posts' ? 'active' : ''}`}
                onClick={() => setView('posts')}
              >
                Publicaciones
              </button>
              <button
                type="button"
                className={`btn ${view === 'comments' ? 'active' : ''}`}
                onClick={() => setView('comments')}
              >
                Comentarios
              </button>
            </div>
          </div>

          {/* Sort Selector */}
          <div className="sort-form">
            <div className="sort-selector">
              <label htmlFor="sort">Ordenar:</label>
              <select
                id="sort"
                name="sort"
                value={sort}
                onChange={(e) => setSort(e.target.value as any)}
              >
                <option value="newest">Nuevo</option>
                <option value="oldest">Antiguo</option>
                <option value="most_commented">Más Comentado</option>
                <option value="top">El mejor de todos los tiempos</option>
              </select>
            </div>
          </div>
        </div>

        {/* Posts Container */}
        {view === 'posts' && (
          <div className="community-posts-container">
            {posts.length > 0 ? (
              posts.map((post) => (
                <div key={post.id} className="post-card">
                  {/* Post Card - Por ahora simplificado */}
                  <div style={{ padding: '16px', marginBottom: '8px', backgroundColor: 'var(--color-surface)', borderRadius: '8px' }}>
                    <h3 style={{ margin: '0 0 8px 0', color: 'var(--color-wasp-yellow)' }}>
                      <Link to={`/posts/${post.id}`} style={{ color: 'inherit' }}>
                        {post.title}
                      </Link>
                    </h3>
                    <div style={{ fontSize: '14px', color: 'var(--color-text-secondary)' }}>
                      por {post.author_username} • {post.comment_count} comentarios • {post.score} puntos
                    </div>
                    {post.content && (
                      <p style={{ marginTop: '12px', color: 'var(--color-text-primary)' }}>
                        {post.content.substring(0, 200)}
                        {post.content.length > 200 ? '...' : ''}
                      </p>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div className="no-posts">
                <p>No hay publicaciones en esta comunidad todavía.</p>
              </div>
            )}
          </div>
        )}

        {/* Comments View */}
        {view === 'comments' && (
          <div className="community-comments-container">
            <div className="no-posts">
              <p>Vista de comentarios - Por implementar</p>
            </div>
          </div>
        )}
      </div>
    </>
  );
};
