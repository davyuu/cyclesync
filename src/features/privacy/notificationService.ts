import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import type { PrivacySettings } from './types';

export type ReminderSyncResult =
  | { supported: false; scheduled: false; reason: 'web' }
  | { supported: true; scheduled: false; reason: 'permission-denied' }
  | { supported: true; scheduled: true };

async function cancelCycleSyncDailyReminders() {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    scheduled
      .filter((item) => item.content.data?.kind === 'daily-check-in')
      .map((item) => Notifications.cancelScheduledNotificationAsync(item.identifier)),
  );
}

export async function syncDailyReminder(settings: PrivacySettings): Promise<ReminderSyncResult> {
  if (Platform.OS === 'web') {
    return { supported: false, scheduled: false, reason: 'web' };
  }

  await cancelCycleSyncDailyReminders();
  if (!settings.dailyReminderEnabled) {
    return { supported: true, scheduled: false };
  }

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('daily-check-in', {
      name: 'Daily check-in',
      importance: Notifications.AndroidImportance.DEFAULT,
      vibrationPattern: [0, 200, 100, 200],
    });
  }

  let permission = await Notifications.getPermissionsAsync();
  if (!permission.granted) permission = await Notifications.requestPermissionsAsync();
  if (!permission.granted) {
    return { supported: true, scheduled: false, reason: 'permission-denied' };
  }

  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'CycleSync',
      body: settings.neutralNotificationContent
        ? 'A reminder is ready when you are.'
        : 'Your daily check-in is ready.',
      sound: false,
      data: { kind: 'daily-check-in' },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: settings.dailyReminderHour,
      minute: settings.dailyReminderMinute,
      ...(Platform.OS === 'android' ? { channelId: 'daily-check-in' } : {}),
    },
  });
  return { supported: true, scheduled: true };
}

export async function cancelDailyReminder(): Promise<void> {
  if (Platform.OS !== 'web') {
    await cancelCycleSyncDailyReminders();
  }
}
