import type { Motorcycle } from '../types/motorcycle';

export const CATALOG_CACHE_KEY = 'ggm_catalog_cache_v1';
export const CATALOG_CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes

export interface CachedCatalogPayload {
  version: 1;
  cachedAt: number;
  items: Motorcycle[];
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function getDefaultStorage(): StorageLike | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

export function isCacheFresh(cachedAt: number, now = Date.now(), ttlMs = CATALOG_CACHE_TTL_MS): boolean {
  return Number.isFinite(cachedAt) && now - cachedAt >= 0 && now - cachedAt < ttlMs;
}

export function readCachedCatalog(storage: StorageLike | null = getDefaultStorage()): CachedCatalogPayload | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(CATALOG_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CachedCatalogPayload>;
    if (
      parsed.version !== 1 ||
      typeof parsed.cachedAt !== 'number' ||
      !Array.isArray(parsed.items)
    ) {
      return null;
    }
    return {
      version: 1,
      cachedAt: parsed.cachedAt,
      items: parsed.items,
    };
  } catch {
    return null;
  }
}

export function writeCachedCatalog(
  items: Motorcycle[],
  now = Date.now(),
  storage: StorageLike | null = getDefaultStorage(),
): boolean {
  if (!storage) return false;
  const publishedItems = items.filter((item) => item.published && !item.isSeed);
  const payload: CachedCatalogPayload = {
    version: 1,
    cachedAt: now,
    items: publishedItems,
  };

  try {
    storage.setItem(CATALOG_CACHE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    // If localStorage quota is tight because of large photos, save cover photo only per unit
    try {
      const compactPayload: CachedCatalogPayload = {
        version: 1,
        cachedAt: now,
        items: publishedItems.map((moto) => ({
          ...moto,
          photos: moto.photos.slice(0, 1),
        })),
      };
      storage.setItem(CATALOG_CACHE_KEY, JSON.stringify(compactPayload));
      return true;
    } catch {
      return false;
    }
  }
}

export function clearCachedCatalog(storage: StorageLike | null = getDefaultStorage()): void {
  if (!storage) return;
  try {
    storage.removeItem(CATALOG_CACHE_KEY);
  } catch {
    // Ignore storage removal errors
  }
}

export function isQuotaExceededError(error: unknown): boolean {
  const message =
    error instanceof Error
      ? error.message
      : typeof error === 'string'
        ? error
        : JSON.stringify(error ?? '');
  return /quota|resource-exhausted|free daily read/i.test(message);
}
