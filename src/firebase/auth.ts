import { getAuth, connectAuthEmulator, type Auth } from 'firebase/auth';
import { Platform } from 'react-native';
import { getFirebaseClient } from '@/firebase/client';

let emulatorConnected = false;

export function getFirebaseAuth(): Auth {
  if (Platform.OS !== 'web') {
    throw new Error(
      'Native Google sign-in is not configured yet. Use the web app until the native OAuth adapter is added.',
    );
  }

  const app = getFirebaseClient();
  if (!app) {
    throw new Error('Authentication is unavailable while development mock mode is enabled.');
  }

  const auth = getAuth(app);
  const emulatorHost = process.env.EXPO_PUBLIC_FIREBASE_EMULATOR_HOST;

  if (__DEV__ && emulatorHost && !emulatorConnected) {
    connectAuthEmulator(auth, `http://${emulatorHost}:9099`, { disableWarnings: true });
    emulatorConnected = true;
  }

  return auth;
}
