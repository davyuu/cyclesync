export type FirebaseConfig = {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
};

export type RuntimeConfig = {
  firebase: FirebaseConfig | null;
  useMocks: boolean;
};

const requiredKeys: (keyof FirebaseConfig)[] = [
  'apiKey',
  'authDomain',
  'projectId',
  'storageBucket',
  'messagingSenderId',
  'appId',
];

export function resolveRuntimeConfig(input: {
  nodeEnv: string | undefined;
  useMocks: string | undefined;
  firebase: Partial<FirebaseConfig>;
}): RuntimeConfig {
  const missing = requiredKeys.filter((key) => !input.firebase[key]?.trim());
  const mocksRequested = input.useMocks === 'true';
  const isDevelopment = input.nodeEnv === 'development';

  if (mocksRequested && !isDevelopment) {
    throw new Error('Mock mode is only allowed when NODE_ENV is development.');
  }

  if (missing.length > 0) {
    if (mocksRequested && isDevelopment) {
      return { firebase: null, useMocks: true };
    }

    throw new Error(
      `Missing Firebase configuration: ${missing.join(', ')}. Configure a Firebase project or explicitly enable mock mode in development.`,
    );
  }

  return {
    firebase: input.firebase as FirebaseConfig,
    useMocks: false,
  };
}

export function getRuntimeConfig(): RuntimeConfig {
  return resolveRuntimeConfig({
    nodeEnv: process.env.NODE_ENV,
    useMocks: process.env.EXPO_PUBLIC_USE_MOCKS,
    firebase: {
      apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
      authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
      projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
      storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
      messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
      appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
    },
  });
}
