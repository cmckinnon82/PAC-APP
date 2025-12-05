import AsyncStorage from "@react-native-async-storage/async-storage";
import { QueryClient } from "@tanstack/react-query";

const CACHE_KEY = "pioneer_query_cache";
const CACHE_META_KEY = "pioneer_cache_meta";
const CACHE_DURATION = 24 * 60 * 60 * 1000;
const STALE_TIME = 5 * 60 * 1000;

interface QueryMeta {
  timestamp: number;
  expiry: number;
}

interface CacheEntry<T> {
  data: T;
  timestamp: number;
}

interface CacheData {
  programs?: CacheEntry<any[]>;
  camps?: CacheEntry<any[]>;
  events?: CacheEntry<any[]>;
  faqs?: CacheEntry<any[]>;
  announcements?: CacheEntry<any[]>;
  jackrabbitClasses?: CacheEntry<any[]>;
}

const QUERY_KEYS = [
  "programs",
  "camps", 
  "events",
  "faqs",
  "announcements",
  "jackrabbitClasses",
] as const;

export async function persistQueryCache(queryClient: QueryClient): Promise<void> {
  try {
    const cache: CacheData = {};
    const now = Date.now();
    
    for (const key of QUERY_KEYS) {
      const data = queryClient.getQueryData([key]);
      if (data) {
        cache[key] = {
          data: data as any[],
          timestamp: now,
        };
      }
    }
    
    if (Object.keys(cache).length > 0) {
      const meta: QueryMeta = {
        timestamp: now,
        expiry: now + CACHE_DURATION,
      };
      await AsyncStorage.setItem(CACHE_KEY, JSON.stringify(cache));
      await AsyncStorage.setItem(CACHE_META_KEY, JSON.stringify(meta));
    }
  } catch (error) {
    console.error("Failed to persist query cache:", error);
  }
}

export async function restoreQueryCache(queryClient: QueryClient): Promise<boolean> {
  const safeJsonParse = <T>(str: string | null): T | null => {
    if (!str) return null;
    try {
      return JSON.parse(str) as T;
    } catch {
      return null;
    }
  };

  try {
    const metaString = await AsyncStorage.getItem(CACHE_META_KEY).catch(() => null);
    if (!metaString) return false;
    
    const meta = safeJsonParse<QueryMeta>(metaString);
    if (!meta) {
      await clearQueryCache();
      return false;
    }
    
    const now = Date.now();
    if (meta.expiry < now) {
      await clearQueryCache();
      return false;
    }
    
    const cacheString = await AsyncStorage.getItem(CACHE_KEY).catch(() => null);
    if (!cacheString) return false;
    
    const cache = safeJsonParse<CacheData>(cacheString);
    if (!cache) {
      await clearQueryCache();
      return false;
    }
    
    const isStale = (meta.timestamp + STALE_TIME) < now;
    
    for (const key of QUERY_KEYS) {
      const entry = cache[key];
      if (entry?.data) {
        queryClient.setQueryData([key], entry.data);
      }
    }
    
    if (isStale) {
      setTimeout(() => {
        for (const key of QUERY_KEYS) {
          queryClient.refetchQueries({ queryKey: [key] });
        }
      }, 500);
    }
    
    return true;
  } catch (error) {
    console.error("Failed to restore query cache:", error);
    await clearQueryCache().catch(() => {});
    return false;
  }
}

export async function clearQueryCache(): Promise<void> {
  try {
    await AsyncStorage.multiRemove([CACHE_KEY, CACHE_META_KEY]);
  } catch (error) {
    console.error("Failed to clear query cache:", error);
  }
}
