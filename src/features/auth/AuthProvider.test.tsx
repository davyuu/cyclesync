import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { Pressable, Text } from 'react-native';
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import { AuthProvider, useAuth } from './AuthProvider';
import { getFirebaseAuth } from '@/firebase/auth';

jest.mock('firebase/auth', () => ({
  GoogleAuthProvider: jest.fn(),
  onAuthStateChanged: jest.fn(),
  signInWithPopup: jest.fn(),
  signOut: jest.fn(),
}));

jest.mock('@/firebase/auth', () => ({
  getFirebaseAuth: jest.fn(),
}));

function SessionLabel() {
  const { user, loading, error, signInWithGoogle, signOut } = useAuth();
  if (loading) return <Text>Loading session</Text>;
  if (error) return <Text>{error}</Text>;
  return (
    <>
      <Text>{user ? 'Signed in' : 'Signed out'}</Text>
      <Pressable testID="google-sign-in" onPress={() => void signInWithGoogle()}>
        <Text>Google sign in</Text>
      </Pressable>
      <Pressable testID="sign-out" onPress={() => void signOut()}>
        <Text>Sign out</Text>
      </Pressable>
    </>
  );
}

describe('AuthProvider', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(signInWithPopup).mockResolvedValue({} as never);
    jest.mocked(firebaseSignOut).mockResolvedValue();
  });

  it('restores the current Firebase session from the auth state observer', async () => {
    const unsubscribe = jest.fn();
    const currentUser = { uid: 'test-user', email: 'person@example.com' };
    jest.mocked(getFirebaseAuth).mockReturnValue({} as ReturnType<typeof getFirebaseAuth>);
    jest.mocked(onAuthStateChanged).mockImplementation((_auth, observerOrNext) => {
      if (typeof observerOrNext === 'function') {
        observerOrNext(currentUser as never);
      } else {
        observerOrNext.next(currentUser as never);
      }
      return unsubscribe;
    });

    const { getByText, unmount } = render(
      <AuthProvider>
        <SessionLabel />
      </AuthProvider>,
    );

    await waitFor(() => expect(getByText('Signed in')).toBeTruthy());
    unmount();
    expect(unsubscribe).toHaveBeenCalledTimes(1);
  });

  it('signs in with Google using the Firebase popup provider', async () => {
    const auth = {} as ReturnType<typeof getFirebaseAuth>;
    jest.mocked(getFirebaseAuth).mockReturnValue(auth);
    jest.mocked(onAuthStateChanged).mockImplementation((_auth, observerOrNext) => {
      if (typeof observerOrNext === 'function') observerOrNext(null);
      return jest.fn();
    });

    const { getByTestId } = render(
      <AuthProvider>
        <SessionLabel />
      </AuthProvider>,
    );
    await waitFor(() => expect(getByTestId('google-sign-in')).toBeTruthy());
    fireEvent.press(getByTestId('google-sign-in'));

    await waitFor(() => {
      expect(GoogleAuthProvider).toHaveBeenCalledTimes(1);
      expect(signInWithPopup).toHaveBeenCalledWith(auth, expect.any(GoogleAuthProvider));
    });
  });

  it('signs out through Firebase Auth', async () => {
    const auth = {} as ReturnType<typeof getFirebaseAuth>;
    jest.mocked(getFirebaseAuth).mockReturnValue(auth);
    jest.mocked(onAuthStateChanged).mockImplementation((_auth, observerOrNext) => {
      if (typeof observerOrNext === 'function') observerOrNext(null);
      return jest.fn();
    });

    const { getByTestId } = render(
      <AuthProvider>
        <SessionLabel />
      </AuthProvider>,
    );
    await waitFor(() => expect(getByTestId('sign-out')).toBeTruthy());
    fireEvent.press(getByTestId('sign-out'));

    await waitFor(() => expect(firebaseSignOut).toHaveBeenCalledWith(auth));
  });

  it('fails closed with a readable message when Firebase auth cannot initialize', async () => {
    jest.mocked(getFirebaseAuth).mockImplementation(() => {
      throw new Error('Authentication is unavailable while development mock mode is enabled.');
    });

    const { getByText } = render(
      <AuthProvider>
        <SessionLabel />
      </AuthProvider>,
    );

    await waitFor(() =>
      expect(
        getByText('Authentication is unavailable while development mock mode is enabled.'),
      ).toBeTruthy(),
    );
  });

  it('converts missing Firebase configuration errors into setup guidance', async () => {
    jest.mocked(getFirebaseAuth).mockImplementation(() => {
      throw new Error('Missing Firebase configuration: apiKey.');
    });

    const { getByText } = render(
      <AuthProvider>
        <SessionLabel />
      </AuthProvider>,
    );

    await waitFor(() =>
      expect(
        getByText(
          'Authentication is not configured. Add the Firebase web app settings to your local environment.',
        ),
      ).toBeTruthy(),
    );
  });
});
