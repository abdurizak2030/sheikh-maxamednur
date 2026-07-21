// ---------------------------------------------------------------------
// Server-only Firebase Admin SDK. Never import this from a 'use client'
// component or anything bundled into browser JS — it holds a service
// account private key.
//
// Initialization is lazy (on first use) rather than at module top level.
// Next.js imports route modules during `next build` to read their route
// config, which would otherwise throw before .env.local is ever filled in.
// A global is used to survive dev-mode hot reloads without leaking apps.
// ---------------------------------------------------------------------
import { cert, getApps, getApp, initializeApp, type App } from 'firebase-admin/app';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';
import { getAuth, type Auth } from 'firebase-admin/auth';
import { getStorage } from 'firebase-admin/storage';

const globalForAdmin = globalThis as unknown as { firebaseAdminApp?: App };

function loadServiceAccount() {
  const projectId = process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  // Private keys are stored in .env files with literal "\n" sequences
  // (real newlines break most .env parsers), so they must be un-escaped.
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n');

  if (!projectId || !clientEmail || !privateKey) {
    throw new Error(
      'Missing Firebase Admin credentials. Set FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and ' +
        'FIREBASE_PRIVATE_KEY in .env.local (Firebase Console → Project settings → Service accounts → Generate new private key).'
    );
  }
  return { projectId, clientEmail, privateKey };
}

function getAdminApp(): App {
  if (globalForAdmin.firebaseAdminApp) return globalForAdmin.firebaseAdminApp;
  if (getApps().length) return getApp();

  const app = initializeApp({
    credential: cert(loadServiceAccount()),
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || process.env.FIREBASE_STORAGE_BUCKET,
  });

  if (process.env.NODE_ENV !== 'production') globalForAdmin.firebaseAdminApp = app;
  return app;
}

let _db: Firestore | null = null;
let _auth: Auth | null = null;

/** Firestore, via the Admin SDK (bypasses security rules — server use only). */
export function getAdminDb(): Firestore {
  if (!_db) _db = getFirestore(getAdminApp());
  return _db;
}

/** Firebase Auth, via the Admin SDK — verifying ID tokens, creating/deleting users, etc. */
export function getAdminAuth(): Auth {
  if (!_auth) _auth = getAuth(getAdminApp());
  return _auth;
}

/** The default Cloud Storage bucket, via the Admin SDK. */
export function getAdminBucket() {
  return getStorage(getAdminApp()).bucket();
}
