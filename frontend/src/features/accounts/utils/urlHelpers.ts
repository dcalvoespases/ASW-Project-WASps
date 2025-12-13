/**
 * Construye una URL completa para imágenes del backend
 * Si la URL ya es absoluta, la devuelve tal cual
 * Si es relativa, la prefija con la URL base del servidor
 */
export const buildMediaUrl = (url?: string | null): string => {
  if (!url) return ''
  
  // Si ya es una URL absoluta, devuélvela tal cual
  if (url.startsWith('http://') || url.startsWith('https://')) {
    return url
  }
  
  // Si es relativa, prefija con la URL base del servidor
  const baseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api'
  const serverBase = baseUrl.replace('/api', '') // Elimina /api del final
  
  // Si la URL no empieza con /, agrégalo
  const path = url.startsWith('/') ? url : `/${url}`
  
  return `${serverBase}${path}`
}
