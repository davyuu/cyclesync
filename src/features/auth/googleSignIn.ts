import { GoogleAuthProvider, signInWithPopup, type Auth } from 'firebase/auth';

export async function completeGoogleSignIn(auth: Auth, _idToken?: string): Promise<void> {
  await signInWithPopup(auth, new GoogleAuthProvider());
}
