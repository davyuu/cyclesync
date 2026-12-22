import { readFileSync } from 'node:fs';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';

let testEnv: RulesTestEnvironment;

// Jest's VM does not expose Node's built-in fetch; the rules SDK uses it to load rules.
if (typeof globalThis.fetch !== 'function') {
  globalThis.fetch = require('node-fetch') as typeof globalThis.fetch;
}

const accountData = (uid: string, email: string) => ({
  uid,
  displayName: 'Taylor',
  email,
  photoURL: null,
  createdAt: serverTimestamp(),
  updatedAt: serverTimestamp(),
});

const cycleData = (ownerId: string) => ({
  ownerId,
  cycleLengthPreference: 28,
  periodLengthPreference: 5,
  lastPeriodStartDate: null,
  onboardingCompleted: true,
  createdAt: serverTimestamp(),
  updatedAt: serverTimestamp(),
});

describe('Firestore owner profile rules', () => {
  beforeAll(async () => {
    // Firebase CLI injects this variable for `emulators:exec`; rules-unit-testing
    // would then use fetch to discover the hub. We provide the Firestore endpoint
    // directly, so clear hub discovery (Jest's VM does not expose Node's fetch).
    delete process.env.FIREBASE_EMULATOR_HUB;
    testEnv = await initializeTestEnvironment({
      projectId: 'demo-cyclesync',
      firestore: {
        host: '127.0.0.1',
        port: 8080,
        rules: readFileSync('firebase/firestore.rules', 'utf8'),
      },
    });
  });

  afterAll(async () => {
    if (testEnv) await testEnv.cleanup();
  });

  beforeEach(async () => {
    await testEnv.clearFirestore();
  });

  it('allows an owner to check for their account document before onboarding', async () => {
    const db = testEnv.authenticatedContext('owner', { email: 'owner@example.com' }).firestore();
    await assertSucceeds(getDoc(doc(db, 'users/owner')));
    await assertFails(getDocs(collection(db, 'users')));
  });

  it('allows an owner to create, read and update their own account profile', async () => {
    const db = testEnv.authenticatedContext('owner', { email: 'owner@example.com' }).firestore();
    const accountRef = doc(db, 'users/owner');

    await assertSucceeds(setDoc(accountRef, accountData('owner', 'owner@example.com')));
    await assertSucceeds(getDoc(accountRef));
    await assertSucceeds(
      updateDoc(accountRef, {
        displayName: 'Taylor Updated',
        updatedAt: serverTimestamp(),
      }),
    );
  });

  it('prevents a user from creating an account document for another uid', async () => {
    const db = testEnv.authenticatedContext('owner', { email: 'owner@example.com' }).firestore();
    await assertFails(
      setDoc(doc(db, 'users/another-user'), accountData('another-user', 'owner@example.com')),
    );
  });

  it('prevents another signed-in user from reading, changing or deleting an account profile', async () => {
    const ownerDb = testEnv
      .authenticatedContext('owner', { email: 'owner@example.com' })
      .firestore();
    const partnerDb = testEnv
      .authenticatedContext('partner', { email: 'partner@example.com' })
      .firestore();
    await assertSucceeds(
      setDoc(doc(ownerDb, 'users/owner'), accountData('owner', 'owner@example.com')),
    );

    await assertFails(getDoc(doc(partnerDb, 'users/owner')));
    await assertFails(
      updateDoc(doc(partnerDb, 'users/owner'), {
        displayName: 'Changed by partner',
        updatedAt: serverTimestamp(),
      }),
    );
    await assertFails(deleteDoc(doc(partnerDb, 'users/owner')));
  });

  it('allows an owner to check for a cycle profile before onboarding', async () => {
    const db = testEnv.authenticatedContext('owner', { email: 'owner@example.com' }).firestore();
    await assertSucceeds(getDoc(doc(db, 'cycleProfiles/owner')));
  });

  it('allows an owner to create and update their own cycle profile', async () => {
    const db = testEnv.authenticatedContext('owner', { email: 'owner@example.com' }).firestore();
    const cycleRef = doc(db, 'cycleProfiles/owner');

    await assertSucceeds(setDoc(cycleRef, cycleData('owner')));
    await assertSucceeds(getDoc(cycleRef));
    await assertSucceeds(
      updateDoc(cycleRef, {
        cycleLengthPreference: 30,
        updatedAt: serverTimestamp(),
      }),
    );
  });

  it('prevents another signed-in user from reading, changing or deleting a cycle profile', async () => {
    const ownerDb = testEnv
      .authenticatedContext('owner', { email: 'owner@example.com' })
      .firestore();
    const partnerDb = testEnv
      .authenticatedContext('partner', { email: 'partner@example.com' })
      .firestore();
    await assertSucceeds(setDoc(doc(ownerDb, 'cycleProfiles/owner'), cycleData('owner')));

    await assertFails(getDoc(doc(partnerDb, 'cycleProfiles/owner')));
    await assertFails(getDoc(doc(ownerDb, 'cycleProfiles/other')));
    await assertFails(
      updateDoc(doc(partnerDb, 'cycleProfiles/owner'), {
        cycleLengthPreference: 32,
        updatedAt: serverTimestamp(),
      }),
    );
    await assertFails(deleteDoc(doc(partnerDb, 'cycleProfiles/owner')));
  });

  it('prevents owner spoofing and invalid cycle values', async () => {
    const db = testEnv.authenticatedContext('owner', { email: 'owner@example.com' }).firestore();
    await assertFails(setDoc(doc(db, 'cycleProfiles/owner'), cycleData('partner')));
    await assertFails(setDoc(doc(db, 'cycleProfiles/other'), cycleData('owner')));
    await assertFails(
      setDoc(doc(db, 'cycleProfiles/owner'), {
        ...cycleData('owner'),
        cycleLengthPreference: 5,
      }),
    );
  });

  it('keeps other collections denied until their own milestones', async () => {
    const db = testEnv.authenticatedContext('owner', { email: 'owner@example.com' }).firestore();
    await assertFails(setDoc(doc(db, 'dailyLogs/log-1'), { ownerId: 'owner' }));
    await assertFails(getDoc(doc(db, 'privateDailyDetails/detail-1')));
  });
});
