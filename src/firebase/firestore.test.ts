/* eslint-disable @typescript-eslint/no-require-imports */
jest.mock('firebase/firestore', () => ({
  connectFirestoreEmulator: jest.fn(),
  getFirestore: jest.fn(),
}));

jest.mock('@/firebase/client', () => ({
  getFirebaseClient: jest.fn(),
}));

describe('Firebase Firestore client', () => {
  beforeEach(() => {
    jest.resetModules();
    jest.clearAllMocks();
    delete process.env.EXPO_PUBLIC_FIREBASE_EMULATOR_HOST;
  });

  it('initializes once and connects to the configured development emulator', () => {
    const app = { name: 'test-app' };
    const database = { app };
    const sdk = require('firebase/firestore');
    const client = require('@/firebase/client');
    client.getFirebaseClient.mockReturnValue(app);
    sdk.getFirestore.mockReturnValue(database);
    process.env.EXPO_PUBLIC_FIREBASE_EMULATOR_HOST = '127.0.0.1';

    const { getFirebaseFirestore } = require('./firestore');
    expect(getFirebaseFirestore()).toBe(database);
    expect(getFirebaseFirestore()).toBe(database);
    expect(sdk.getFirestore).toHaveBeenCalledTimes(1);
    expect(sdk.connectFirestoreEmulator).toHaveBeenCalledWith(database, '127.0.0.1', 8080);
  });

  it('does not connect to an emulator when no host is configured', () => {
    const app = { name: 'test-app' };
    const database = { app };
    const sdk = require('firebase/firestore');
    const client = require('@/firebase/client');
    client.getFirebaseClient.mockReturnValue(app);
    sdk.getFirestore.mockReturnValue(database);

    const { getFirebaseFirestore } = require('./firestore');
    expect(getFirebaseFirestore()).toBe(database);
    expect(sdk.connectFirestoreEmulator).not.toHaveBeenCalled();
  });

  it('fails closed when Firebase is unavailable in mock mode', () => {
    const client = require('@/firebase/client');
    client.getFirebaseClient.mockReturnValue(null);
    const { getFirebaseFirestore } = require('./firestore');

    expect(() => getFirebaseFirestore()).toThrow(
      'Firestore is unavailable while development mock mode is enabled.',
    );
  });
});
