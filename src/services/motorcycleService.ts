import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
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

export function subscribePublishedMotorcycles(
  onData: (motorcycles: Motorcycle[]) => void,
  onError: (message: string) => void,
) {
  const q = query(collection(db, COLLECTION_PATH), where('published', '==', true));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map(mapSnapshotDoc);
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, COLLECTION_PATH);
      } catch {
        onError('No pudimos sincronizar el catálogo en tiempo real.');
      }
    },
  );
}

export function subscribeAllMotorcycles(
  onData: (motorcycles: Motorcycle[]) => void,
  onError: (message: string) => void,
) {
  return onSnapshot(
    collection(db, COLLECTION_PATH),
    (snapshot) => {
      const items = snapshot.docs.map(mapSnapshotDoc);
      items.sort((a, b) => b.createdAtMs - a.createdAtMs);
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, COLLECTION_PATH);
      } catch {
        onError('No pudimos cargar el inventario del panel.');
      }
    },
  );
}

export async function checkUserIsAdmin(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) {
    return false;
  }
  if (user.email?.toLowerCase() === OWNER_EMAIL.toLowerCase()) {
    return true;
  }
  const path = `admins/${user.uid}`;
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
): Promise<string> {
  const sanitized = sanitizeMotorcyclePayload(values);
  const docId = generateMotorcycleId(sanitized.brand, sanitized.model);
  const docPath = `${COLLECTION_PATH}/${docId}`;

  try {
    await setDoc(doc(db, COLLECTION_PATH, docId), {
      ...sanitized,
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

export async function updateMotorcycle(
  id: string,
  values: MotorcycleFormValues,
): Promise<void> {
  const sanitized = sanitizeMotorcyclePayload(values);
  const docPath = `${COLLECTION_PATH}/${id}`;

  try {
    await updateDoc(doc(db, COLLECTION_PATH, id), {
      ...sanitized,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function quickUpdateMotorcycle(
  id: string,
  patch: Partial<{ status: MotorcycleStatus; featured: boolean; published: boolean }>,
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
