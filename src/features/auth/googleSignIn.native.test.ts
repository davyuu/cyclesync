import { GoogleAuthProvider, signInWithCredential } from 'firebase/auth';
import { completeGoogleSignIn } from './googleSignIn.native';

jest.mock('firebase/auth', () => ({
  GoogleAuthProvider: Object.assign(jest.fn(), {
    credential: jest.fn(() => 'native-google-credential'),
  }),
  signInWithCredential: jest.fn(),
}));

describe('completeGoogleSignIn for native', () => {
  it('exchanges the Google ID token for a Firebase credential', async () => {
    const auth = {} as Parameters<typeof completeGoogleSignIn>[0];
    await completeGoogleSignIn(auth, 'native-google-id-token');

    expect(GoogleAuthProvider.credential).toHaveBeenCalledWith('native-google-id-token');
    expect(signInWithCredential).toHaveBeenCalledWith(auth, 'native-google-credential');
  });
});
