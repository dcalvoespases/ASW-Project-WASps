import React, { useEffect, useState } from 'react';
// CORRECCIÓN AQUÍ: Importamos el servicio específico, no el api general
import { communityService } from '../services/communityService'; 
import { Community } from '../types';

export const CommunitiesList = () => {
  const [communities, setCommunities] = useState<Community[]>([]);
  const [filter, setFilter] = useState({ scope: 'local', sort: 'miembros' });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, [filter]);

  const fetchData = async () => {
    setLoading(true);
    try {
      // CORRECCIÓN AQUÍ: Usamos communityService.getAll()
      const data = await communityService.getAll({ 
          sort: filter.sort === 'miembros' ? 'most_members' : filter.sort as any, 
          // 'subscribed' es lo que espera el backend, no 'scope'
          subscribed: filter.scope === 'suscritos' 
      });
      setCommunities(data.results);
    } catch (error) {
      console.error("Error cargando comunidades", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="container" style={{ padding: '20px' }}>
        <h1 className="text-2xl font-bold mb-4">Explorar Comunidades</h1>
        
        {/* Filtros */}
        <div className="filters-bar flex gap-4 mb-6">
            <button 
                className={`btn ${filter.scope === 'local' ? 'font-bold' : ''}`}
                onClick={() => setFilter({...filter, scope: 'local'})}>
                Local
            </button>
            <button 
                className={`btn ${filter.scope === 'suscritos' ? 'font-bold' : ''}`}
                onClick={() => setFilter({...filter, scope: 'suscritos'})}>
                Suscrito
            </button>
            
            <select 
                className="border p-1 rounded"
                onChange={(e) => setFilter({...filter, sort: e.target.value})}
                value={filter.sort}
            >
                <option value="miembros">Más Miembros</option>
                <option value="publicaciones">Más Publicaciones</option>
                <option value="alphabetical">Alfabético</option>
            </select>
        </div>

        {/* Tabla */}
        {loading ? <p>Cargando...</p> : (
            <table className="w-full text-left border-collapse">
                <thead>
                    <tr className="border-b">
                        <th className="p-2">Nombre</th>
                        <th className="p-2">Suscriptores</th>
                        <th className="p-2">Acción</th>
                    </tr>
                </thead>
                <tbody>
                    {communities.map((community) => (
                        <tr key={community.id} className="border-b hover:bg-gray-50">
                            <td className="p-2 flex items-center gap-2">
                                <img 
                                    src={community.avatar_url || '/default_avatar.png'} 
                                    alt="Avatar"
                                    className="w-8 h-8 rounded-full object-cover"
                                    // Añade un fallback por si la imagen falla
                                    onError={(e) => {e.currentTarget.src = 'https://via.placeholder.com/30'}}
                                />
                                <div>
                                    <div className="font-bold">c/{community.name}</div>
                                    <div className="text-sm text-gray-500">{community.display_name}</div>
                                </div>
                            </td>
                            <td className="p-2">{community.subscribers_count}</td>
                            <td className="p-2">
                                {community.is_subscribed ? (
                                    <button className="px-3 py-1 bg-gray-200 rounded">Suscrito</button>
                                ) : (
                                    <button className="px-3 py-1 bg-blue-500 text-white rounded">Unirse</button>
                                )}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        )}
      </div>
    </div>
  );
};