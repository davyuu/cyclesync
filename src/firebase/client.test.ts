import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import { getRuntimeConfig } from './config';
import { getFirebaseClient } from './client';

jest.mock('firebase/app', () => ({
  getApp: jest.fn(),
  getApps: jest.fn(),
  initializeApp: jest.fn(),
}));

jest.mock('./config', () => ({
  getRuntimeConfig: jest.fn(),
}));

const mockedGetRuntimeConfig = jest.mocked(getRuntimeConfig);
const app = { name: '[DEFAULT]' } as FirebaseApp;
const firebaseConfig = {
  apiKey: 'public-api-key',
  authDomain: 'cyclesync-dev.firebaseapp.com',
  projectId: 'cyclesync-dev',
  storageBucket: 'cyclesync-dev.appspot.com',
  messagingSenderId: '123456789',
  appId: '1:123456789:web:abcdef',
};

describe('getFirebaseClient', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('does not initialize Firebase when explicit development mock mode is enabled', () => {
    mockedGetRuntimeConfig.mockReturnValue({ firebase: null, useMocks: true });

    expect(getFirebaseClient()).toBeNull();
    expect(getApps).not.toHaveBeenCalled();
    expect(getApp).not.toHaveBeenCalled();
    expect(initializeApp).not.toHaveBeenCalled();
  });

  it('initializes Firebase when no app exists', () => {
    mockedGetRuntimeConfig.mockReturnValue({ firebase: firebaseConfig, useMocks: false });
    jest.mocked(getApps).mockReturnValue([]);
    jest.mocked(initializeApp).mockReturnValue(app);

    expect(getFirebaseClient()).toBe(app);
    expect(initializeApp).toHaveBeenCalledWith(firebaseConfig);
  });

  it('reuses an existing Firebase app', () => {
    mockedGetRuntimeConfig.mockReturnValue({ firebase: firebaseConfig, useMocks: false });
    jest.mocked(getApps).mockReturnValue([app]);
    jest.mocked(getApp).mockReturnValue(app);

    expect(getFirebaseClient()).toBe(app);
    expect(getApp).toHaveBeenCalledTimes(1);
    expect(initializeApp).not.toHaveBeenCalled();
  });

  it('fails closed when runtime configuration has no Firebase config', () => {
    mockedGetRuntimeConfig.mockReturnValue({ firebase: null, useMocks: false });

    expect(() => getFirebaseClient()).toThrow('Firebase configuration is unavailable.');
    expect(initializeApp).not.toHaveBeenCalled();
  });
});
