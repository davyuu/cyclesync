export type PrivacySettings = {
  dailyReminderEnabled: boolean;
  dailyReminderHour: number;
  dailyReminderMinute: number;
  cycleReminderHour: number;
  cycleReminderMinute: number;
  periodReminderEnabled: boolean;
  fertileWindowReminderEnabled: boolean;
  neutralNotificationContent: boolean;
};

export const DEFAULT_PRIVACY_SETTINGS: PrivacySettings = {
  dailyReminderEnabled: false,
  dailyReminderHour: 20,
  dailyReminderMinute: 0,
  cycleReminderHour: 9,
  cycleReminderMinute: 0,
  periodReminderEnabled: false,
  fertileWindowReminderEnabled: false,
  neutralNotificationContent: true,
};

export function validatePrivacySettings(input: PrivacySettings): string | null {
  if (
    !Number.isInteger(input.dailyReminderHour) ||
    input.dailyReminderHour < 0 ||
    input.dailyReminderHour > 23
  ) {
    return 'Choose a reminder hour between 0 and 23.';
  }
  if (
    !Number.isInteger(input.dailyReminderMinute) ||
    input.dailyReminderMinute < 0 ||
    input.dailyReminderMinute > 59
  ) {
    return 'Choose a reminder minute between 0 and 59.';
  }
  if (
    !Number.isInteger(input.cycleReminderHour) ||
    input.cycleReminderHour < 0 ||
    input.cycleReminderHour > 23
  ) {
    return 'Choose a cycle reminder hour between 0 and 23.';
  }
  if (
    !Number.isInteger(input.cycleReminderMinute) ||
    input.cycleReminderMinute < 0 ||
    input.cycleReminderMinute > 59
  ) {
    return 'Choose a cycle reminder minute between 0 and 59.';
  }
  if (
    typeof input.dailyReminderEnabled !== 'boolean' ||
    typeof input.periodReminderEnabled !== 'boolean' ||
    typeof input.fertileWindowReminderEnabled !== 'boolean' ||
    typeof input.neutralNotificationContent !== 'boolean'
  ) {
    return 'Reminder preferences are invalid.';
  }
  return null;
}
