import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CATALOG_CACHE_KEY,
  CATALOG_CACHE_TTL_MS,
  clearCachedCatalog,
  isCacheFresh,
  isQuotaExceededError,
  readCachedCatalog,
  writeCachedCatalog,
  type StorageLike,
} from './catalogCache';
import type { Motorcycle } from '../types/motorcycle';

function createMemoryStorage(maxBytes = Infinity): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem(key) {
      return map.get(key) ?? null;
    },
    setItem(key, value) {
      if (value.length > maxBytes) {
        throw new Error('QuotaExceededError');
      }
      map.set(key, value);
    },
    removeItem(key) {
      map.delete(key);
    },
  };
}

const realMoto: Motorcycle = {
  id: 'real-moto-1',
  brand: 'Honda',
  model: 'CB 250 Twister',
  year: 2023,
  km: 6200,
  engineCc: 250,
  category: 'naked',
  condition: 'usada',
  transmission: 'Manual 6 velocidades',
  fuel: 'Nafta',
  color: 'Negro',
  description: 'Excelente estado.',
  photos: ['data:image/webp;base64,AAAA', 'data:image/webp;base64,BBBB'],
  status: 'disponible',
  featured: true,
  published: true,
  createdBy: 'owner',
  createdAtMs: 1000,
  updatedAtMs: 1000,
};

const draftMoto: Motorcycle = {
  ...realMoto,
  id: 'draft-moto-2',
  published: false,
};

test('writeCachedCatalog stores only published real motos and reads them back', () => {
  const storage = createMemoryStorage();
  const ok = writeCachedCatalog([realMoto, draftMoto], 5000, storage);
  assert.equal(ok, true);

  const cached = readCachedCatalog(storage);
  assert.ok(cached);
  assert.equal(cached.cachedAt, 5000);
  assert.equal(cached.items.length, 1);
  assert.equal(cached.items[0].id, 'real-moto-1');
  assert.equal(cached.items[0].photos.length, 2);
});

test('writeCachedCatalog falls back to cover photo only when storage space is tight', () => {
  const fullPayload = JSON.stringify({ version: 1, cachedAt: 5000, items: [realMoto] });
  const compactPayload = JSON.stringify({
    version: 1,
    cachedAt: 5000,
    items: [{ ...realMoto, photos: [realMoto.photos[0]] }],
  });
  const storage = createMemoryStorage(compactPayload.length + 5);
  assert.ok(fullPayload.length > compactPayload.length + 5);

  const ok = writeCachedCatalog([realMoto], 5000, storage);
  assert.equal(ok, true);

  const cached = readCachedCatalog(storage);
  assert.ok(cached);
  assert.equal(cached.items[0].photos.length, 1);
});

test('isCacheFresh respects TTL boundaries and clearCachedCatalog removes data', () => {
  assert.equal(isCacheFresh(1000, 1000 + CATALOG_CACHE_TTL_MS - 1), true);
  assert.equal(isCacheFresh(1000, 1000 + CATALOG_CACHE_TTL_MS), false);

  const storage = createMemoryStorage();
  writeCachedCatalog([realMoto], 1000, storage);
  clearCachedCatalog(storage);
  assert.equal(storage.getItem(CATALOG_CACHE_KEY), null);
  assert.equal(readCachedCatalog(storage), null);
});

test('isQuotaExceededError detects Firestore quota messages accurately', () => {
  assert.equal(
    isQuotaExceededError(
      new Error("Quota exceeded for quota metric 'Free daily read units per project'"),
    ),
    true,
  );
  assert.equal(isQuotaExceededError('resource-exhausted'), true);
  assert.equal(isQuotaExceededError(new Error('Permission denied')), false);
});
