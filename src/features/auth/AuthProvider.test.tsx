import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { Platform, Pressable, Text } from 'react-native';
import { onAuthStateChanged, signOut as firebaseSignOut } from 'firebase/auth';
import { useIdTokenAuthRequest } from 'expo-auth-session/providers/google';
import { AuthProvider, useAuth } from './AuthProvider';
import { completeGoogleSignIn } from '@/features/auth/googleSignIn';
import { getFirebaseAuth } from '@/firebase/auth';

jest.mock('firebase/auth', () => ({
  onAuthStateChanged: jest.fn(),
  signOut: jest.fn(),
}));

jest.mock('expo-auth-session/providers/google', () => ({
  useIdTokenAuthRequest: jest.fn(),
}));

jest.mock('expo-web-browser', () => ({
  maybeCompleteAuthSession: jest.fn(),
}));

jest.mock('@/features/auth/googleSignIn', () => ({
  completeGoogleSignIn: jest.fn(),
}));

jest.mock('@/firebase/auth', () => ({
  getFirebaseAuth: jest.fn(),
}));

jest.mock('react-native', () => ({
  ...jest.requireActual('react-native'),
  Platform: { ...jest.requireActual('react-native').Platform, OS: 'web' },
}));

function SessionLabel() {
  const { user, loading, error, signInWithGoogle, signOut } = useAuth();
  if (loading) return <Text>Loading session</Text>;
  if (error) return <Text>{error}</Text>;
  return (
    <>
      <Text>{user ? 'Signed in' : 'Signed out'}</Text>
      <Pressable
        testID="google-sign-in"
        onPress={() => void signInWithGoogle().catch(() => undefined)}
      >
        <Text>Google sign in</Text>
      </Pressable>
      <Pressable testID="sign-out" onPress={() => void signOut().catch(() => undefined)}>
        <Text>Sign out</Text>
      </Pressable>
    </>
  );
}

describe('AuthProvider', () => {
  let mockPromptGoogleAsync: jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();
    (Platform as unknown as { OS: string }).OS = 'web';
    delete process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;
    delete process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID;
    mockPromptGoogleAsync = jest.fn().mockResolvedValue({
      type: 'success',
      params: { id_token: 'native-google-id-token' },
    });
    jest.mocked(useIdTokenAuthRequest).mockReturnValue([{} as never, null, mockPromptGoogleAsync]);
    jest.mocked(completeGoogleSignIn).mockResolvedValue();
    jest.mocked(firebaseSignOut).mockResolvedValue();
    jest.mocked(getFirebaseAuth).mockReturnValue({} as ReturnType<typeof getFirebaseAuth>);
    jest.mocked(onAuthStateChanged).mockImplementation((_auth, observerOrNext) => {
      if (typeof observerOrNext === 'function') observerOrNext(null);
      return jest.fn();
    });
  });

  it('restores the current Firebase session from the auth state observer', async () => {
    const unsubscribe = jest.fn();
    const currentUser = { uid: 'test-user', email: 'person@example.com' };
    jest.mocked(onAuthStateChanged).mockImplementation((_auth, observerOrNext) => {
      if (typeof observerOrNext === 'function') {
        observerOrNext(currentUser as never);
      } else {
        observerOrNext.next(currentUser as never);
      }
      return unsubscribe;
    });

    const { getByText, unmount } = await render(
      <AuthProvider>
        <SessionLabel />
      </AuthProvider>,
    );

    await waitFor(() => expect(getByText('Signed in')).toBeTruthy());
    await unmount();
    expect(unsubscribe).toHaveBeenCalledTimes(1);
  });

  it('uses the web Google adapter on browser sign-in', async () => {
    const auth = {} as ReturnType<typeof getFirebaseAuth>;
    jest.mocked(getFirebaseAuth).mockReturnValue(auth);

    const { getByTestId } = await render(
      <AuthProvider>
        <SessionLabel />
      </AuthProvider>,
    );
    await waitFor(() => expect(getByTestId('google-sign-in')).toBeTruthy());
    await fireEvent.press(getByTestId('google-sign-in'));

    await waitFor(() => expect(completeGoogleSignIn).toHaveBeenCalledWith(auth));
  });

  it('exchanges the native Google ID token through the native adapter', async () => {
    const auth = {} as ReturnType<typeof getFirebaseAuth>;
    jest.mocked(getFirebaseAuth).mockReturnValue(auth);
    process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID = 'ios-client.apps.googleusercontent.com';
    (Platform as unknown as { OS: string }).OS = 'ios';

    const { getByTestId } = await render(
      <AuthProvider>
        <SessionLabel />
      </AuthProvider>,
    );
    await waitFor(() => expect(getByTestId('google-sign-in')).toBeTruthy());
    await fireEvent.press(getByTestId('google-sign-in'));

    await waitFor(() =>
      expect(completeGoogleSignIn).toHaveBeenCalledWith(auth, 'native-google-id-token'),
    );
  });

  it('signs out through Firebase Auth', async () => {
    const auth = {} as ReturnType<typeof getFirebaseAuth>;
    jest.mocked(getFirebaseAuth).mockReturnValue(auth);

    const { getByTestId } = await render(
      <AuthProvider>
        <SessionLabel />
      </AuthProvider>,
    );
    await waitFor(() => expect(getByTestId('sign-out')).toBeTruthy());
    await fireEvent.press(getByTestId('sign-out'));

    await waitFor(() => expect(firebaseSignOut).toHaveBeenCalledWith(auth));
  });

  it('shows a readable error when Firebase auth cannot initialize', async () => {
    jest.mocked(getFirebaseAuth).mockImplementation(() => {
      throw new Error('Authentication is unavailable while development mock mode is enabled.');
    });

    const { getByText } = await render(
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

    const { getByText } = await render(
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
