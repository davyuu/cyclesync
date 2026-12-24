import { getFirebaseFirestore } from '@/firebase/firestore';
import { getDoc, setDoc } from 'firebase/firestore';
import { getPrivacySettings, savePrivacySettings } from './privacyService';
import { DEFAULT_PRIVACY_SETTINGS } from './types';

jest.mock('@/firebase/firestore', () => ({
  getFirebaseFirestore: jest.fn(),
}));

jest.mock('firebase/firestore', () => ({
  doc: jest.fn(() => 'privacy-ref'),
  getDoc: jest.fn(),
  serverTimestamp: jest.fn(() => 'server-time'),
  setDoc: jest.fn(),
}));

describe('privacy settings service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (getFirebaseFirestore as jest.Mock).mockReturnValue('firestore-db');
  });

  it('returns safe defaults when no privacy document exists', async () => {
    (getDoc as jest.Mock).mockResolvedValue({ exists: () => false });
    await expect(getPrivacySettings('owner')).resolves.toEqual(DEFAULT_PRIVACY_SETTINGS);
  });

  it('saves only validated owner settings and preserves creation time', async () => {
    (getDoc as jest.Mock).mockResolvedValue({
      exists: () => true,
      data: () => ({ createdAt: 'original-created-at' }),
    });
    await savePrivacySettings('owner', {
      ...DEFAULT_PRIVACY_SETTINGS,
      dailyReminderEnabled: true,
      dailyReminderHour: 19,
    });
    expect(setDoc).toHaveBeenCalledWith('privacy-ref', {
      ownerId: 'owner',
      dailyReminderEnabled: true,
      dailyReminderHour: 19,
      dailyReminderMinute: 0,
      cycleReminderHour: 9,
      cycleReminderMinute: 0,
      periodReminderEnabled: false,
      fertileWindowReminderEnabled: false,
      neutralNotificationContent: true,
      createdAt: 'original-created-at',
      updatedAt: 'server-time',
    });
  });

  it('rejects blank account IDs before reading or writing', async () => {
    await expect(getPrivacySettings('  ')).rejects.toThrow('signed-in account');
    await expect(savePrivacySettings('  ', DEFAULT_PRIVACY_SETTINGS)).rejects.toThrow(
      'signed-in account',
    );
    expect(getDoc).not.toHaveBeenCalled();
    expect(setDoc).not.toHaveBeenCalled();
  });

  it('fails closed when Firebase is unavailable in mock mode', async () => {
    (getFirebaseFirestore as jest.Mock).mockImplementation(() => {
      throw new Error('Firestore is unavailable while development mock mode is enabled.');
    });
    await expect(getPrivacySettings('owner')).rejects.toThrow('development mock mode');
  });

  it('normalizes stored reminder fields and falls back for invalid time values', async () => {
    (getDoc as jest.Mock).mockResolvedValue({
      exists: () => true,
      data: () => ({
        dailyReminderEnabled: true,
        dailyReminderHour: 7,
        dailyReminderMinute: '30',
        periodReminderEnabled: false,
        fertileWindowReminderEnabled: true,
        neutralNotificationContent: false,
      }),
    });

    await expect(getPrivacySettings('owner')).resolves.toEqual({
      dailyReminderEnabled: true,
      dailyReminderHour: 7,
      dailyReminderMinute: DEFAULT_PRIVACY_SETTINGS.dailyReminderMinute,
      cycleReminderHour: DEFAULT_PRIVACY_SETTINGS.cycleReminderHour,
      cycleReminderMinute: DEFAULT_PRIVACY_SETTINGS.cycleReminderMinute,
      periodReminderEnabled: false,
      fertileWindowReminderEnabled: true,
      neutralNotificationContent: false,
    });
  });

  it('sets creation time when saving a new privacy document', async () => {
    (getDoc as jest.Mock).mockResolvedValue({ exists: () => false, data: () => ({}) });
    await savePrivacySettings('owner', DEFAULT_PRIVACY_SETTINGS);
    expect(setDoc).toHaveBeenCalledWith(
      'privacy-ref',
      expect.objectContaining({
        ownerId: 'owner',
        createdAt: 'server-time',
        updatedAt: 'server-time',
      }),
    );
  });

  it('rejects invalid settings before writing', async () => {
    await expect(
      savePrivacySettings('owner', { ...DEFAULT_PRIVACY_SETTINGS, dailyReminderHour: 25 }),
    ).rejects.toThrow('hour');
    expect(setDoc).not.toHaveBeenCalled();
  });
});
