// ---------------------------------------------------------------------
// Client-side Firebase SDK — safe to import from 'use client' components.
// Initialized exactly once (guarded by getApps()) so React Fast Refresh /
// repeated module evaluation in the browser never re-registers the app.
//
// Only NEXT_PUBLIC_* env vars are read here, since this module is bundled
// into client JS. Server-only Firebase Admin credentials live in
// `lib/firebaseAdmin.ts` instead and must never be imported from here.
//
// Firebase Analytics is intentionally NOT initialized in this file — it
// requires `window`/`indexedDB` and would crash if this module is ever
// evaluated on the server (e.g. during SSR of a client component). If you
// want Analytics later, lazy-load `firebase/analytics` inside a client-only
// `useEffect`.
// ---------------------------------------------------------------------
import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app';
import { getFirestore, type Firestore } from 'firebase/firestore';
import { getStorage, type FirebaseStorage } from 'firebase/storage';
import { getAuth, type Auth } from 'firebase/auth';

const firebaseConfig = {
  // `getAuth()` validates the *shape* of apiKey synchronously (even before
  // any network call), so an empty string throws `auth/invalid-api-key`
  // during `next build`'s static prerendering — long before anyone gets a
  // chance to sign in. A placeholder keeps the build/SSR working with no
  // Firebase project configured yet; real sign-in still correctly fails
  // until real values are set in .env.local.
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || 'AIzaSyDUMMY-PLACEHOLDER-KEY-00000000',
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

if (!process.env.NEXT_PUBLIC_FIREBASE_API_KEY || !firebaseConfig.projectId) {
  // Don't throw — this file is imported by many client components, and a
  // hard throw at import time would blank-page the whole app. Uploads,
  // auth, etc. will fail with clear Firebase SDK errors instead.
  console.warn(
    '[firebase] NEXT_PUBLIC_FIREBASE_* environment variables are missing. ' +
      'Copy .env.local.example to .env.local and fill in your Firebase project config.'
  );
}

export const firebaseApp: FirebaseApp = getApps().length ? getApp() : initializeApp(firebaseConfig);

export const db: Firestore = getFirestore(firebaseApp);
export const storage: FirebaseStorage = getStorage(firebaseApp);
export const auth: Auth = getAuth(firebaseApp);
