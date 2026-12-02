import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getDocsFromCache,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  type DocumentData,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type { Motorcycle, MotorcycleFormValues, MotorcycleStatus } from '../types/motorcycle';
import {
  generateMotorcycleId,
  OWNER_EMAIL,
  sanitizeMotorcyclePayload,
} from '../utils/motorcycles';
import { writeCachedCatalog } from '../utils/catalogCache';

const COLLECTION_PATH = 'motorcycles';

function toMillis(value: unknown): number {
  if (value instanceof Timestamp) {
    return value.toMillis();
  }
  if (typeof value === 'number') {
    return value;
  }
  return Date.now();
}

function mapSnapshotDoc(snapshot: QueryDocumentSnapshot<DocumentData>): Motorcycle {
  const data = snapshot.data();
  return {
    id: snapshot.id,
    brand: String(data.brand ?? ''),
    model: String(data.model ?? ''),
    year: Number(data.year ?? new Date().getFullYear()),
    km: Number(data.km ?? 0),
    engineCc: Number(data.engineCc ?? 110),
    category: data.category ?? 'naked',
    condition: data.condition ?? 'usada',
    transmission: String(data.transmission ?? 'Manual'),
    fuel: String(data.fuel ?? 'Nafta'),
    color: String(data.color ?? ''),
    description: String(data.description ?? ''),
    photos: Array.isArray(data.photos) ? data.photos.map(String) : [],
    status: data.status ?? 'disponible',
    featured: Boolean(data.featured),
    published: Boolean(data.published),
    createdBy: String(data.createdBy ?? ''),
    createdAtMs: toMillis(data.createdAt),
    updatedAtMs: toMillis(data.updatedAt),
  };
}

export async function fetchPublishedMotorcycles(): Promise<Motorcycle[]> {
  const q = query(collection(db, COLLECTION_PATH), where('published', '==', true));
  try {
    const snapshot = await getDocs(q);
    const items = snapshot.docs.map(mapSnapshotDoc);
    if (items.length > 0) {
      writeCachedCatalog(items);
    }
    return items;
  } catch (error) {
    // Fallback to Firestore's IndexedDB persistent cache before failing
    try {
      const cachedSnap = await getDocsFromCache(q);
      if (!cachedSnap.empty) {
        const cachedItems = cachedSnap.docs.map(mapSnapshotDoc);
        writeCachedCatalog(cachedItems);
        return cachedItems;
      }
    } catch {
      // IndexedDB cache miss — proceed to structured error handler
    }
    handleFirestoreError(error, OperationType.LIST, COLLECTION_PATH);
  }
}

export async function fetchAllMotorcycles(): Promise<Motorcycle[]> {
  const colRef = collection(db, COLLECTION_PATH);
  try {
    const snapshot = await getDocs(colRef);
    const items = snapshot.docs.map(mapSnapshotDoc);
    items.sort((a, b) => b.createdAtMs - a.createdAtMs);
    writeCachedCatalog(items);
    return items;
  } catch (error) {
    try {
      const cachedSnap = await getDocsFromCache(colRef);
      if (!cachedSnap.empty) {
        const cachedItems = cachedSnap.docs.map(mapSnapshotDoc);
        cachedItems.sort((a, b) => b.createdAtMs - a.createdAtMs);
        return cachedItems;
      }
    } catch {
      // IndexedDB cache miss
    }
    handleFirestoreError(error, OperationType.LIST, COLLECTION_PATH);
  }
}

export async function checkUserIsAdmin(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) {
    return false;
  }
  if (user.email?.toLowerCase() === OWNER_EMAIL.toLowerCase()) {
    return true;
  }
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch (error) {
    console.warn('Admin check denied or unavailable:', error);
    return false;
  }
}

export async function createMotorcycle(
  values: MotorcycleFormValues,
  uid: string,
): Promise<Motorcycle> {
  const sanitized = sanitizeMotorcyclePayload(values);
  const docId = generateMotorcycleId(sanitized.brand, sanitized.model);
  const docPath = `${COLLECTION_PATH}/${docId}`;
  const now = Date.now();

  try {
    await setDoc(doc(db, COLLECTION_PATH, docId), {
      ...sanitized,
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      id: docId,
      ...sanitized,
      createdBy: uid,
      createdAtMs: now,
      updatedAtMs: now,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

export async function updateMotorcycle(
  id: string,
  values: MotorcycleFormValues,
): Promise<Partial<Motorcycle>> {
  const sanitized = sanitizeMotorcyclePayload(values);
  const docPath = `${COLLECTION_PATH}/${id}`;

  try {
    await updateDoc(doc(db, COLLECTION_PATH, id), {
      ...sanitized,
      updatedAt: serverTimestamp(),
    });
    return {
      ...sanitized,
      updatedAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function quickUpdateMotorcycle(
  id: string,
  patch: Partial<{
    status: MotorcycleStatus;
    featured: boolean;
    published: boolean;
    photos: string[];
  }>,
): Promise<void> {
  const docPath = `${COLLECTION_PATH}/${id}`;
  try {
    await updateDoc(doc(db, COLLECTION_PATH, id), {
      ...patch,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function deleteMotorcycle(id: string): Promise<void> {
  const docPath = `${COLLECTION_PATH}/${id}`;
  try {
    await deleteDoc(doc(db, COLLECTION_PATH, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}
