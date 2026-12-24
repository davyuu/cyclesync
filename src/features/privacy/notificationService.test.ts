import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import {
  cancelDailyReminder,
  syncCycleReminders,
  syncDailyReminder,
} from './notificationService';
import { DEFAULT_PRIVACY_SETTINGS } from './types';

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
    jest.mocked(Notifications.getPermissionsAsync).mockResolvedValue({ granted: true } as never);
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
        trigger: expect.objectContaining({ type: 'daily', hour: 19, minute: 15 }),
      }),
    );
  });

  it('schedules cycle reminders at the selected local time with neutral copy', async () => {
    await expect(
      syncDailyReminder(
        {
          ...DEFAULT_PRIVACY_SETTINGS,
          periodReminderEnabled: true,
          fertileWindowReminderEnabled: true,
          cycleReminderHour: 7,
          cycleReminderMinute: 45,
        },
        {
          nextPeriodDate: '2027-01-10',
          fertileWindowStartDate: '2027-01-05',
        },
      ),
    ).resolves.toEqual({ supported: true, scheduled: true });

    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledTimes(2);
    const scheduledRequests = jest.mocked(Notifications.scheduleNotificationAsync).mock.calls;
    expect(scheduledRequests).toHaveLength(2);
    const periodDate = (scheduledRequests[0]?.[0].trigger as { date: Date }).date;
    const fertileWindowDate = (scheduledRequests[1]?.[0].trigger as { date: Date }).date;
    expect(periodDate.getHours()).toBe(7);
    expect(periodDate.getMinutes()).toBe(45);
    expect(fertileWindowDate.getHours()).toBe(7);
    expect(fertileWindowDate.getMinutes()).toBe(45);
    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        content: expect.objectContaining({
          data: { kind: 'period-reminder' },
          body: 'A reminder is ready when you are.',
        }),
        trigger: expect.objectContaining({ type: 'date', date: expect.any(Date) }),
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

  it('reports when an opted-in cycle reminder has no reliable upcoming date', async () => {
    await expect(
      syncDailyReminder({
        ...DEFAULT_PRIVACY_SETTINGS,
        periodReminderEnabled: true,
        fertileWindowReminderEnabled: true,
      }),
    ).resolves.toEqual({
      supported: true,
      scheduled: false,
      reason: 'no-upcoming-date',
    });
    expect(Notifications.requestPermissionsAsync).not.toHaveBeenCalled();
  });

  it('does not prompt for permission while restoring saved reminders', async () => {
    jest.mocked(Notifications.getPermissionsAsync).mockResolvedValue({ granted: false } as never);
    await expect(
      syncCycleReminders({ ...DEFAULT_PRIVACY_SETTINGS, dailyReminderEnabled: true }, null, false),
    ).resolves.toEqual({
      supported: true,
      scheduled: false,
      reason: 'permission-denied',
    });
    expect(Notifications.requestPermissionsAsync).not.toHaveBeenCalled();
  });

  it('uses explicit reminder wording only when neutral content is disabled', async () => {
    await syncDailyReminder({
      ...DEFAULT_PRIVACY_SETTINGS,
      dailyReminderEnabled: true,
      neutralNotificationContent: false,
    });
    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        content: expect.objectContaining({ body: 'Your daily check-in is ready.' }),
      }),
    );
  });

  it('cancels only CycleSync reminders and skips cancellation on web', async () => {
    await cancelDailyReminder();
    expect(Notifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith(
      'cyclesync-reminder',
    );
    expect(Notifications.cancelScheduledNotificationAsync).not.toHaveBeenCalledWith(
      'unrelated-notification',
    );

    jest.clearAllMocks();
    platform.OS = 'web';
    await cancelDailyReminder();
    expect(Notifications.getAllScheduledNotificationsAsync).not.toHaveBeenCalled();
  });

  it('does not schedule when notification permission is denied', async () => {
    jest.mocked(Notifications.getPermissionsAsync).mockResolvedValue({ granted: false } as never);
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
