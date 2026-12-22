import { Redirect, useRouter } from 'expo-router';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Page } from '@/components/Page';
import { colors, spacing } from '@/theme/tokens';
import { useAuth } from '@/features/auth/AuthProvider';
import { CycleProfileForm } from '@/features/onboarding/CycleProfileForm';
import { useProfile } from '@/features/onboarding/ProfileProvider';
import { saveProfile } from '@/features/onboarding/profileService';

export default function OnboardingScreen() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const { profile, loading: profileLoading, error, refreshProfile } = useProfile();

  if (authLoading || profileLoading) {
    return (
      <Page>
        <View style={styles.center}>
          <ActivityIndicator color={colors.plum} />
          <Text style={styles.hint}>Preparing your profile…</Text>
        </View>
      </Page>
    );
  }

  if (!user) {
    return <Redirect href="/(auth)/sign-in" />;
  }

  if (profile?.cycleProfile?.onboardingCompleted) {
    return <Redirect href="/(tabs)" />;
  }

  if (error) {
    return (
      <Page>
        <View style={styles.content}>
          <Text style={styles.title}>We couldn’t load your profile.</Text>
          <Text style={styles.hint}>{error}</Text>
          <Text onPress={() => void refreshProfile()} style={styles.retry}>
            Try again
          </Text>
        </View>
      </Page>
    );
  }

  const initialValues = {
    displayName: profile?.accountProfile?.displayName ?? user.displayName ?? '',
    cycleLengthPreference: profile?.cycleProfile?.cycleLengthPreference ?? 28,
    periodLengthPreference: profile?.cycleProfile?.periodLengthPreference ?? 5,
    lastPeriodStartDate: profile?.cycleProfile?.lastPeriodStartDate ?? null,
  };

  return (
    <Page>
      <View style={styles.content}>
        <Text style={styles.eyebrow}>LET’S GET STARTED</Text>
        <Text style={styles.title}>Your cycle, your settings.</Text>
        <Text style={styles.copy}>
          These details help us make estimates based on your preferences. You can change them
          anytime. The last period date is optional.
        </Text>
        <CycleProfileForm
          initialValues={initialValues}
          onSubmit={async (input) => {
            await saveProfile(user, input);
            await refreshProfile();
            router.replace('/(tabs)');
          }}
          submitLabel="Save and continue"
        />
        <Text style={styles.privacy}>
          Your cycle information stays private. You decide if you ever share anything.
        </Text>
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  content: {
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
    padding: spacing.lg,
    gap: spacing.md,
  },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  eyebrow: { color: colors.plum, fontSize: 11, fontWeight: '800', letterSpacing: 1.5 },
  title: { color: colors.ink, fontSize: 28, lineHeight: 35, fontWeight: '700' },
  copy: { color: colors.secondaryInk, fontSize: 14, lineHeight: 22 },
  hint: { color: colors.muted, fontSize: 13, lineHeight: 19 },
  privacy: { color: colors.muted, fontSize: 12, lineHeight: 18 },
  retry: { color: colors.plum, fontSize: 14, fontWeight: '700', paddingVertical: spacing.md },
});
