import {
  connectFirestoreEmulator,
  getFirestore,
  type Firestore,
} from 'firebase/firestore';
import { getFirebaseClient } from '@/firebase/client';

let cachedFirestore: Firestore | null = null;

export function getFirebaseFirestore(): Firestore {
  if (cachedFirestore) return cachedFirestore;

  const app = getFirebaseClient();
  if (!app) {
    throw new Error('Firestore is unavailable while development mock mode is enabled.');
  }

  const database = getFirestore(app);
  const emulatorHost = process.env.EXPO_PUBLIC_FIREBASE_EMULATOR_HOST;
  if (__DEV__ && emulatorHost) {
    connectFirestoreEmulator(database, emulatorHost, 8080);
  }

  cachedFirestore = database;
  return database;
}
