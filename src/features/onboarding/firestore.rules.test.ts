import { readFileSync } from 'node:fs';
// @ts-expect-error node-fetch v2 is used as a test-only fetch polyfill and has no bundled types.
import nodeFetch from 'node-fetch';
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
  query,
  where,
} from 'firebase/firestore';

let testEnv: RulesTestEnvironment;

// Use node-fetch explicitly: Jest's VM fetch implementation is not suitable for emulator HTTP calls.
globalThis.fetch = nodeFetch as typeof globalThis.fetch;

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

const periodData = (uid: string) => ({
  ownerId: uid,
  profileId: uid,
  startDate: '2026-03-01',
  endDate: '2026-03-05',
  createdAt: serverTimestamp(),
  updatedAt: serverTimestamp(),
});

const dailyLogData = (uid: string) => ({
  ownerId: uid,
  profileId: uid,
  date: '2026-03-03',
  flow: 'light',
  mood: 'calm',
  symptoms: ['cramps', 'headache'],
  energy: 3,
  sleepHours: 7.5,
  sleepQuality: 4,
  exerciseNote: 'Walked',
  createdAt: serverTimestamp(),
  updatedAt: serverTimestamp(),
});

const privateDetailsData = (uid: string) => ({
  ownerId: uid,
  profileId: uid,
  privateNotes: 'Only the owner can read this.',
  sexualActivity: 'Private detail',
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

  it('keeps the period overlap index private to its owner', async () => {
    const ownerDb = testEnv
      .authenticatedContext('owner', { email: 'owner@example.com' })
      .firestore();
    const partnerDb = testEnv
      .authenticatedContext('partner', { email: 'partner@example.com' })
      .firestore();
    const indexRef = doc(ownerDb, 'periodIndexes/owner');
    await assertSucceeds(
      setDoc(indexRef, {
        ownerId: 'owner',
        profileId: 'owner',
        periods: [{ id: 'p1', startDate: '2026-03-01', endDate: '2026-03-05' }],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }),
    );
    await assertSucceeds(getDoc(indexRef));
    await assertSucceeds(
      updateDoc(indexRef, {
        periods: [],
        updatedAt: serverTimestamp(),
      }),
    );
    await assertFails(getDoc(doc(partnerDb, 'periodIndexes/owner')));
  });

  it('allows an owner to create, query, update and delete their own periods', async () => {
    const db = testEnv.authenticatedContext('owner', { email: 'owner@example.com' }).firestore();
    const periodRef = doc(db, 'periods/period-1');
    await assertSucceeds(setDoc(periodRef, periodData('owner')));
    await assertSucceeds(getDoc(periodRef));
    const ownPeriods = query(
      collection(db, 'periods'),
      where('ownerId', '==', 'owner'),
      where('profileId', '==', 'owner'),
    );
    await assertSucceeds(getDocs(ownPeriods));
    await assertSucceeds(
      updateDoc(periodRef, {
        endDate: '2026-03-06',
        updatedAt: serverTimestamp(),
      }),
    );
    await assertSucceeds(deleteDoc(periodRef));
  });

  it('rejects invalid period dates, reversed ranges, spoofed ownership and extra fields', async () => {
    const db = testEnv.authenticatedContext('owner', { email: 'owner@example.com' }).firestore();
    await assertFails(
      setDoc(doc(db, 'periods/invalid-date'), {
        ...periodData('owner'),
        startDate: '2026-2-30',
      }),
    );
    await assertFails(
      setDoc(doc(db, 'periods/reversed'), {
        ...periodData('owner'),
        startDate: '2026-03-05',
        endDate: '2026-03-01',
      }),
    );
    await assertFails(
      setDoc(doc(db, 'periods/spoofed'), {
        ...periodData('partner'),
      }),
    );
    await assertFails(
      setDoc(doc(db, 'periods/extra'), {
        ...periodData('owner'),
        notes: 'Should not be in the period document.',
      }),
    );
  });

  it('prevents another signed-in user from reading or changing an owner period', async () => {
    const ownerDb = testEnv
      .authenticatedContext('owner', { email: 'owner@example.com' })
      .firestore();
    const partnerDb = testEnv
      .authenticatedContext('partner', { email: 'partner@example.com' })
      .firestore();
    await assertSucceeds(setDoc(doc(ownerDb, 'periods/period-1'), periodData('owner')));
    await assertFails(getDoc(doc(partnerDb, 'periods/period-1')));
    await assertFails(
      updateDoc(doc(partnerDb, 'periods/period-1'), {
        endDate: '2026-03-07',
        updatedAt: serverTimestamp(),
      }),
    );
    await assertFails(deleteDoc(doc(partnerDb, 'periods/period-1')));
  });

  it('stores owner daily logs separately from private details', async () => {
    const db = testEnv.authenticatedContext('owner', { email: 'owner@example.com' }).firestore();
    const logRef = doc(db, 'dailyLogs/owner_2026-03-03');
    const detailRef = doc(db, 'privateDailyDetails/owner_2026-03-03');
    await assertSucceeds(getDoc(logRef));
    await assertSucceeds(getDoc(detailRef));
    await assertSucceeds(setDoc(logRef, dailyLogData('owner')));
    await assertSucceeds(setDoc(detailRef, privateDetailsData('owner')));
    const logSnapshot = await getDoc(logRef);
    expect(logSnapshot.data()).not.toHaveProperty('privateNotes');
    expect(logSnapshot.data()).not.toHaveProperty('sexualActivity');
    await assertSucceeds(getDoc(detailRef));
    const ownLogs = query(
      collection(db, 'dailyLogs'),
      where('ownerId', '==', 'owner'),
      where('profileId', '==', 'owner'),
      where('date', '>=', '2026-03-01'),
      where('date', '<=', '2026-03-31'),
    );
    await assertSucceeds(getDocs(ownLogs));
  });

  it('rejects invalid daily log values and fields', async () => {
    const db = testEnv.authenticatedContext('owner', { email: 'owner@example.com' }).firestore();
    await assertFails(
      setDoc(doc(db, 'dailyLogs/invalid'), {
        ...dailyLogData('owner'),
        energy: 9,
      }),
    );
    await assertFails(
      setDoc(doc(db, 'dailyLogs/invalid-mood'), {
        ...dailyLogData('owner'),
        mood: 'unknown',
      }),
    );
    await assertFails(
      setDoc(doc(db, 'dailyLogs/extra'), {
        ...dailyLogData('owner'),
        privateNotes: 'Private data must be stored separately.',
      }),
    );
  });

  it('prevents partners from reading owner logs and private details', async () => {
    const ownerDb = testEnv
      .authenticatedContext('owner', { email: 'owner@example.com' })
      .firestore();
    const partnerDb = testEnv
      .authenticatedContext('partner', { email: 'partner@example.com' })
      .firestore();
    await assertSucceeds(setDoc(doc(ownerDb, 'dailyLogs/owner_2026-03-03'), dailyLogData('owner')));
    await assertSucceeds(
      setDoc(doc(ownerDb, 'privateDailyDetails/owner_2026-03-03'), privateDetailsData('owner')),
    );
    await assertFails(getDoc(doc(partnerDb, 'dailyLogs/owner_2026-03-03')));
    await assertFails(getDoc(doc(partnerDb, 'privateDailyDetails/owner_2026-03-03')));
    await assertFails(getDoc(doc(partnerDb, 'dailyLogs/another-user_2026-03-03')));
    await assertFails(getDoc(doc(partnerDb, 'privateDailyDetails/another-user_2026-03-03')));
    await assertFails(
      updateDoc(doc(partnerDb, 'privateDailyDetails/owner_2026-03-03'), {
        privateNotes: 'Changed',
        updatedAt: serverTimestamp(),
      }),
    );
  });

  it('keeps invitation records server-only and share metadata read-only', async () => {
    const ownerDb = testEnv
      .authenticatedContext('owner', { email: 'owner@example.com' })
      .firestore();
    const partnerDb = testEnv
      .authenticatedContext('partner', { email: 'partner@example.com' })
      .firestore();
    const strangerDb = testEnv
      .authenticatedContext('stranger', { email: 'stranger@example.com' })
      .firestore();
    const share = {
      ownerId: 'owner',
      profileId: 'owner',
      partnerId: 'partner',
      partnerEmail: 'partner@example.com',
      partnerDisplayName: 'Partner',
      ownerDisplayName: 'Owner',
      permissionLevel: 'CALENDAR',
      status: 'active',
    };
    await testEnv.withSecurityRulesDisabled(async (context) => {
      const firestore = context.firestore();
      await setDoc(doc(firestore, 'shares/share-1'), share);
    });

    await assertFails(setDoc(doc(ownerDb, 'shareInvites/invite-1'), { ownerId: 'owner' }));
    await assertFails(getDoc(doc(ownerDb, 'shareInvites/invite-1')));
    await assertSucceeds(getDoc(doc(ownerDb, 'shares/share-1')));
    await assertSucceeds(getDoc(doc(partnerDb, 'shares/share-1')));
    await assertFails(getDoc(doc(strangerDb, 'shares/share-1')));
    await assertFails(updateDoc(doc(partnerDb, 'shares/share-1'), { permissionLevel: 'DETAILED' }));
    await assertFails(setDoc(doc(ownerDb, 'shares/forged'), { ...share, partnerId: 'stranger' }));
  });

  it('allows only an active partner to read the matching per-share projection', async () => {
    const ownerDb = testEnv
      .authenticatedContext('owner', { email: 'owner@example.com' })
      .firestore();
    const partnerDb = testEnv
      .authenticatedContext('partner', { email: 'partner@example.com' })
      .firestore();
    const strangerDb = testEnv
      .authenticatedContext('stranger', { email: 'stranger@example.com' })
      .firestore();
    const share = {
      ownerId: 'owner',
      profileId: 'owner',
      partnerId: 'partner',
      permissionLevel: 'CALENDAR',
      status: 'active',
    };
    const projection = {
      shareId: 'share-1',
      ownerId: 'owner',
      profileId: 'owner',
      permissionLevel: 'CALENDAR',
      phase: 'follicular',
      cycleDay: 8,
      nextPeriodDate: '2026-04-01',
    };
    await testEnv.withSecurityRulesDisabled(async (context) => {
      const firestore = context.firestore();
      await setDoc(doc(firestore, 'shares/share-1'), share);
      await setDoc(doc(firestore, 'sharedProfiles/share-1'), projection);
      await setDoc(doc(firestore, 'sharedProfiles/share-1/days/2026-03-08'), {
        ...projection,
        date: '2026-03-08',
        actualPeriod: false,
      });
    });

    await assertSucceeds(getDoc(doc(ownerDb, 'sharedProfiles/share-1')));
    await assertSucceeds(getDoc(doc(partnerDb, 'sharedProfiles/share-1')));
    await assertSucceeds(getDoc(doc(partnerDb, 'sharedProfiles/share-1/days/2026-03-08')));
    await assertFails(getDoc(doc(strangerDb, 'sharedProfiles/share-1')));
    await assertFails(getDoc(doc(strangerDb, 'sharedProfiles/share-1/days/2026-03-08')));
    await assertFails(
      setDoc(doc(partnerDb, 'sharedProfiles/share-1/days/2026-03-09'), {
        ...projection,
        date: '2026-03-09',
      }),
    );
    const daysQuery = query(
      collection(partnerDb, 'sharedProfiles/share-1/days'),
      where('permissionLevel', '==', 'CALENDAR'),
    );
    await assertSucceeds(getDocs(daysQuery));
  });

  it('blocks share metadata and projections as soon as either account begins deletion', async () => {
    const ownerDb = testEnv
      .authenticatedContext('owner', { email: 'owner@example.com' })
      .firestore();
    const partnerDb = testEnv
      .authenticatedContext('partner', { email: 'partner@example.com' })
      .firestore();
    const secondOwnerDb = testEnv
      .authenticatedContext('owner-2', { email: 'owner-2@example.com' })
      .firestore();
    await testEnv.withSecurityRulesDisabled(async (context) => {
      const firestore = context.firestore();
      await setDoc(doc(firestore, 'shares/owner-deleting'), {
        ownerId: 'owner',
        partnerId: 'partner',
        permissionLevel: 'CALENDAR',
        status: 'active',
      });
      await setDoc(doc(firestore, 'sharedProfiles/owner-deleting'), {
        shareId: 'owner-deleting',
        ownerId: 'owner',
        partnerId: 'partner',
        permissionLevel: 'CALENDAR',
      });
      await setDoc(doc(firestore, 'accountDeletionJobs/owner'), {
        ownerId: 'owner',
        status: 'deleting',
      });
      await setDoc(doc(firestore, 'shares/partner-deleting'), {
        ownerId: 'owner-2',
        partnerId: 'partner',
        permissionLevel: 'CALENDAR',
        status: 'active',
      });
      await setDoc(doc(firestore, 'sharedProfiles/partner-deleting'), {
        shareId: 'partner-deleting',
        ownerId: 'owner-2',
        partnerId: 'partner',
        permissionLevel: 'CALENDAR',
      });
      await setDoc(doc(firestore, 'accountDeletionJobs/partner'), {
        ownerId: 'partner',
        status: 'deleting',
      });
    });

    await assertFails(getDoc(doc(partnerDb, 'sharedProfiles/owner-deleting')));
    await assertFails(getDoc(doc(ownerDb, 'sharedProfiles/owner-deleting')));
    await assertFails(getDoc(doc(partnerDb, 'shares/owner-deleting')));
    await assertSucceeds(getDoc(doc(secondOwnerDb, 'sharedProfiles/partner-deleting')));
    await assertFails(getDoc(doc(partnerDb, 'sharedProfiles/partner-deleting')));
    await assertSucceeds(getDoc(doc(secondOwnerDb, 'shares/partner-deleting')));
  });

  it('blocks stale projections after revocation or permission downgrade', async () => {
    const partnerDb = testEnv
      .authenticatedContext('partner', { email: 'partner@example.com' })
      .firestore();
    const staleProjection = {
      shareId: 'share-1',
      ownerId: 'owner',
      profileId: 'owner',
      permissionLevel: 'DETAILED',
      phase: 'luteal',
      mood: 'calm',
      symptoms: ['cramps'],
      energy: 3,
    };
    await testEnv.withSecurityRulesDisabled(async (context) => {
      const firestore = context.firestore();
      await setDoc(doc(firestore, 'shares/share-1'), {
        ownerId: 'owner',
        profileId: 'owner',
        partnerId: 'partner',
        permissionLevel: 'CALENDAR',
        status: 'active',
      });
      await setDoc(doc(firestore, 'sharedProfiles/share-1'), staleProjection);
      await setDoc(doc(firestore, 'shares/share-2'), {
        ownerId: 'owner',
        profileId: 'owner',
        partnerId: 'partner',
        permissionLevel: 'CALENDAR',
        status: 'revoked',
      });
      await setDoc(doc(firestore, 'sharedProfiles/share-2'), {
        ...staleProjection,
        shareId: 'share-2',
        permissionLevel: 'CALENDAR',
      });
      await setDoc(doc(firestore, 'shares/share-3'), {
        ownerId: 'owner',
        profileId: 'owner',
        partnerId: 'partner',
        permissionLevel: 'DETAILED',
        status: 'active',
      });
      await setDoc(doc(firestore, 'sharedProfiles/share-3'), {
        ...staleProjection,
        shareId: 'share-3',
        privateNotes: 'Never project this.',
      });
    });

    await assertFails(getDoc(doc(partnerDb, 'sharedProfiles/share-1')));
    await assertFails(getDoc(doc(partnerDb, 'sharedProfiles/share-2')));
    await assertFails(getDoc(doc(partnerDb, 'sharedProfiles/share-3')));
  });
  it('keeps privacy settings owner-scoped and validates reminder preferences', async () => {
    const ownerDb = testEnv
      .authenticatedContext('owner', { email: 'owner@example.com' })
      .firestore();
    const strangerDb = testEnv
      .authenticatedContext('stranger', { email: 'stranger@example.com' })
      .firestore();
    const settings = {
      ownerId: 'owner',
      dailyReminderEnabled: true,
      dailyReminderHour: 20,
      dailyReminderMinute: 30,
      cycleReminderHour: 9,
      cycleReminderMinute: 0,
      periodReminderEnabled: true,
      fertileWindowReminderEnabled: false,
      neutralNotificationContent: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    const settingsRef = doc(ownerDb, 'privacySettings/owner');

    await assertSucceeds(setDoc(settingsRef, settings));
    await assertSucceeds(getDoc(settingsRef));
    await assertSucceeds(
      updateDoc(settingsRef, {
        dailyReminderHour: 19,
        cycleReminderHour: 8,
        cycleReminderMinute: 15,
        updatedAt: serverTimestamp(),
      }),
    );
    await assertFails(getDoc(doc(strangerDb, 'privacySettings/owner')));
    await assertFails(getDocs(collection(strangerDb, 'privacySettings')));
    await assertFails(
      updateDoc(doc(strangerDb, 'privacySettings/owner'), {
        dailyReminderEnabled: false,
        updatedAt: serverTimestamp(),
      }),
    );
    await assertFails(
      setDoc(doc(ownerDb, 'privacySettings/other'), {
        ...settings,
        ownerId: 'other',
      }),
    );
    await assertFails(
      setDoc(doc(ownerDb, 'privacySettings/invalid'), {
        ...settings,
        dailyReminderHour: 24,
      }),
    );
    await assertFails(
      setDoc(doc(ownerDb, 'privacySettings/invalid-cycle-time'), {
        ...settings,
        cycleReminderMinute: 60,
      }),
    );
    await assertFails(getDoc(doc(ownerDb, 'accountDeletionJobs/owner')));
    await assertFails(setDoc(doc(ownerDb, 'accountDeletionJobs/owner'), { status: 'pending' }));
  });
});
