import React from 'react';
import { useTranslation } from 'react-i18next';
import styles from '../styles/LanguageSelector.module.css';

interface LanguageSelectorProps {
  className?: string;
}

export const LanguageSelector: React.FC<LanguageSelectorProps> = ({ className }) => {
  const { i18n, t } = useTranslation();

  const changeLanguage = (lng: string) => {
    i18n.changeLanguage(lng);
  };

  const currentLang = i18n.language;
  const isEs = currentLang.startsWith('es');
  const isEn = currentLang.startsWith('en');

  return (
    <div 
      className={`${styles.container} ${className || ''}`} 
      role="group" 
      aria-label={t('common.language_selection')}
    >
      <button 
        onClick={() => changeLanguage('es')} 
        className={`${styles.button} ${isEs ? styles.active : ''}`}
        aria-pressed={isEs}
        aria-label={t('common.switch_to_spanish')}
        title={t('common.spanish')}
      >
        <span className={styles.label}>ES</span>
      </button>
      
      <button 
        onClick={() => changeLanguage('en')} 
        className={`${styles.button} ${isEn ? styles.active : ''}`}
        aria-pressed={isEn}
        aria-label={t('common.switch_to_english')}
        title={t('common.english')}
      >
        <span className={styles.label}>EN</span>
      </button>
    </div>
  );
};
