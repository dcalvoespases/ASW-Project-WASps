import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import styles from '../styles/SearchBar.module.css'; // Lo crearemos en el paso 2

export const SearchBar = () => {
  const { t } = useTranslation();
  const [searchTerm, setSearchTerm] = useState('');
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // Si la URL ya tiene una búsqueda (ej: al recargar), rellenar el input
  useEffect(() => {
    const query = searchParams.get('search');
    if (query) {
      setSearchTerm(query);
    } else {
      setSearchTerm('');
    }
  }, [searchParams]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchTerm.trim()) {
      // Redirigimos a la página principal con el parámetro de búsqueda
      navigate(`/?search=${encodeURIComponent(searchTerm.trim())}`);
    } else {
      // Si borran el texto, volvemos al inicio limpio
      navigate('/');
    }
  };

  // Detectar cuando se borra el input y actualizar la URL
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchTerm(value);
    
    // Si el usuario borra todo el texto, limpiar la búsqueda
    if (value === '' && searchParams.has('search')) {
      navigate('/');
    }
  };

  return (
    <form onSubmit={handleSubmit} className={styles.searchForm}>
      <div className={styles.inputWrapper}>
        {/* Icono de Lupa (SVG inline) */}
        <svg className={styles.searchIcon} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="11" cy="11" r="8"></circle>
          <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
        </svg>
        
        <input
          type="text"
          placeholder={t('navbar.search_placeholder')}
          value={searchTerm}
          onChange={handleChange}
          className={styles.searchInput}
        />
      </div>
    </form>
  );
};