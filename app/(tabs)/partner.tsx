import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  Platform,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as Linking from 'expo-linking';
import { useFocusEffect, useRouter } from 'expo-router';
import { Page } from '@/components/Page';
import { useAuth } from '@/features/auth/AuthProvider';
import {
  acceptShareInvite,
  createShareInvite,
  getShares,
  listShareInvites,
  leaveShare,
  revokeShare,
  revokeShareInvite,
  updateSharePermission,
  type ShareInvite,
  type ShareRecord,
} from '@/features/partnerSharing/shareService';
import type { SharePermissionLevel } from '@/features/partnerSharing/types';
import { colors, radius, spacing } from '@/theme/tokens';

const PERMISSIONS: { value: SharePermissionLevel; label: string; description: string }[] = [
  { value: 'BASIC', label: 'Basic', description: 'Cycle phase, day and a general status.' },
  {
    value: 'CALENDAR',
    label: 'Calendar',
    description: 'Basic plus period dates and cycle estimates.',
  },
  {
    value: 'DETAILED',
    label: 'Detailed',
    description: 'Calendar plus selected mood, symptoms and energy entries.',
  },
];

type CreatedInvitation = {
  token: string;
  link: string;
  expiresAt: string;
};

function permissionLabel(value: SharePermissionLevel) {
  return PERMISSIONS.find((item) => item.value === value)?.label ?? value;
}

function dateLabel(value: string | null) {
  if (!value) return 'Expiry unavailable';
  return new Date(value).toLocaleDateString();
}

export default function PartnerScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const [shares, setShares] = useState<ShareRecord[]>([]);
  const [outgoing, setOutgoing] = useState<ShareInvite[]>([]);
  const [incoming, setIncoming] = useState<ShareInvite[]>([]);
  const [recipientEmail, setRecipientEmail] = useState('');
  const [permissionLevel, setPermissionLevel] = useState<SharePermissionLevel>('BASIC');
  const [inviteToken, setInviteToken] = useState('');
  const [createdInvitation, setCreatedInvitation] = useState<CreatedInvitation | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [shareToRevoke, setShareToRevoke] = useState<ShareRecord | null>(null);

  const refresh = useCallback(async () => {
    if (!user) return;
    try {
      const [nextShares, nextInvites] = await Promise.all([
        getShares(user.uid),
        listShareInvites(),
      ]);
      setShares(nextShares);
      setOutgoing(nextInvites.outgoing);
      setIncoming(nextInvites.incoming);
      setError(null);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Unable to load partner sharing.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  const activeShares = useMemo(() => shares.filter((share) => share.status === 'active'), [shares]);
  const ownedShares = activeShares.filter((share) => share.ownerId === user?.uid);
  const joinedShares = activeShares.filter((share) => share.partnerId === user?.uid);

  const createInvitation = async () => {
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const result = await createShareInvite({
        recipientEmail,
        permissionLevel,
      });
      const link =
        Platform.OS === 'web'
          ? `${window.location.origin}/invite?token=${encodeURIComponent(result.token)}`
          : Linking.createURL('/invite', { queryParams: { token: result.token } });
      setCreatedInvitation({ token: result.token, link, expiresAt: result.expiresAt });
      setRecipientEmail('');
      setMessage('Invitation created. Share the private link with your partner.');
      await refresh();
    } catch (createError) {
      setError(
        createError instanceof Error ? createError.message : 'Unable to create this invitation.',
      );
    } finally {
      setSaving(false);
    }
  };

  const shareInvitation = async () => {
    if (!createdInvitation) return;
    await Share.share({
      message: `I'd like to share my CycleSync calendar with you. Open this private invitation link: ${createdInvitation.link}`,
      url: createdInvitation.link,
    });
  };

  const acceptInvitation = async () => {
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      await acceptShareInvite(inviteToken.trim());
      setInviteToken('');
      setMessage('Invitation accepted. Your shared profile is ready.');
      await refresh();
    } catch (acceptError) {
      setError(
        acceptError instanceof Error ? acceptError.message : 'Unable to accept this invitation.',
      );
    } finally {
      setSaving(false);
    }
  };

  const confirmRevokeInvite = (invite: ShareInvite) => {
    Alert.alert('Revoke invitation?', 'The private invitation link will stop working.', [
      { text: 'Keep invitation', style: 'cancel' },
      {
        text: 'Revoke',
        style: 'destructive',
        onPress: () => void performAction(() => revokeShareInvite(invite.inviteId)),
      },
    ]);
  };

  const confirmRevokeShare = (share: ShareRecord) => {
    setShareToRevoke(share);
  };

  const confirmLeaveShare = (share: ShareRecord) => {
    Alert.alert(
      'Remove shared profile?',
      'You will lose access to this profile. The owner keeps their data.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Leave',
          style: 'destructive',
          onPress: () => void performAction(() => leaveShare(share.id)),
        },
      ],
    );
  };

  const performAction = async (action: () => Promise<unknown>) => {
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      await action();
      setMessage('Your sharing settings were updated.');
      await refresh();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : 'Unable to update sharing.');
    } finally {
      setSaving(false);
    }
  };

  const changePermission = (share: ShareRecord, next: SharePermissionLevel) => {
    if (share.permissionLevel === next) return;
    void performAction(() => updateSharePermission(share.id, next));
  };

  if (loading) {
    return (
      <Page>
        <View style={styles.center}>
          <ActivityIndicator color={colors.plum} />
          <Text style={styles.muted}>Loading partner sharing…</Text>
        </View>
      </Page>
    );
  }

  return (
    <Page>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.eyebrow}>SHARE ON YOUR TERMS</Text>
        <Text accessibilityRole="header" style={styles.title}>
          Partner sharing
        </Text>
        <Text style={styles.copy}>
          Invite someone to a read-only view. Choose what they can see and change or revoke access
          at any time.
        </Text>

        <View style={styles.notice}>
          <Text style={styles.noticeTitle}>Always private</Text>
          <Text style={styles.noticeCopy}>
            Private notes and sexual activity are never shared. Sleep, exercise and other unlisted
            fields stay private too.
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Invite a partner</Text>
          <Text style={styles.label}>Their Google account email</Text>
          <TextInput
            accessibilityLabel="Partner email address"
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            onChangeText={setRecipientEmail}
            placeholder="name@example.com"
            placeholderTextColor={colors.muted}
            style={styles.input}
            value={recipientEmail}
          />
          <Text style={styles.label}>Choose what to share</Text>
          <View style={styles.permissionList}>
            {PERMISSIONS.map((item) => (
              <Pressable
                key={item.value}
                accessibilityRole="radio"
                accessibilityState={{ checked: permissionLevel === item.value }}
                onPress={() => setPermissionLevel(item.value)}
                style={[
                  styles.permissionOption,
                  permissionLevel === item.value && styles.permissionSelected,
                ]}
              >
                <View style={styles.permissionHeading}>
                  <View
                    style={[styles.radio, permissionLevel === item.value && styles.radioSelected]}
                  />
                  <Text style={styles.permissionTitle}>{item.label}</Text>
                </View>
                <Text style={styles.permissionCopy}>{item.description}</Text>
              </Pressable>
            ))}
          </View>
          <Pressable
            accessibilityRole="button"
            disabled={saving || !recipientEmail.trim()}
            onPress={() => void createInvitation()}
            style={[styles.primaryButton, (saving || !recipientEmail.trim()) && styles.disabled]}
          >
            <Text style={styles.primaryButtonText}>
              {saving ? 'Please wait…' : 'Create invitation'}
            </Text>
          </Pressable>
          {createdInvitation ? (
            <View style={styles.inviteCreated}>
              <Text style={styles.inviteTitle}>Private invitation link</Text>
              <Text selectable style={styles.token}>
                {createdInvitation.link}
              </Text>
              <Text style={styles.muted}>
                Expires {dateLabel(createdInvitation.expiresAt)}. Anyone with this link can attempt
                to accept it, but only the invited email can complete acceptance.
              </Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => void shareInvitation()}
                style={styles.secondaryButton}
              >
                <Text style={styles.secondaryButtonText}>Share invitation link</Text>
              </Pressable>
            </View>
          ) : null}
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Accept an invitation</Text>
          <Text style={styles.copySmall}>
            Open the private link you received, or paste its token here. You must sign in with the
            email it was sent to.
          </Text>
          <TextInput
            accessibilityLabel="Invitation token"
            autoCapitalize="none"
            autoCorrect={false}
            onChangeText={setInviteToken}
            placeholder="Paste invitation token"
            placeholderTextColor={colors.muted}
            style={styles.input}
            value={inviteToken}
          />
          <Pressable
            accessibilityRole="button"
            disabled={saving || inviteToken.trim().length < 32}
            onPress={() => void acceptInvitation()}
            style={[
              styles.primaryButton,
              (saving || inviteToken.trim().length < 32) && styles.disabled,
            ]}
          >
            <Text style={styles.primaryButtonText}>Accept invitation</Text>
          </Pressable>
          {incoming.map((invite) => (
            <View key={invite.inviteId} style={styles.inviteRow}>
              <Text style={styles.rowTitle}>
                Invitation from {invite.ownerDisplayName ?? 'a CycleSync user'}
              </Text>
              <Text style={styles.muted}>
                {permissionLabel(invite.permissionLevel)} access · expires{' '}
                {dateLabel(invite.expiresAt)}
              </Text>
            </View>
          ))}
        </View>

        <View style={styles.card}>
          <Text accessibilityRole="header" style={styles.sectionTitle}>
            People you share with
          </Text>
          {ownedShares.length === 0 ? (
            <Text style={styles.copySmall}>No active partner access yet.</Text>
          ) : (
            ownedShares.map((share) => (
              <View key={share.id} style={styles.shareRow}>
                <Text style={styles.rowTitle}>
                  {share.partnerEmail || share.partnerDisplayName}
                </Text>
                <Text style={styles.muted}>
                  Currently sharing: {permissionLabel(share.permissionLevel)}
                </Text>
                <Text style={styles.label}>Change access</Text>
                <View style={styles.permissionChips}>
                  {PERMISSIONS.map((item) => (
                    <Pressable
                      key={item.value}
                      accessibilityRole="button"
                      accessibilityState={{ selected: share.permissionLevel === item.value }}
                      disabled={saving}
                      onPress={() => changePermission(share, item.value)}
                      style={[
                        styles.chip,
                        share.permissionLevel === item.value && styles.chipSelected,
                      ]}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          share.permissionLevel === item.value && styles.chipTextSelected,
                        ]}
                      >
                        {item.label}
                      </Text>
                    </Pressable>
                  ))}
                </View>
                {shareToRevoke?.id === share.id ? (
                  <View style={styles.inviteRow}>
                    <Text style={styles.muted}>Revoke this partner's access?</Text>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Confirm revoke partner access"
                      disabled={saving}
                      onPress={() =>
                        void performAction(async () => {
                          await revokeShare(share.id);
                          setShareToRevoke(null);
                        })
                      }
                      style={styles.actionTextButton}
                    >
                      <Text style={styles.dangerText}>Confirm revoke access</Text>
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Cancel revoke partner access"
                      disabled={saving}
                      onPress={() => setShareToRevoke(null)}
                      style={styles.actionTextButton}
                    >
                      <Text style={styles.muted}>Cancel</Text>
                    </Pressable>
                  </View>
                ) : (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Revoke partner access"
                    disabled={saving}
                    onPress={() => confirmRevokeShare(share)}
                    style={styles.actionTextButton}
                  >
                    <Text style={styles.dangerText}>Revoke access</Text>
                  </Pressable>
                )}
              </View>
            ))
          )}
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Profiles shared with you</Text>
          {joinedShares.length === 0 ? (
            <Text style={styles.copySmall}>No shared profiles yet.</Text>
          ) : (
            joinedShares.map((share) => (
              <View key={share.id} style={styles.shareRow}>
                <Text style={styles.rowTitle}>{share.ownerDisplayName || 'CycleSync user'}</Text>
                <Text style={styles.muted}>Access: {permissionLabel(share.permissionLevel)}</Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={() =>
                    router.push({ pathname: '/shared/[shareId]', params: { shareId: share.id } })
                  }
                  style={styles.secondaryButton}
                >
                  <Text style={styles.secondaryButtonText}>View shared profile</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Leave this shared profile"
                  disabled={saving}
                  onPress={() => confirmLeaveShare(share)}
                  style={styles.actionTextButton}
                >
                  <Text style={styles.dangerText}>Leave shared profile</Text>
                </Pressable>
              </View>
            ))
          )}
        </View>

        {outgoing.length > 0 ? (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Pending invitations</Text>
            {outgoing.map((invite) => (
              <View key={invite.inviteId} style={styles.inviteRow}>
                <Text style={styles.rowTitle}>{invite.recipientEmail}</Text>
                <Text style={styles.muted}>
                  {permissionLabel(invite.permissionLevel)} access · expires{' '}
                  {dateLabel(invite.expiresAt)}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Revoke invitation for ${invite.recipientEmail}`}
                  disabled={saving}
                  onPress={() => confirmRevokeInvite(invite)}
                  style={styles.actionTextButton}
                >
                  <Text style={styles.dangerText}>Revoke invitation</Text>
                </Pressable>
              </View>
            ))}
          </View>
        ) : null}

        <Pressable
          accessibilityRole="button"
          disabled={saving}
          onPress={() => void refresh()}
          style={styles.refreshButton}
        >
          <Text style={styles.refreshText}>Refresh sharing status</Text>
        </Pressable>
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
      </ScrollView>
    </Page>
  );
}

const styles = StyleSheet.create({
  content: {
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
    padding: spacing.lg,
    gap: spacing.md,
  },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  eyebrow: { color: colors.plum, fontSize: 11, fontWeight: '800', letterSpacing: 1.8 },
  title: { color: colors.ink, fontSize: 28, fontWeight: '700' },
  copy: { color: colors.secondaryInk, fontSize: 14, lineHeight: 21 },
  copySmall: { color: colors.secondaryInk, fontSize: 13, lineHeight: 19 },
  muted: { color: colors.muted, fontSize: 12, lineHeight: 18 },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.card,
    padding: spacing.md,
    gap: spacing.sm,
  },
  sectionTitle: { color: colors.ink, fontSize: 17, fontWeight: '700' },
  label: { color: colors.secondaryInk, fontSize: 12, fontWeight: '700' },
  input: {
    minHeight: 46,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.control,
    paddingHorizontal: spacing.md,
    color: colors.ink,
    backgroundColor: colors.canvas,
  },
  notice: {
    backgroundColor: colors.lavender,
    borderRadius: radius.control,
    padding: spacing.md,
    gap: spacing.xs,
  },
  noticeTitle: { color: colors.ink, fontSize: 13, fontWeight: '700' },
  noticeCopy: { color: colors.secondaryInk, fontSize: 12, lineHeight: 18 },
  permissionList: { gap: spacing.xs },
  permissionOption: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.control,
    padding: spacing.md,
    gap: spacing.xs,
  },
  permissionSelected: { borderColor: colors.plum, backgroundColor: colors.blush },
  permissionHeading: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  radio: { width: 15, height: 15, borderRadius: 8, borderWidth: 1, borderColor: colors.muted },
  radioSelected: { borderWidth: 5, borderColor: colors.plum },
  permissionTitle: { color: colors.ink, fontSize: 14, fontWeight: '700' },
  permissionCopy: { color: colors.secondaryInk, fontSize: 12, lineHeight: 18, paddingLeft: 23 },
  primaryButton: {
    minHeight: 46,
    borderRadius: radius.control,
    backgroundColor: colors.plum,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    marginTop: spacing.xs,
  },
  primaryButtonText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  disabled: { opacity: 0.45 },
  secondaryButton: {
    minHeight: 44,
    borderRadius: radius.control,
    backgroundColor: colors.blush,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.sm,
    marginTop: spacing.xs,
  },
  secondaryButtonText: { color: colors.plum, fontSize: 13, fontWeight: '700' },
  inviteCreated: {
    backgroundColor: colors.canvas,
    borderRadius: radius.control,
    padding: spacing.md,
    gap: spacing.xs,
  },
  inviteTitle: { color: colors.ink, fontSize: 13, fontWeight: '700' },
  token: { color: colors.plum, fontSize: 12, lineHeight: 18 },
  inviteRow: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.sm,
    gap: spacing.xs,
  },
  shareRow: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.sm,
    gap: spacing.xs,
  },
  rowTitle: { color: colors.ink, fontSize: 14, fontWeight: '700' },
  permissionChips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  chip: {
    minHeight: 44,
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  chipSelected: { borderColor: colors.plum, backgroundColor: colors.blush },
  chipText: { color: colors.secondaryInk, fontSize: 11, fontWeight: '600' },
  chipTextSelected: { color: colors.plum },
  actionTextButton: {
    minWidth: 44,
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: spacing.xs,
  },
  dangerText: { color: '#8F3047', fontSize: 12, fontWeight: '700' },
  refreshButton: {
    minHeight: 44,
    alignSelf: 'center',
    justifyContent: 'center',
    padding: spacing.sm,
  },
  refreshText: { color: colors.plum, fontSize: 13, fontWeight: '700' },
  success: { color: '#3D7A5A', fontSize: 13 },
  error: { color: '#A33D50', fontSize: 13, lineHeight: 19 },
});
