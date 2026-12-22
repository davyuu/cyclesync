import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import { getRuntimeConfig } from '@/firebase/config';

// Firebase app initialization only. Auth and data access are deferred to later milestones.
export function getFirebaseClient(): FirebaseApp | null {
  const config = getRuntimeConfig();

  if (config.useMocks) {
    return null;
  }

  if (!config.firebase) {
    throw new Error('Firebase configuration is unavailable.');
  }

  return getApps().length > 0 ? getApp() : initializeApp(config.firebase);
}
