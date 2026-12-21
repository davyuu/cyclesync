import { getApp, getApps, initializeApp } from 'firebase/app';
import { getFirebaseClient } from './client';

jest.mock('firebase/app', () => ({
  getApp: jest.fn(),
  getApps: jest.fn(),
  initializeApp: jest.fn(),
}));

const originalEnv = process.env;

const validEnv = {
  EXPO_PUBLIC_FIREBASE_API_KEY: 'public-api-key',
  EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN: 'cyclesync-dev.firebaseapp.com',
  EXPO_PUBLIC_FIREBASE_PROJECT_ID: 'cyclesync-dev',
  EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET: 'cyclesync-dev.appspot.com',
  EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: '123456789',
  EXPO_PUBLIC_FIREBASE_APP_ID: '1:123456789:web:abcdef',
};

describe('getFirebaseClient', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    process.env = {
      ...originalEnv,
      NODE_ENV: 'development',
      EXPO_PUBLIC_USE_MOCKS: 'false',
      ...validEnv,
    };
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  it('does not initialize Firebase when explicit development mock mode is enabled', () => {
    process.env.EXPO_PUBLIC_USE_MOCKS = 'true';

    expect(getFirebaseClient()).toBeNull();
    expect(getApps).not.toHaveBeenCalled();
    expect(getApp).not.toHaveBeenCalled();
    expect(initializeApp).not.toHaveBeenCalled();
  });

  it('initializes Firebase when no app exists', () => {
    const app = { name: '[DEFAULT]' };
    (getApps as jest.Mock).mockReturnValue([]);
    (initializeApp as jest.Mock).mockReturnValue(app);

    expect(getFirebaseClient()).toBe(app);
    expect(initializeApp).toHaveBeenCalledWith({
      apiKey: validEnv.EXPO_PUBLIC_FIREBASE_API_KEY,
      authDomain: validEnv.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
      projectId: validEnv.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
      storageBucket: validEnv.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
      messagingSenderId: validEnv.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
      appId: validEnv.EXPO_PUBLIC_FIREBASE_APP_ID,
    });
  });

  it('reuses an existing Firebase app', () => {
    const app = { name: '[DEFAULT]' };
    (getApps as jest.Mock).mockReturnValue([app]);
    (getApp as jest.Mock).mockReturnValue(app);

    expect(getFirebaseClient()).toBe(app);
    expect(getApp).toHaveBeenCalledTimes(1);
    expect(initializeApp).not.toHaveBeenCalled();
  });

  it('fails closed without valid Firebase configuration', () => {
    delete process.env.EXPO_PUBLIC_FIREBASE_API_KEY;

    expect(() => getFirebaseClient()).toThrow('Missing Firebase configuration');
    expect(initializeApp).not.toHaveBeenCalled();
  });
});
