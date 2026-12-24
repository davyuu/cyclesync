import {
  acceptShareInvite,
  declineShareInvite,
  createShareInvite,
  getShares,
  getSharedProjection,
  leaveShare,
  listShareInvites,
  previewShareInvite,
  revokeShare,
  revokeShareInvite,
  updateSharePermission,
} from './shareService';
import { collection, doc, getDoc, getDocs, query, where } from 'firebase/firestore';
import { SHARE_PERMISSION_LEVELS } from './types';
import { httpsCallable } from 'firebase/functions';

jest.mock('@/firebase/firestore', () => ({
  getFirebaseFirestore: jest.fn(() => ({ name: 'test-db' })),
}));

jest.mock('@/firebase/functions', () => ({
  getFirebaseFunctions: jest.fn(() => ({ name: 'test-functions' })),
}));

jest.mock('firebase/firestore', () => ({
  collection: jest.fn((_db, name, ...segments) => ({ name, segments })),
  doc: jest.fn((_db, collectionName, id) => ({ collectionName, id })),
  getDoc: jest.fn(),
  getDocs: jest.fn(),
  query: jest.fn((collectionRef, ...conditions) => ({
    collection: collectionRef.name,
    conditions,
  })),
  where: jest.fn((field, operator, value) => ({ field, operator, value })),
}));

jest.mock('firebase/functions', () => ({
  httpsCallable: jest.fn(),
}));

const mockFirestore = jest.mocked({ collection, doc, getDoc, getDocs, query, where });
const mockHttpsCallable = jest.mocked(httpsCallable);

const docs = (items: { id: string; data: Record<string, unknown> }[]) => ({
  docs: items.map((item) => ({ id: item.id, data: () => item.data })),
});

describe('partner sharing client service', () => {
  it('exposes the documented permission levels', () => {
    expect(SHARE_PERMISSION_LEVELS).toEqual(['BASIC', 'CALENDAR', 'DETAILED']);
  });
  beforeEach(() => {
    jest.clearAllMocks();
    mockHttpsCallable.mockImplementation(((_functions: unknown, _name: string) =>
      jest.fn(async () => ({ data: { ok: true, shares: [] } }))) as never);
  });

  it('returns owner and partner shares from the deletion-aware callable', async () => {
    mockHttpsCallable.mockImplementationOnce(
      (() =>
        jest.fn(async () => ({
          data: {
            shares: [
              {
                id: 'owned-share',
                ownerId: 'owner',
                partnerId: 'partner-a',
                partnerDisplayName: 'Alex',
                partnerEmail: 'alex@example.com',
                ownerDisplayName: 'Owner',
                status: 'active',
                permissionLevel: 'CALENDAR',
              },
              {
                id: 'joined-share',
                ownerId: 'owner-b',
                partnerId: 'owner',
                partnerDisplayName: null,
                partnerEmail: 'owner@example.com',
                ownerDisplayName: 'Taylor',
                status: 'active',
                permissionLevel: 'BASIC',
              },
            ],
          },
        }))) as never,
    );

    const result = await getShares('owner');
    expect(result.map((share) => share.id)).toEqual(['owned-share', 'joined-share']);
    expect(mockHttpsCallable).toHaveBeenCalledWith({ name: 'test-functions' }, 'listShares');
    expect(mockFirestore.getDocs).not.toHaveBeenCalled();
  });

  it('loads a share projection with the active permission-level filter', async () => {
    mockFirestore.getDoc.mockResolvedValue({
      exists: () => true,
      data: () => ({ phase: 'follicular', permissionLevel: 'CALENDAR' }),
    } as never);
    mockFirestore.getDocs.mockResolvedValue(
      docs([{ id: '2026-03-08', data: { date: '2026-03-08', actualPeriod: true } }]) as never,
    );
    const result = await getSharedProjection('share-1', 'CALENDAR');
    expect(result.summary.phase).toBe('follicular');
    expect(result.days[0].id).toBe('2026-03-08');
    expect(mockFirestore.where).toHaveBeenCalledWith('permissionLevel', '==', 'CALENDAR');
  });

  it('rejects a blank uid before querying shares', async () => {
    await expect(getShares(' ')).rejects.toThrow('signed-in account');
    expect(mockFirestore.getDocs).not.toHaveBeenCalled();
  });

  it('calls the list, create, accept and decline invitation functions', async () => {
    await listShareInvites();
    await createShareInvite({ recipientEmail: 'partner@example.com', permissionLevel: 'BASIC' });
    await previewShareInvite('c'.repeat(43));
    await acceptShareInvite('a'.repeat(43));
    await declineShareInvite('b'.repeat(43));
    expect(mockHttpsCallable).toHaveBeenCalledWith({ name: 'test-functions' }, 'listShareInvites');
    expect(mockHttpsCallable).toHaveBeenCalledWith({ name: 'test-functions' }, 'createShareInvite');
    expect(mockHttpsCallable).toHaveBeenCalledWith(
      { name: 'test-functions' },
      'previewShareInvite',
    );
    expect(mockHttpsCallable).toHaveBeenCalledWith({ name: 'test-functions' }, 'acceptShareInvite');
    expect(mockHttpsCallable).toHaveBeenCalledWith(
      { name: 'test-functions' },
      'declineShareInvite',
    );
  });

  it('calls share permission, revoke, leave and pending-invite actions', async () => {
    await revokeShareInvite('invite-1');
    await updateSharePermission('share-1', 'DETAILED');
    await revokeShare('share-1');
    await leaveShare('share-2');
    const names = mockHttpsCallable.mock.calls.map((call) => call[1]);
    expect(names).toEqual([
      'revokeShareInvite',
      'updateSharePermission',
      'revokeShare',
      'leaveShare',
    ]);
  });
});
