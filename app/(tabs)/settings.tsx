import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useAuth } from '@/features/auth/AuthProvider';
import { Page } from '@/components/Page';
import { colors, spacing } from '@/theme/tokens';
import { CycleProfileForm } from '@/features/onboarding/CycleProfileForm';
import { useProfile } from '@/features/onboarding/ProfileProvider';
import { saveProfile } from '@/features/onboarding/profileService';

export default function SettingsScreen() {
  const { user, signOut } = useAuth();
  const { profile, refreshProfile } = useProfile();
  const [saved, setSaved] = useState(false);

  if (!user || !profile?.cycleProfile) {
    return null;
  }

  return (
    <Page>
      <View style={styles.content}>
        <Text style={styles.eyebrow}>YOUR PREFERENCES</Text>
        <Text style={styles.title}>Settings</Text>
        <Text style={styles.label}>Signed in as</Text>
        <Text style={styles.email}>{user.email ?? 'Google account'}</Text>

        <Text style={styles.sectionTitle}>Cycle preferences</Text>
        <Text style={styles.copy}>
          These settings help estimate your cycle. They are not a medical prediction.
        </Text>
        <CycleProfileForm
          initialValues={{
            displayName: profile.accountProfile?.displayName ?? user.displayName ?? '',
            cycleLengthPreference: profile.cycleProfile.cycleLengthPreference,
            periodLengthPreference: profile.cycleProfile.periodLengthPreference,
            lastPeriodStartDate: profile.cycleProfile.lastPeriodStartDate,
          }}
          onSubmit={async (input) => {
            await saveProfile(user, input);
            await refreshProfile();
            setSaved(true);
          }}
          submitLabel="Save preferences"
        />
        {saved ? <Text style={styles.saved}>Your preferences were saved.</Text> : null}
        <Text onPress={() => void signOut()} style={styles.signOut}>
          Sign out
        </Text>
      </View>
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
  label: { color: colors.muted, fontSize: 13, marginTop: spacing.lg },
  email: { color: colors.ink, fontSize: 16 },
  sectionTitle: { color: colors.ink, fontSize: 18, fontWeight: '700', marginTop: spacing.lg },
  copy: { color: colors.secondaryInk, fontSize: 13, lineHeight: 20 },
  saved: { color: colors.plum, fontSize: 13, fontWeight: '700' },
  signOut: {
    color: colors.secondaryInk,
    fontSize: 14,
    fontWeight: '700',
    paddingVertical: spacing.md,
  },
});
