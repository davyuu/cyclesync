import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { getFirebaseFirestore } from '@/firebase/firestore';
import { DEFAULT_PRIVACY_SETTINGS, validatePrivacySettings, type PrivacySettings } from './types';

function database() {
  return getFirebaseFirestore();
}

export async function getPrivacySettings(uid: string): Promise<PrivacySettings> {
  if (!uid.trim()) throw new Error('A signed-in account is required.');
  const snapshot = await getDoc(doc(database(), 'privacySettings', uid));
  if (!snapshot.exists()) return { ...DEFAULT_PRIVACY_SETTINGS };
  const data = snapshot.data();
  return {
    dailyReminderEnabled: data.dailyReminderEnabled === true,
    dailyReminderHour: Number.isInteger(data.dailyReminderHour)
      ? data.dailyReminderHour
      : DEFAULT_PRIVACY_SETTINGS.dailyReminderHour,
    dailyReminderMinute: Number.isInteger(data.dailyReminderMinute)
      ? data.dailyReminderMinute
      : DEFAULT_PRIVACY_SETTINGS.dailyReminderMinute,
    cycleReminderHour: Number.isInteger(data.cycleReminderHour)
      ? data.cycleReminderHour
      : DEFAULT_PRIVACY_SETTINGS.cycleReminderHour,
    cycleReminderMinute: Number.isInteger(data.cycleReminderMinute)
      ? data.cycleReminderMinute
      : DEFAULT_PRIVACY_SETTINGS.cycleReminderMinute,
    periodReminderEnabled: data.periodReminderEnabled === true,
    fertileWindowReminderEnabled: data.fertileWindowReminderEnabled === true,
    neutralNotificationContent: data.neutralNotificationContent !== false,
  };
}

export async function savePrivacySettings(uid: string, input: PrivacySettings): Promise<void> {
  if (!uid.trim()) throw new Error('A signed-in account is required.');
  const error = validatePrivacySettings(input);
  if (error) throw new Error(error);
  const db = database();
  const ref = doc(db, 'privacySettings', uid);
  const current = await getDoc(ref);
  await setDoc(ref, {
    ownerId: uid,
    ...input,
    createdAt: current.exists() ? current.data().createdAt : serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}
