import AsyncStorage from '@react-native-async-storage/async-storage';
import { connectAuthEmulator, getAuth, initializeAuth, type Auth } from 'firebase/auth';
// @ts-expect-error Firebase's React Native entrypoint exports this runtime helper; shared declarations omit it.
import { getReactNativePersistence } from 'firebase/auth';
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

  let auth: Auth;
  try {
    auth = initializeAuth(app, {
      persistence: getReactNativePersistence(AsyncStorage),
    });
  } catch (error) {
    if (
      error &&
      typeof error === 'object' &&
      'code' in error &&
      error.code === 'auth/already-initialized'
    ) {
      auth = getAuth(app);
    } else {
      throw error;
    }
  }
  cachedAuth = auth;

  const emulatorHost = process.env.EXPO_PUBLIC_FIREBASE_EMULATOR_HOST;
  if (__DEV__ && emulatorHost && !emulatorConnected) {
    connectAuthEmulator(auth, `http://${emulatorHost}:9099`, {
      disableWarnings: true,
    });
    emulatorConnected = true;
  }

  return auth;
}
