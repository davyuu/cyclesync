import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Link, useLocalSearchParams, useRouter } from 'expo-router';
import { Page } from '@/components/Page';
import { useAuth } from '@/features/auth/AuthProvider';
import {
  acceptShareInvite,
  declineShareInvite,
  previewShareInvite,
} from '@/features/partnerSharing/shareService';
import type { SharePermissionLevel } from '@/features/partnerSharing/types';
import { colors, radius, spacing } from '@/theme/tokens';

type Preview = {
  ownerDisplayName: string;
  permissionLevel: SharePermissionLevel;
  expiresAt: string;
};

function permissionDescription(level: SharePermissionLevel) {
  if (level === 'BASIC') return 'Cycle phase, cycle day and a general status.';
  if (level === 'CALENDAR') return 'Basic information plus period dates and cycle estimates.';
  return 'Calendar information plus selected mood, symptoms and energy entries.';
}

export default function InviteScreen() {
  const { token } = useLocalSearchParams<{ token?: string }>();
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [preview, setPreview] = useState<Preview | null>(null);
  const [previewToken, setPreviewToken] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!user || !token) return;
    let active = true;
    previewShareInvite(token)
      .then((result) => {
        if (active) {
          setPreview(result);
          setPreviewToken(token);
        }
      })
      .catch((previewError) => {
        if (active) {
          setError(
            previewError instanceof Error
              ? previewError.message
              : 'This invitation is unavailable.',
          );
          setPreviewToken(token);
        }
      });
    return () => {
      active = false;
    };
  }, [token, user]);

  const accept = async () => {
    if (!token) return;
    setSaving(true);
    setError(null);
    try {
      await acceptShareInvite(token);
      router.replace('/(tabs)/partner');
    } catch (acceptError) {
      setError(
        acceptError instanceof Error ? acceptError.message : 'Unable to accept this invitation.',
      );
    } finally {
      setSaving(false);
    }
  };

  const decline = async () => {
    if (!token) return;
    setSaving(true);
    setError(null);
    try {
      await declineShareInvite(token);
      setMessage('Invitation declined.');
      setPreview(null);
    } catch (declineError) {
      setError(
        declineError instanceof Error ? declineError.message : 'Unable to decline this invitation.',
      );
    } finally {
      setSaving(false);
    }
  };

  if (authLoading || (user && token && previewToken !== token)) {
    return (
      <Page>
        <View style={styles.center}>
          <ActivityIndicator color={colors.plum} />
          <Text style={styles.muted}>Checking invitation…</Text>
        </View>
      </Page>
    );
  }

  if (!token) {
    return (
      <Page>
        <View style={styles.content}>
          <Text style={styles.title}>Invitation link missing</Text>
          <Text style={styles.copy}>
            Ask the sender to share their CycleSync invitation link again.
          </Text>
        </View>
      </Page>
    );
  }

  if (!user) {
    return (
      <Page>
        <View style={styles.content}>
          <Text style={styles.title}>You have a CycleSync invitation</Text>
          <Text style={styles.copy}>
            Sign in with the email address the invitation was sent to. Your email must be verified.
          </Text>
          <Link
            href={{ pathname: '/(auth)/sign-in', params: { inviteToken: token } }}
            style={styles.link}
          >
            Sign in to continue
          </Link>
        </View>
      </Page>
    );
  }

  return (
    <Page>
      <View style={styles.content}>
        <Text style={styles.eyebrow}>CYCLESYNC INVITATION</Text>
        <Text style={styles.title}>A profile was shared with you</Text>
        {preview ? (
          <View style={styles.card}>
            <Text style={styles.rowTitle}>{preview.ownerDisplayName}</Text>
            <Text style={styles.copy}>{permissionDescription(preview.permissionLevel)}</Text>
            <Text style={styles.muted}>
              Invitation expires {new Date(preview.expiresAt).toLocaleDateString()}.
            </Text>
          </View>
        ) : (
          <Text style={styles.copy}>This invitation could not be verified.</Text>
        )}
        <Text style={styles.notice}>
          You will have read-only access. Private notes, sexual activity, sleep and exercise details
          are not shared.
        </Text>
        {preview ? (
          <View style={styles.actions}>
            <Pressable
              accessibilityRole="button"
              disabled={saving}
              onPress={() => void accept()}
              style={styles.primaryButton}
            >
              <Text style={styles.primaryText}>
                {saving ? 'Please wait…' : 'Accept invitation'}
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              disabled={saving}
              onPress={() => void decline()}
              style={styles.secondaryButton}
            >
              <Text style={styles.secondaryText}>Decline</Text>
            </Pressable>
          </View>
        ) : null}
        {message ? (
          <Text accessibilityRole="status" style={styles.success}>
            {message}
          </Text>
        ) : null}
        {error ? (
          <Text accessibilityRole="alert" style={styles.error}>
            {error}
          </Text>
        ) : null}
        <Link href="/(tabs)/partner" style={styles.link}>
          Partner sharing
        </Link>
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
  eyebrow: { color: colors.plum, fontSize: 11, fontWeight: '800', letterSpacing: 1.8 },
  title: { color: colors.ink, fontSize: 27, fontWeight: '700' },
  copy: { color: colors.secondaryInk, fontSize: 14, lineHeight: 21 },
  muted: { color: colors.muted, fontSize: 12 },
  link: { color: colors.plum, fontSize: 13, fontWeight: '700' },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.card,
    padding: spacing.md,
    gap: spacing.xs,
  },
  rowTitle: { color: colors.ink, fontSize: 16, fontWeight: '700' },
  notice: {
    backgroundColor: colors.lavender,
    borderRadius: radius.control,
    padding: spacing.md,
    color: colors.secondaryInk,
    fontSize: 12,
    lineHeight: 18,
  },
  actions: { gap: spacing.sm },
  primaryButton: {
    minHeight: 48,
    borderRadius: radius.control,
    backgroundColor: colors.plum,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  secondaryButton: {
    minHeight: 44,
    borderRadius: radius.control,
    backgroundColor: colors.blush,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryText: { color: colors.plum, fontSize: 13, fontWeight: '700' },
  success: { color: '#3D7A5A', fontSize: 13 },
  error: { color: '#A33D50', fontSize: 13 },
});
