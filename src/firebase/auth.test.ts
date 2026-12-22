import { Platform } from 'react-native';
import { connectAuthEmulator, getAuth } from 'firebase/auth';
import { getFirebaseClient } from '@/firebase/client';
import { getFirebaseAuth } from './auth';

jest.mock('firebase/auth', () => ({
  connectAuthEmulator: jest.fn(),
  getAuth: jest.fn(),
}));

jest.mock('@/firebase/client', () => ({
  getFirebaseClient: jest.fn(),
}));

jest.mock('react-native', () => ({
  Platform: { OS: 'web' },
}));

describe('getFirebaseAuth', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    delete process.env.EXPO_PUBLIC_FIREBASE_EMULATOR_HOST;
    (Platform as unknown as { OS: string }).OS = 'web';
  });

  it('returns the Firebase Auth instance on web', () => {
    const app = { name: '[DEFAULT]' };
    const auth = { app };
    jest.mocked(getFirebaseClient).mockReturnValue(app as never);
    jest.mocked(getAuth).mockReturnValue(auth as never);

    expect(getFirebaseAuth()).toBe(auth);
    expect(getAuth).toHaveBeenCalledWith(app);
    expect(connectAuthEmulator).not.toHaveBeenCalled();
  });

  it('connects to the Auth emulator in development when a host is configured', () => {
    const auth = { app: { name: '[DEFAULT]' } };
    jest.mocked(getFirebaseClient).mockReturnValue(auth.app as never);
    jest.mocked(getAuth).mockReturnValue(auth as never);
    process.env.EXPO_PUBLIC_FIREBASE_EMULATOR_HOST = '127.0.0.1';

    expect(getFirebaseAuth()).toBe(auth);
    expect(connectAuthEmulator).toHaveBeenCalledWith(
      auth,
      'http://127.0.0.1:9099',
      { disableWarnings: true },
    );
    getFirebaseAuth();
    expect(connectAuthEmulator).toHaveBeenCalledTimes(1);
  });

  it('fails closed when explicit mock mode has no Firebase app', () => {
    jest.mocked(getFirebaseClient).mockReturnValue(null);

    expect(() => getFirebaseAuth()).toThrow(
      'Authentication is unavailable while development mock mode is enabled.',
    );
  });

  it('does not attempt the web popup adapter on native platforms', () => {
    (Platform as unknown as { OS: string }).OS = 'ios';

    expect(() => getFirebaseAuth()).toThrow('Native Google sign-in is not configured yet.');
    expect(getFirebaseClient).not.toHaveBeenCalled();
  });
});
