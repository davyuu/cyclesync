import { getFirestore, doc, getDoc, runTransaction, serverTimestamp } from 'firebase/firestore';
import { getFirebaseClient } from '@/firebase/client';
import {
  validateCycleProfileInput,
  type CycleProfileInput,
} from '@/features/onboarding/validation';

export type AccountProfile = {
  uid: string;
  displayName: string;
  email: string | null;
  photoURL: string | null;
};

export type CycleProfile = {
  ownerId: string;
  cycleLengthPreference: number;
  periodLengthPreference: number;
  lastPeriodStartDate: string | null;
  onboardingCompleted: boolean;
};

export type ProfileSnapshot = {
  accountProfile: AccountProfile | null;
  cycleProfile: CycleProfile | null;
};

export type ProfileIdentity = {
  uid: string;
  email: string | null;
  photoURL: string | null;
};

function getDatabase() {
  const app = getFirebaseClient();
  if (!app) {
    throw new Error('Profile storage is unavailable while development mock mode is enabled.');
  }
  return getFirestore(app);
}

export async function getProfiles(uid: string): Promise<ProfileSnapshot> {
  const database = getDatabase();
  const accountRef = doc(database, 'users', uid);
  const cycleRef = doc(database, 'cycleProfiles', uid);
  const [accountSnapshot, cycleSnapshot] = await Promise.all([
    getDoc(accountRef),
    getDoc(cycleRef),
  ]);

  return {
    accountProfile: accountSnapshot.exists()
      ? (accountSnapshot.data() as AccountProfile)
      : null,
    cycleProfile: cycleSnapshot.exists() ? (cycleSnapshot.data() as CycleProfile) : null,
  };
}

export async function saveProfile(
  identity: ProfileIdentity,
  input: CycleProfileInput,
): Promise<void> {
  const errors = validateCycleProfileInput(input);
  if (Object.keys(errors).length > 0) {
    throw new Error('Please correct the profile details and try again.');
  }

  const database = getDatabase();
  const accountRef = doc(database, 'users', identity.uid);
  const cycleRef = doc(database, 'cycleProfiles', identity.uid);

  await runTransaction(database, async (transaction) => {
    const [accountSnapshot, cycleSnapshot] = await Promise.all([
      transaction.get(accountRef),
      transaction.get(cycleRef),
    ]);
    const timestamp = serverTimestamp();

    const accountData = {
      uid: identity.uid,
      displayName: input.displayName.trim(),
      email: identity.email,
      photoURL: identity.photoURL,
      updatedAt: timestamp,
    };
    transaction.set(
      accountRef,
      accountSnapshot.exists()
        ? accountData
        : { ...accountData, createdAt: timestamp },
      { merge: true },
    );

    const cycleData = {
      ownerId: identity.uid,
      cycleLengthPreference: input.cycleLengthPreference,
      periodLengthPreference: input.periodLengthPreference,
      lastPeriodStartDate: input.lastPeriodStartDate,
      onboardingCompleted: true,
      updatedAt: timestamp,
    };
    transaction.set(
      cycleRef,
      cycleSnapshot.exists()
        ? cycleData
        : { ...cycleData, createdAt: timestamp },
      { merge: true },
    );
  });
}
