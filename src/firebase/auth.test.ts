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
    expect(firebaseAuth.connectAuthEmulator).toHaveBeenCalledWith(auth, 'http://127.0.0.1:9099', {
      disableWarnings: true,
    });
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
