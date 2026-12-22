import { connectAuthEmulator, getAuth, type Auth } from 'firebase/auth';
import { getFirebaseClient } from '@/firebase/client';

let cachedAuth: Auth | null = null;
let emulatorConnected = false;

export function getFirebaseAuth(): Auth {
  if (cachedAuth) {
    return cachedAuth;
  }

  const app = getFirebaseClient();
  if (!app) {
    throw new Error('Authentication is unavailable while development mock mode is enabled.');
  }

  cachedAuth = getAuth(app);

  const emulatorHost = process.env.EXPO_PUBLIC_FIREBASE_EMULATOR_HOST;
  if (__DEV__ && emulatorHost && !emulatorConnected) {
    connectAuthEmulator(cachedAuth, `http://${emulatorHost}:9099`, {
      disableWarnings: true,
    });
    emulatorConnected = true;
  }

  return cachedAuth;
}
