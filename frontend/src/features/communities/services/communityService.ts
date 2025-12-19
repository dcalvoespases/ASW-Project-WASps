// src/features/communities/services/communityService.ts
import api from '@/shared/services/api'; // Importamos tu instancia configurada
import { Community, PaginatedCommunityList, CommunityFilters } from '../types/types';
import { PaginatedPostList, PostFilters } from '@/features/posts/types';

// URL base para este feature
const COMMUNITIES_URL = '/communities/';

export const communityService = {
  
  /**
   * Obtener lista de comunidades con filtros
   * GET /api/communities/?sort=...&subscribed=true
   */
  getAll: async (filters: CommunityFilters = {}) => {
    // Axios convierte automáticamente el objeto filters a query params (?page=1&sort=newest)
    const response = await api.get<PaginatedCommunityList>(COMMUNITIES_URL, { 
      params: filters 
    });
    return response.data;
  },

  /**
   * Obtener detalle de una comunidad por su slug
   * GET /api/communities/{slug}/
   */
  getBySlug: async (slug: string) => {
    const response = await api.get<Community>(`${COMMUNITIES_URL}${slug}/`);
    return response.data;
  },

  /**
   * Crear una nueva comunidad
   * POST /api/communities/
   * IMPORTANTE: Se usa FormData porque hay subida de imágenes
   */
  create: async (data: FormData) => {
    const response = await api.post<Community>('/communities/', data, {
      headers: {
        'Content-Type': 'multipart/form-data', 
      },
    });
    return response.data;
  },

  /**
   * Suscribirse a una comunidad
   * POST /api/communities/{slug}/subscribe/
   */
  subscribe: async (slug: string) => {
    const response = await api.post(`${COMMUNITIES_URL}${slug}/subscribe/`);
    return response.data;
  },

  /**
   * Dejar de seguir una comunidad
   * DELETE /api/communities/{slug}/subscribe/
   */
  unsubscribe: async (slug: string) => {
    const response = await api.delete(`${COMMUNITIES_URL}${slug}/subscribe/`);
    return response.data;
  },
  
  /**
   * Obtener los posts de una comunidad específica
   * GET /api/communities/{slug}/posts/
   */
  getPosts: async (slug: string, filters: PostFilters = {}) => {
     const response = await api.get<PaginatedPostList>(`${COMMUNITIES_URL}${slug}/posts/`, {
         params: filters
     });
     return response.data;
  }
};