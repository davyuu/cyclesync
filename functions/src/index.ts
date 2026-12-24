import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import {
  FieldValue,
  Timestamp,
  getFirestore,
  type DocumentData,
  type DocumentSnapshot,
  type QueryDocumentSnapshot,
} from 'firebase-admin/firestore';
import { onDocumentWritten } from 'firebase-functions/v2/firestore';
import { HttpsError, onCall, type CallableRequest } from 'firebase-functions/v2/https';
import { addDays } from '../../src/features/cycles/dateOnly.js';
import type { SharePermissionLevel } from '../../src/features/partnerSharing/types.js';
import {
  buildShareProjection,
  createInviteToken,
  hashInviteToken,
  isSharePermissionLevel,
  getShareIdsForAccountDeletion,
  resolveSourceOwnerAndProfile,
  type ShareDailyLog,
} from './domain.js';

const REGION = 'us-central1';
const INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_PENDING_INVITES = 20;
const app = getApps().length > 0 ? getApp() : initializeApp();
const db = getFirestore(app);

type AuthenticatedRequest = CallableRequest<Record<string, unknown>>;

function requireAuth(request: AuthenticatedRequest) {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Sign in to manage partner sharing.');
  }
  const uid = request.auth.uid;
  const email = String(request.auth.token.email ?? '')
    .trim()
    .toLowerCase();
  if (!uid || !email) {
    throw new HttpsError('failed-precondition', 'A verified account email is required.');
  }
  return {
    uid,
    email,
    emailVerified: request.auth.token.email_verified === true,
    displayName: String(request.auth.token.name ?? email),
  };
}

function requirePermission(value: unknown): SharePermissionLevel {
  if (!isSharePermissionLevel(value)) {
    throw new HttpsError('invalid-argument', 'Choose BASIC, CALENDAR or DETAILED sharing.');
  }
  return value;
}

function inviteTokenHash(token: unknown): string {
  if (typeof token !== 'string' || token.length < 32 || token.length > 128) {
    throw new HttpsError('invalid-argument', 'Enter a valid invitation link or token.');
  }
  return hashInviteToken(token);
}

function inviteExpiry(value: unknown): Timestamp {
  if (!(value instanceof Timestamp)) {
    throw new HttpsError('failed-precondition', 'This invitation has an invalid expiry date.');
  }
  return value;
}

function inviteStateError(status: unknown): never {
  if (status === 'accepted') {
    throw new HttpsError('already-exists', 'This invitation has already been used.');
  }
  if (status === 'revoked' || status === 'declined') {
    throw new HttpsError('failed-precondition', 'This invitation is no longer active.');
  }
  throw new HttpsError('failed-precondition', 'This invitation is no longer available.');
}

async function findInviteByToken(transaction: FirebaseFirestore.Transaction, token: unknown) {
  const hash = inviteTokenHash(token);
  const query = db.collection('shareInvites').where('tokenHash', '==', hash).limit(1);
  const snapshot = await transaction.get(query);
  if (snapshot.empty) {
    throw new HttpsError('not-found', 'This invitation link is invalid or has already been used.');
  }
  return snapshot.docs[0];
}

function safeInvite(snapshot: QueryDocumentSnapshot<DocumentData>, ownerDisplayName?: string) {
  const data = snapshot.data();
  return {
    inviteId: snapshot.id,
    ownerId: data.ownerId as string,
    profileId: data.profileId as string,
    recipientEmail: data.recipientEmailLower as string,
    ownerDisplayName: ownerDisplayName ?? null,
    permissionLevel: data.permissionLevel as SharePermissionLevel,
    status:
      data.expiresAt instanceof Timestamp && data.expiresAt.toMillis() <= Date.now()
        ? 'expired'
        : (data.status as string),
    expiresAt: data.expiresAt instanceof Timestamp ? data.expiresAt.toDate().toISOString() : null,
  };
}

export const createShareInvite = onCall({ region: REGION }, async (request) => {
  const actor = requireAuth(request);
  if (!actor.emailVerified) {
    throw new HttpsError(
      'failed-precondition',
      'Verify your account email before sending an invitation.',
    );
  }
  const recipientEmail = String(request.data.recipientEmail ?? '')
    .trim()
    .toLowerCase();
  const permissionLevel = requirePermission(request.data.permissionLevel);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipientEmail)) {
    throw new HttpsError('invalid-argument', 'Enter a valid email address for your partner.');
  }
  if (recipientEmail === actor.email) {
    throw new HttpsError('invalid-argument', 'You cannot invite your own account.');
  }

  const [accountSnapshot, profileSnapshot] = await Promise.all([
    db.doc(`users/${actor.uid}`).get(),
    db.doc(`cycleProfiles/${actor.uid}`).get(),
  ]);
  if (!accountSnapshot.exists || !profileSnapshot.exists) {
    throw new HttpsError(
      'failed-precondition',
      'Complete your cycle profile before inviting a partner.',
    );
  }

  const token = createInviteToken();
  const expiresAt = Timestamp.fromMillis(Date.now() + INVITE_TTL_MS);
  const inviteRef = db.collection('shareInvites').doc();
  await db.runTransaction(async (transaction) => {
    const [pendingSnapshot, duplicate] = await Promise.all([
      transaction.get(
        db
          .collection('shareInvites')
          .where('ownerId', '==', actor.uid)
          .where('status', '==', 'pending'),
      ),
      transaction.get(
        db
          .collection('shareInvites')
          .where('ownerId', '==', actor.uid)
          .where('recipientEmailLower', '==', recipientEmail)
          .where('status', '==', 'pending')
          .limit(1),
      ),
    ]);
    const activePendingCount = pendingSnapshot.docs.filter(
      (item) =>
        item.data().expiresAt instanceof Timestamp && item.data().expiresAt.toMillis() > Date.now(),
    ).length;
    if (activePendingCount >= MAX_PENDING_INVITES) {
      throw new HttpsError('resource-exhausted', 'You have reached the pending invitation limit.');
    }

    if (!duplicate.empty) {
      const existing = duplicate.docs[0];
      const expiry = existing.data().expiresAt;
      if (expiry instanceof Timestamp && expiry.toMillis() > Date.now()) {
        throw new HttpsError(
          'already-exists',
          'You already have a pending invitation for this email.',
        );
      }
      transaction.update(existing.ref, {
        status: 'expired',
        updatedAt: FieldValue.serverTimestamp(),
      });
    }

    transaction.create(inviteRef, {
      ownerId: actor.uid,
      profileId: actor.uid,
      recipientEmailLower: recipientEmail,
      permissionLevel,
      tokenHash: hashInviteToken(token),
      status: 'pending',
      expiresAt,
      createdAt: FieldValue.serverTimestamp(),
    });
  });

  return {
    inviteId: inviteRef.id,
    token,
    permissionLevel,
    expiresAt: expiresAt.toDate().toISOString(),
  };
});

export const listShares = onCall({ region: REGION }, async (request) => {
  const actor = requireAuth(request);
  if (!actor.emailVerified) {
    throw new HttpsError(
      'failed-precondition',
      'Verify your account email to view partner sharing.',
    );
  }

  const actorDeletion = await db.doc(`accountDeletionJobs/${actor.uid}`).get();
  if (actorDeletion.exists) {
    throw new HttpsError('failed-precondition', 'Account deletion is in progress.');
  }

  const [owned, joined] = await Promise.all([
    db.collection('shares').where('ownerId', '==', actor.uid).get(),
    db.collection('shares').where('partnerId', '==', actor.uid).get(),
  ]);
  const byId = new Map<string, QueryDocumentSnapshot<DocumentData>>();
  for (const share of [...owned.docs, ...joined.docs]) byId.set(share.id, share);

  const ownerIds = [
    ...new Set(
      [...byId.values()]
        .map((share) => String(share.data().ownerId))
        .filter((ownerId) => ownerId !== actor.uid),
    ),
  ];
  const deletionJobs = await Promise.all(
    ownerIds.map((ownerId) => db.doc(`accountDeletionJobs/${ownerId}`).get()),
  );
  const deletingOwners = new Set(deletionJobs.filter((job) => job.exists).map((job) => job.id));

  return {
    shares: [...byId.values()]
      .filter((share) => !deletingOwners.has(String(share.data().ownerId)))
      .map((share) => {
        const data = share.data();
        const createdAt = data.createdAt;
        return {
          id: share.id,
          ownerId: String(data.ownerId),
          profileId: String(data.profileId),
          partnerId: String(data.partnerId),
          partnerEmail: String(data.partnerEmail ?? ''),
          partnerDisplayName:
            data.partnerDisplayName == null ? null : String(data.partnerDisplayName),
          ownerDisplayName: String(data.ownerDisplayName ?? 'CycleSync user'),
          permissionLevel: requirePermission(data.permissionLevel),
          status: String(data.status),
          createdAt: createdAt instanceof Timestamp ? createdAt.toDate().toISOString() : null,
        };
      }),
  };
});

export const listShareInvites = onCall({ region: REGION }, async (request) => {
  const actor = requireAuth(request);
  if (!actor.emailVerified) {
    throw new HttpsError('failed-precondition', 'Verify your account email to view invitations.');
  }
  const [outgoing, incoming] = await Promise.all([
    db
      .collection('shareInvites')
      .where('ownerId', '==', actor.uid)
      .where('status', '==', 'pending')
      .get(),
    db
      .collection('shareInvites')
      .where('recipientEmailLower', '==', actor.email)
      .where('status', '==', 'pending')
      .get(),
  ]);

  const ownerIds = [...new Set(incoming.docs.map((item) => item.data().ownerId as string))];
  const ownerProfiles = await Promise.all(ownerIds.map((uid) => db.doc(`users/${uid}`).get()));
  const ownerNames = new Map(
    ownerProfiles.map((profile) => [
      profile.id,
      String(profile.data()?.displayName ?? 'CycleSync user'),
    ]),
  );

  return {
    outgoing: outgoing.docs
      .filter((item) => inviteExpiry(item.data().expiresAt).toMillis() > Date.now())
      .map((item) => safeInvite(item)),
    incoming: incoming.docs
      .filter((item) => inviteExpiry(item.data().expiresAt).toMillis() > Date.now())
      .map((item) => safeInvite(item, ownerNames.get(item.data().ownerId as string))),
  };
});

export const previewShareInvite = onCall({ region: REGION }, async (request) => {
  const actor = requireAuth(request);
  if (!actor.emailVerified) {
    throw new HttpsError(
      'failed-precondition',
      'Verify your account email before viewing an invitation.',
    );
  }
  const hash = inviteTokenHash(request.data.token);
  const snapshot = await db
    .collection('shareInvites')
    .where('tokenHash', '==', hash)
    .limit(1)
    .get();
  if (snapshot.empty) {
    throw new HttpsError('not-found', 'This invitation link is invalid or has already been used.');
  }
  const invite = snapshot.docs[0];
  const data = invite.data();
  if (data.status !== 'pending') inviteStateError(data.status);
  if (inviteExpiry(data.expiresAt).toMillis() <= Date.now()) {
    throw new HttpsError(
      'deadline-exceeded',
      'This invitation has expired. Ask the owner to send a new one.',
    );
  }
  if (data.recipientEmailLower !== actor.email) {
    throw new HttpsError(
      'permission-denied',
      'This invitation was sent to a different email address.',
    );
  }
  const owner = await db.doc(`users/${String(data.ownerId)}`).get();
  return {
    inviteId: invite.id,
    ownerDisplayName: String(owner.data()?.displayName ?? 'CycleSync user'),
    permissionLevel: requirePermission(data.permissionLevel),
    expiresAt: inviteExpiry(data.expiresAt).toDate().toISOString(),
  };
});

export const acceptShareInvite = onCall({ region: REGION }, async (request) => {
  const actor = requireAuth(request);
  if (!actor.emailVerified) {
    throw new HttpsError(
      'failed-precondition',
      'Verify your account email before accepting an invitation.',
    );
  }

  const result = await db.runTransaction(async (transaction) => {
    const inviteSnapshot = await findInviteByToken(transaction, request.data.token);
    const invite = inviteSnapshot.data();
    if (invite.status !== 'pending') inviteStateError(invite.status);
    if (inviteExpiry(invite.expiresAt).toMillis() <= Date.now()) {
      transaction.update(inviteSnapshot.ref, {
        status: 'expired',
        updatedAt: FieldValue.serverTimestamp(),
      });
      return { expired: true as const };
    }
    if (invite.recipientEmailLower !== actor.email) {
      throw new HttpsError(
        'permission-denied',
        'This invitation was sent to a different email address.',
      );
    }

    const ownerId = String(invite.ownerId);
    const profileId = String(invite.profileId);
    const [profileSnapshot, accountSnapshot, activeShares] = await Promise.all([
      transaction.get(db.doc(`cycleProfiles/${profileId}`)),
      transaction.get(db.doc(`users/${ownerId}`)),
      transaction.get(
        db
          .collection('shares')
          .where('ownerId', '==', ownerId)
          .where('profileId', '==', profileId)
          .where('partnerId', '==', actor.uid)
          .where('status', '==', 'active')
          .limit(1),
      ),
    ]);
    if (!profileSnapshot.exists || !accountSnapshot.exists) {
      throw new HttpsError(
        'failed-precondition',
        'The shared cycle profile is no longer available.',
      );
    }
    if (!activeShares.empty) {
      throw new HttpsError('already-exists', 'You already have access to this cycle profile.');
    }

    const shareRef = db.collection('shares').doc(inviteSnapshot.id);
    transaction.create(shareRef, {
      ownerId,
      profileId,
      partnerId: actor.uid,
      partnerEmail: actor.email,
      partnerDisplayName: actor.displayName,
      ownerDisplayName: String(accountSnapshot.data()?.displayName ?? 'CycleSync user'),
      permissionLevel: requirePermission(invite.permissionLevel),
      status: 'active',
      inviteId: inviteSnapshot.id,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
    transaction.update(inviteSnapshot.ref, {
      status: 'accepted',
      acceptedBy: actor.uid,
      acceptedAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
    return { expired: false as const, shareId: shareRef.id };
  });

  if (result.expired) {
    throw new HttpsError(
      'deadline-exceeded',
      'This invitation has expired. Ask the owner to send a new one.',
    );
  }
  return { shareId: result.shareId };
});

export const declineShareInvite = onCall({ region: REGION }, async (request) => {
  const actor = requireAuth(request);
  if (!actor.emailVerified) {
    throw new HttpsError(
      'failed-precondition',
      'Verify your account email before declining an invitation.',
    );
  }
  const expired = await db.runTransaction(async (transaction) => {
    const inviteSnapshot = await findInviteByToken(transaction, request.data.token);
    const invite = inviteSnapshot.data();
    if (invite.status !== 'pending') inviteStateError(invite.status);
    if (invite.recipientEmailLower !== actor.email) {
      throw new HttpsError(
        'permission-denied',
        'This invitation was sent to a different email address.',
      );
    }
    if (inviteExpiry(invite.expiresAt).toMillis() <= Date.now()) {
      transaction.update(inviteSnapshot.ref, {
        status: 'expired',
        updatedAt: FieldValue.serverTimestamp(),
      });
      return true;
    }
    transaction.update(inviteSnapshot.ref, {
      status: 'declined',
      declinedBy: actor.uid,
      declinedAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
    return false;
  });
  if (expired) {
    throw new HttpsError(
      'deadline-exceeded',
      'This invitation has expired. Ask the owner to send a new one.',
    );
  }
  return { declined: true };
});

export const revokeShareInvite = onCall({ region: REGION }, async (request) => {
  const actor = requireAuth(request);
  const inviteId = String(request.data.inviteId ?? '');
  if (!inviteId) throw new HttpsError('invalid-argument', 'An invitation ID is required.');
  const inviteRef = db.doc(`shareInvites/${inviteId}`);
  await db.runTransaction(async (transaction) => {
    const inviteSnapshot = await transaction.get(inviteRef);
    if (!inviteSnapshot.exists || inviteSnapshot.data()?.ownerId !== actor.uid) {
      throw new HttpsError('not-found', 'The invitation could not be found.');
    }
    if (inviteSnapshot.data()?.status !== 'pending') {
      throw new HttpsError('failed-precondition', 'Only pending invitations can be revoked.');
    }
    transaction.update(inviteRef, {
      status: 'revoked',
      revokedAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
  });
  return { revoked: true };
});

export const updateSharePermission = onCall({ region: REGION }, async (request) => {
  const actor = requireAuth(request);
  const shareId = String(request.data.shareId ?? '');
  const permissionLevel = requirePermission(request.data.permissionLevel);
  if (!shareId) throw new HttpsError('invalid-argument', 'A share ID is required.');
  const shareRef = db.doc(`shares/${shareId}`);
  const snapshot = await shareRef.get();
  if (!snapshot.exists || snapshot.data()?.ownerId !== actor.uid) {
    throw new HttpsError('not-found', 'The share could not be found.');
  }
  if (snapshot.data()?.status !== 'active') {
    throw new HttpsError('failed-precondition', 'This share is no longer active.');
  }
  await shareRef.update({
    permissionLevel,
    updatedAt: FieldValue.serverTimestamp(),
  });
  return { updated: true, permissionLevel };
});

export const revokeShare = onCall({ region: REGION }, async (request) => {
  const actor = requireAuth(request);
  const shareId = String(request.data.shareId ?? '');
  if (!shareId) throw new HttpsError('invalid-argument', 'A share ID is required.');
  const shareRef = db.doc(`shares/${shareId}`);
  const snapshot = await shareRef.get();
  if (!snapshot.exists || snapshot.data()?.ownerId !== actor.uid) {
    throw new HttpsError('not-found', 'The share could not be found.');
  }
  if (snapshot.data()?.status !== 'active') {
    throw new HttpsError('failed-precondition', 'This share is no longer active.');
  }
  await shareRef.update({
    status: 'revoked',
    revokedAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  });
  return { revoked: true };
});

export const leaveShare = onCall({ region: REGION }, async (request) => {
  const actor = requireAuth(request);
  const shareId = String(request.data.shareId ?? '');
  if (!shareId) throw new HttpsError('invalid-argument', 'A share ID is required.');
  const shareRef = db.doc(`shares/${shareId}`);
  const snapshot = await shareRef.get();
  if (!snapshot.exists || snapshot.data()?.partnerId !== actor.uid) {
    throw new HttpsError('not-found', 'The shared profile could not be found.');
  }
  if (snapshot.data()?.status !== 'active') {
    throw new HttpsError('failed-precondition', 'This share is no longer active.');
  }
  await shareRef.update({
    status: 'left',
    leftAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  });
  return { left: true };
});

async function deleteShareProjection(shareId: string) {
  const daysRef = db.collection(`sharedProfiles/${shareId}/days`);
  const [summary, days] = await Promise.all([
    db.doc(`sharedProfiles/${shareId}`).get(),
    daysRef.get(),
  ]);
  const refs = days.docs.map((item) => item.ref);
  if (summary.exists) refs.push(summary.ref);
  for (let offset = 0; offset < refs.length; offset += 450) {
    const batch = db.batch();
    refs.slice(offset, offset + 450).forEach((ref) => batch.delete(ref));
    await batch.commit();
  }
}

async function writeProjection(
  shareId: string,
  projection: {
    summary: Record<string, unknown>;
    days: Record<string, Record<string, unknown>>;
  },
) {
  const daysRef = db.collection(`sharedProfiles/${shareId}/days`);
  const existing = await daysRef.get();
  const desiredDates = new Set(Object.keys(projection.days));
  const operations: {
    ref: FirebaseFirestore.DocumentReference;
    data?: Record<string, unknown>;
  }[] = [
    {
      ref: db.doc(`sharedProfiles/${shareId}`),
      data: { ...projection.summary, generatedAt: FieldValue.serverTimestamp() },
    },
    ...Object.entries(projection.days).map(([date, data]) => ({
      ref: daysRef.doc(date),
      data: { ...data, generatedAt: FieldValue.serverTimestamp() },
    })),
    ...existing.docs
      .filter((item) => !desiredDates.has(item.id))
      .map((item) => ({ ref: item.ref })),
  ];

  for (let offset = 0; offset < operations.length; offset += 450) {
    const batch = db.batch();
    operations.slice(offset, offset + 450).forEach((operation) => {
      if (operation.data) batch.set(operation.ref, operation.data);
      else batch.delete(operation.ref);
    });
    await batch.commit();
  }
}

async function refreshShareProjection(shareId: string) {
  const shareSnapshot = await db.doc(`shares/${shareId}`).get();
  if (!shareSnapshot.exists || shareSnapshot.data()?.status !== 'active') {
    await deleteShareProjection(shareId);
    return;
  }

  const share = shareSnapshot.data()!;
  const ownerId = String(share.ownerId);
  const profileId = String(share.profileId);
  const permissionLevel = requirePermission(share.permissionLevel);
  const [profileSnapshot, accountSnapshot, periodsSnapshot] = await Promise.all([
    db.doc(`cycleProfiles/${profileId}`).get(),
    db.doc(`users/${ownerId}`).get(),
    db
      .collection('periods')
      .where('ownerId', '==', ownerId)
      .where('profileId', '==', profileId)
      .get(),
  ]);
  if (!profileSnapshot.exists || !accountSnapshot.exists) {
    await deleteShareProjection(shareId);
    return;
  }

  const asOfDate = new Date().toISOString().slice(0, 10);
  const profile = profileSnapshot.data()!;
  let dailyLogs: ShareDailyLog[] = [];
  if (permissionLevel === 'DETAILED') {
    const dailySnapshot = await db
      .collection('dailyLogs')
      .where('ownerId', '==', ownerId)
      .where('profileId', '==', profileId)
      .where('date', '>=', addDays(asOfDate, -730))
      .where('date', '<=', asOfDate)
      .get();
    dailyLogs = dailySnapshot.docs.map((item) => item.data() as ShareDailyLog);
  }

  const projection = buildShareProjection({
    shareId,
    ownerId,
    profileId,
    ownerDisplayName: String(accountSnapshot.data()?.displayName ?? 'CycleSync user'),
    permissionLevel,
    cycleLengthPreference: Number(profile.cycleLengthPreference),
    periodLengthPreference: Number(profile.periodLengthPreference),
    lastPeriodStartDate: (profile.lastPeriodStartDate as string | null | undefined) ?? null,
    periods: periodsSnapshot.docs.map((item) => ({
      id: item.id,
      startDate: String(item.data().startDate),
      endDate: (item.data().endDate as string | null | undefined) ?? null,
    })),
    dailyLogs,
    asOfDate,
  });
  await writeProjection(shareId, projection);
}

async function refreshOwnerShares(ownerId: string, profileId: string) {
  const shares = await db
    .collection('shares')
    .where('ownerId', '==', ownerId)
    .where('profileId', '==', profileId)
    .where('status', '==', 'active')
    .get();
  for (const share of shares.docs) {
    await refreshShareProjection(share.id);
  }
}

function sourceOwnerAndProfile(
  before: DocumentSnapshot<DocumentData> | undefined,
  after: DocumentSnapshot<DocumentData> | undefined,
  fallbackProfileId?: string,
) {
  return resolveSourceOwnerAndProfile(
    (after?.data() ?? before?.data()) as Record<string, unknown> | undefined,
    fallbackProfileId,
  );
}

export const refreshProjectionForShare = onDocumentWritten(
  { document: 'shares/{shareId}', region: REGION },
  async (event) => {
    await refreshShareProjection(event.params.shareId);
  },
);

export const refreshProjectionForPeriod = onDocumentWritten(
  { document: 'periods/{periodId}', region: REGION },
  async (event) => {
    const owner = sourceOwnerAndProfile(event.data?.before, event.data?.after);
    if (owner) await refreshOwnerShares(owner.ownerId, owner.profileId);
  },
);

export const refreshProjectionForDailyLog = onDocumentWritten(
  { document: 'dailyLogs/{logId}', region: REGION },
  async (event) => {
    const owner = sourceOwnerAndProfile(event.data?.before, event.data?.after);
    if (owner) await refreshOwnerShares(owner.ownerId, owner.profileId);
  },
);

export const refreshProjectionForCycleProfile = onDocumentWritten(
  { document: 'cycleProfiles/{profileId}', region: REGION },
  async (event) => {
    const owner = sourceOwnerAndProfile(
      event.data?.before,
      event.data?.after,
      event.params.profileId,
    );
    if (owner) await refreshOwnerShares(owner.ownerId, owner.profileId);
  },
);

export const refreshProjectionForAccount = onDocumentWritten(
  { document: 'users/{uid}', region: REGION },
  async (event) => {
    await refreshOwnerShares(event.params.uid, event.params.uid);
  },
);

function exportValue(value: unknown): unknown {
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.map(exportValue);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, exportValue(item)]));
  }
  return value;
}

function exportDocument(snapshot: FirebaseFirestore.DocumentSnapshot<DocumentData>) {
  if (!snapshot.exists) return null;
  return {
    id: snapshot.id,
    ...(exportValue(snapshot.data()) as Record<string, unknown>),
  };
}

function exportQuery(snapshot: FirebaseFirestore.QuerySnapshot<DocumentData>) {
  return snapshot.docs.map((item) => ({
    id: item.id,
    ...(exportValue(item.data()) as Record<string, unknown>),
  }));
}

export const exportMyData = onCall({ region: REGION }, async (request) => {
  const actor = requireAuth(request);
  const [
    account,
    cycleProfile,
    periodIndex,
    privacySettings,
    periods,
    dailyLogs,
    privateDailyDetails,
    outgoingInvites,
    incomingInvites,
    ownedShares,
    joinedShares,
  ] = await Promise.all([
    db.doc(`users/${actor.uid}`).get(),
    db.doc(`cycleProfiles/${actor.uid}`).get(),
    db.doc(`periodIndexes/${actor.uid}`).get(),
    db.doc(`privacySettings/${actor.uid}`).get(),
    db
      .collection('periods')
      .where('ownerId', '==', actor.uid)
      .where('profileId', '==', actor.uid)
      .get(),
    db
      .collection('dailyLogs')
      .where('ownerId', '==', actor.uid)
      .where('profileId', '==', actor.uid)
      .get(),
    db
      .collection('privateDailyDetails')
      .where('ownerId', '==', actor.uid)
      .where('profileId', '==', actor.uid)
      .get(),
    db.collection('shareInvites').where('ownerId', '==', actor.uid).get(),
    db.collection('shareInvites').where('recipientEmailLower', '==', actor.email).get(),
    db.collection('shares').where('ownerId', '==', actor.uid).get(),
    db.collection('shares').where('partnerId', '==', actor.uid).get(),
  ]);

  const pendingInvites = new Map<string, ReturnType<typeof safeInvite>>();
  for (const invite of [...outgoingInvites.docs, ...incomingInvites.docs]) {
    pendingInvites.set(invite.id, safeInvite(invite));
  }
  const sharedProfiles = await Promise.all(
    joinedShares.docs
      .filter((share) => share.data().status === 'active')
      .map(async (share) => {
        const shareId = share.id;
        const [summary, days] = await Promise.all([
          db.doc(`sharedProfiles/${shareId}`).get(),
          db.collection(`sharedProfiles/${shareId}/days`).get(),
        ]);
        return {
          shareId,
          summary: exportDocument(summary),
          days: exportQuery(days),
        };
      }),
  );

  return {
    exportedAt: new Date().toISOString(),
    account: exportDocument(account),
    cycleProfile: exportDocument(cycleProfile),
    periodIndex: exportDocument(periodIndex),
    periods: exportQuery(periods),
    dailyLogs: exportQuery(dailyLogs),
    privateDailyDetails: exportQuery(privateDailyDetails),
    privacySettings: exportDocument(privacySettings),
    ownedShares: exportQuery(ownedShares),
    joinedShares: exportQuery(joinedShares),
    pendingInvites: [...pendingInvites.values()],
    sharedProfiles,
  };
});

async function deleteQueryDocuments(query: FirebaseFirestore.Query<DocumentData>) {
  const snapshot = await query.get();
  for (let offset = 0; offset < snapshot.docs.length; offset += 450) {
    const batch = db.batch();
    snapshot.docs.slice(offset, offset + 450).forEach((item) => batch.delete(item.ref));
    await batch.commit();
  }
}

export const deleteMyAccount = onCall({ region: REGION, timeoutSeconds: 540 }, async (request) => {
  const actor = requireAuth(request);
  const authTime = Number(request.auth?.token.auth_time ?? 0);
  if (!authTime || Date.now() / 1000 - authTime > 5 * 60) {
    throw new HttpsError(
      'failed-precondition',
      'For your security, sign out and sign back in before deleting your account.',
    );
  }

  const deletionJob = db.doc(`accountDeletionJobs/${actor.uid}`);
  await deletionJob.set(
    {
      ownerId: actor.uid,
      status: 'deleting',
      updatedAt: FieldValue.serverTimestamp(),
    },
    { merge: true },
  );

  const [ownedShares, joinedShares, outgoingInvites, incomingInvites] = await Promise.all([
    db.collection('shares').where('ownerId', '==', actor.uid).get(),
    db.collection('shares').where('partnerId', '==', actor.uid).get(),
    db.collection('shareInvites').where('ownerId', '==', actor.uid).get(),
    db.collection('shareInvites').where('recipientEmailLower', '==', actor.email).get(),
  ]);

  const shares = new Map<string, QueryDocumentSnapshot<DocumentData>>();
  for (const share of [...ownedShares.docs, ...joinedShares.docs]) shares.set(share.id, share);
  const shareIds = getShareIdsForAccountDeletion(
    actor.uid,
    [...shares.values()].map((share) => ({
      id: share.id,
      ownerId: String(share.data().ownerId),
      partnerId: String(share.data().partnerId),
    })),
  );

  // The deletion-job marker blocks projection reads in Firestore rules immediately.
  // Remove projections while share IDs are still queryable so a retry can finish cleanup.
  for (const shareId of shareIds) await deleteShareProjection(shareId);

  for (let offset = 0; offset < shareIds.length; offset += 450) {
    const batch = db.batch();
    shareIds.slice(offset, offset + 450).forEach((shareId) => {
      batch.delete(db.doc(`shares/${shareId}`));
    });
    await batch.commit();
  }

  const inviteIds = new Set([
    ...outgoingInvites.docs.map((invite) => invite.id),
    ...incomingInvites.docs.map((invite) => invite.id),
  ]);
  for (let offset = 0; offset < inviteIds.size; offset += 450) {
    const batch = db.batch();
    [...inviteIds].slice(offset, offset + 450).forEach((inviteId) => {
      batch.delete(db.doc(`shareInvites/${inviteId}`));
    });
    await batch.commit();
  }

  for (const collectionName of ['periods', 'dailyLogs', 'privateDailyDetails']) {
    await deleteQueryDocuments(
      db
        .collection(collectionName)
        .where('ownerId', '==', actor.uid)
        .where('profileId', '==', actor.uid),
    );
  }
  await Promise.all([
    db.doc(`periodIndexes/${actor.uid}`).delete(),
    db.doc(`cycleProfiles/${actor.uid}`).delete(),
    db.doc(`privacySettings/${actor.uid}`).delete(),
    db.doc(`users/${actor.uid}`).delete(),
  ]);

  // Keep the fail-closed marker until the Auth identity is gone. If Auth deletion
  // fails transiently, the caller can retry while partner projection reads remain blocked.
  try {
    await getAuth(app).deleteUser(actor.uid);
  } catch (error) {
    const code = (error as { code?: string }).code;
    if (code !== 'auth/user-not-found') throw error;
  }

  await deletionJob.delete();
  return { deleted: true };
});
