export type PrivacySettings = {
  dailyReminderEnabled: boolean;
  dailyReminderHour: number;
  dailyReminderMinute: number;
  periodReminderEnabled: boolean;
  fertileWindowReminderEnabled: boolean;
  neutralNotificationContent: boolean;
};

export const DEFAULT_PRIVACY_SETTINGS: PrivacySettings = {
  dailyReminderEnabled: false,
  dailyReminderHour: 20,
  dailyReminderMinute: 0,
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
    typeof input.dailyReminderEnabled !== 'boolean' ||
    typeof input.periodReminderEnabled !== 'boolean' ||
    typeof input.fertileWindowReminderEnabled !== 'boolean' ||
    typeof input.neutralNotificationContent !== 'boolean'
  ) {
    return 'Reminder preferences are invalid.';
  }
  return null;
}
