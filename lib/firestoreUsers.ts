// ---------------------------------------------------------------------
// Server-side Firestore CRUD helpers for the `users` collection.
// The Firestore document ID is always the Firebase Auth uid, and the
// document shape mirrors `User` from `lib/types.ts` (minus `id`, which
// is the document ID itself) — no snake_case mapping layer needed since
// Firestore stores camelCase fields natively.
// ---------------------------------------------------------------------
import { FieldValue } from 'firebase-admin/firestore';
import { getAdminDb } from './firebaseAdmin';
import type { User } from './types';

const USERS_COLLECTION = 'users';

export function usersCollection() {
  return getAdminDb().collection(USERS_COLLECTION);
}

export async function getUserById(id: string): Promise<User | null> {
  const snap = await usersCollection().doc(id).get();
  if (!snap.exists) return null;
  return { id: snap.id, ...(snap.data() as Omit<User, 'id'>) };
}

export async function getUserByEmail(email: string): Promise<User | null> {
  const snap = await usersCollection().where('email', '==', email.toLowerCase()).limit(1).get();
  if (snap.empty) return null;
  const doc = snap.docs[0];
  return { id: doc.id, ...(doc.data() as Omit<User, 'id'>) };
}

export async function listUsers(): Promise<User[]> {
  const snap = await usersCollection().orderBy('createdAt', 'desc').get();
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<User, 'id'>) }));
}

/** Creates the Firestore profile doc for a uid that already exists in Firebase Auth. */
export async function createUserProfile(
  uid: string,
  data: {
    name: string;
    email: string;
    phone: string;
    role: 'user' | 'admin' | 'super_admin';
    isActive?: boolean;
  }
): Promise<User> {
  const doc = {
    name: data.name,
    email: data.email.toLowerCase(),
    phone: data.phone || '',
    role: data.role,
    isActive: data.isActive ?? true,
    avatarUrl: '',
    favorites: [] as string[],
    downloads: [] as string[],
    createdAt: new Date().toISOString(),
    notifyNewLessons: true,
    language: 'so' as const,
    stats: { totalListeningTime: 0, playedItems: {}, completedBooks: [] },
  };
  await usersCollection().doc(uid).set(doc);
  return { id: uid, ...doc };
}

export async function updateUserProfile(id: string, patch: Record<string, unknown>): Promise<User | null> {
  const ref = usersCollection().doc(id);
  const snap = await ref.get();
  if (!snap.exists) return null;
  await ref.update(patch);
  const updated = await ref.get();
  return { id: updated.id, ...(updated.data() as Omit<User, 'id'>) };
}

export async function deleteUserProfile(id: string): Promise<void> {
  await usersCollection().doc(id).delete();
}

/** Atomically add a value to an array field without duplicating it. */
export const arrayUnion = (...values: unknown[]) => FieldValue.arrayUnion(...values);
/** Atomically remove a value from an array field. */
export const arrayRemove = (...values: unknown[]) => FieldValue.arrayRemove(...values);
/** Atomically increment a numeric field. */
export const increment = (n: number) => FieldValue.increment(n);
