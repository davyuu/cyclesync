import {
  GoogleAuthProvider,
  signInWithCredential,
  type Auth,
} from 'firebase/auth';

export async function completeGoogleSignIn(auth: Auth, idToken: string): Promise<void> {
  await signInWithCredential(auth, GoogleAuthProvider.credential(idToken));
}
