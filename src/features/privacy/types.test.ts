import { DEFAULT_PRIVACY_SETTINGS, validatePrivacySettings } from './types';

describe('privacy settings validation', () => {
  it('accepts the default neutral reminder settings', () => {
    expect(validatePrivacySettings(DEFAULT_PRIVACY_SETTINGS)).toBeNull();
  });

  it('rejects out-of-range reminder times', () => {
    expect(validatePrivacySettings({ ...DEFAULT_PRIVACY_SETTINGS, dailyReminderHour: 24 })).toMatch(
      /hour/,
    );
    expect(
      validatePrivacySettings({ ...DEFAULT_PRIVACY_SETTINGS, dailyReminderMinute: 60 }),
    ).toMatch(/minute/);
  });

  it('requires boolean privacy and reminder preferences', () => {
    expect(
      validatePrivacySettings({
        ...DEFAULT_PRIVACY_SETTINGS,
        dailyReminderEnabled: 'yes' as unknown as boolean,
      }),
    ).toMatch(/invalid/);
  });
});
