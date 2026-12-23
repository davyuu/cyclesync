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
import { collection, doc, getDoc, getDocs, getFirestore, query, where } from 'firebase/firestore';
import { SHARE_PERMISSION_LEVELS } from './types';
import { httpsCallable } from 'firebase/functions';

jest.mock('@/firebase/client', () => ({
  getFirebaseClient: jest.fn(() => ({ name: 'test-app' })),
}));

jest.mock('@/firebase/functions', () => ({
  getFirebaseFunctions: jest.fn(() => ({ name: 'test-functions' })),
}));

jest.mock('firebase/firestore', () => ({
  collection: jest.fn((_db, name, ...segments) => ({ name, segments })),
  doc: jest.fn((_db, collectionName, id) => ({ collectionName, id })),
  getDoc: jest.fn(),
  getDocs: jest.fn(),
  getFirestore: jest.fn(() => ({ name: 'test-db' })),
  query: jest.fn((collectionRef, ...conditions) => ({
    collection: collectionRef.name,
    conditions,
  })),
  where: jest.fn((field, operator, value) => ({ field, operator, value })),
}));

jest.mock('firebase/functions', () => ({
  httpsCallable: jest.fn(),
}));

const mockFirestore = jest.mocked({ collection, doc, getDoc, getDocs, getFirestore, query, where });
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
      jest.fn(async () => ({ data: { ok: true } }))) as never);
  });

  it('combines owner and partner shares without duplicating records', async () => {
    mockFirestore.getDocs
      .mockResolvedValueOnce(
        docs([
          {
            id: 'owned-share',
            data: {
              ownerId: 'owner',
              partnerId: 'partner-a',
              partnerDisplayName: 'Alex',
              status: 'active',
              permissionLevel: 'CALENDAR',
            },
          },
        ]) as never,
      )
      .mockResolvedValueOnce(
        docs([
          {
            id: 'joined-share',
            data: {
              ownerId: 'owner-b',
              partnerId: 'owner',
              ownerDisplayName: 'Taylor',
              partnerDisplayName: 'Owner',
              status: 'active',
              permissionLevel: 'BASIC',
            },
          },
          {
            id: 'owned-share',
            data: {
              ownerId: 'owner',
              partnerId: 'partner-a',
              partnerDisplayName: 'Alex',
              status: 'active',
              permissionLevel: 'CALENDAR',
            },
          },
        ]) as never,
      );

    const result = await getShares('owner');
    expect(result.map((share) => share.id)).toEqual(['owned-share', 'joined-share']);
    expect(mockFirestore.where).toHaveBeenCalledWith('ownerId', '==', 'owner');
    expect(mockFirestore.where).toHaveBeenCalledWith('partnerId', '==', 'owner');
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
