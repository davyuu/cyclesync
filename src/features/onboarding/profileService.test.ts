import { doc, getDoc, getFirestore, runTransaction, serverTimestamp } from 'firebase/firestore';
import { getFirebaseClient } from '@/firebase/client';
import { getProfiles, saveProfile } from './profileService';

jest.mock('firebase/firestore', () => ({
  doc: jest.fn(),
  getDoc: jest.fn(),
  getFirestore: jest.fn(),
  runTransaction: jest.fn(),
  serverTimestamp: jest.fn(() => 'server-timestamp'),
}));

jest.mock('@/firebase/client', () => ({
  getFirebaseClient: jest.fn(),
}));

const input = {
  displayName: 'Taylor',
  cycleLengthPreference: 28,
  periodLengthPreference: 5,
  lastPeriodStartDate: '2026-02-28',
};

describe('profile service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(getFirebaseClient).mockReturnValue({ name: '[DEFAULT]' } as never);
    jest.mocked(getFirestore).mockReturnValue({} as never);
    jest.mocked(doc).mockImplementation(((_db: unknown, collection: string, id: string) => ({
      path: `${collection}/${id}`,
    })) as never);
    jest.mocked(serverTimestamp).mockReturnValue('server-timestamp' as never);
  });

  it('loads the account and cycle profile documents', async () => {
    const accountProfile = { uid: 'owner', displayName: 'Taylor' };
    const cycleProfile = { ownerId: 'owner', cycleLengthPreference: 28 };
    jest
      .mocked(getDoc)
      .mockResolvedValueOnce({ exists: () => true, data: () => accountProfile } as never)
      .mockResolvedValueOnce({ exists: () => true, data: () => cycleProfile } as never);

    await expect(getProfiles('owner')).resolves.toEqual({ accountProfile, cycleProfile });
    expect(doc).toHaveBeenNthCalledWith(1, expect.anything(), 'users', 'owner');
    expect(doc).toHaveBeenNthCalledWith(2, expect.anything(), 'cycleProfiles', 'owner');
  });

  it('returns null profiles when the documents do not exist', async () => {
    jest.mocked(getDoc).mockResolvedValue({ exists: () => false } as never);

    await expect(getProfiles('owner')).resolves.toEqual({
      accountProfile: null,
      cycleProfile: null,
    });
  });

  it('creates both owner documents in one transaction', async () => {
    const transaction = {
      get: jest
        .fn()
        .mockResolvedValueOnce({ exists: () => false })
        .mockResolvedValueOnce({ exists: () => false }),
      set: jest.fn(),
    };
    jest
      .mocked(runTransaction)
      .mockImplementation((async (
        _database: unknown,
        callback: (transaction: unknown) => unknown,
      ) => callback(transaction)) as never);

    await saveProfile({ uid: 'owner', email: 'owner@example.com', photoURL: null }, input);

    expect(runTransaction).toHaveBeenCalledTimes(1);
    expect(transaction.set).toHaveBeenCalledTimes(2);
    expect(transaction.set).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({ path: 'users/owner' }),
      expect.objectContaining({
        uid: 'owner',
        displayName: 'Taylor',
        email: 'owner@example.com',
        createdAt: 'server-timestamp',
        updatedAt: 'server-timestamp',
      }),
      { merge: true },
    );
    expect(transaction.set).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ path: 'cycleProfiles/owner' }),
      expect.objectContaining({
        ownerId: 'owner',
        cycleLengthPreference: 28,
        periodLengthPreference: 5,
        lastPeriodStartDate: '2026-02-28',
        onboardingCompleted: true,
        createdAt: 'server-timestamp',
      }),
      { merge: true },
    );
  });

  it('updates existing documents without replacing their creation timestamps', async () => {
    const transaction = {
      get: jest
        .fn()
        .mockResolvedValueOnce({ exists: () => true })
        .mockResolvedValueOnce({ exists: () => true }),
      set: jest.fn(),
    };
    jest
      .mocked(runTransaction)
      .mockImplementation(
        (async (
          _database: unknown,
          callback: (transaction: unknown) => unknown,
        ) => callback(transaction)) as never,
      );

    await saveProfile({ uid: 'owner', email: 'owner@example.com', photoURL: null }, input);

    expect(transaction.set).toHaveBeenCalledTimes(2);
    expect(transaction.set.mock.calls[0][1]).not.toHaveProperty('createdAt');
    expect(transaction.set.mock.calls[1][1]).not.toHaveProperty('createdAt');
  });

  it('rejects invalid input before attempting Firestore access', async () => {
    await expect(
      saveProfile(
        { uid: 'owner', email: 'owner@example.com', photoURL: null },
        { ...input, cycleLengthPreference: 5, periodLengthPreference: 8 },
      ),
    ).rejects.toThrow('Please correct the profile details and try again.');
    expect(getFirebaseClient).not.toHaveBeenCalled();
  });

  it('fails closed when development mock mode has no Firebase app', async () => {
    jest.mocked(getFirebaseClient).mockReturnValue(null);

    await expect(getProfiles('owner')).rejects.toThrow(
      'Profile storage is unavailable while development mock mode is enabled.',
    );
  });
});
