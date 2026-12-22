import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '@/features/auth/AuthProvider';
import { Page } from '@/components/Page';
import { colors, radius, spacing } from '@/theme/tokens';

export default function SettingsScreen() {
  const { user, signOut, error } = useAuth();

  return (
    <Page>
      <View style={styles.content}>
        <Text style={styles.eyebrow}>YOUR PREFERENCES</Text>
        <Text style={styles.title}>Settings</Text>
        <Text style={styles.label}>Signed in as</Text>
        <Text style={styles.email}>{user?.email ?? 'Google account'}</Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            void signOut().catch(() => undefined);
          }}
          style={({ pressed }) => [styles.button, pressed && styles.pressed]}
        >
          <Text style={styles.buttonText}>Sign out</Text>
        </Pressable>
        {error ? (
          <Text accessibilityRole="alert" style={styles.error}>
            {error}
          </Text>
        ) : null}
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
  button: {
    minHeight: 48,
    alignSelf: 'flex-start',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.plum,
    borderRadius: radius.control,
    marginTop: spacing.md,
  },
  pressed: { opacity: 0.85 },
  buttonText: { color: '#FFFFFF', fontWeight: '700' },
  error: { color: '#A33D50', fontSize: 13 },
});
