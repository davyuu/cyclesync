import { getFunctions, connectFunctionsEmulator, type Functions } from 'firebase/functions';
import { getFirebaseClient } from '@/firebase/client';

let cachedFunctions: Functions | null = null;

export function getFirebaseFunctions(): Functions {
  if (cachedFunctions) return cachedFunctions;
  const app = getFirebaseClient();
  if (!app) {
    throw new Error('Partner sharing is unavailable while development mock mode is enabled.');
  }
  const functions = getFunctions(app, 'us-central1');
  const emulatorHost = process.env.EXPO_PUBLIC_FIREBASE_FUNCTIONS_EMULATOR_HOST;
  if (__DEV__ && emulatorHost) {
    connectFunctionsEmulator(functions, emulatorHost, 5001);
  }
  cachedFunctions = functions;
  return functions;
}
