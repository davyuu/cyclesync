import { GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import { completeGoogleSignIn } from './googleSignIn';

jest.mock('firebase/auth', () => ({
  GoogleAuthProvider: jest.fn(),
  signInWithPopup: jest.fn(),
}));

describe('completeGoogleSignIn for web', () => {
  it('uses Firebase Google popup authentication', async () => {
    const auth = {} as Parameters<typeof completeGoogleSignIn>[0];
    await completeGoogleSignIn(auth);

    expect(GoogleAuthProvider).toHaveBeenCalledTimes(1);
    expect(signInWithPopup).toHaveBeenCalledWith(auth, expect.any(GoogleAuthProvider));
  });
});
