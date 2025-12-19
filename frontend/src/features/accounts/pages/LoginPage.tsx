import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuthStore } from '@/app/store';
import { MOCK_USERS } from '@/shared/constants/mockUsers';
import { accountsService } from '../services/accountsService';
import { UserProfile } from '../types';
import styles from '../styles/LoginPage.module.css';
import waspsLogo from '@/shared/assets/images/wasps_logo.png';

const LoginPage = () => {
  const loginWithMockUser = useAuthStore(state => state.loginWithMockUser);
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [profiles, setProfiles] = useState<Record<string, UserProfile>>({});

  useEffect(() => {
    const fetchProfiles = async () => {
      const profilesMap: Record<string, UserProfile> = {};
      
      await Promise.all(MOCK_USERS.map(async (user) => {
        try {
          const profile = await accountsService.getUserProfile(user.username);
          profilesMap[user.username] = profile;
        } catch (error) {
          console.error(`Failed to fetch profile for ${user.username}`, error);
        }
      }));
      
      setProfiles(profilesMap);
    };

    fetchProfiles();
  }, []);

  const handleLogin = (user: typeof MOCK_USERS[number]) => {
  
    loginWithMockUser(user);
    navigate('/');
  };

  return (
    <div className={styles.container}>
      <div className={styles.loginCard}>
        <div className={styles.logoContainer}>
          <img src={waspsLogo} alt={t('navbar.logo_alt')} className={styles.logo} />
          <h1 className={styles.appTitle}>WASps</h1>
        </div>
        
        <h2 className={styles.title}>{t('login.title')}</h2>
        <p className={styles.subtitle}>{t('login.subtitle')}</p>
        
        <div className={styles.userList}>
          {MOCK_USERS.map(user => {
            const profile = profiles[user.username];
            const displayName = profile?.name || user.name || user.username;
            const avatarUrl = profile ? profile.avatar_url : user.avatar;
            
            return (
              <button 
                key={user.id} 
                className={styles.userButton}
                onClick={() => handleLogin(user)}
              >
                {avatarUrl ? (
                  <img 
                    src={avatarUrl} 
                    alt={t('profile.avatar_alt', { username: user.username })} 
                    className={styles.avatar}
                  />
                ) : (
                  <div className={styles.avatarPlaceholder}>
                    {user.username.charAt(0).toUpperCase()}
                  </div>
                )}
                <div className={styles.userInfo}>
                  <span className={styles.name}>{displayName}</span>
                  <span className={styles.username}>@{user.username}</span>
                </div>
                <div className={styles.arrowIcon}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="9 18 15 12 9 6"></polyline>
                  </svg>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
