import { create } from 'zustand'

interface CacheEntry<T> {
  data: T
  timestamp: number
}

interface CacheStore {
  cache: Record<string, CacheEntry<any>>
  setCache: (key: string, data: any) => void
  getCache: (key: string) => any | null
  invalidate: (keyPattern?: string) => void
  clear: () => void
}

const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes default validity for "fresh" check if we wanted, but for stale-while-revalidate we just want existence.

export const useCacheStore = create<CacheStore>((set, get) => ({
  cache: {},

  setCache: (key, data) => {
    set((state) => ({
      cache: {
        ...state.cache,
        [key]: {
          data,
          timestamp: Date.now(),
        },
      },
    }))
  },

  getCache: (key) => {
    const entry = get().cache[key]
    if (!entry) return null
    return entry.data
  },

  invalidate: (keyPattern) => {
    if (!keyPattern) {
        set({ cache: {} })
        return
    }
    set((state) => {
      const newCache = { ...state.cache }
      Object.keys(newCache).forEach((key) => {
        if (key.includes(keyPattern)) {
          delete newCache[key]
        }
      })
      return { cache: newCache }
    })
  },

  clear: () => set({ cache: {} }),
}))
