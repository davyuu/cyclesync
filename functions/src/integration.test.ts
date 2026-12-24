import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { getAuth } from 'firebase-admin/auth';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import { deleteApp, getApp, getApps, initializeApp } from 'firebase-admin/app';

const projectId = process.env.GCLOUD_PROJECT ?? 'demo-cyclesync';
const authHost = process.env.FIREBASE_AUTH_EMULATOR_HOST ?? '127.0.0.1:9099';
const functionsHost = process.env.FUNCTIONS_EMULATOR_HOST ?? '127.0.0.1:5001';
const functionsBaseUrl = `http://${functionsHost}/${projectId}/us-central1`;
const password = 'CycleSync-test-Password-123!';

const app = getApps().length > 0 ? getApp() : initializeApp({ projectId });
const auth = getAuth(app);
const db = getFirestore(app);

type TestAccount = {
  uid: string;
  email: string;
  idToken: string;
};

async function createAccount(email: string, displayName: string): Promise<TestAccount> {
  const user = await auth.createUser({
    email,
    password,
    emailVerified: true,
    displayName,
  });
  const response = await fetch(
    `http://${authHost}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=fake-api-key`,
    {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email, password, returnSecureToken: true }),
    },
  );
  const payload = (await response.json()) as { idToken?: string; error?: { message?: string } };
  assert.equal(response.ok, true, payload.error?.message ?? 'Auth emulator sign-in failed.');
  assert.ok(payload.idToken, 'Auth emulator must return an ID token.');
  return { uid: user.uid, email, idToken: payload.idToken };
}

async function invoke<T>(
  name: string,
  account: TestAccount,
  data: Record<string, unknown> = {},
): Promise<T> {
  const response = await fetch(`${functionsBaseUrl}/${name}`, {
    method: 'POST',
    headers: {
      authorization: `Bearer ${account.idToken}`,
      'content-type': 'application/json',
    },
    body: JSON.stringify({ data }),
  });
  const payload = (await response.json()) as {
    result?: T;
    error?: { status?: string; message?: string };
  };
  if (payload.error) {
    const error = new Error(payload.error.message ?? 'Callable request failed.');
    Object.assign(error, { status: payload.error.status });
    throw error;
  }
  assert.equal(response.ok, true, `Callable ${name} failed with HTTP ${response.status}.`);
  assert.ok(payload.result !== undefined, `Callable ${name} did not return a result.`);
  return payload.result;
}

async function waitFor(
  description: string,
  check: () => Promise<boolean>,
  timeoutMs = 15_000,
): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await check()) return;
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  assert.fail(`Timed out waiting for ${description}.`);
}

function dateOnlyOffset(offset: number): string {
  const date = new Date(Date.now() + offset * 86_400_000);
  return [
    String(date.getUTCFullYear()).padStart(4, '0'),
    String(date.getUTCMonth() + 1).padStart(2, '0'),
    String(date.getUTCDate()).padStart(2, '0'),
  ].join('-');
}

describe('Firebase Auth, Functions and Firestore emulator lifecycle', () => {
  let owner: TestAccount;
  let partner: TestAccount;
  let intruder: TestAccount;
  let inviteId = '';
  let shareId = '';
  const today = new Date().toISOString().slice(0, 10);

  before(async () => {
    owner = await createAccount('owner@cyclesync.test', 'Cycle Owner');
    partner = await createAccount('partner@cyclesync.test', 'Cycle Partner');
    intruder = await createAccount('intruder@cyclesync.test', 'Unexpected Viewer');

    const now = FieldValue.serverTimestamp();
    await Promise.all([
      db.doc(`users/${owner.uid}`).set({
        uid: owner.uid,
        displayName: 'Cycle Owner',
        email: owner.email,
        photoURL: null,
        createdAt: now,
        updatedAt: now,
      }),
      db.doc(`cycleProfiles/${owner.uid}`).set({
        ownerId: owner.uid,
        cycleLengthPreference: 28,
        periodLengthPreference: 5,
        lastPeriodStartDate: dateOnlyOffset(-28),
        onboardingCompleted: true,
        createdAt: now,
        updatedAt: now,
      }),
      db.doc(`periods/${owner.uid}_period-1`).set({
        ownerId: owner.uid,
        profileId: owner.uid,
        startDate: dateOnlyOffset(-28),
        endDate: dateOnlyOffset(-24),
        createdAt: now,
        updatedAt: now,
      }),
      db.doc(`dailyLogs/${owner.uid}_${today}`).set({
        ownerId: owner.uid,
        profileId: owner.uid,
        date: today,
        flow: 'none',
        mood: 'calm',
        symptoms: ['cramps'],
        energy: 3,
        sleepHours: null,
        sleepQuality: null,
        exerciseNote: null,
        createdAt: now,
        updatedAt: now,
      }),
      db.doc(`privateDailyDetails/${owner.uid}_${today}`).set({
        ownerId: owner.uid,
        profileId: owner.uid,
        privateNotes: 'Owner-only note that must never be projected.',
        sexualActivity: 'Owner-only detail that must never be projected.',
        createdAt: now,
        updatedAt: now,
      }),
    ]);
  });

  after(async () => {
    await deleteApp(app);
  });

  it('enforces invite identity, creates projections, applies permission changes, revokes access and preserves owner data on partner deletion', async () => {
    const created = await invoke<{
      inviteId: string;
      token: string;
      permissionLevel: string;
    }>('createShareInvite', owner, {
      recipientEmail: partner.email,
      permissionLevel: 'DETAILED',
    });
    inviteId = created.inviteId;
    assert.ok(created.token.length >= 32);

    const inviteSnapshot = await db.doc(`shareInvites/${inviteId}`).get();
    const inviteData = inviteSnapshot.data();
    assert.ok(inviteData?.tokenHash);
    assert.notEqual(inviteData?.tokenHash, created.token);
    assert.equal('token' in (inviteData ?? {}), false);

    await assert.rejects(
      invoke('previewShareInvite', intruder, { token: created.token }),
      (error: unknown) =>
        error instanceof Error && error.message.includes('different email address'),
    );

    const preview = await invoke<{ permissionLevel: string }>('previewShareInvite', partner, {
      token: created.token,
    });
    assert.equal(preview.permissionLevel, 'DETAILED');

    const accepted = await invoke<{ shareId: string }>('acceptShareInvite', partner, {
      token: created.token,
    });
    shareId = accepted.shareId;
    assert.equal(shareId, inviteId);

    const shareSnapshot = await db.doc(`shares/${shareId}`).get();
    assert.equal(shareSnapshot.data()?.partnerId, partner.uid);
    assert.equal(shareSnapshot.data()?.status, 'active');

    const partnerShareList = await invoke<{
      shares: { id: string; ownerId: string; partnerId: string; status: string }[];
    }>('listShares', partner);
    assert.equal(partnerShareList.shares.length, 1);
    assert.equal(partnerShareList.shares[0]?.id, shareId);
    assert.equal(partnerShareList.shares[0]?.ownerId, owner.uid);
    assert.equal(partnerShareList.shares[0]?.partnerId, partner.uid);
    assert.equal(partnerShareList.shares[0]?.status, 'active');

    await db.doc(`accountDeletionJobs/${owner.uid}`).set({
      ownerId: owner.uid,
      status: 'deleting',
      updatedAt: FieldValue.serverTimestamp(),
    });
    const sharesDuringOwnerDeletion = await invoke<{ shares: { id: string }[] }>(
      'listShares',
      partner,
    );
    assert.equal(sharesDuringOwnerDeletion.shares.length, 0);
    await db.doc(`accountDeletionJobs/${owner.uid}`).delete();

    const ownerShareList = await invoke<{
      shares: { id: string; ownerId: string; partnerId: string }[];
    }>('listShares', owner);
    assert.equal(ownerShareList.shares.length, 1);
    assert.equal(ownerShareList.shares[0]?.id, shareId);
    assert.equal(ownerShareList.shares[0]?.partnerId, partner.uid);

    await waitFor('DETAILED projection with shareable daily fields', async () => {
      const summary = await db.doc(`sharedProfiles/${shareId}`).get();
      const day = await db.doc(`sharedProfiles/${shareId}/days/${today}`).get();
      return summary.data()?.permissionLevel === 'DETAILED' && day.data()?.mood === 'calm';
    });

    const detailedDay = await db.doc(`sharedProfiles/${shareId}/days/${today}`).get();
    assert.equal(detailedDay.data()?.mood, 'calm');
    assert.deepEqual(detailedDay.data()?.symptoms, ['cramps']);
    assert.equal(detailedDay.data()?.energy, 3);
    assert.equal('privateNotes' in (detailedDay.data() ?? {}), false);
    assert.equal('sexualActivity' in (detailedDay.data() ?? {}), false);

    const ownerExport = await invoke<{
      account: Record<string, unknown> | null;
      periods: Record<string, unknown>[];
      dailyLogs: Record<string, unknown>[];
      privateDailyDetails: Record<string, unknown>[];
      ownedShares: Record<string, unknown>[];
      pendingInvites: Record<string, unknown>[];
    }>('exportMyData', owner);
    assert.equal(ownerExport.account?.uid, owner.uid);
    assert.equal(ownerExport.periods.length, 1);
    assert.equal(ownerExport.dailyLogs[0]?.mood, 'calm');
    assert.equal(
      ownerExport.privateDailyDetails[0]?.privateNotes,
      'Owner-only note that must never be projected.',
    );
    assert.equal(ownerExport.ownedShares.length, 1);
    assert.equal(JSON.stringify(ownerExport).includes(created.token), false);

    const partnerExport = await invoke<{
      sharedProfiles: {
        summary: Record<string, unknown> | null;
        days: Record<string, unknown>[];
      }[];
      periods: Record<string, unknown>[];
      privateDailyDetails: Record<string, unknown>[];
    }>('exportMyData', partner);
    assert.equal(partnerExport.periods.length, 0);
    assert.equal(partnerExport.privateDailyDetails.length, 0);
    assert.equal(partnerExport.sharedProfiles.length, 1);
    assert.equal(partnerExport.sharedProfiles[0]?.summary?.ownerId, owner.uid);
    assert.equal(
      JSON.stringify(partnerExport.sharedProfiles).includes(
        'Owner-only note that must never be projected.',
      ),
      false,
    );

    await db.doc(`cycleProfiles/${owner.uid}`).update({
      cycleLengthPreference: 30,
      updatedAt: FieldValue.serverTimestamp(),
    });
    await waitFor('projection refresh after cycle profile edit', async () => {
      const summary = await db.doc(`sharedProfiles/${shareId}`).get();
      return summary.data()?.nextPeriodDate === dateOnlyOffset(2);
    });

    await invoke('updateSharePermission', owner, {
      shareId,
      permissionLevel: 'CALENDAR',
    });
    await waitFor('CALENDAR projection after permission downgrade', async () => {
      const summary = await db.doc(`sharedProfiles/${shareId}`).get();
      const day = await db.doc(`sharedProfiles/${shareId}/days/${today}`).get();
      return (
        summary.data()?.permissionLevel === 'CALENDAR' &&
        !('mood' in (day.data() ?? {})) &&
        !('symptoms' in (day.data() ?? {}))
      );
    });

    await invoke('revokeShare', owner, { shareId });
    await waitFor('projection deletion after revocation', async () => {
      const summary = await db.doc(`sharedProfiles/${shareId}`).get();
      return !summary.exists;
    });
    assert.equal((await db.doc(`shares/${shareId}`).get()).data()?.status, 'revoked');

    await invoke('deleteMyAccount', partner);
    assert.equal((await db.doc(`users/${owner.uid}`).get()).exists, true);
    assert.equal((await db.doc(`cycleProfiles/${owner.uid}`).get()).exists, true);
    assert.equal((await db.doc(`periods/${owner.uid}_period-1`).get()).exists, true);
    assert.equal((await db.doc(`dailyLogs/${owner.uid}_${today}`).get()).exists, true);
    await assert.rejects(auth.getUser(partner.uid), (error: unknown) => {
      if (typeof error !== 'object' || error === null || !('code' in error)) return false;
      return error.code === 'auth/user-not-found';
    });
    assert.equal((await db.doc(`accountDeletionJobs/${partner.uid}`).get()).exists, false);

    await invoke('deleteMyAccount', owner);
    assert.equal((await db.doc(`users/${owner.uid}`).get()).exists, false);
    assert.equal((await db.doc(`cycleProfiles/${owner.uid}`).get()).exists, false);
    assert.equal((await db.doc(`periods/${owner.uid}_period-1`).get()).exists, false);
    assert.equal((await db.doc(`dailyLogs/${owner.uid}_${today}`).get()).exists, false);
    assert.equal((await db.doc(`privateDailyDetails/${owner.uid}_${today}`).get()).exists, false);
    await assert.rejects(auth.getUser(owner.uid), (error: unknown) => {
      if (typeof error !== 'object' || error === null || !('code' in error)) return false;
      return error.code === 'auth/user-not-found';
    });
    assert.equal((await db.doc(`accountDeletionJobs/${owner.uid}`).get()).exists, false);
  });
});
