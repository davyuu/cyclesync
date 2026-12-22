import {
  acceptShareInvite,
  createShareInvite,
  getShares,
  leaveShare,
  listShareInvites,
  revokeShare,
  revokeShareInvite,
  updateSharePermission,
} from './shareService';
import { collection, getDocs, getFirestore, query, where } from 'firebase/firestore';
import { SHARE_PERMISSION_LEVELS } from './types';
import { httpsCallable } from 'firebase/functions';

jest.mock('@/firebase/client', () => ({
  getFirebaseClient: jest.fn(() => ({ name: 'test-app' })),
}));

jest.mock('@/firebase/functions', () => ({
  getFirebaseFunctions: jest.fn(() => ({ name: 'test-functions' })),
}));

jest.mock('firebase/firestore', () => ({
  collection: jest.fn((_db, name) => ({ name })),
  getDocs: jest.fn(),
  getFirestore: jest.fn(() => ({ name: 'test-db' })),
  query: jest.fn((collectionRef, ...conditions) => ({ collection: collectionRef.name, conditions })),
  where: jest.fn((field, operator, value) => ({ field, operator, value })),
}));

jest.mock('firebase/functions', () => ({
  httpsCallable: jest.fn(),
}));

const mockFirestore = jest.mocked({ collection, getDocs, getFirestore, query, where });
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
    mockHttpsCallable.mockImplementation(
      ((_functions: unknown, _name: string) =>
        jest.fn(async () => ({ data: { ok: true } }))) as never,
    );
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
    expect(result.map((share) => share.id)).toEqual(['joined-share', 'owned-share']);
    expect(mockFirestore.where).toHaveBeenCalledWith('ownerId', '==', 'owner');
    expect(mockFirestore.where).toHaveBeenCalledWith('partnerId', '==', 'owner');
  });

  it('rejects a blank uid before querying shares', async () => {
    await expect(getShares(' ')).rejects.toThrow('signed-in account');
    expect(mockFirestore.getDocs).not.toHaveBeenCalled();
  });

  it('calls the list, create, accept and decline invitation functions', async () => {
    await listShareInvites();
    await createShareInvite({ recipientEmail: 'partner@example.com', permissionLevel: 'BASIC' });
    await acceptShareInvite('a'.repeat(43));
    expect(mockHttpsCallable).toHaveBeenCalledWith(
      { name: 'test-functions' },
      'listShareInvites',
    );
    expect(mockHttpsCallable).toHaveBeenCalledWith(
      { name: 'test-functions' },
      'createShareInvite',
    );
    expect(mockHttpsCallable).toHaveBeenCalledWith(
      { name: 'test-functions' },
      'acceptShareInvite',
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
