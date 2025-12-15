import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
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

export const ProfilePage = () => {
  const { username } = useParams<{ username: string }>()
  const navigate = useNavigate()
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
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'best'>('newest')

  const isOwnProfile = currentUser?.username === username

  // #290 - Fetch user profile
  useEffect(() => {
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

    fetchProfile()
  }, [username])

  // #290 - Fetch user posts
  const fetchUserPosts = async () => {
    if (!username) return

    try {
      setPostsLoading(true)
      const postsData = await accountsService.getUserPosts(username)
      setPosts(postsData)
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

  // #291 - Fetch user comments
  const fetchUserComments = async () => {
    if (!username) return

    try {
      setCommentsLoading(true)
      const commentsData = await accountsService.getUserComments(username)
      setComments(commentsData)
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

  // #292 - Fetch saved items (only if viewing own profile)
  const fetchSavedItems = async () => {
    if (!username || !isOwnProfile) return

    try {
      setSavedLoading(true)
      const savedData = await accountsService.getUserSavedItems(username)
      setSavedItems(savedData)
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

  if (loading) {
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
          <select 
            value={sortBy} 
            onChange={(e) => setSortBy(e.target.value as 'newest' | 'oldest' | 'best')}
            className={styles.sortSelect}
          >
            <option value="newest">{t('profile.sort_newest')}</option>
            <option value="oldest">{t('profile.sort_oldest')}</option>
            <option value="best">{t('profile.sort_best')}</option>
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
          />
        )}
        {activeTab === 'comments' && (
          <CommentsTab
            comments={comments}
            isLoading={commentsLoading}
            onPostClick={handlePostClick}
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
          />
        )}
      </div>
    </div>
  )
}
