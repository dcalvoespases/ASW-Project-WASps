import { useEffect, useState } from 'react'
import { useParams, useNavigate, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuthStore } from '@/app/store'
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
      return sorted.sort((a, b) => (b.vote_score || 0) - (a.vote_score || 0))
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
      return sorted.sort((a, b) => (b.vote_score || 0) - (a.vote_score || 0))
    case 'most_comments':
      return sorted.sort((a, b) => (b.vote_score || 0) - (a.vote_score || 0))
    default:
      return sorted
  }
}

// Función para ordenar saved items
const sortSavedItems = (items: SavedItem[], sortBy: SortType): SavedItem[] => {
  const sorted = [...items]
  
  const getScore = (item: SavedItem) => {
    if (item.type === 'post' && item.post) return item.post.vote_score || 0
    if (item.type === 'comment' && item.comment) return item.comment.score || 0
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
  
  // Get sort from URL or default to 'newest'
  const sortBy = (searchParams.get('sort') || 'newest') as SortType

  const isOwnProfile = currentUser?.username === username

  // #290 - Fetch user profile
  const fetchProfile = async () => {
    if (!username) return

    try {
      setLoading(true)
      const profileData = await accountsService.getUserProfile(username)
      setProfile(profileData)
    } catch (err: any) {
      setError(err.message || 'Failed to load profile')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchProfile()
  }, [username])

  // #290 - Fetch user posts
  const fetchUserPosts = async (sort?: SortType) => {
    if (!username) return

    try {
      if (posts.length === 0) setPostsLoading(true)
      const postsData = await accountsService.getUserPosts(username)
      const sortedPosts = sortPosts(postsData, sort || sortBy)
      setPosts(sortedPosts)
    } catch (err: any) {
      console.error('Failed to fetch posts:', err)
    } finally {
      setPostsLoading(false)
    }
  }

  // Load posts automatically when component mounts
  useEffect(() => {
    fetchUserPosts()
  }, [username])

  // Re-sort posts when sortBy changes
  useEffect(() => {
    if (posts.length > 0) {
      setPosts(prevPosts => sortPosts(prevPosts, sortBy))
    }
  }, [sortBy])

  // #291 - Fetch user comments
  const fetchUserComments = async (sort?: SortType) => {
    if (!username) return

    try {
      if (comments.length === 0) setCommentsLoading(true)
      const commentsData = await accountsService.getUserComments(username)
      const sortedComments = sortComments(commentsData, sort || sortBy)
      setComments(sortedComments)
    } catch (err: any) {
      console.error('Failed to fetch comments:', err)
    } finally {
      setCommentsLoading(false)
    }
  }

  // Load comments automatically when component mounts
  useEffect(() => {
    fetchUserComments()
  }, [username])

  // Re-sort comments when sortBy changes
  useEffect(() => {
    if (comments.length > 0) {
      setComments(prevComments => sortComments(prevComments, sortBy))
    }
  }, [sortBy])

  // #292 - Fetch saved items (only if viewing own profile)
  const fetchSavedItems = async (sort?: SortType) => {
    if (!username || !isOwnProfile) return

    try {
      if (savedItems.length === 0) setSavedLoading(true)
      const savedData = await accountsService.getUserSavedItems(username)
      const sortedItems = sortSavedItems(savedData, sort || sortBy)
      setSavedItems(sortedItems)
    } catch (err: any) {
      console.error('Failed to fetch saved items:', err)
    } finally {
      setSavedLoading(false)
    }
  }

  // Load saved items automatically when component mounts (only if own profile)
  useEffect(() => {
    if (isOwnProfile) {
      fetchSavedItems()
    }
  }, [username, isOwnProfile])

  // Re-sort saved items when sortBy changes
  useEffect(() => {
    if (isOwnProfile && savedItems.length > 0) {
      setSavedItems(prevItems => sortSavedItems(prevItems, sortBy))
    }
  }, [sortBy, isOwnProfile])

  // #289 - Handle tab changes and fetch data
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
        <div style={{ color: '#e74c3c', fontSize: '16px', textAlign: 'center' }}>
          {error}
        </div>
      </div>
    )
  }

  if (!profile) {
    return (
      <div className={styles.profileContainer}>
        <div style={{ color: '#999', fontSize: '16px', textAlign: 'center' }}>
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
        onEditClick={() => {}}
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
        </div>

        {/* Sort Dropdown */}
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
            {(activeTab === 'posts' || activeTab === 'saved') ? (
              <>
                <option value="most_comments">{t('profile.sort_most_comments')}</option>
                <option value="best">{t('profile.sort_best')}</option>
              </>
            ) : (
              <option value="best">{t('profile.sort_best')}</option>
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
            onPostSaved={() => fetchSavedItems()}
            savedItems={savedItems}
            onSavedUpdate={setSavedItems}
            onRefresh={() => fetchProfile()}
          />
        )}
        {activeTab === 'comments' && (
          <CommentsTab
            comments={comments}
            isLoading={commentsLoading}
            onPostClick={handlePostClick}
            onCommentsUpdate={setComments}
            onCommentSaved={() => fetchSavedItems()}
            savedItems={savedItems}
            onSavedUpdate={setSavedItems}
            onRefresh={() => fetchProfile()}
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
              fetchSavedItems();
              fetchProfile();
            }}
          />
        )}
      </div>
    </div>
  )
}
