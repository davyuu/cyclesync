/* eslint-disable @typescript-eslint/no-require-imports */
jest.mock('firebase/auth', () => ({
  connectAuthEmulator: jest.fn(),
  getAuth: jest.fn(),
}));

jest.mock('@/firebase/client', () => ({
  getFirebaseClient: jest.fn(),
}));

describe('getFirebaseAuth for web', () => {
  beforeEach(() => {
    jest.resetModules();
    jest.clearAllMocks();
    delete process.env.EXPO_PUBLIC_FIREBASE_EMULATOR_HOST;
  });

  it('uses browser persistence and caches the Firebase Auth instance', () => {
    const app = { name: '[DEFAULT]' };
    const auth = { app };
    const firebaseAuth = require('firebase/auth');
    const firebaseClient = require('@/firebase/client');
    firebaseClient.getFirebaseClient.mockReturnValue(app);
    firebaseAuth.getAuth.mockReturnValue(auth);

    const { getFirebaseAuth } = require('./auth.ts');
    expect(getFirebaseAuth()).toBe(auth);
    expect(getFirebaseAuth()).toBe(auth);
    expect(firebaseAuth.getAuth).toHaveBeenCalledTimes(1);
  });

  it('connects to the Auth emulator in development', () => {
    const app = { name: '[DEFAULT]' };
    const auth = { app };
    const firebaseAuth = require('firebase/auth');
    const firebaseClient = require('@/firebase/client');
    firebaseClient.getFirebaseClient.mockReturnValue(app);
    firebaseAuth.getAuth.mockReturnValue(auth);
    process.env.EXPO_PUBLIC_FIREBASE_EMULATOR_HOST = '127.0.0.1';

    const { getFirebaseAuth } = require('./auth.ts');
    getFirebaseAuth();

    expect(firebaseAuth.connectAuthEmulator).toHaveBeenCalledWith(auth, 'http://127.0.0.1:9099', {
      disableWarnings: true,
    });
  });

  it('fails closed when explicit mock mode has no Firebase app', () => {
    const firebaseClient = require('@/firebase/client');
    firebaseClient.getFirebaseClient.mockReturnValue(null);
    const { getFirebaseAuth } = require('./auth.ts');

    expect(() => getFirebaseAuth()).toThrow(
      'Authentication is unavailable while development mock mode is enabled.',
    );
  });
});
