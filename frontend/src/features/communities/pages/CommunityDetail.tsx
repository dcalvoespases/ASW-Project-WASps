import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

// Servicios
import { communityService } from '../services/communityService';
import { postsService } from '@/features/posts/services/posts.service';
import { commentService } from '@/features/comments/services/commentService';

// Componentes
import { PostCard } from '@/features/posts/components/PostCard'; 
import { CommentsGlobalList } from '@/features/comments/pages/CommentsGlobalList';

// Tipos y Stores
import { Community } from '../types/types';
import { Post } from '@/features/posts/types';
import { useAuthStore } from '@/app/store';
import { useCacheStore } from '@/app/cacheStore';
import { useCommentsManager } from '@/features/comments/hooks/useCommentsManager';

// Estilos y Assets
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
  const { getCache, setCache } = useCacheStore();

  // Gestor de comentarios
  const commentsManager = useCommentsManager({
    initialSort: sort as any,
    initialFilter: 'community',
    communitySlug: slug,
  });

  useEffect(() => {
    if (slug) fetchCommunityData();
  }, [slug, sort, view, user]);

  useEffect(() => {
    if (view === 'comments') {
      commentsManager.refresh(true);
      commentsManager.changeSort(sort as any);
    }
  }, [sort, view, user]);

  const fetchCommunityData = async () => {
    if (!slug) return;
    
    const cacheKey = `community_${slug}_${view}_${sort}_${user?.username || 'anon'}`;
    const cachedData = getCache(cacheKey);

    if (cachedData) {
        setCommunity(cachedData.community);
        if (view === 'posts') {
            setPosts(cachedData.posts);
        }
        setLoading(false);
    } else {
        if (!community) setLoading(true);
    }
    
    try {
      const communityData = await communityService.getBySlug(slug);
      setCommunity(communityData);

      let currentPosts = posts;
      if (view === 'posts') {
        const postsData = await communityService.getPosts(slug, { sort });
        setPosts(postsData.results);
        currentPosts = postsData.results;
      }
      
      setCache(cacheKey, {
          community: communityData,
          posts: currentPosts
      });

    } catch (error) {
      console.error('❌ Error cargando datos:', error);
    } finally {
      setLoading(false);
    }
  };

  // ========== MANEJADORES DE POSTS  ==========
  const handlePostVote = async (postId: number, direction: 'up' | 'down') => {
      if (!user) return;

      setPosts(currentPosts =>
          currentPosts.map(post => {
              if (post.id === postId) {
                  const isUp = direction === 'up';
                  const voteValue = isUp ? 1 : -1;
                  
                  let newVote = voteValue;
                  let scoreDiff = 0;

                  if (post.user_vote === voteValue) {
                      newVote = 0;
                      scoreDiff = -voteValue;
                  } else if (post.user_vote === 0) {
                      newVote = voteValue;
                      scoreDiff = voteValue;
                  } else {
                      newVote = voteValue;
                      scoreDiff = 2 * voteValue;
                  }
                  
                  // 👇 AQUI ESTÁ EL CAMBIO: Añadir 'as Post' al final
                  return { 
                      ...post, 
                      user_vote: newVote, 
                      vote_score: post.vote_score + scoreDiff 
                  } as Post; 
              }
              return post;
          })
      );

      try {
          await postsService.votePost(postId, direction === 'up' ? 'upvote' : 'downvote');
      } catch (error) {
          console.error('Failed to vote:', error);
      }
  };

  const handlePostDelete = async (postId: number) => {
      if (!confirm(t('common.confirm_delete'))) return; // Asegúrate de tener esta key o usa window.confirm
      try {
          await postsService.deletePost(postId);
          setPosts(currentPosts => currentPosts.filter(p => p.id !== postId));
      } catch (error) {
          console.error('Failed to delete post:', error);
      }
  };

  const handlePostSave = async (postId: number) => {
      if (!user) return;
      
      // Optimistic update
      setPosts(currentPosts =>
          currentPosts.map(post => post.id === postId ? { ...post, is_saved: !post.is_saved } as Post : post)
      );

      try {
          await postsService.savePost(postId);
      } catch (error) {
          console.error('Failed to save post:', error);
          // Revert on error
          setPosts(currentPosts =>
              currentPosts.map(post => post.id === postId ? { ...post, is_saved: !post.is_saved } as Post : post)
          );
      }
  };

  // ========== MANEJADORES DE COMENTARIOS ==========

  const handleCommentDelete = async (id: number) => {
    const scrollPos = window.scrollY;
    try {
      commentsManager.removeComment(id);
      
      requestAnimationFrame(() => window.scrollTo(0, scrollPos));
    } catch (err) {
      console.error('Error delete:', err);
    }
  };

  const handleCommentEdit = async (id: number, content: string) => {
    const scrollPos = window.scrollY;
    try {
      commentsManager.updateComment(id, { content });
      requestAnimationFrame(() => window.scrollTo(0, scrollPos));
    } catch (err) { console.error(err); }
  };

  const handleCommentSave = (id: number) => {
    const scrollPos = window.scrollY;
    const comment = commentsManager.comments.find(c => c.id === id);
    if (comment) commentsManager.updateComment(id, { is_saved: !comment.is_saved });
    requestAnimationFrame(() => window.scrollTo(0, scrollPos));
  };

  const handleCommentVote = () => {};

  // ========== SUSCRIPCIÓN COMUNIDAD ==========
  const handleSubscribeToggle = async () => {
    if (!community || !slug) return;
    setSubscribing(true);
    
    const previousIsSubscribed = community.is_subscribed;
    const previousCount = community.subscribers_count;
    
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
      setCommunity({
        ...community,
        is_subscribed: previousIsSubscribed,
        subscribers_count: previousCount
      });
    } finally {
      setSubscribing(false);
    }
  };

  if (loading) return <div className={styles.container}><p style={{padding:'20px', textAlign:'center'}}>{t('common.loading')}</p></div>;
  if (!community) return <div className={styles.container}><p style={{padding:'20px', textAlign:'center'}}>{t('communities.no_communities')}</p></div>;

  return (
    <>
      {/* HEADER */}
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
            
             <div style={{marginLeft: 'auto'}}>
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
            <span className={styles.badge}>
              {community.subscribers_count} {t('communities.members')}
            </span>
            <span className={styles.badge} style={{margin:'0 8px', color:'#555'}}>•</span>
            <span className={styles.badge}>
              {community.posts_count} {t('communities.publications')}
            </span>
          </div>
        </div>
      </div>

      {/* CONTENEDOR PRINCIPAL */}
      <div className={styles.container}>
        
        {/* FILTROS */}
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

        {/* LISTA DE POSTS */}
        {view === 'posts' && (
          <div>
            {posts.length > 0 ? (
              posts.map((post) => (
                <PostCard
                    key={post.id}
                    post={post}
                    onVote={handlePostVote}
                    onDelete={handlePostDelete}
                    onSave={handlePostSave}
                />
              ))
            ) : (
              <div className={styles.noPosts}>
                <p>{t('communities.no_posts_yet')}</p>
                <Link to="/posts/new" style={{color:'#f5b800', fontWeight:'bold', marginTop:'8px', display:'inline-block'}}>
                    {t('communities.be_first_to_post')}
                </Link>
              </div>
            )}
          </div>
        )}

        {/* LISTA DE COMENTARIOS */}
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