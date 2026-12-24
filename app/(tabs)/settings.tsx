import { useEffect, useState } from 'react';
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { useAuth } from '@/features/auth/AuthProvider';
import { Page } from '@/components/Page';
import { colors, radius, spacing } from '@/theme/tokens';
import { CycleProfileForm } from '@/features/onboarding/CycleProfileForm';
import { useProfile } from '@/features/onboarding/ProfileProvider';
import { saveProfile } from '@/features/onboarding/profileService';
import { calculateCycleInsights } from '@/features/cycles/cycleEngine';
import { getPeriods } from '@/features/tracking/trackingService';
import { deleteMyAccount, exportMyData } from '@/features/privacy/exportService';
import { syncCycleReminders } from '@/features/privacy/notificationService';
import { getPrivacySettings, savePrivacySettings } from '@/features/privacy/privacyService';
import { DEFAULT_PRIVACY_SETTINGS, type PrivacySettings } from '@/features/privacy/types';

export default function SettingsScreen() {
  const { user, signOut } = useAuth();
  const { profile, refreshProfile } = useProfile();
  const [saved, setSaved] = useState(false);
  const [privacySettings, setPrivacySettings] = useState<PrivacySettings>({
    ...DEFAULT_PRIVACY_SETTINGS,
  });
  const [privacyLoading, setPrivacyLoading] = useState(true);
  const [privacySaving, setPrivacySaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [privacyError, setPrivacyError] = useState<string | null>(null);
  const [privacyMessage, setPrivacyMessage] = useState<string | null>(null);
  const cycleProfile = profile?.cycleProfile;

  useEffect(() => {
    if (!user || !cycleProfile) return;
    let active = true;
    const loadPrivacy = async () => {
      try {
        const [settings, periods] = await Promise.all([
          getPrivacySettings(user.uid),
          getPeriods(user.uid),
        ]);
        const now = new Date();
        const asOfDate = [
          String(now.getFullYear()).padStart(4, '0'),
          String(now.getMonth() + 1).padStart(2, '0'),
          String(now.getDate()).padStart(2, '0'),
        ].join('-');
        const insights = calculateCycleInsights({
          periods: periods.map(({ id, startDate, endDate }) => ({ id, startDate, endDate })),
          cycleLengthPreference: cycleProfile.cycleLengthPreference,
          periodLengthPreference: cycleProfile.periodLengthPreference,
          lastPeriodStartDate: cycleProfile.lastPeriodStartDate,
          asOfDate,
        });
        if (!active) return;
        setPrivacySettings(settings);
        await syncCycleReminders(settings, insights, false);
      } catch (error) {
        if (active) {
          setPrivacyError(
            error instanceof Error ? error.message : 'Unable to load privacy settings.',
          );
        }
      } finally {
        if (active) setPrivacyLoading(false);
      }
    };
    void loadPrivacy();
    return () => {
      active = false;
    };
  }, [user, cycleProfile]);

  if (!user || !cycleProfile) {
    return null;
  }

  const updatePrivacy = <K extends keyof PrivacySettings>(key: K, value: PrivacySettings[K]) => {
    setPrivacySettings((current) => ({ ...current, [key]: value }));
    setPrivacyMessage(null);
  };

  const savePrivacy = async () => {
    setPrivacySaving(true);
    setPrivacyError(null);
    setPrivacyMessage(null);
    try {
      await savePrivacySettings(user.uid, privacySettings);
      const periods = await getPeriods(user.uid);
      const now = new Date();
      const asOfDate = [
        String(now.getFullYear()).padStart(4, '0'),
        String(now.getMonth() + 1).padStart(2, '0'),
        String(now.getDate()).padStart(2, '0'),
      ].join('-');
      const insights = calculateCycleInsights({
        periods: periods.map(({ id, startDate, endDate }) => ({ id, startDate, endDate })),
        cycleLengthPreference: cycleProfile.cycleLengthPreference,
        periodLengthPreference: cycleProfile.periodLengthPreference,
        lastPeriodStartDate: cycleProfile.lastPeriodStartDate,
        asOfDate,
      });
      const reminder = await syncCycleReminders(privacySettings, insights);
      if (
        reminder.supported &&
        !reminder.scheduled &&
        'reason' in reminder &&
        reminder.reason === 'permission-denied'
      ) {
        setPrivacyMessage(
          'Preferences saved. Enable CycleSync notifications in device settings to schedule reminders.',
        );
      } else if (
        reminder.supported &&
        !reminder.scheduled &&
        'reason' in reminder &&
        reminder.reason === 'no-upcoming-date'
      ) {
        setPrivacyMessage(
          'Settings saved. Cycle reminders will be scheduled when a reliable upcoming date is available.',
        );
      } else {
        setPrivacyMessage(
          reminder.supported
            ? 'Privacy and reminder settings saved.'
            : 'Settings saved. Local reminders are available in the iOS and Android apps.',
        );
      }
    } catch (error) {
      setPrivacyError(error instanceof Error ? error.message : 'Unable to save privacy settings.');
    } finally {
      setPrivacySaving(false);
    }
  };

  const handleExport = async () => {
    setExporting(true);
    setPrivacyError(null);
    setPrivacyMessage(null);
    try {
      const data = await exportMyData();
      const json = JSON.stringify(data, null, 2);
      const filename = `cyclesync-export-${new Date().toISOString().slice(0, 10)}.json`;
      if (Platform.OS === 'web') {
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        link.click();
        URL.revokeObjectURL(url);
      } else {
        const directory = FileSystem.cacheDirectory ?? FileSystem.documentDirectory;
        if (!directory) throw new Error('A local export folder is unavailable on this device.');
        const uri = `${directory}${filename}`;
        await FileSystem.writeAsStringAsync(uri, json, {
          encoding: FileSystem.EncodingType.UTF8,
        });
        if (!(await Sharing.isAvailableAsync())) {
          throw new Error('The system share sheet is unavailable on this device.');
        }
        await Sharing.shareAsync(uri, {
          mimeType: 'application/json',
          dialogTitle: 'Export CycleSync data',
        });
      }
      setPrivacyMessage('Your personal data export is ready.');
    } catch (error) {
      setPrivacyError(error instanceof Error ? error.message : 'Unable to export your data.');
    } finally {
      setExporting(false);
    }
  };

  const performDelete = async () => {
    setDeleting(true);
    setPrivacyError(null);
    try {
      await deleteMyAccount();
      await signOut();
    } catch (error) {
      setPrivacyError(error instanceof Error ? error.message : 'Unable to delete your account.');
    } finally {
      setDeleting(false);
    }
  };

  const confirmDelete = () => {
    const message =
      'This permanently deletes your CycleSync profile, periods, daily logs, private notes, sharing relationships and invitations. It cannot be undone. Sign in again first if your session is not recent.';
    if (Platform.OS === 'web') {
      if (window.confirm(`Delete your CycleSync account?\\n\\n${message}`)) {
        void performDelete();
      }
      return;
    }
    Alert.alert('Delete your CycleSync account?', message, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete account',
        style: 'destructive',
        onPress: () => void performDelete(),
      },
    ]);
  };

  return (
    <Page>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.eyebrow}>YOUR PREFERENCES</Text>
        <Text accessibilityRole="header" style={styles.title}>
          Settings
        </Text>
        <Text style={styles.label}>Signed in as</Text>
        <Text style={styles.email}>{user.email ?? 'Google account'}</Text>

        <Text style={styles.sectionTitle}>Cycle preferences</Text>
        <Text style={styles.copy}>
          These settings help estimate your cycle. They are not a medical prediction.
        </Text>
        <CycleProfileForm
          initialValues={{
            displayName: profile.accountProfile?.displayName ?? user.displayName ?? '',
            cycleLengthPreference: cycleProfile.cycleLengthPreference,
            periodLengthPreference: cycleProfile.periodLengthPreference,
            lastPeriodStartDate: cycleProfile.lastPeriodStartDate,
          }}
          onSubmit={async (input) => {
            await saveProfile(user, input);
            await refreshProfile();
            setSaved(true);
          }}
          submitLabel="Save preferences"
        />
        {saved ? <Text style={styles.saved}>Your preferences were saved.</Text> : null}

        <View style={styles.divider} />
        <Text style={styles.sectionTitle}>Reminders and privacy</Text>
        <Text style={styles.copy}>
          Reminders are optional and scheduled locally on this device. Notification text stays
          neutral by default.
        </Text>
        {privacyLoading ? (
          <Text style={styles.muted}>Loading privacy settings…</Text>
        ) : (
          <>
            <View style={styles.settingRow}>
              <View style={styles.settingText}>
                <Text style={styles.settingTitle}>Daily check-in reminder</Text>
                <Text style={styles.muted}>A recurring reminder at the time you choose.</Text>
              </View>
              <Switch
                accessibilityLabel="Enable daily check-in reminder"
                value={privacySettings.dailyReminderEnabled}
                onValueChange={(value) => updatePrivacy('dailyReminderEnabled', value)}
              />
            </View>
            <View style={styles.timeRow}>
              <View style={styles.timeField}>
                <Text style={styles.label}>Hour (0–23)</Text>
                <TextInput
                  accessibilityLabel="Reminder hour"
                  keyboardType="number-pad"
                  maxLength={2}
                  onChangeText={(value) => updatePrivacy('dailyReminderHour', Number(value || 0))}
                  style={styles.timeInput}
                  value={String(privacySettings.dailyReminderHour).padStart(2, '0')}
                />
              </View>
              <View style={styles.timeField}>
                <Text style={styles.label}>Minute (0–59)</Text>
                <TextInput
                  accessibilityLabel="Reminder minute"
                  keyboardType="number-pad"
                  maxLength={2}
                  onChangeText={(value) => updatePrivacy('dailyReminderMinute', Number(value || 0))}
                  style={styles.timeInput}
                  value={String(privacySettings.dailyReminderMinute).padStart(2, '0')}
                />
              </View>
            </View>
            <View style={styles.settingRow}>
              <View style={styles.settingText}>
                <Text style={styles.settingTitle}>Predicted period reminder</Text>
                <Text style={styles.muted}>
                  A reminder one day before your estimated period date.
                </Text>
              </View>
              <Switch
                accessibilityLabel="Enable predicted period reminder"
                value={privacySettings.periodReminderEnabled}
                onValueChange={(value) => updatePrivacy('periodReminderEnabled', value)}
              />
            </View>
            <View style={styles.settingRow}>
              <View style={styles.settingText}>
                <Text style={styles.settingTitle}>Estimated fertile-window reminder</Text>
                <Text style={styles.muted}>
                  A reminder when your estimated fertile window begins.
                </Text>
              </View>
              <Switch
                accessibilityLabel="Enable estimated fertile window reminder"
                value={privacySettings.fertileWindowReminderEnabled}
                onValueChange={(value) => updatePrivacy('fertileWindowReminderEnabled', value)}
              />
            </View>
            {privacySettings.periodReminderEnabled ||
            privacySettings.fertileWindowReminderEnabled ? (
              <>
                <Text style={styles.label}>Cycle reminder time (local device time)</Text>
                <View style={styles.timeRow}>
                  <View style={styles.timeField}>
                    <Text style={styles.label}>Hour (0–23)</Text>
                    <TextInput
                      accessibilityLabel="Cycle reminder hour"
                      keyboardType="number-pad"
                      maxLength={2}
                      onChangeText={(value) =>
                        updatePrivacy('cycleReminderHour', Number(value || 0))
                      }
                      style={styles.timeInput}
                      value={String(privacySettings.cycleReminderHour).padStart(2, '0')}
                    />
                  </View>
                  <View style={styles.timeField}>
                    <Text style={styles.label}>Minute (0–59)</Text>
                    <TextInput
                      accessibilityLabel="Cycle reminder minute"
                      keyboardType="number-pad"
                      maxLength={2}
                      onChangeText={(value) =>
                        updatePrivacy('cycleReminderMinute', Number(value || 0))
                      }
                      style={styles.timeInput}
                      value={String(privacySettings.cycleReminderMinute).padStart(2, '0')}
                    />
                  </View>
                </View>
              </>
            ) : null}
            <View style={styles.settingRow}>
              <View style={styles.settingText}>
                <Text style={styles.settingTitle}>Neutral notification content</Text>
                <Text style={styles.muted}>Avoid cycle-specific wording on your lock screen.</Text>
              </View>
              <Switch
                accessibilityLabel="Use neutral notification content"
                value={privacySettings.neutralNotificationContent}
                onValueChange={(value) => updatePrivacy('neutralNotificationContent', value)}
              />
            </View>
            <Pressable
              accessibilityRole="button"
              disabled={privacySaving}
              onPress={() => void savePrivacy()}
              style={styles.primaryButton}
            >
              <Text style={styles.primaryText}>
                {privacySaving ? 'Saving…' : 'Save privacy settings'}
              </Text>
            </Pressable>
          </>
        )}

        <View style={styles.divider} />
        <Text accessibilityRole="header" style={styles.sectionTitle}>
          Your data
        </Text>
        <Text style={styles.copy}>
          Export a copy of your CycleSync data or permanently delete your account and its data.
        </Text>
        <Pressable
          accessibilityRole="button"
          disabled={exporting}
          onPress={() => void handleExport()}
          style={styles.secondaryButton}
        >
          <Text style={styles.secondaryText}>
            {exporting ? 'Preparing export…' : 'Export my data (JSON)'}
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          disabled={deleting}
          onPress={confirmDelete}
          style={styles.dangerButton}
        >
          <Text style={styles.dangerText}>
            {deleting ? 'Deleting account…' : 'Delete my account'}
          </Text>
        </Pressable>
        {privacyMessage ? (
          <Text accessibilityRole="status" style={styles.saved}>
            {privacyMessage}
          </Text>
        ) : null}
        {privacyError ? (
          <Text accessibilityRole="alert" style={styles.error}>
            {privacyError}
          </Text>
        ) : null}

        <Pressable
          accessibilityRole="button"
          onPress={() => void signOut()}
          style={styles.signOutButton}
        >
          <Text style={styles.signOut}>Sign out</Text>
        </Pressable>
      </ScrollView>
    </Page>
  );
}

const styles = StyleSheet.create({
  content: {
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
    padding: spacing.lg,
    gap: spacing.sm,
  },
  eyebrow: { color: colors.plum, fontSize: 11, fontWeight: '800', letterSpacing: 1.5 },
  title: { color: colors.ink, fontSize: 30, fontWeight: '700' },
  label: { color: colors.muted, fontSize: 13, marginTop: spacing.sm },
  email: { color: colors.ink, fontSize: 16 },
  sectionTitle: { color: colors.ink, fontSize: 18, fontWeight: '700', marginTop: spacing.lg },
  copy: { color: colors.secondaryInk, fontSize: 13, lineHeight: 20 },
  muted: { color: colors.muted, fontSize: 12, lineHeight: 18 },
  saved: { color: colors.plum, fontSize: 13, fontWeight: '700' },
  error: { color: '#A33D50', fontSize: 13, lineHeight: 19 },
  divider: { height: 1, backgroundColor: colors.border, marginTop: spacing.lg },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  settingText: { flex: 1, gap: 2 },
  settingTitle: { color: colors.ink, fontSize: 14, fontWeight: '700' },
  timeRow: { flexDirection: 'row', gap: spacing.md },
  timeField: { flex: 1 },
  timeInput: {
    minHeight: 44,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.control,
    paddingHorizontal: spacing.md,
    color: colors.ink,
    backgroundColor: colors.surface,
  },
  primaryButton: {
    minHeight: 46,
    borderRadius: radius.control,
    backgroundColor: colors.plum,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.sm,
  },
  primaryText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  secondaryButton: {
    minHeight: 44,
    borderRadius: radius.control,
    borderWidth: 1,
    borderColor: colors.plum,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.sm,
  },
  secondaryText: { color: colors.plum, fontSize: 13, fontWeight: '700' },
  dangerButton: {
    minHeight: 44,
    borderRadius: radius.control,
    backgroundColor: '#FCECEF',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.sm,
  },
  dangerText: { color: '#A33D50', fontSize: 13, fontWeight: '700' },
  signOutButton: { paddingVertical: spacing.md, marginTop: spacing.sm },
  signOut: { color: colors.secondaryInk, fontSize: 14, fontWeight: '700' },
});
