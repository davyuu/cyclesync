import { collection, doc, getDoc, getDocs, query, where } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { getFirebaseFirestore } from '@/firebase/firestore';
import { getFirebaseFunctions } from '@/firebase/functions';
import type { SharePermissionLevel } from './types';

export type ShareRecord = {
  id: string;
  ownerId: string;
  profileId: string;
  partnerId: string;
  partnerEmail: string;
  partnerDisplayName: string;
  ownerDisplayName: string;
  permissionLevel: SharePermissionLevel;
  status: 'active' | 'revoked' | 'left';
  createdAt?: unknown;
};

export type ShareInvite = {
  inviteId: string;
  ownerId: string;
  profileId: string;
  recipientEmail: string;
  ownerDisplayName: string | null;
  permissionLevel: SharePermissionLevel;
  status: string;
  expiresAt: string | null;
};

function getDatabase() {
  return getFirebaseFirestore();
}

function callable<TInput extends object, TOutput>(name: string, input: TInput) {
  return httpsCallable<TInput, TOutput>(
    getFirebaseFunctions(),
    name,
  )(input).then((result) => result.data);
}

export async function getShares(uid: string): Promise<ShareRecord[]> {
  if (!uid.trim()) throw new Error('A signed-in account is required.');
  const shares = collection(getDatabase(), 'shares');
  const [owned, joined] = await Promise.all([
    getDocs(query(shares, where('ownerId', '==', uid))),
    getDocs(query(shares, where('partnerId', '==', uid))),
  ]);
  const byId = new Map<string, ShareRecord>();
  for (const item of [...owned.docs, ...joined.docs]) {
    byId.set(item.id, { id: item.id, ...item.data() } as ShareRecord);
  }
  return [...byId.values()].sort((a, b) => {
    if (a.status !== b.status) return a.status === 'active' ? -1 : 1;
    const aName = a.partnerDisplayName ?? a.partnerEmail ?? a.ownerDisplayName ?? '';
    const bName = b.partnerDisplayName ?? b.partnerEmail ?? b.ownerDisplayName ?? '';
    return aName.localeCompare(bName);
  });
}

export function listShareInvites() {
  return callable<Record<string, never>, { outgoing: ShareInvite[]; incoming: ShareInvite[] }>(
    'listShareInvites',
    {},
  );
}

export function createShareInvite(input: {
  recipientEmail: string;
  permissionLevel: SharePermissionLevel;
}) {
  return callable<
    typeof input,
    { inviteId: string; token: string; permissionLevel: SharePermissionLevel; expiresAt: string }
  >('createShareInvite', input);
}

export function previewShareInvite(token: string) {
  return callable<
    { token: string },
    {
      inviteId: string;
      ownerDisplayName: string;
      permissionLevel: SharePermissionLevel;
      expiresAt: string;
    }
  >('previewShareInvite', { token });
}

export function acceptShareInvite(token: string) {
  return callable<{ token: string }, { shareId: string }>('acceptShareInvite', { token });
}

export function declineShareInvite(token: string) {
  return callable<{ token: string }, { declined: boolean }>('declineShareInvite', { token });
}

export function revokeShareInvite(inviteId: string) {
  return callable<{ inviteId: string }, { revoked: boolean }>('revokeShareInvite', { inviteId });
}

export function updateSharePermission(shareId: string, permissionLevel: SharePermissionLevel) {
  return callable<
    { shareId: string; permissionLevel: SharePermissionLevel },
    { updated: boolean; permissionLevel: SharePermissionLevel }
  >('updateSharePermission', { shareId, permissionLevel });
}

export function revokeShare(shareId: string) {
  return callable<{ shareId: string }, { revoked: boolean }>('revokeShare', { shareId });
}

export function leaveShare(shareId: string) {
  return callable<{ shareId: string }, { left: boolean }>('leaveShare', { shareId });
}

export type SharedProjection = {
  summary: Record<string, unknown>;
  days: Record<string, unknown>[];
};

export async function getSharedProjection(
  shareId: string,
  permissionLevel: SharePermissionLevel,
): Promise<SharedProjection> {
  if (!shareId.trim()) throw new Error('A share ID is required.');
  const db = getDatabase();
  const summaryRef = doc(db, 'sharedProfiles', shareId);
  const daysRef = collection(db, 'sharedProfiles', shareId, 'days');
  const [summarySnapshot, daysSnapshot] = await Promise.all([
    getDoc(summaryRef),
    getDocs(query(daysRef, where('permissionLevel', '==', permissionLevel))),
  ]);
  if (!summarySnapshot.exists()) {
    throw new Error('This shared profile is no longer available.');
  }
  return {
    summary: summarySnapshot.data(),
    days: daysSnapshot.docs.map((item) => ({ id: item.id, ...item.data() })),
  };
}
