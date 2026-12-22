import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Link, useLocalSearchParams, useRouter } from 'expo-router';
import { Page } from '@/components/Page';
import { useAuth } from '@/features/auth/AuthProvider';
import {
  getSharedProjection,
  getShares,
  type ShareRecord,
} from '@/features/partnerSharing/shareService';
import { colors, radius, spacing } from '@/theme/tokens';

type ProjectionDay = Record<string, unknown> & { id: string; date: string };

function dateLabel(value: unknown) {
  if (typeof value !== 'string') return 'Not available';
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(date.getTime())
    ? 'Not available'
    : new Intl.DateTimeFormat('en', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        timeZone: 'UTC',
      }).format(date);
}

function eventLabels(day: ProjectionDay) {
  const labels: string[] = [];
  if (day.actualPeriod) labels.push('Recorded period');
  if (day.predictedPeriod) labels.push('Predicted period');
  if (day.fertileWindow) labels.push('Estimated fertile window');
  if (day.ovulation) labels.push('Estimated ovulation');
  return labels;
}

export default function SharedProfileScreen() {
  const { shareId } = useLocalSearchParams<{ shareId: string }>();
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [share, setShare] = useState<ShareRecord | null>(null);
  const [summary, setSummary] = useState<Record<string, unknown> | null>(null);
  const [days, setDays] = useState<ProjectionDay[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user || !shareId) return;
    let active = true;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const shares = await getShares(user.uid);
        const currentShare = shares.find((item) => item.id === shareId && item.status === 'active');
        if (!currentShare) throw new Error('This shared profile is no longer available.');
        const projection = await getSharedProjection(shareId, currentShare.permissionLevel);
        if (!active) return;
        setShare(currentShare);
        setSummary(projection.summary);
        setDays((projection.days as ProjectionDay[]).sort((a, b) => b.date.localeCompare(a.date)));
      } catch (loadError) {
        if (!active) return;
        setError(
          loadError instanceof Error ? loadError.message : 'Unable to load this shared profile.',
        );
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [shareId, user]);

  if (authLoading) {
    return (
      <Page>
        <View style={styles.center}>
          <ActivityIndicator color={colors.plum} />
        </View>
      </Page>
    );
  }

  if (!user) {
    return (
      <Page>
        <View style={styles.content}>
          <Text style={styles.title}>Sign in to view this profile</Text>
          <Link href="/(auth)/sign-in" style={styles.link}>
            Continue to sign in
          </Link>
        </View>
      </Page>
    );
  }

  if (loading) {
    return (
      <Page>
        <View style={styles.center}>
          <ActivityIndicator color={colors.plum} />
          <Text style={styles.muted}>Loading shared profile…</Text>
        </View>
      </Page>
    );
  }

  const ownerName = String(
    summary?.ownerDisplayName ?? share?.ownerDisplayName ?? 'Shared profile',
  );
  const phase = String(summary?.phase ?? 'unknown');
  const cycleDay = typeof summary?.cycleDay === 'number' ? summary.cycleDay : null;
  const permission = share?.permissionLevel ?? 'BASIC';

  return (
    <Page>
      <ScrollView contentContainerStyle={styles.content}>
        <Pressable accessibilityRole="button" onPress={() => router.replace('/(tabs)/partner')}>
          <Text style={styles.link}>← Back to partner sharing</Text>
        </Pressable>
        <Text style={styles.eyebrow}>READ-ONLY SHARED PROFILE</Text>
        <Text style={styles.title}>{ownerName}</Text>
        <Text style={styles.muted}>Your access: {permission}</Text>
        {error ? (
          <Text accessibilityRole="alert" style={styles.error}>
            {error}
          </Text>
        ) : null}
        {summary ? (
          <>
            <View style={styles.summaryCard}>
              <Text style={styles.summaryLabel}>Current cycle status</Text>
              <Text style={styles.phase}>
                {phase === 'unknown' ? 'Uncertain' : phase[0].toUpperCase() + phase.slice(1)}
              </Text>
              <Text style={styles.summaryCopy}>
                {cycleDay === null ? 'Cycle day unavailable' : `Cycle day ${cycleDay}`}
              </Text>
              <Text style={styles.summaryCopy}>
                {String(summary.generalStatus ?? 'Status unavailable')}
              </Text>
            </View>
            {permission !== 'BASIC' ? (
              <View style={styles.card}>
                <Text style={styles.sectionTitle}>Cycle estimates</Text>
                <Text style={styles.row}>
                  Next expected period: {dateLabel(summary.nextPeriodDate)}
                </Text>
                <Text style={styles.row}>
                  Estimated ovulation: {dateLabel(summary.estimatedOvulationDate)}
                </Text>
                <Text style={styles.row}>
                  Fertile window:{' '}
                  {dateLabel((summary.fertileWindow as { start?: string } | undefined)?.start)}
                  {' – '}
                  {dateLabel((summary.fertileWindow as { end?: string } | undefined)?.end)}
                </Text>
                <Text style={styles.muted}>
                  These are estimates, not medical advice or contraception.
                </Text>
              </View>
            ) : null}
            {permission !== 'BASIC' ? (
              <View style={styles.card}>
                <Text style={styles.sectionTitle}>Calendar history</Text>
                {days.length === 0 ? (
                  <Text style={styles.muted}>No shared calendar events yet.</Text>
                ) : null}
                {days.slice(0, 90).map((day) => {
                  const labels = eventLabels(day);
                  return (
                    <View key={day.id} style={styles.dayRow}>
                      <View style={styles.dayHeader}>
                        <Text style={styles.dayDate}>{dateLabel(day.date)}</Text>
                        <Text style={styles.dayTags}>{labels.join(' · ')}</Text>
                      </View>
                      {permission === 'DETAILED' ? (
                        <Text style={styles.muted}>
                          {[
                            day.mood,
                            Array.isArray(day.symptoms) ? day.symptoms.join(', ') : null,
                            typeof day.energy === 'number' ? `Energy ${day.energy}/5` : null,
                          ]
                            .filter(Boolean)
                            .join(' · ') || 'No detailed entry shared'}
                        </Text>
                      ) : null}
                    </View>
                  );
                })}
                {days.length > 90 ? (
                  <Text style={styles.muted}>Showing the 90 most recent shared calendar days.</Text>
                ) : null}
              </View>
            ) : null}
          </>
        ) : (
          <Text style={styles.copy}>
            The shared profile has not finished updating yet. Refresh in a moment.
          </Text>
        )}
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
  eyebrow: { color: colors.plum, fontSize: 11, fontWeight: '800', letterSpacing: 1.6 },
  title: { color: colors.ink, fontSize: 26, fontWeight: '700' },
  link: { color: colors.plum, fontSize: 13, fontWeight: '700' },
  muted: { color: colors.muted, fontSize: 12, lineHeight: 18 },
  copy: { color: colors.secondaryInk, fontSize: 14, lineHeight: 21 },
  summaryCard: {
    backgroundColor: colors.lavender,
    borderRadius: radius.card,
    padding: spacing.lg,
    gap: spacing.xs,
  },
  summaryLabel: { color: colors.secondaryInk, fontSize: 12, fontWeight: '700' },
  phase: { color: colors.ink, fontSize: 24, fontWeight: '700' },
  summaryCopy: { color: colors.secondaryInk, fontSize: 13 },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.card,
    padding: spacing.md,
    gap: spacing.sm,
  },
  sectionTitle: { color: colors.ink, fontSize: 16, fontWeight: '700' },
  row: { color: colors.secondaryInk, fontSize: 13, lineHeight: 20 },
  dayRow: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.sm,
    gap: spacing.xs,
  },
  dayHeader: { gap: 2 },
  dayDate: { color: colors.ink, fontSize: 13, fontWeight: '700' },
  dayTags: { color: colors.plum, fontSize: 12, lineHeight: 18 },
  error: { color: '#A33D50', fontSize: 13 },
});
