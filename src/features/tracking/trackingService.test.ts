import {
  deleteDailyLog,
  deletePeriod,
  getDailyLogs,
  getPeriods,
  saveDailyLog,
  savePeriod,
} from './trackingService';
import { emptyDailyLog } from './validation';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  query,
  runTransaction,
  serverTimestamp,
  where,
} from 'firebase/firestore';

jest.mock('@/firebase/client', () => ({
  getFirebaseClient: jest.fn(() => ({ name: 'test-app' })),
}));

jest.mock('firebase/firestore', () => ({
  collection: jest.fn((_db, name) => ({ collection: name })),
  deleteDoc: jest.fn(async () => undefined),
  doc: jest.fn((first, second, third) => {
    if (third) return { collection: second, id: third, path: `${second}/${third}` };
    if (second) return { collection: second, id: undefined, path: second };
    return {
      collection: first.collection,
      id: 'generated-period',
      path: `${first.collection}/generated-period`,
    };
  }),
  getDoc: jest.fn(),
  getDocs: jest.fn(),
  getFirestore: jest.fn(() => ({ name: 'test-db' })),
  query: jest.fn((collectionRef, ...conditions) => ({
    kind: 'query',
    collection: collectionRef.collection,
    conditions,
  })),
  runTransaction: jest.fn(),
  serverTimestamp: jest.fn(() => 'server-time'),
  where: jest.fn((field, operator, value) => ({ field, operator, value })),
}));

const mockFirestore = jest.mocked({
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  query,
  runTransaction,
  serverTimestamp,
  where,
});

const db = { name: 'test-db' };
const snapshot = (data?: Record<string, unknown>) => ({
  exists: () => Boolean(data),
  data: () => data ?? {},
});
const docs = (items: { id: string; data: Record<string, unknown> }[]) => ({
  docs: items.map((item) => ({
    id: item.id,
    data: () => item.data,
  })),
});

const period = (id: string, startDate: string, endDate: string | null) => ({
  id,
  ownerId: 'owner',
  profileId: 'owner',
  startDate,
  endDate,
});

describe('tracking service', () => {
  let stored: Map<string, Record<string, unknown>>;
  let queryDocs: { id: string; data: Record<string, unknown> }[];
  let transaction: {
    get: jest.Mock;
    set: jest.Mock;
    update: jest.Mock;
    delete: jest.Mock;
  };

  beforeEach(() => {
    jest.clearAllMocks();
    stored = new Map();
    queryDocs = [];
    transaction = {
      get: jest.fn(async (ref: { kind?: string; path?: string }) => {
        if (ref.kind === 'query') return docs(queryDocs);
        return snapshot(ref.path ? stored.get(ref.path) : undefined);
      }),
      set: jest.fn((ref: { path: string }, data: Record<string, unknown>) => {
        stored.set(ref.path, data);
      }),
      update: jest.fn((ref: { path: string }, data: Record<string, unknown>) => {
        stored.set(ref.path, { ...(stored.get(ref.path) ?? {}), ...data });
      }),
      delete: jest.fn((ref: { path: string }) => {
        stored.delete(ref.path);
      }),
    };
    mockFirestore.getFirestore.mockReturnValue(db as never);
    mockFirestore.runTransaction.mockImplementation(async (_database, callback) =>
      callback(transaction as never),
    );
    mockFirestore.getDocs.mockImplementation(async () => docs(queryDocs) as never);
    mockFirestore.getDoc.mockImplementation(
      async (ref: { path: string }) => snapshot(stored.get(ref.path)) as never,
    );
  });

  it('loads and sorts the owner period list', async () => {
    queryDocs = [
      { id: 'p2', data: period('p2', '2026-03-20', null) },
      { id: 'p1', data: period('p1', '2026-03-01', '2026-03-05') },
    ];
    const result = await getPeriods('owner');
    expect(result.map((item) => item.id)).toEqual(['p1', 'p2']);
    expect(mockFirestore.where).toHaveBeenCalledWith('ownerId', '==', 'owner');
    expect(mockFirestore.where).toHaveBeenCalledWith('profileId', '==', 'owner');
  });

  it('creates a period after checking for overlaps', async () => {
    queryDocs = [{ id: 'p1', data: period('p1', '2026-03-01', '2026-03-05') }];
    const id = await savePeriod('owner', { startDate: '2026-03-06', endDate: '2026-03-09' });
    expect(id).toBe('generated-period');
    expect(transaction.set).toHaveBeenCalledWith(
      expect.objectContaining({ path: 'periods/generated-period' }),
      expect.objectContaining({ ownerId: 'owner', startDate: '2026-03-06' }),
    );
    expect(transaction.set).toHaveBeenCalledWith(
      expect.objectContaining({ path: 'periodIndexes/owner' }),
      expect.objectContaining({
        ownerId: 'owner',
        periods: [
          {
            id: 'p1',
            ownerId: 'owner',
            profileId: 'owner',
            startDate: '2026-03-01',
            endDate: '2026-03-05',
          },
          {
            id: 'generated-period',
            startDate: '2026-03-06',
            endDate: '2026-03-09',
          },
        ],
      }),
    );
  });

  it('rejects overlapping periods before writing', async () => {
    queryDocs = [{ id: 'p1', data: period('p1', '2026-03-01', '2026-03-05') }];
    await expect(
      savePeriod('owner', { startDate: '2026-03-04', endDate: '2026-03-07' }),
    ).rejects.toThrow('overlaps');
    expect(transaction.set).not.toHaveBeenCalled();
  });

  it('updates an existing period and rejects a missing period id', async () => {
    const existing = period('p1', '2026-03-01', '2026-03-05');
    queryDocs = [{ id: 'p1', data: existing }];
    stored.set('periods/p1', existing);
    await expect(
      savePeriod('owner', { startDate: '2026-03-02', endDate: '2026-03-06' }, 'p1'),
    ).resolves.toBe('p1');
    expect(transaction.update).toHaveBeenCalled();
    await expect(
      savePeriod('owner', { startDate: '2026-04-01', endDate: null }, 'missing'),
    ).rejects.toThrow('could not be found');
  });

  it('deletes a period and removes it from the owner period index', async () => {
    stored.set('periods/p1', period('p1', '2026-03-01', '2026-03-05'));
    stored.set('periodIndexes/owner', {
      ownerId: 'owner',
      profileId: 'owner',
      periods: [{ id: 'p1', startDate: '2026-03-01', endDate: '2026-03-05' }],
      createdAt: 'created',
    });
    await deletePeriod('owner', 'p1');
    expect(transaction.delete).toHaveBeenCalledWith(
      expect.objectContaining({ path: 'periods/p1' }),
    );
    expect(transaction.set).toHaveBeenCalledWith(
      expect.objectContaining({ path: 'periodIndexes/owner' }),
      expect.objectContaining({ periods: [] }),
    );
  });

  it('loads daily logs and attaches private details separately', async () => {
    queryDocs = [
      {
        id: 'owner_2026-03-03',
        data: {
          date: '2026-03-03',
          flow: 'light',
          mood: 'calm',
          symptoms: ['cramps'],
          energy: 3,
          sleepHours: 7,
          sleepQuality: 4,
          exerciseNote: null,
        },
      },
    ];
    stored.set('privateDailyDetails/owner_2026-03-03', {
      privateNotes: 'Private',
      sexualActivity: null,
    });
    const result = await getDailyLogs('owner', '2026-03-01', '2026-03-31');
    expect(result[0].privateNotes).toBe('Private');
    expect(result[0].sexualActivity).toBeNull();
    expect(mockFirestore.where).toHaveBeenCalledWith('date', '>=', '2026-03-01');
    expect(mockFirestore.where).toHaveBeenCalledWith('date', '<=', '2026-03-31');
  });

  it('saves daily log data separately from private details', async () => {
    const input = {
      ...emptyDailyLog('2026-03-03'),
      flow: 'light' as const,
      privateNotes: 'Private note',
      sexualActivity: 'Private detail',
    };
    await expect(saveDailyLog('owner', input)).resolves.toBe('owner_2026-03-03');
    expect(transaction.set).toHaveBeenCalledWith(
      expect.objectContaining({ path: 'dailyLogs/owner_2026-03-03' }),
      expect.not.objectContaining({ privateNotes: expect.anything() }),
    );
    expect(transaction.set).toHaveBeenCalledWith(
      expect.objectContaining({ path: 'privateDailyDetails/owner_2026-03-03' }),
      expect.objectContaining({ privateNotes: 'Private note', sexualActivity: 'Private detail' }),
    );
  });

  it('removes empty private detail records and rejects invalid daily log input', async () => {
    stored.set('privateDailyDetails/owner_2026-03-03', { privateNotes: 'Old note' });
    await saveDailyLog('owner', emptyDailyLog('2026-03-03'));
    expect(transaction.delete).toHaveBeenCalledWith(
      expect.objectContaining({ path: 'privateDailyDetails/owner_2026-03-03' }),
    );
    await expect(saveDailyLog('owner', emptyDailyLog('bad-date'))).rejects.toThrow();
  });

  it('deletes both the daily log and its private details', async () => {
    stored.set('dailyLogs/owner_2026-03-03', { date: '2026-03-03' });
    stored.set('privateDailyDetails/owner_2026-03-03', { privateNotes: 'Private' });
    await deleteDailyLog('owner', 'owner_2026-03-03');
    expect(transaction.delete).toHaveBeenCalledTimes(2);
  });

  it('rejects empty owner identifiers', async () => {
    await expect(getPeriods(' ')).rejects.toThrow('signed-in owner');
    await expect(deleteDailyLog('', 'log')).rejects.toThrow('signed-in owner');
  });
});
