/* eslint-disable @typescript-eslint/no-require-imports */
jest.mock('firebase/auth', () => ({
  connectAuthEmulator: jest.fn(),
  getAuth: jest.fn(),
  initializeAuth: jest.fn(),
}));

jest.mock('firebase/auth/react-native', () => ({
  getReactNativePersistence: jest.fn(),
}));

jest.mock('@/firebase/client', () => ({
  getFirebaseClient: jest.fn(),
}));

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: { getItem: jest.fn(), setItem: jest.fn(), removeItem: jest.fn() },
}));

describe('getFirebaseAuth for native', () => {
  beforeEach(() => {
    jest.resetModules();
    jest.clearAllMocks();
    delete process.env.EXPO_PUBLIC_FIREBASE_EMULATOR_HOST;
  });

  it('initializes Firebase Auth with AsyncStorage persistence', () => {
    const app = { name: '[DEFAULT]' };
    const auth = { app };
    const firebaseAuth = require('firebase/auth');
    const reactNativeAuth = require('firebase/auth/react-native');
    const firebaseClient = require('@/firebase/client');
    const asyncStorage = require('@react-native-async-storage/async-storage').default;
    const persistence = { type: 'LOCAL' };
    firebaseClient.getFirebaseClient.mockReturnValue(app);
    reactNativeAuth.getReactNativePersistence.mockReturnValue(persistence);
    firebaseAuth.initializeAuth.mockReturnValue(auth);

    const { getFirebaseAuth } = require('./auth.native');
    expect(getFirebaseAuth()).toBe(auth);
    expect(reactNativeAuth.getReactNativePersistence).toHaveBeenCalledWith(asyncStorage);
    expect(firebaseAuth.initializeAuth).toHaveBeenCalledWith(app, { persistence });
  });

  it('reuses an existing native auth instance if already initialized', () => {
    const app = { name: '[DEFAULT]' };
    const auth = { app };
    const firebaseAuth = require('firebase/auth');
    const firebaseClient = require('@/firebase/client');
    firebaseClient.getFirebaseClient.mockReturnValue(app);
    firebaseAuth.initializeAuth.mockImplementation(() => {
      throw Object.assign(new Error('Auth already initialized'), {
        code: 'auth/already-initialized',
      });
    });
    firebaseAuth.getAuth.mockReturnValue(auth);

    const { getFirebaseAuth } = require('./auth.native');
    expect(getFirebaseAuth()).toBe(auth);
    expect(firebaseAuth.getAuth).toHaveBeenCalledWith(app);
  });

  it('fails closed when explicit mock mode has no Firebase app', () => {
    const firebaseClient = require('@/firebase/client');
    firebaseClient.getFirebaseClient.mockReturnValue(null);
    const { getFirebaseAuth } = require('./auth.native');

    expect(() => getFirebaseAuth()).toThrow(
      'Authentication is unavailable while development mock mode is enabled.',
    );
  });
});
