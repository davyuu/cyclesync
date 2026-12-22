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

function setPlatformOS(os: 'web' | 'ios' | 'android') {
  Object.defineProperty(Platform, 'OS', { configurable: true, value: os });
}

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

async function renderSession() {
  return render(
    <AuthProvider>
      <SessionLabel />
    </AuthProvider>,
  );
}

describe('AuthProvider', () => {
  let mockPromptGoogleAsync: jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();
    setPlatformOS('web');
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

    const { getByText, unmount } = await renderSession();
    await waitFor(() => expect(getByText('Signed in')).toBeTruthy());
    await unmount();
    expect(unsubscribe).toHaveBeenCalledTimes(1);
  });

  it('surfaces Firebase auth observer errors', async () => {
    jest.mocked(onAuthStateChanged).mockImplementation((_auth, observerOrNext, onError) => {
      if (typeof observerOrNext === 'function') {
        onError?.(new Error('auth observer failed'));
      }
      return jest.fn();
    });

    const { getByText } = await renderSession();
    await waitFor(() => expect(getByText('auth observer failed')).toBeTruthy());
  });

  it('uses the web Google adapter on browser sign-in', async () => {
    const auth = {} as ReturnType<typeof getFirebaseAuth>;
    jest.mocked(getFirebaseAuth).mockReturnValue(auth);

    const { getByTestId } = await renderSession();
    await waitFor(() => expect(getByTestId('google-sign-in')).toBeTruthy());
    await fireEvent.press(getByTestId('google-sign-in'));
    await waitFor(() => expect(completeGoogleSignIn).toHaveBeenCalledWith(auth));
  });

  it('exchanges the native Google ID token through the native adapter', async () => {
    const auth = {} as ReturnType<typeof getFirebaseAuth>;
    jest.mocked(getFirebaseAuth).mockReturnValue(auth);
    process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID = 'ios-client.apps.googleusercontent.com';
    setPlatformOS('ios');

    const { getByTestId } = await renderSession();
    await waitFor(() => expect(getByTestId('google-sign-in')).toBeTruthy());
    await fireEvent.press(getByTestId('google-sign-in'));
    await waitFor(() =>
      expect(completeGoogleSignIn).toHaveBeenCalledWith(auth, 'native-google-id-token'),
    );
  });

  it('reports missing native Google client configuration', async () => {
    setPlatformOS('ios');
    const { getByTestId, getByText } = await renderSession();
    await waitFor(() => expect(getByTestId('google-sign-in')).toBeTruthy());
    await fireEvent.press(getByTestId('google-sign-in'));
    await waitFor(() =>
      expect(
        getByText(
          'Google sign-in is not configured for this device. Add its OAuth client ID to your environment.',
        ),
      ).toBeTruthy(),
    );
  });

  it('reports while the native Google request is still preparing', async () => {
    process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID = 'ios-client.apps.googleusercontent.com';
    setPlatformOS('ios');
    jest.mocked(useIdTokenAuthRequest).mockReturnValue([
      null,
      null,
      mockPromptGoogleAsync,
    ]);

    const { getByTestId, getByText } = await renderSession();
    await waitFor(() => expect(getByTestId('google-sign-in')).toBeTruthy());
    await fireEvent.press(getByTestId('google-sign-in'));
    await waitFor(() =>
      expect(
        getByText('Google sign-in is still preparing. Please try again in a moment.'),
      ).toBeTruthy(),
    );
  });

  it('treats a cancelled native Google prompt as a non-error', async () => {
    process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID = 'ios-client.apps.googleusercontent.com';
    setPlatformOS('ios');
    mockPromptGoogleAsync.mockResolvedValue({ type: 'cancel', params: {} });

    const { getByTestId, getByText } = await renderSession();
    await waitFor(() => expect(getByTestId('google-sign-in')).toBeTruthy());
    await fireEvent.press(getByTestId('google-sign-in'));
    await waitFor(() => expect(getByText('Signed out')).toBeTruthy());
    expect(completeGoogleSignIn).not.toHaveBeenCalled();
  });

  it('reports a native OAuth provider error', async () => {
    process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID = 'ios-client.apps.googleusercontent.com';
    setPlatformOS('ios');
    mockPromptGoogleAsync.mockResolvedValue({ type: 'error', params: {} });

    const { getByTestId, getByText } = await renderSession();
    await waitFor(() => expect(getByTestId('google-sign-in')).toBeTruthy());
    await fireEvent.press(getByTestId('google-sign-in'));
    await waitFor(() =>
      expect(getByText('Google sign-in could not be completed. Please try again.')).toBeTruthy(),
    );
  });

  it('requires an ID token from the native OAuth response', async () => {
    process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID = 'ios-client.apps.googleusercontent.com';
    setPlatformOS('ios');
    mockPromptGoogleAsync.mockResolvedValue({ type: 'success', params: {} });

    const { getByTestId, getByText } = await renderSession();
    await waitFor(() => expect(getByTestId('google-sign-in')).toBeTruthy());
    await fireEvent.press(getByTestId('google-sign-in'));
    await waitFor(() =>
      expect(
        getByText('Google did not return an ID token. Check the native OAuth client setup.'),
      ).toBeTruthy(),
    );
  });

  it('converts unknown provider failures into a generic message', async () => {
    jest.mocked(completeGoogleSignIn).mockRejectedValue('unexpected provider response' as never);

    const { getByTestId, getByText } = await renderSession();
    await waitFor(() => expect(getByTestId('google-sign-in')).toBeTruthy());
    await fireEvent.press(getByTestId('google-sign-in'));
    await waitFor(() =>
      expect(getByText('Something went wrong. Please try again.')).toBeTruthy(),
    );
  });

  it('shows a readable error when Firebase auth cannot initialize', async () => {
    jest.mocked(getFirebaseAuth).mockImplementation(() => {
      throw new Error('Authentication is unavailable while development mock mode is enabled.');
    });

    const { getByText } = await renderSession();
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

    const { getByText } = await renderSession();
    await waitFor(() =>
      expect(
        getByText(
          'Authentication is not configured. Add the Firebase web app settings to your local environment.',
        ),
      ).toBeTruthy(),
    );
  });

  it('reports sign-out failures without swallowing the message', async () => {
    jest.mocked(firebaseSignOut).mockRejectedValue(new Error('sign-out failed'));

    const { getByTestId, getByText } = await renderSession();
    await waitFor(() => expect(getByTestId('sign-out')).toBeTruthy());
    await fireEvent.press(getByTestId('sign-out'));
    await waitFor(() => expect(getByText('sign-out failed')).toBeTruthy());
  });

  it('requires the auth context provider', async () => {
    await expect(render(<SessionLabel />)).rejects.toThrow(
      'useAuth must be used inside AuthProvider.',
    );
  });
});
