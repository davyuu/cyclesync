import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { addDays } from '@/features/cycles/dateOnly';
import type { CycleInsights } from '@/features/cycles/cycleEngine';
import type { PrivacySettings } from './types';

export type ReminderSyncResult =
  | { supported: false; scheduled: false; reason: 'web' }
  | { supported: true; scheduled: false; reason: 'permission-denied' }
  | { supported: true; scheduled: boolean };

const REMINDER_KINDS = new Set([
  'daily-check-in',
  'expected-period',
  'fertile-window',
]);

function todayDateOnly(): string {
  const now = new Date();
  const year = String(now.getFullYear()).padStart(4, '0');
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function localTriggerDate(dateOnly: string, hour: number, minute: number): Date | null {
  const [year, month, day] = dateOnly.split('-').map(Number);
  const date = new Date(year, month - 1, day, hour, minute, 0, 0);
  return date.getTime() > Date.now() ? date : null;
}

async function cancelCycleSyncReminders() {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    scheduled
      .filter((item) => REMINDER_KINDS.has(String(item.content.data?.kind ?? '')))
      .map((item) => Notifications.cancelScheduledNotificationAsync(item.identifier)),
  );
}

function reminderBody(kind: string, neutral: boolean): string {
  if (neutral) return 'A reminder is ready when you are.';
  if (kind === 'expected-period') return 'Your next period is expected soon.';
  if (kind === 'fertile-window') return 'Your estimated fertile window is approaching.';
  return 'Your daily check-in is ready.';
}

export async function syncCycleReminders(
  settings: PrivacySettings,
  insights: CycleInsights | null,
  requestPermission = true,
): Promise<ReminderSyncResult> {
  if (Platform.OS === 'web') {
    return { supported: false, scheduled: false, reason: 'web' };
  }

  await cancelCycleSyncReminders();
  const hasReminder =
    settings.dailyReminderEnabled ||
    settings.periodReminderEnabled ||
    settings.fertileWindowReminderEnabled;
  if (!hasReminder) return { supported: true, scheduled: false };

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('cycle-reminders', {
      name: 'CycleSync reminders',
      importance: Notifications.AndroidImportance.DEFAULT,
      vibrationPattern: [0, 200, 100, 200],
    });
  }

  let permission = await Notifications.getPermissionsAsync();
  if (!permission.granted && requestPermission) {
    permission = await Notifications.requestPermissionsAsync();
  }
  if (!permission.granted) {
    return { supported: true, scheduled: false, reason: 'permission-denied' };
  }

  let scheduled = false;
  const channelId = Platform.OS === 'android' ? { channelId: 'cycle-reminders' } : {};

  if (settings.dailyReminderEnabled) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'CycleSync',
        body: reminderBody('daily-check-in', settings.neutralNotificationContent),
        sound: false,
        data: { kind: 'daily-check-in' },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: settings.dailyReminderHour,
        minute: settings.dailyReminderMinute,
        ...channelId,
      },
    });
    scheduled = true;
  }

  if (insights && settings.periodReminderEnabled && insights.nextPeriodDate) {
    const reminderDate = addDays(insights.nextPeriodDate, -1);
    const triggerDate = localTriggerDate(
      reminderDate,
      settings.dailyReminderHour,
      settings.dailyReminderMinute,
    );
    if (triggerDate) {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'CycleSync',
          body: reminderBody('expected-period', settings.neutralNotificationContent),
          sound: false,
          data: { kind: 'expected-period' },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: triggerDate,
          ...channelId,
        },
      });
      scheduled = true;
    }
  }

  if (insights && settings.fertileWindowReminderEnabled && insights.fertileWindow?.start) {
    const triggerDate = localTriggerDate(
      insights.fertileWindow.start,
      settings.dailyReminderHour,
      settings.dailyReminderMinute,
    );
    if (triggerDate) {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'CycleSync',
          body: reminderBody('fertile-window', settings.neutralNotificationContent),
          sound: false,
          data: { kind: 'fertile-window' },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: triggerDate,
          ...channelId,
        },
      });
      scheduled = true;
    }
  }

  return { supported: true, scheduled };
}

export async function cancelCycleSyncReminders(): Promise<void> {
  if (Platform.OS !== 'web') {
    await cancelCycleSyncRemindersInternal();
  }
}

async function cancelCycleSyncRemindersInternal() {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    scheduled
      .filter((item) => REMINDER_KINDS.has(String(item.content.data?.kind ?? '')))
      .map((item) => Notifications.cancelScheduledNotificationAsync(item.identifier)),
  );
}
