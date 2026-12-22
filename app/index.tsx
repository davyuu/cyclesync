import { Redirect } from 'expo-router';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '@/features/auth/AuthProvider';
import { useProfile } from '@/features/onboarding/ProfileProvider';
import { colors, spacing } from '@/theme/tokens';

export default function IndexRoute() {
  const { user, loading: authLoading } = useAuth();
  const { profile, loading: profileLoading, error, refreshProfile } = useProfile();

  if (authLoading || (user && profileLoading)) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.plum} />
      </View>
    );
  }

  if (!user) {
    return <Redirect href="/(auth)/sign-in" />;
  }

  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.error}>We couldn’t load your profile.</Text>
        <Text style={styles.hint}>{error}</Text>
        <Pressable onPress={() => void refreshProfile()}>
          <Text style={styles.retry}>Try again</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <Redirect
      href={profile?.cycleProfile?.onboardingCompleted ? '/(tabs)' : '/(onboarding)'}
    />
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
    gap: spacing.sm,
    backgroundColor: colors.canvas,
  },
  error: { color: colors.ink, fontSize: 18, fontWeight: '700' },
  hint: { color: colors.muted, fontSize: 13, textAlign: 'center' },
  retry: { color: colors.plum, fontWeight: '700', padding: spacing.md },
});
