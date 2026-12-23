import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Redirect, useLocalSearchParams } from 'expo-router';
import { Page } from '@/components/Page';
import { colors, radius, spacing } from '@/theme/tokens';
import { useAuth } from '@/features/auth/AuthProvider';

export default function SignInScreen() {
  const { user, loading, error, googleReady, signInWithGoogle } = useAuth();
  const { inviteToken } = useLocalSearchParams<{ inviteToken?: string }>();
  const [submitting, setSubmitting] = useState(false);

  if (loading) {
    return (
      <Page>
        <View style={styles.center}>
          <ActivityIndicator color={colors.plum} />
          <Text style={styles.muted}>Checking your session…</Text>
        </View>
      </Page>
    );
  }

  if (user) {
    return inviteToken ? (
      <Redirect href={{ pathname: '/invite', params: { token: inviteToken } }} />
    ) : (
      <Redirect href="/" />
    );
  }

  const handleSignIn = async () => {
    setSubmitting(true);
    try {
      await signInWithGoogle();
    } catch {
      // The provider exposes a safe, user-readable error message.
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Page>
      <View style={styles.content}>
        <Text style={styles.eyebrow}>CYCLESYNC</Text>
        <Text accessibilityRole="header" style={styles.title}>
          A little more in tune with you.
        </Text>
        <Text style={styles.copy}>
          Sign in to keep your cycle information private and available across your devices.
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: submitting || !googleReady }}
          disabled={submitting || !googleReady}
          onPress={handleSignIn}
          style={({ pressed }) => [
            styles.button,
            (pressed || !googleReady) && styles.buttonPressed,
          ]}
        >
          {submitting ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.buttonText}>Continue with Google</Text>
          )}
        </Pressable>
        {!googleReady ? (
          <Text style={styles.notice}>
            Google sign-in is not configured for this platform yet. Add the platform OAuth client ID
            to your local environment.
          </Text>
        ) : null}
        {error ? (
          <Text accessibilityRole="alert" style={styles.error}>
            {error}
          </Text>
        ) : null}
        <Text style={styles.privacy}>
          Your information belongs to you. Partner sharing is always optional and controlled by you.
        </Text>
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    gap: spacing.md,
  },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  eyebrow: { color: colors.plum, fontSize: 12, fontWeight: '800', letterSpacing: 2 },
  title: { color: colors.ink, fontSize: 32, lineHeight: 39, fontWeight: '700' },
  copy: { color: colors.secondaryInk, fontSize: 16, lineHeight: 24 },
  button: {
    minHeight: 52,
    borderRadius: radius.control,
    backgroundColor: colors.plum,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    marginTop: spacing.sm,
  },
  buttonPressed: { opacity: 0.6 },
  buttonText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  notice: {
    color: colors.secondaryInk,
    fontSize: 14,
    lineHeight: 21,
    backgroundColor: colors.lavender,
    borderRadius: radius.control,
    padding: spacing.md,
  },
  error: { color: '#A33D50', fontSize: 13, lineHeight: 19 },
  privacy: { color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: spacing.md },
  muted: { color: colors.muted, fontSize: 13 },
});
