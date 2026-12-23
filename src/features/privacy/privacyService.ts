import { doc, getDoc, getFirestore, serverTimestamp, setDoc } from 'firebase/firestore';
import { getFirebaseClient } from '@/firebase/client';
import { DEFAULT_PRIVACY_SETTINGS, validatePrivacySettings, type PrivacySettings } from './types';

function database() {
  const app = getFirebaseClient();
  if (!app) throw new Error('Privacy settings are unavailable in development mock mode.');
  return getFirestore(app);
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
