import { getFirebaseClient } from '@/firebase/client';
import { getDoc, setDoc } from 'firebase/firestore';
import { getPrivacySettings, savePrivacySettings } from './privacyService';
import { DEFAULT_PRIVACY_SETTINGS } from './types';

jest.mock('@/firebase/client', () => ({
  getFirebaseClient: jest.fn(),
}));

jest.mock('firebase/firestore', () => ({
  doc: jest.fn(() => 'privacy-ref'),
  getDoc: jest.fn(),
  getFirestore: jest.fn(() => 'firestore-db'),
  serverTimestamp: jest.fn(() => 'server-time'),
  setDoc: jest.fn(),
}));

describe('privacy settings service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (getFirebaseClient as jest.Mock).mockReturnValue({ name: 'app' });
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
      periodReminderEnabled: false,
      fertileWindowReminderEnabled: false,
      neutralNotificationContent: true,
      createdAt: 'original-created-at',
      updatedAt: 'server-time',
    });
  });

  it('rejects invalid settings before writing', async () => {
    await expect(
      savePrivacySettings('owner', { ...DEFAULT_PRIVACY_SETTINGS, dailyReminderHour: 25 }),
    ).rejects.toThrow('hour');
    expect(setDoc).not.toHaveBeenCalled();
  });
});
