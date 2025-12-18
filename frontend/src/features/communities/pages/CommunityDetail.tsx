import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { communityService } from '../services/communityService';
import { Community } from '../types/types';
import { Post } from '@/features/posts/types';
import { useAuthStore } from '@/app/store';
import { useCommentsManager } from '@/features/comments/hooks/useCommentsManager';
import { CommentsGlobalList } from '@/features/comments/pages/CommentsGlobalList';
import { commentService } from '@/features/comments/services/commentService';

import styles from '../styles/CommunityDetail.module.css';
import defaultAvatar from '@/shared/assets/images/default_avatar.png';
import defaultBanner from '@/shared/assets/images/default_banner.png';

export const CommunityDetail = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { slug } = useParams<{ slug: string }>();
  const [community, setCommunity] = useState<Community | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [view, setView] = useState<'posts' | 'comments'>('posts');
  const [sort, setSort] = useState<'newest' | 'oldest' | 'most_comments' | 'best'>('newest');
  const [loading, setLoading] = useState(true);
  const [subscribing, setSubscribing] = useState(false);
  const user = useAuthStore((state) => state.user);

  // Gestor de comentarios para la pestaña de comentarios
  const commentsManager = useCommentsManager({
    initialSort: sort as any,
    initialFilter: 'community',
    communitySlug: slug,
  });

  useEffect(() => {
    if (slug) fetchCommunityData();
  }, [slug, sort, view]);

  useEffect(() => {
    if (view === 'comments') {
      commentsManager.changeSort(sort as any);
    }
  }, [sort, view]);

  const fetchCommunityData = async () => {
    if (!slug) return;
    // Solo mostramos loading global si no tenemos datos de la comunidad
    if (!community) setLoading(true);
    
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

  // ========== MANEJADORES DE COMENTARIOS ==========
  const handleCommentDelete = async (id: number) => {
    const scrollPos = window.scrollY;
    try {
      // El servicio ya fue llamado por CommentCard
      // Feedback inmediato
      commentsManager.removeComment(id);
      
      // Refrescamos la página (los datos) manteniendo el scroll (silent refresh)
      await commentsManager.refresh(true);
      requestAnimationFrame(() => window.scrollTo(0, scrollPos));
    } catch (err) {
      console.error('Error refreshing after delete:', err);
    }
  };

  const handleCommentEdit = async (id: number, content: string) => {
    const scrollPos = window.scrollY;
    try {
      // El servicio ya fue llamado por CommentCard
      commentsManager.updateComment(id, { content });
      requestAnimationFrame(() => window.scrollTo(0, scrollPos));
    } catch (err) {
      console.error('Error updating comment:', err);
    }
  };

  const handleCommentSave = (id: number) => {
    const scrollPos = window.scrollY;
    // El servicio ya fue llamado por CommentCard
    // Actualizamos el manager para que el estado sea consistente
    const comment = commentsManager.comments.find(c => c.id === id);
    if (comment) {
      commentsManager.updateComment(id, { is_saved: !comment.is_saved });
    }
    requestAnimationFrame(() => window.scrollTo(0, scrollPos));
  };

  const handleCommentVote = () => {
    const scrollPos = window.scrollY;
    // Solo refrescamos si fuera necesario, pero CommentCard es optimista.
    // Podríamos refrescar datos de la comunidad si el karma afectara algo aquí.
    requestAnimationFrame(() => window.scrollTo(0, scrollPos));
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

  if (loading) return <div className={styles.container}><p className={styles.loadingText}>{t('common.loading')}</p></div>;
  if (!community) return <div className={styles.container}><p className={styles.noCommunitiesText}>{t('communities.no_communities')}</p></div>;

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
             <div className={styles.subscribeBtnWrapper}>
                {user && !community.is_owner && (
                  <button
                    onClick={handleSubscribeToggle}
                    disabled={subscribing}
                    className={community.is_subscribed ? styles.subscribedBtn : styles.subscribeBtn}
                  >
                    {community.is_subscribed ? `${t('communities.joined')} ✓` : t('communities.join')}
                  </button>
                )}
                {!user && (
                    <Link to="/login" className={styles.subscribeBtn}>{t('communities.join')}</Link>
                )}
             </div>
          </div>

          <div className={styles.actions}>
             {/* Badges de contadores */}
            <span className={styles.badge}>
              {community.subscribers_count} {t('communities.members')}
            </span>
            <span className={styles.badge}>
              {community.posts_count} {t('communities.publications')}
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
              {t('communities.tab_posts')}
            </button>
            <button
              className={`${styles.tabBtn} ${view === 'comments' ? styles.activeTab : ''}`}
              onClick={() => setView('comments')}
            >
              {t('communities.tab_comments')}
            </button>
          </div>

          <div className={styles.sortSelector}>
            <select
                value={sort}
                onChange={(e) => setSort(e.target.value as any)}
            >
                <option value="newest">{t('communities.sort_newest')}</option>
                <option value="oldest">{t('communities.sort_oldest')}</option>
                <option value="most_comments">{t('communities.sort_most_comments')}</option>
                <option value="best">{t('communities.sort_best')}</option>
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
                  <div className={styles.postCardContent}>
                     <p className={styles.postMeta}>
                        {t('communities.posted_by')} u/{post.author_username}
                     </p>
                     <h3 className={styles.postTitle}>
                      <Link to={`/posts/${post.id}`} className={styles.postTitleLink}>
                        {post.title}
                      </Link>
                    </h3>
                    <div className={styles.postImageContainer}>
                        {post.image_url && <img src={post.image_url} alt="" className={styles.postImage} />}
                    </div>
                    {post.content && <p className={styles.postExcerpt}>{post.content.substring(0, 150)}...</p>}
                    
                    <div className={styles.postCommentsCount}>
                        💬 {post.comment_count} {t('post.comments')}
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className={styles.noPosts}>
                <p>{t('communities.no_posts_yet')}</p>
                <Link to="/posts/new" className={styles.noPostsLink}>{t('communities.be_first_to_post')}</Link>
              </div>
            )}
          </div>
        )}

        {view === 'comments' && (
          <div className={styles.commentsTabContainer}>
            <CommentsGlobalList
              comments={commentsManager.comments}
              loading={commentsManager.loading}
              error={commentsManager.error}
              page={commentsManager.page}
              totalPages={commentsManager.totalPages}
              limit={commentsManager.limit}
              onPageChange={(p) => { commentsManager.setPage(p); window.scrollTo(0,0); }}
              onLimitChange={(newLimit) => commentsManager.setPageSize(newLimit)}
              onCommentDelete={handleCommentDelete}
              onCommentEdit={handleCommentEdit}
              onCommentSave={handleCommentSave}
              onCommentVote={handleCommentVote}
              onCommentCreated={(newComment) => {
                commentsManager.addComment(newComment);
              }}
            />
          </div>
        )}
      </div>
    </>
  );
};