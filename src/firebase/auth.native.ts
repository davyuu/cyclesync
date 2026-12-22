import AsyncStorage from '@react-native-async-storage/async-storage';
import { connectAuthEmulator, getAuth, initializeAuth, type Auth } from 'firebase/auth';
// Firebase's React Native entry point is selected by Metro; the ESLint resolver does not map package exports.
// eslint-disable-next-line import/no-unresolved
import { getReactNativePersistence } from 'firebase/auth/react-native';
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
