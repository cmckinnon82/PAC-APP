import AsyncStorage from "@react-native-async-storage/async-storage";
import { QueryClient } from "@tanstack/react-query";

const TEAM_CACHE_KEY = "pioneer_team_query_cache";
const TEAM_CACHE_META_KEY = "pioneer_team_cache_meta";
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

interface TeamCacheData {
  teamAnnouncements?: CacheEntry<any[]>;
  teamEvents?: CacheEntry<any[]>;
  teamUpcomingEvents?: CacheEntry<any[]>;
  teamPastEvents?: CacheEntry<any[]>;
  teamDocuments?: CacheEntry<any[]>;
  teamAthletes?: CacheEntry<any[]>;
  teamGroups?: CacheEntry<any[]>;
  teamProfile?: CacheEntry<any>;
}

const TEAM_QUERY_KEYS = [
  "teamAnnouncements",
  "teamEvents",
  "teamUpcomingEvents",
  "teamPastEvents",
  "teamDocuments",
  "teamAthletes",
  "teamGroups",
  "teamProfile",
] as const;

export async function persistTeamQueryCache(queryClient: QueryClient): Promise<void> {
  try {
    const cache: TeamCacheData = {};
    const now = Date.now();

    for (const key of TEAM_QUERY_KEYS) {
      const data = queryClient.getQueryData([key]);
      if (data) {
        cache[key] = {
          data: data as any,
          timestamp: now,
        };
      }
    }

    if (Object.keys(cache).length > 0) {
      const meta: QueryMeta = {
        timestamp: now,
        expiry: now + CACHE_DURATION,
      };
      await AsyncStorage.setItem(TEAM_CACHE_KEY, JSON.stringify(cache));
      await AsyncStorage.setItem(TEAM_CACHE_META_KEY, JSON.stringify(meta));
    }
  } catch (error) {
    console.error("Failed to persist team query cache:", error);
  }
}

export async function restoreTeamQueryCache(queryClient: QueryClient): Promise<boolean> {
  try {
    const metaString = await AsyncStorage.getItem(TEAM_CACHE_META_KEY);
    if (!metaString) return false;

    const meta: QueryMeta = JSON.parse(metaString);
    const now = Date.now();

    if (meta.expiry < now) {
      await clearTeamQueryCache();
      return false;
    }

    const cacheString = await AsyncStorage.getItem(TEAM_CACHE_KEY);
    if (!cacheString) return false;

    const cache: TeamCacheData = JSON.parse(cacheString);
    const isStale = meta.timestamp + STALE_TIME < now;

    for (const key of TEAM_QUERY_KEYS) {
      const entry = cache[key];
      if (entry?.data) {
        queryClient.setQueryData([key], entry.data);
      }
    }

    if (isStale) {
      setTimeout(() => {
        for (const key of TEAM_QUERY_KEYS) {
          queryClient.refetchQueries({ queryKey: [key] });
        }
      }, 500);
    }

    return true;
  } catch (error) {
    console.error("Failed to restore team query cache:", error);
    return false;
  }
}

export async function clearTeamQueryCache(): Promise<void> {
  try {
    await AsyncStorage.multiRemove([TEAM_CACHE_KEY, TEAM_CACHE_META_KEY]);
  } catch (error) {
    console.error("Failed to clear team query cache:", error);
  }
}

export function getTeamCacheStaleTime(): number {
  return STALE_TIME;
}

export function getTeamCacheDuration(): number {
  return CACHE_DURATION;
}
