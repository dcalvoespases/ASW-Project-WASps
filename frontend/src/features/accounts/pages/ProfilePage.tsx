import { useEffect, useState } from 'react'
import { useParams, useNavigate, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuthStore } from '@/app/store'
import { useCacheStore } from '@/app/cacheStore'
import styles from '../styles/ProfilePage.module.css'
import { UserProfile, UserPost, UserComment, SavedItem } from '../types'
import { accountsService } from '../services/accountsService'
import { ProfileHeader } from '../components/ProfileHeader'
import { PostsTab } from '../components/PostsTab'
import { CommentsTab } from '../components/CommentsTab'
import { SavedTab } from '../components/SavedTab'

type TabType = 'posts' | 'comments' | 'saved'
type SortType = 'newest' | 'oldest' | 'best' | 'most_comments'

// Función para ordenar posts
const sortPosts = (posts: UserPost[], sortBy: SortType): UserPost[] => {
  const sorted = [...posts]
  switch (sortBy) {
    case 'newest':
      return sorted.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    case 'oldest':
      return sorted.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
    case 'best':
      return sorted.sort((a, b) => (b.upvotes_count || 0) - (a.upvotes_count || 0))
    case 'most_comments':
      return sorted.sort((a, b) => {
        const bCount = (b.comments_count || b.comment_count || 0)
        const aCount = (a.comments_count || a.comment_count || 0)
        return bCount - aCount
      })
    default:
      return sorted
  }
}

// Función para ordenar comentarios
const sortComments = (comments: UserComment[], sortBy: SortType): UserComment[] => {
  const sorted = [...comments]
  switch (sortBy) {
    case 'newest':
      return sorted.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    case 'oldest':
      return sorted.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
    case 'best':
      return sorted.sort((a, b) => (b.upvotes_count || 0) - (a.upvotes_count || 0))
    case 'most_comments':
      return sorted.sort((a, b) => (b.replies?.length || 0) - (a.replies?.length || 0))
    default:
      return sorted
  }
}

// Función para ordenar saved items
const sortSavedItems = (items: SavedItem[], sortBy: SortType): SavedItem[] => {
  const sorted = [...items]
  
  const getScore = (item: SavedItem) => {
    if (item.type === 'post' && item.post) return item.post.upvotes_count || 0
    if (item.type === 'comment' && item.comment) return item.comment.upvotes_count || 0
    return 0
  }

  const getCreatedAt = (item: SavedItem) => {
    if (item.type === 'post' && item.post) return item.post.created_at
    if (item.type === 'comment' && item.comment) return item.comment.created_at
    return ''
  }

  const getCommentCount = (item: SavedItem) => {
    if (item.type === 'post' && item.post) {
      return item.post.comments_count || item.post.comment_count || 0
    }
    return 0
  }

  switch (sortBy) {
    case 'newest':
      return sorted.sort((a, b) => new Date(getCreatedAt(b)).getTime() - new Date(getCreatedAt(a)).getTime())
    case 'oldest':
      return sorted.sort((a, b) => new Date(getCreatedAt(a)).getTime() - new Date(getCreatedAt(b)).getTime())
    case 'best':
      return sorted.sort((a, b) => getScore(b) - getScore(a))
    case 'most_comments':
      return sorted.sort((a, b) => getCommentCount(b) - getCommentCount(a))
    default:
      return sorted
  }
}

export const ProfilePage = () => {
  const { username } = useParams<{ username: string }>()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const currentUser = useAuthStore(state => state.user)
  const { getCache, setCache } = useCacheStore()
  const { t } = useTranslation()

  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [posts, setPosts] = useState<UserPost[]>([])
  const [comments, setComments] = useState<UserComment[]>([])
  const [savedItems, setSavedItems] = useState<SavedItem[]>([])
  const [activeTab, setActiveTab] = useState<TabType>('posts')

  const [loading, setLoading] = useState(true)
  const [postsLoading, setPostsLoading] = useState(false)
  const [commentsLoading, setCommentsLoading] = useState(false)
  const [savedLoading, setSavedLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  
  const sortBy = (searchParams.get('sort') || 'newest') as SortType

  const isOwnProfile = currentUser?.username === username

  // #290 - Fetch user profile
  const fetchProfile = async (isSilent = false) => {
    if (!username) return

    const cacheKey = `profile_info_${username}`;
    const cachedData = getCache(cacheKey);
    
    if (cachedData) {
        setProfile(cachedData);
        if (!isSilent) setLoading(false);
    } else {
        if (!isSilent && !profile) setLoading(true);
    }

    try {
      const profileData = await accountsService.getUserProfile(username)
      setProfile(profileData)
      setCache(cacheKey, profileData);
    } catch (err: any) {
      if (!isSilent) setError(err.message || t('profile.error_load_profile'))
    } finally {
      if (!isSilent) setLoading(false)
    }
  }

  useEffect(() => {
    fetchProfile()
  }, [username])

  const fetchUserPosts = async (sort?: SortType) => {
    if (!username) return

    const cacheKey = `profile_posts_${username}`;
    const cachedData = getCache(cacheKey);
    
    if (cachedData) {
        const sortedPosts = sortPosts(cachedData, sort || sortBy)
        setPosts(sortedPosts)
        setPostsLoading(false);
    } else {
        if (posts.length === 0) setPostsLoading(true)
    }

    try {
      const postsData = await accountsService.getUserPosts(username)
      const sortedPosts = sortPosts(postsData, sort || sortBy)
      setPosts(sortedPosts)
      setCache(cacheKey, postsData);
    } catch (err: any) {
      console.error('Failed to fetch posts:', err)
    } finally {
      setPostsLoading(false)
    }
  }

  useEffect(() => {
    fetchUserPosts()
  }, [username])

  useEffect(() => {
    if (posts.length > 0) {
      setPosts(prevPosts => sortPosts(prevPosts, sortBy))
    }
  }, [sortBy])

  const fetchUserComments = async (sort?: SortType) => {
    if (!username) return

    const cacheKey = `profile_comments_${username}`;
    const cachedData = getCache(cacheKey);
    
    if (cachedData) {
        const sortedComments = sortComments(cachedData, sort || sortBy)
        setComments(sortedComments)
        setCommentsLoading(false);
    } else {
        if (comments.length === 0) setCommentsLoading(true)
    }

    try {
      const commentsData = await accountsService.getUserComments(username)
      const sortedComments = sortComments(commentsData, sort || sortBy)
      setComments(sortedComments)
      setCache(cacheKey, commentsData);
    } catch (err: any) {
      console.error('Failed to fetch comments:', err)
    } finally {
      setCommentsLoading(false)
    }
  }

  useEffect(() => {
    fetchUserComments()
  }, [username])

  useEffect(() => {
    if (comments.length > 0) {
      setComments(prevComments => sortComments(prevComments, sortBy))
    }
  }, [sortBy])

  const fetchSavedItems = async (sort?: SortType) => {
    if (!username || !isOwnProfile) return

    const cacheKey = `profile_saved_${username}`;
    const cachedData = getCache(cacheKey);
    
    if (cachedData) {
        const sortedItems = sortSavedItems(cachedData, sort || sortBy)
        setSavedItems(sortedItems)
        setSavedLoading(false);
    } else {
        if (savedItems.length === 0) setSavedLoading(true)
    }

    try {
      const savedData = await accountsService.getUserSavedItems(username)
      const sortedItems = sortSavedItems(savedData, sort || sortBy)
      setSavedItems(sortedItems)
      setCache(cacheKey, savedData);
    } catch (err: any) {
      console.error('Failed to fetch saved items:', err)
    } finally {
      setSavedLoading(false)
    }
  }

  useEffect(() => {
    if (isOwnProfile) {
      fetchSavedItems()
    }
  }, [username, isOwnProfile])

  useEffect(() => {
    if (isOwnProfile && savedItems.length > 0) {
      setSavedItems(prevItems => sortSavedItems(prevItems, sortBy))
    }
  }, [sortBy, isOwnProfile])

  const handleTabChange = (tab: TabType) => {
    setActiveTab(tab)

    if (tab === 'posts' && posts.length === 0) {
      fetchUserPosts()
    } else if (tab === 'comments' && comments.length === 0) {
      fetchUserComments()
    } else if (tab === 'saved' && savedItems.length === 0) {
      fetchSavedItems()
    }
  }

  const handlePostClick = (postId: number) => {
    navigate(`/posts/${postId}`)
  }

  const handlePostSaved = () => {
    // El estado local ya se actualiza en PostsTab mediante onSavedUpdate
    // pero refrescamos desde el backend tras un delay para asegurar consistencia
    setTimeout(() => {
      fetchSavedItems();
    }, 1000);
  };

  const handleCommentSaved = (comment: UserComment, isSaved: boolean) => {
    if (isSaved) {
      // Add to savedItems optimistically
      const newItem: SavedItem = {
        id: `comment-${comment.id}`,
        type: 'comment',
        comment: { ...comment, is_saved: true },
        saved_at: new Date().toISOString()
      };
      setSavedItems(prev => sortSavedItems([newItem, ...prev], sortBy));
    } else {
      // Remove from savedItems optimistically
      setSavedItems(prev => prev.filter(item => !(item.type === 'comment' && item.comment?.id === comment.id)));
    }
    
    // Still fetch from backend after a short delay to ensure persistence and correct data
    setTimeout(() => {
      fetchSavedItems();
    }, 500);
  }

  if (loading && !profile) {
    return (
      <div className={styles.loadingContainer}>
        <div className={styles.spinner} />
      </div>
    )
  }

  if (error) {
    return (
      <div className={styles.profileContainer}>
        <div className={styles.errorText}>
          {error}
        </div>
      </div>
    )
  }

  if (!profile) {
    return (
      <div className={styles.profileContainer}>
        <div className={styles.notFoundText}>
          {t('profile.profile_not_found')}
        </div>
      </div>
    )
  }

  return (
    <div className={styles.profileContainer}>
      {/* Profile Header */}
      <ProfileHeader 
        profile={profile} 
        isOwnProfile={isOwnProfile} 
        postsCount={posts.length}
        commentsCount={comments.length}
      />

      {/* #289 - Tab System */}
      <div className={styles.tabsContainerWrapper}>
        <div className={styles.tabsContainer}>
          <button
            className={`${styles.tabButton} ${activeTab === 'posts' ? styles.active : ''}`}
            onClick={() => handleTabChange('posts')}
          >
            {t('profile.publications')}
          </button>
          <button
            className={`${styles.tabButton} ${activeTab === 'comments' ? styles.active : ''}`}
            onClick={() => handleTabChange('comments')}
          >
            {t('profile.comments_tab')}
          </button>
          {isOwnProfile && (
            <button
              className={`${styles.tabButton} ${activeTab === 'saved' ? styles.active : ''}`}
              onClick={() => handleTabChange('saved')}
            >
              {t('profile.saved')}
            </button>
          )}
        </div>        {/* Sort Dropdown */}
        <div className={styles.sortDropdown}>
          <span className={styles.sortLabel}>{t('feed.sort_by')}:</span>
          <select 
            value={sortBy} 
            onChange={(e) => setSearchParams(prev => {
              prev.set('sort', e.target.value)
              return prev
            })}
            className={styles.sortSelect}
          >
            <option value="newest">{t('profile.sort_newest')}</option>
            <option value="oldest">{t('profile.sort_oldest')}</option>
            <option value="best">{t('profile.sort_best')}</option>
            {(activeTab === 'posts' || activeTab === 'saved' || activeTab === 'comments') && (
              <option value="most_comments">{t('profile.sort_most_comments')}</option>
            )}
          </select>
        </div>
      </div>

      {/* Tab Content */}
      <div className={styles.tabContent}>
        {activeTab === 'posts' && (
          <PostsTab 
            posts={posts} 
            isLoading={postsLoading} 
            onPostClick={handlePostClick}
            onPostsUpdate={setPosts}
            onPostSaved={handlePostSaved}
            savedItems={savedItems}
            onSavedUpdate={setSavedItems}
            onRefresh={() => fetchProfile(true)}
          />
        )}
        {activeTab === 'comments' && (
          <CommentsTab
            comments={comments}
            isLoading={commentsLoading}
            onPostClick={handlePostClick}
            onCommentsUpdate={setComments}
            onCommentSaved={handleCommentSaved}
            onRefresh={() => fetchProfile(true)}
          />
        )}
        {activeTab === 'saved' && (
          <SavedTab 
            savedItems={savedItems} 
            isLoading={savedLoading} 
            onPostClick={handlePostClick}
            onSavedUpdate={setSavedItems}
            onPostsUpdate={setPosts}
            allPosts={posts}
            onCommentsUpdate={setComments}
            allComments={comments}
            onRefresh={() => {
              // No llamamos a fetchSavedItems aquí para evitar que los items 
              // desguardados reaparezcan por lag del backend.
              // La actualización local en SavedTab ya es suficiente.
              fetchProfile(true);
            }}
          />
        )}
      </div>
    </div>
  )
}
