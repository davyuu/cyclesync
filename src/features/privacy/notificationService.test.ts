jest.mock('expo-notifications', () => ({
  AndroidImportance: { DEFAULT: 3 },
  SchedulableTriggerInputTypes: { DAILY: 'daily', DATE: 'date' },
  getAllScheduledNotificationsAsync: jest.fn(),
  cancelScheduledNotificationAsync: jest.fn(),
  setNotificationChannelAsync: jest.fn(),
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
  scheduleNotificationAsync: jest.fn(),
}));

jest.mock('react-native', () => ({
  Platform: { OS: 'ios' },
}));

import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { syncDailyReminder } from './notificationService';
import { DEFAULT_PRIVACY_SETTINGS } from './types';

const platform = Platform as unknown as { OS: string };

describe('local reminder scheduling', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    platform.OS = 'ios';
    jest.mocked(Notifications.getAllScheduledNotificationsAsync).mockResolvedValue([
      {
        identifier: 'cyclesync-reminder',
        content: { data: { kind: 'daily-check-in' } },
      },
      {
        identifier: 'unrelated-notification',
        content: { data: { kind: 'other-feature' } },
      },
    ] as never);
    jest.mocked(Notifications.getPermissionsAsync).mockResolvedValue({
      granted: true,
    } as never);
    jest.mocked(Notifications.requestPermissionsAsync).mockResolvedValue({
      granted: true,
    } as never);
  });

  it('cancels only CycleSync reminders when disabled', async () => {
    await expect(syncDailyReminder(DEFAULT_PRIVACY_SETTINGS)).resolves.toEqual({
      supported: true,
      scheduled: false,
    });
    expect(Notifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith(
      'cyclesync-reminder',
    );
    expect(Notifications.cancelScheduledNotificationAsync).not.toHaveBeenCalledWith(
      'unrelated-notification',
    );
    expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  it('requests permission and schedules neutral daily content', async () => {
    await expect(
      syncDailyReminder({
        ...DEFAULT_PRIVACY_SETTINGS,
        dailyReminderEnabled: true,
        dailyReminderHour: 19,
        dailyReminderMinute: 15,
      }),
    ).resolves.toEqual({ supported: true, scheduled: true });
    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        content: expect.objectContaining({
          title: 'CycleSync',
          body: 'A reminder is ready when you are.',
          data: { kind: 'daily-check-in' },
        }),
        trigger: {
          type: 'daily',
          hour: 19,
          minute: 15,
        },
      }),
    );
  });

  it('schedules opted-in period and fertile-window reminders without sensitive default copy', async () => {
    await expect(
      syncDailyReminder(
        {
          ...DEFAULT_PRIVACY_SETTINGS,
          periodReminderEnabled: true,
          fertileWindowReminderEnabled: true,
        },
        {
          nextPeriodDate: '2027-01-10',
          fertileWindowStartDate: '2027-01-05',
        },
      ),
    ).resolves.toEqual({ supported: true, scheduled: true });

    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledTimes(2);
    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        content: expect.objectContaining({
          data: { kind: 'period-reminder' },
          body: 'A reminder is ready when you are.',
        }),
        trigger: expect.objectContaining({ type: 'date' }),
      }),
    );
    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        content: expect.objectContaining({
          data: { kind: 'fertile-window-reminder' },
          body: 'A reminder is ready when you are.',
        }),
        trigger: expect.objectContaining({ type: 'date' }),
      }),
    );
  });

  it('does not schedule when notification permission is denied', async () => {
    jest.mocked(Notifications.getPermissionsAsync).mockResolvedValue({
      granted: false,
    } as never);
    jest.mocked(Notifications.requestPermissionsAsync).mockResolvedValue({
      granted: false,
    } as never);

    await expect(
      syncDailyReminder({ ...DEFAULT_PRIVACY_SETTINGS, dailyReminderEnabled: true }),
    ).resolves.toEqual({
      supported: true,
      scheduled: false,
      reason: 'permission-denied',
    });
    expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  it('documents local reminder support as unavailable on web', async () => {
    platform.OS = 'web';
    await expect(
      syncDailyReminder({ ...DEFAULT_PRIVACY_SETTINGS, dailyReminderEnabled: true }),
    ).resolves.toEqual({ supported: false, scheduled: false, reason: 'web' });
    expect(Notifications.getPermissionsAsync).not.toHaveBeenCalled();
  });

  it('creates the Android channel before scheduling on Android', async () => {
    platform.OS = 'android';
    await syncDailyReminder({ ...DEFAULT_PRIVACY_SETTINGS, dailyReminderEnabled: true });
    expect(Notifications.setNotificationChannelAsync).toHaveBeenCalledWith(
      'cycle-reminders',
      expect.objectContaining({ name: 'CycleSync reminders' }),
    );
  });
});
