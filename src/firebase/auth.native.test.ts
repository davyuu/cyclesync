/* eslint-disable @typescript-eslint/no-require-imports */
jest.mock('firebase/auth', () => ({
  connectAuthEmulator: jest.fn(),
  getAuth: jest.fn(),
  getReactNativePersistence: jest.fn(),
  initializeAuth: jest.fn(),
}));

jest.mock('@/firebase/client', () => ({
  getFirebaseClient: jest.fn(),
}));

describe('getFirebaseAuth for native', () => {
  beforeEach(() => {
    jest.resetModules();
    jest.clearAllMocks();
    delete process.env.EXPO_PUBLIC_FIREBASE_EMULATOR_HOST;
  });

  it('initializes Firebase Auth with AsyncStorage persistence and caches it', () => {
    const app = { name: '[DEFAULT]' };
    const auth = { app };
    const firebaseAuth = require('firebase/auth');
    const firebaseClient = require('@/firebase/client');
    const asyncStorage = require('@react-native-async-storage/async-storage').default;
    const persistence = { type: 'LOCAL' };
    firebaseClient.getFirebaseClient.mockReturnValue(app);
    firebaseAuth.getReactNativePersistence.mockReturnValue(persistence);
    firebaseAuth.initializeAuth.mockReturnValue(auth);

    const { getFirebaseAuth } = require('./auth.native');
    expect(getFirebaseAuth()).toBe(auth);
    expect(getFirebaseAuth()).toBe(auth);
    expect(firebaseAuth.getReactNativePersistence).toHaveBeenCalledWith(asyncStorage);
    expect(firebaseAuth.initializeAuth).toHaveBeenCalledTimes(1);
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

  it('connects to the Auth emulator in development', () => {
    const app = { name: '[DEFAULT]' };
    const auth = { app };
    const firebaseAuth = require('firebase/auth');
    const firebaseClient = require('@/firebase/client');
    firebaseClient.getFirebaseClient.mockReturnValue(app);
    firebaseAuth.initializeAuth.mockReturnValue(auth);
    process.env.EXPO_PUBLIC_FIREBASE_EMULATOR_HOST = '10.0.2.2';

    const { getFirebaseAuth } = require('./auth.native');
    getFirebaseAuth();

    expect(firebaseAuth.connectAuthEmulator).toHaveBeenCalledWith(auth, 'http://10.0.2.2:9099', {
      disableWarnings: true,
    });
  });

  it('rethrows initialization failures other than an existing auth instance', () => {
    const firebaseClient = require('@/firebase/client');
    const firebaseAuth = require('firebase/auth');
    firebaseClient.getFirebaseClient.mockReturnValue({ name: '[DEFAULT]' });
    firebaseAuth.initializeAuth.mockImplementation(() => {
      throw new Error('Unexpected initialization failure');
    });
    const { getFirebaseAuth } = require('./auth.native');

    expect(() => getFirebaseAuth()).toThrow('Unexpected initialization failure');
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
