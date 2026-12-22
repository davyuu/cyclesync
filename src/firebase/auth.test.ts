jest.mock('firebase/auth', () => ({
  connectAuthEmulator: jest.fn(),
  getAuth: jest.fn(),
  getReactNativePersistence: jest.fn(),
  initializeAuth: jest.fn(),
}));

jest.mock('@/firebase/client', () => ({
  getFirebaseClient: jest.fn(),
}));

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: { getItem: jest.fn(), setItem: jest.fn(), removeItem: jest.fn() },
}));

jest.mock('react-native', () => ({
  Platform: { OS: 'web' },
}));

describe('getFirebaseAuth', () => {
  beforeEach(() => {
    jest.resetModules();
    jest.clearAllMocks();
    delete process.env.EXPO_PUBLIC_FIREBASE_EMULATOR_HOST;
    const { Platform } = require('react-native');
    Platform.OS = 'web';
  });

  it('uses browser persistence on web', () => {
    const app = { name: '[DEFAULT]' };
    const auth = { app };
    const firebaseAuth = require('firebase/auth');
    const firebaseClient = require('@/firebase/client');
    firebaseClient.getFirebaseClient.mockReturnValue(app);
    firebaseAuth.getAuth.mockReturnValue(auth);

    const { getFirebaseAuth } = require('./auth');
    expect(getFirebaseAuth()).toBe(auth);
    expect(firebaseAuth.getAuth).toHaveBeenCalledWith(app);
    expect(firebaseAuth.initializeAuth).not.toHaveBeenCalled();
  });

  it('uses AsyncStorage-backed persistence on native', () => {
    const app = { name: '[DEFAULT]' };
    const auth = { app };
    const firebaseAuth = require('firebase/auth');
    const firebaseClient = require('@/firebase/client');
    const asyncStorage = require('@react-native-async-storage/async-storage').default;
    const persistence = { type: 'LOCAL' };
    const { Platform } = require('react-native');
    Platform.OS = 'ios';
    firebaseClient.getFirebaseClient.mockReturnValue(app);
    firebaseAuth.getReactNativePersistence.mockReturnValue(persistence);
    firebaseAuth.initializeAuth.mockReturnValue(auth);

    const { getFirebaseAuth } = require('./auth');
    expect(getFirebaseAuth()).toBe(auth);
    expect(firebaseAuth.getReactNativePersistence).toHaveBeenCalledWith(asyncStorage);
    expect(firebaseAuth.initializeAuth).toHaveBeenCalledWith(app, { persistence });
  });

  it('connects to the Auth emulator once in development', () => {
    const app = { name: '[DEFAULT]' };
    const auth = { app };
    const firebaseAuth = require('firebase/auth');
    const firebaseClient = require('@/firebase/client');
    firebaseClient.getFirebaseClient.mockReturnValue(app);
    firebaseAuth.getAuth.mockReturnValue(auth);
    process.env.EXPO_PUBLIC_FIREBASE_EMULATOR_HOST = '127.0.0.1';

    const { getFirebaseAuth } = require('./auth');
    getFirebaseAuth();
    getFirebaseAuth();

    expect(firebaseAuth.connectAuthEmulator).toHaveBeenCalledTimes(1);
    expect(firebaseAuth.connectAuthEmulator).toHaveBeenCalledWith(
      auth,
      'http://127.0.0.1:9099',
      { disableWarnings: true },
    );
  });

  it('fails closed when explicit mock mode has no Firebase app', () => {
    const firebaseClient = require('@/firebase/client');
    firebaseClient.getFirebaseClient.mockReturnValue(null);
    const { getFirebaseAuth } = require('./auth');

    expect(() => getFirebaseAuth()).toThrow(
      'Authentication is unavailable while development mock mode is enabled.',
    );
  });
});
