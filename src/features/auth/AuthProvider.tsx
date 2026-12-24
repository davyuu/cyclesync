import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  type User,
} from 'firebase/auth';
import * as Google from 'expo-auth-session/providers/google';
import * as WebBrowser from 'expo-web-browser';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from 'react';
import { Platform } from 'react-native';
import { getFirebaseAuth } from '@/firebase/auth';
import { completeGoogleSignIn } from '@/features/auth/googleSignIn';

WebBrowser.maybeCompleteAuthSession();

declare global {
  interface Window {
    __CYCLESYNC_E2E_SIGN_IN__?: (email: string, password: string) => Promise<void>;
  }
}

type AuthContextValue = {
  user: User | null;
  loading: boolean;
  error: string | null;
  googleReady: boolean;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function readableError(error: unknown): string {
  if (error instanceof Error) {
    if (error.message.includes('Missing Firebase configuration')) {
      return 'Authentication is not configured. Add the Firebase web app settings to your local environment.';
    }
    return error.message;
  }
  return 'Something went wrong. Please try again.';
}

export function AuthProvider({ children }: PropsWithChildren) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const iosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;
  const androidClientId = process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID;
  const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
  const [googleRequest, , promptGoogleAsync] = Google.useIdTokenAuthRequest({
    iosClientId: iosClientId || 'not-configured.apps.googleusercontent.com',
    androidClientId: androidClientId || 'not-configured.apps.googleusercontent.com',
    webClientId: webClientId || 'not-configured.apps.googleusercontent.com',
    selectAccount: true,
  });

  useEffect(() => {
    if (Platform.OS !== 'web' || !__DEV__ || process.env.EXPO_PUBLIC_E2E_AUTH !== 'true') {
      return;
    }

    window.__CYCLESYNC_E2E_SIGN_IN__ = async (email, password) => {
      const credential = await signInWithEmailAndPassword(getFirebaseAuth(), email, password);
      await credential.user.reload();
      await credential.user.getIdToken(true);
    };

    return () => {
      delete window.__CYCLESYNC_E2E_SIGN_IN__;
    };
  }, []);

  useEffect(() => {
    let active = true;
    let unsubscribe: (() => void) | undefined;

    try {
      const auth = getFirebaseAuth();
      unsubscribe = onAuthStateChanged(
        auth,
        (nextUser) => {
          if (!active) return;
          setUser(nextUser);
          setLoading(false);
          setError(null);
        },
        (authError) => {
          if (!active) return;
          setError(readableError(authError));
          setLoading(false);
        },
      );
    } catch (authError) {
      Promise.resolve().then(() => {
        if (!active) return;
        setError(readableError(authError));
        setLoading(false);
      });
    }

    return () => {
      active = false;
      unsubscribe?.();
    };
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setError(null);
    try {
      const auth = getFirebaseAuth();
      if (Platform.OS === 'web') {
        await completeGoogleSignIn(auth);
        return;
      }

      const nativeClientId = Platform.OS === 'ios' ? iosClientId : androidClientId;
      if (!nativeClientId) {
        throw new Error(
          'Google sign-in is not configured for this device. Add its OAuth client ID to your environment.',
        );
      }
      if (!googleRequest) {
        throw new Error('Google sign-in is still preparing. Please try again in a moment.');
      }

      const result = await promptGoogleAsync();
      if (result.type !== 'success') {
        if (result.type === 'cancel') {
          return;
        }
        throw new Error('Google sign-in could not be completed. Please try again.');
      }

      const idToken = result.params.id_token;
      if (!idToken) {
        throw new Error('Google did not return an ID token. Check the native OAuth client setup.');
      }

      await completeGoogleSignIn(auth, idToken);
    } catch (authError) {
      setError(readableError(authError));
      throw authError;
    }
  }, [androidClientId, googleRequest, iosClientId, promptGoogleAsync]);

  const signOut = useCallback(async () => {
    setError(null);
    try {
      await firebaseSignOut(getFirebaseAuth());
    } catch (authError) {
      setError(readableError(authError));
      throw authError;
    }
  }, []);

  const googleReady =
    Platform.OS === 'web' ||
    Boolean(googleRequest && (Platform.OS === 'ios' ? iosClientId : androidClientId));

  const value = useMemo(
    () => ({ user, loading, error, googleReady, signInWithGoogle, signOut }),
    [user, loading, error, googleReady, signInWithGoogle, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) {
    throw new Error('useAuth must be used inside AuthProvider.');
  }
  return value;
}
