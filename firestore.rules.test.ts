import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rulesSource = fs.readFileSync(path.resolve(process.cwd(), 'firestore.rules'), 'utf8');
const blueprint = JSON.parse(
  fs.readFileSync(path.resolve(process.cwd(), 'firebase-blueprint.json'), 'utf8'),
);

interface MockAuth {
  uid: string;
  email: string;
  email_verified: boolean;
}

const OWNER_EMAIL = 'bautomaradona2008@gmail.com';
const ID_REGEX = /^[a-zA-Z0-9_\-]+$/;
const ALLOWED_KEYS = [
  'brand', 'model', 'year', 'km', 'engineCc', 'category', 'condition',
  'transmission', 'fuel', 'color', 'description', 'photos',
  'status', 'featured', 'published', 'createdBy', 'createdAt', 'updatedAt',
];
const CATEGORIES = new Set(['enduro', 'naked', 'touring', 'deportiva', 'scooter', 'cub', 'custom']);
const CONDITIONS = new Set(['0km', 'usada']);
const STATUSES = new Set(['disponible', 'reservada', 'vendida']);

function evaluateCreateMotorcycle(
  auth: MockAuth | null,
  docId: string,
  payload: Record<string, unknown>,
  serverTime: number,
  admins: Set<string>,
): 'ALLOW' | 'PERMISSION_DENIED' {
  if (!auth || !auth.email_verified) return 'PERMISSION_DENIED';
  if (!docId || docId.length > 128 || !ID_REGEX.test(docId)) return 'PERMISSION_DENIED';
  const keys = Object.keys(payload);
  if (keys.length !== ALLOWED_KEYS.length || !ALLOWED_KEYS.every((k) => keys.includes(k))) {
    return 'PERMISSION_DENIED';
  }
  if (typeof payload.brand !== 'string' || payload.brand.length < 1 || payload.brand.length > 60) return 'PERMISSION_DENIED';
  if (typeof payload.model !== 'string' || payload.model.length < 1 || payload.model.length > 80) return 'PERMISSION_DENIED';
  if (!Number.isInteger(payload.year) || (payload.year as number) < 1950 || (payload.year as number) > 2030) return 'PERMISSION_DENIED';
  if (!Number.isInteger(payload.km) || (payload.km as number) < 0 || (payload.km as number) > 999999) return 'PERMISSION_DENIED';
  if (!Number.isInteger(payload.engineCc) || (payload.engineCc as number) < 49 || (payload.engineCc as number) > 3000) return 'PERMISSION_DENIED';
  if (!CATEGORIES.has(String(payload.category))) return 'PERMISSION_DENIED';
  if (!CONDITIONS.has(String(payload.condition))) return 'PERMISSION_DENIED';
  if (typeof payload.transmission !== 'string' || payload.transmission.length < 1 || payload.transmission.length > 40) return 'PERMISSION_DENIED';
  if (typeof payload.fuel !== 'string' || payload.fuel.length < 1 || payload.fuel.length > 30) return 'PERMISSION_DENIED';
  if (typeof payload.color !== 'string' || payload.color.length < 1 || payload.color.length > 40) return 'PERMISSION_DENIED';
  if (typeof payload.description !== 'string' || payload.description.length > 1200) return 'PERMISSION_DENIED';
  if (!Array.isArray(payload.photos) || payload.photos.length < 1 || payload.photos.length > 4) return 'PERMISSION_DENIED';
  if (!payload.photos.every((p) => typeof p === 'string' && p.length >= 5 && p.length <= 240000)) return 'PERMISSION_DENIED';
  if (!STATUSES.has(String(payload.status))) return 'PERMISSION_DENIED';
  if (typeof payload.featured !== 'boolean' || typeof payload.published !== 'boolean') return 'PERMISSION_DENIED';
  if (payload.createdBy !== auth.uid) return 'PERMISSION_DENIED';
  if (payload.createdAt !== serverTime || payload.updatedAt !== serverTime) return 'PERMISSION_DENIED';
  const isAdmin = auth.email === OWNER_EMAIL || admins.has(auth.uid);
  return isAdmin ? 'ALLOW' : 'PERMISSION_DENIED';
}

const SERVER_TIME = 1796147364000;
const validOwner: MockAuth = { uid: 'owner-uid-1', email: OWNER_EMAIL, email_verified: true };
const validPayload = (): Record<string, unknown> => ({
  brand: 'Honda',
  model: 'XR 250 Tornado',
  year: 2024,
  km: 3500,
  engineCc: 250,
  category: 'enduro',
  condition: 'usada',
  transmission: 'Manual 6 velocidades',
  fuel: 'Nafta',
  color: 'Rojo / Blanco',
  description: 'Única mano, service oficial al día.',
  photos: ['/src/assets/images/moto_enduro_250_1796147364107.jpg'],
  status: 'disponible',
  featured: true,
  published: true,
  createdBy: validOwner.uid,
  createdAt: SERVER_TIME,
  updatedAt: SERVER_TIME,
});

test('firestore.rules includes default-deny catch-all and all blueprint collections', () => {
  assert.match(rulesSource, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;/);
  assert.match(rulesSource, /match \/motorcycles\/\{motorcycleId\}/);
  assert.match(rulesSource, /match \/admins\/\{adminUid\}/);
  assert.equal(Object.keys(blueprint.firestore).length, 2);
});

test('Dirty Dozen #1-#3: unauthenticated, non-admin, and unverified owner email are denied', () => {
  assert.equal(evaluateCreateMotorcycle(null, 'moto-1', validPayload(), SERVER_TIME, new Set()), 'PERMISSION_DENIED');
  const randomUser: MockAuth = { uid: 'user-2', email: 'cliente@example.com', email_verified: true };
  assert.equal(
    evaluateCreateMotorcycle(randomUser, 'moto-2', { ...validPayload(), createdBy: randomUser.uid }, SERVER_TIME, new Set()),
    'PERMISSION_DENIED',
  );
  const spoofedOwner: MockAuth = { uid: 'spoof-3', email: OWNER_EMAIL, email_verified: false };
  assert.equal(
    evaluateCreateMotorcycle(spoofedOwner, 'moto-3', { ...validPayload(), createdBy: spoofedOwner.uid }, SERVER_TIME, new Set()),
    'PERMISSION_DENIED',
  );
});

test('Dirty Dozen #4-#6: shadow fields, identity spoofing, and forged timestamps are denied', () => {
  assert.equal(
    evaluateCreateMotorcycle(validOwner, 'moto-4', { ...validPayload(), price: 5000 }, SERVER_TIME, new Set()),
    'PERMISSION_DENIED',
  );
  assert.equal(
    evaluateCreateMotorcycle(validOwner, 'moto-5', { ...validPayload(), createdBy: 'other-uid' }, SERVER_TIME, new Set()),
    'PERMISSION_DENIED',
  );
  assert.equal(
    evaluateCreateMotorcycle(validOwner, 'moto-6', { ...validPayload(), createdAt: SERVER_TIME - 10000 }, SERVER_TIME, new Set()),
    'PERMISSION_DENIED',
  );
});

test('Dirty Dozen #8-#10: value poisoning, array overflow, and bad document IDs are denied', () => {
  assert.equal(
    evaluateCreateMotorcycle(validOwner, 'moto-8', { ...validPayload(), km: -10 }, SERVER_TIME, new Set()),
    'PERMISSION_DENIED',
  );
  assert.equal(
    evaluateCreateMotorcycle(
      validOwner,
      'moto-9',
      { ...validPayload(), photos: ['https://a.jpg', 'https://b.jpg', 'https://c.jpg', 'https://d.jpg', 'https://e.jpg'] },
      SERVER_TIME,
      new Set(),
    ),
    'PERMISSION_DENIED',
  );
  assert.equal(
    evaluateCreateMotorcycle(validOwner, 'bad/id..evil', validPayload(), SERVER_TIME, new Set()),
    'PERMISSION_DENIED',
  );
});

test('Valid owner motorcycle create passes all security checks', () => {
  assert.equal(
    evaluateCreateMotorcycle(validOwner, 'moto-valid-01', validPayload(), SERVER_TIME, new Set()),
    'ALLOW',
  );
});
