import { AndroidImportance } from 'expo-notifications';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { addDays, type DateOnly } from '@/features/cycles/dateOnly';
import type { CycleInsights } from '@/features/cycles/cycleEngine';
import type { PrivacySettings } from './types';

export type CycleReminderDates = {
  nextPeriodDate?: string | null;
  fertileWindowStartDate?: string | null;
};

export type ReminderSyncResult =
  | { supported: false; scheduled: false; reason: 'web' }
  | { supported: true; scheduled: false; reason: 'permission-denied' | 'no-upcoming-date' }
  | { supported: true; scheduled: boolean };

const REMINDER_KINDS = new Set(['daily-check-in', 'period-reminder', 'fertile-window-reminder']);

async function cancelCycleSyncReminders() {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    scheduled
      .filter((item) => REMINDER_KINDS.has(String(item.content.data?.kind ?? '')))
      .map((item) => Notifications.cancelScheduledNotificationAsync(item.identifier)),
  );
}

function localReminderDate(
  dateOnly: string | null | undefined,
  hour: number,
  minute: number,
): Date | null {
  if (!dateOnly) return null;
  const [year, month, day] = dateOnly.split('-').map(Number);
  if (!year || !month || !day) return null;
  const date = new Date(year, month - 1, day, hour, minute, 0, 0);
  return date.getTime() > Date.now() ? date : null;
}

async function ensurePermission(requestPermission: boolean) {
  let permission = await Notifications.getPermissionsAsync();
  if (!permission.granted && requestPermission) {
    permission = await Notifications.requestPermissionsAsync();
  }
  return permission.granted;
}

async function scheduleReminder(
  kind: string,
  body: string,
  trigger: Notifications.DateTriggerInput | Notifications.DailyTriggerInput,
) {
  await Notifications.scheduleNotificationAsync({
    content: { title: 'CycleSync', body, sound: false, data: { kind } },
    trigger,
  });
}

export async function syncCycleReminders(
  settings: PrivacySettings,
  insights: Pick<CycleInsights, 'nextPeriodDate' | 'fertileWindow'> | null,
  requestPermission = true,
): Promise<ReminderSyncResult> {
  if (Platform.OS === 'web') {
    return { supported: false, scheduled: false, reason: 'web' };
  }

  await cancelCycleSyncReminders();
  const periodDate = settings.periodReminderEnabled
    ? localReminderDate(
        insights?.nextPeriodDate ? addDays(insights.nextPeriodDate, -1) : null,
        settings.cycleReminderHour,
        settings.cycleReminderMinute,
      )
    : null;
  const fertileDate = settings.fertileWindowReminderEnabled
    ? localReminderDate(
        insights?.fertileWindow?.start,
        settings.cycleReminderHour,
        settings.cycleReminderMinute,
      )
    : null;
  const shouldSchedule =
    settings.dailyReminderEnabled || periodDate !== null || fertileDate !== null;

  if (!shouldSchedule) {
    const requestedCycleReminder =
      settings.periodReminderEnabled || settings.fertileWindowReminderEnabled;
    return requestedCycleReminder
      ? { supported: true, scheduled: false, reason: 'no-upcoming-date' }
      : { supported: true, scheduled: false };
  }

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('cycle-reminders', {
      name: 'CycleSync reminders',
      importance: AndroidImportance.DEFAULT,
      vibrationPattern: [0, 200, 100, 200],
    });
  }

  if (!(await ensurePermission(requestPermission))) {
    return { supported: true, scheduled: false, reason: 'permission-denied' };
  }

  const channel = Platform.OS === 'android' ? { channelId: 'cycle-reminders' } : {};
  let scheduled = false;
  if (settings.dailyReminderEnabled) {
    await scheduleReminder(
      'daily-check-in',
      settings.neutralNotificationContent
        ? 'A reminder is ready when you are.'
        : 'Your daily check-in is ready.',
      {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: settings.dailyReminderHour,
        minute: settings.dailyReminderMinute,
        ...channel,
      },
    );
    scheduled = true;
  }

  if (periodDate) {
    await scheduleReminder(
      'period-reminder',
      settings.neutralNotificationContent
        ? 'A reminder is ready when you are.'
        : 'Your predicted period may be approaching.',
      { type: Notifications.SchedulableTriggerInputTypes.DATE, date: periodDate, ...channel },
    );
    scheduled = true;
  }

  if (fertileDate) {
    await scheduleReminder(
      'fertile-window-reminder',
      settings.neutralNotificationContent
        ? 'A reminder is ready when you are.'
        : 'Your estimated fertile window may be starting.',
      { type: Notifications.SchedulableTriggerInputTypes.DATE, date: fertileDate, ...channel },
    );
    scheduled = true;
  }

  return { supported: true, scheduled };
}

export async function syncDailyReminder(
  settings: PrivacySettings,
  dates: CycleReminderDates = {},
): Promise<ReminderSyncResult> {
  const insights = {
    nextPeriodDate: (dates.nextPeriodDate ?? null) as DateOnly | null,
    fertileWindow: dates.fertileWindowStartDate
      ? {
          start: dates.fertileWindowStartDate as DateOnly,
          end: dates.fertileWindowStartDate as DateOnly,
        }
      : null,
  };
  return syncCycleReminders(settings, insights, true);
}

export async function cancelDailyReminder(): Promise<void> {
  if (Platform.OS !== 'web') await cancelCycleSyncReminders();
}
