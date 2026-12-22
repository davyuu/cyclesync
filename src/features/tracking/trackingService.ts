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
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { getFirebaseClient } from '@/firebase/client';
import type { PeriodRecord } from '@/features/cycles/cycleEngine';
import {
  validateDailyLogInput,
  validatePeriodInput,
  type DailyLogInput,
  type PeriodInput,
} from './validation';

export type StoredPeriod = PeriodRecord & {
  ownerId: string;
  profileId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
};

export type StoredDailyLog = Omit<DailyLogInput, 'privateNotes' | 'sexualActivity'> & {
  id: string;
  ownerId: string;
  profileId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
  privateNotes: string | null;
  sexualActivity: string | null;
};

function database() {
  const app = getFirebaseClient();
  if (!app) {
    throw new Error('Tracking storage is unavailable while development mock mode is enabled.');
  }
  return getFirestore(app);
}

function assertUid(uid: string) {
  if (!uid.trim()) throw new Error('A signed-in owner is required.');
}

export async function getPeriods(uid: string): Promise<StoredPeriod[]> {
  assertUid(uid);
  const db = database();
  const snapshot = await getDocs(
    query(collection(db, 'periods'), where('ownerId', '==', uid), where('profileId', '==', uid)),
  );
  return snapshot.docs
    .map((item) => ({ id: item.id, ...item.data() }) as StoredPeriod)
    .sort((a, b) => a.startDate.localeCompare(b.startDate));
}

export async function savePeriod(
  uid: string,
  input: PeriodInput,
  periodId?: string,
): Promise<string> {
  assertUid(uid);
  const db = database();
  const periodsQuery = query(
    collection(db, 'periods'),
    where('ownerId', '==', uid),
    where('profileId', '==', uid),
  );
  const snapshot = await getDocs(periodsQuery);
  const queriedPeriods = snapshot.docs.map((item) => ({
    id: item.id,
    ...item.data(),
  })) as StoredPeriod[];
  const indexRef = doc(db, 'periodIndexes', uid);
  const periodRef = periodId ? doc(db, 'periods', periodId) : doc(collection(db, 'periods'));

  return runTransaction(db, async (transaction) => {
    const indexSnapshot = await transaction.get(indexRef);
    const indexedPeriods = indexSnapshot.exists()
      ? (indexSnapshot.data().periods as PeriodRecord[])
      : queriedPeriods;
    const current = periodId ? await transaction.get(periodRef) : null;
    if (periodId && !current?.exists()) throw new Error('This period could not be found.');

    const errors = validatePeriodInput(input, indexedPeriods, periodId);
    if (Object.keys(errors).length > 0) {
      throw new Error(Object.values(errors)[0]);
    }

    const timestamp = serverTimestamp();
    const values = {
      ownerId: uid,
      profileId: uid,
      startDate: input.startDate,
      endDate: input.endDate,
      updatedAt: timestamp,
    };
    const id = periodRef.id;
    const nextIndex = [
      ...indexedPeriods.filter((period) => period.id !== id),
      { id, startDate: input.startDate, endDate: input.endDate },
    ];

    if (current?.exists()) {
      transaction.update(periodRef, values);
    } else {
      transaction.set(periodRef, { ...values, createdAt: timestamp });
    }
    transaction.set(indexRef, {
      ownerId: uid,
      profileId: uid,
      periods: nextIndex,
      createdAt: indexSnapshot.exists() ? indexSnapshot.data().createdAt : timestamp,
      updatedAt: timestamp,
    });
    return id;
  });
}

export async function deletePeriod(uid: string, periodId: string): Promise<void> {
  assertUid(uid);
  const db = database();
  const periodRef = doc(db, 'periods', periodId);
  const indexRef = doc(db, 'periodIndexes', uid);
  await runTransaction(db, async (transaction) => {
    const [periodSnapshot, indexSnapshot] = await Promise.all([
      transaction.get(periodRef),
      transaction.get(indexRef),
    ]);
    if (!periodSnapshot.exists()) return;
    transaction.delete(periodRef);
    if (indexSnapshot.exists()) {
      const indexData = indexSnapshot.data();
      transaction.set(indexRef, {
        ...indexData,
        periods: (indexData.periods as PeriodRecord[]).filter((period) => period.id !== periodId),
        updatedAt: serverTimestamp(),
      });
    }
  });
}

export async function getDailyLogs(
  uid: string,
  startDate: string,
  endDate: string,
): Promise<StoredDailyLog[]> {
  assertUid(uid);
  const db = database();
  const snapshot = await getDocs(
    query(
      collection(db, 'dailyLogs'),
      where('ownerId', '==', uid),
      where('profileId', '==', uid),
      where('date', '>=', startDate),
      where('date', '<=', endDate),
    ),
  );
  return Promise.all(
    snapshot.docs.map(async (item) => {
      const privateSnapshot = await getDoc(doc(db, 'privateDailyDetails', item.id));
      const privateData = privateSnapshot.exists() ? privateSnapshot.data() : {};
      return {
        id: item.id,
        ...item.data(),
        privateNotes: (privateData.privateNotes as string | null | undefined) ?? null,
        sexualActivity: (privateData.sexualActivity as string | null | undefined) ?? null,
      } as StoredDailyLog;
    }),
  );
}

export async function saveDailyLog(uid: string, input: DailyLogInput): Promise<string> {
  assertUid(uid);
  const errors = validateDailyLogInput(input);
  if (Object.keys(errors).length > 0) throw new Error(Object.values(errors)[0]);

  const db = database();
  const id = `${uid}_${input.date}`;
  const logRef = doc(db, 'dailyLogs', id);
  const privateRef = doc(db, 'privateDailyDetails', id);

  await runTransaction(db, async (transaction) => {
    const [logSnapshot, privateSnapshot] = await Promise.all([
      transaction.get(logRef),
      transaction.get(privateRef),
    ]);
    const timestamp = serverTimestamp();
    const logData = {
      ownerId: uid,
      profileId: uid,
      date: input.date,
      flow: input.flow,
      mood: input.mood,
      symptoms: [...new Set(input.symptoms.map((item) => item.trim()))],
      energy: input.energy,
      sleepHours: input.sleepHours,
      sleepQuality: input.sleepQuality,
      exerciseNote: input.exerciseNote?.trim() || null,
      updatedAt: timestamp,
    };
    transaction.set(logRef, {
      ...logData,
      createdAt: logSnapshot.exists() ? logSnapshot.data().createdAt : timestamp,
    });

    const hasPrivateDetails = Boolean(input.privateNotes?.trim() || input.sexualActivity?.trim());
    if (hasPrivateDetails) {
      transaction.set(privateRef, {
        ownerId: uid,
        profileId: uid,
        privateNotes: input.privateNotes?.trim() || null,
        sexualActivity: input.sexualActivity?.trim() || null,
        createdAt: privateSnapshot.exists() ? privateSnapshot.data().createdAt : timestamp,
        updatedAt: timestamp,
      });
    } else if (privateSnapshot.exists()) {
      transaction.delete(privateRef);
    }
  });
  return id;
}

export async function deleteDailyLog(uid: string, logId: string): Promise<void> {
  assertUid(uid);
  const db = database();
  await runTransaction(db, async (transaction) => {
    const logRef = doc(db, 'dailyLogs', logId);
    const privateRef = doc(db, 'privateDailyDetails', logId);
    const [logSnapshot, privateSnapshot] = await Promise.all([
      transaction.get(logRef),
      transaction.get(privateRef),
    ]);
    if (logSnapshot.exists()) transaction.delete(logRef);
    if (privateSnapshot.exists()) transaction.delete(privateRef);
  });
}
