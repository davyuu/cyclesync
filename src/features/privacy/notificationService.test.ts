jest.mock('expo-notifications', () => ({
  AndroidImportance: { DEFAULT: 3 },
  SchedulableTriggerInputTypes: { DAILY: 'daily' },
  cancelAllScheduledNotificationsAsync: jest.fn(),
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
  scheduleNotificationAsync: jest.fn(),
  setNotificationChannelAsync: jest.fn(),
}));

jest.mock('react-native', () => ({
  Platform: { OS: 'ios' },
}));

import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { syncDailyReminder } from './notificationService';
import { DEFAULT_PRIVACY_SETTINGS } from './types';

describe('local reminder scheduling', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (Platform as { OS: string }).OS = 'ios';
    (Notifications.getPermissionsAsync as jest.Mock).mockResolvedValue({ granted: true });
  });

  it('schedules a recurring neutral reminder after permission is granted', async () => {
    const result = await syncDailyReminder({
      ...DEFAULT_PRIVACY_SETTINGS,
      dailyReminderEnabled: true,
      dailyReminderHour: 19,
      dailyReminderMinute: 45,
    });
    expect(result).toEqual({ supported: true, scheduled: true });
    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        content: {
          title: 'CycleSync',
          body: 'A reminder is ready when you are.',
          sound: false,
          data: { kind: 'daily-check-in' },
        },
        trigger: expect.objectContaining({ type: 'daily', hour: 19, minute: 45 }),
      }),
    );
  });

  it('does not schedule when notification permission is denied', async () => {
    (Notifications.getPermissionsAsync as jest.Mock).mockResolvedValue({ granted: false });
    (Notifications.requestPermissionsAsync as jest.Mock).mockResolvedValue({ granted: false });
    await expect(
      syncDailyReminder({ ...DEFAULT_PRIVACY_SETTINGS, dailyReminderEnabled: true }),
    ).resolves.toEqual({ supported: true, scheduled: false, reason: 'permission-denied' });
    expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  it('reports local reminders as unavailable on web', async () => {
    (Platform as { OS: string }).OS = 'web';
    await expect(
      syncDailyReminder({ ...DEFAULT_PRIVACY_SETTINGS, dailyReminderEnabled: true }),
    ).resolves.toEqual({ supported: false, scheduled: false, reason: 'web' });
    expect(Notifications.cancelAllScheduledNotificationsAsync).not.toHaveBeenCalled();
  });
});
