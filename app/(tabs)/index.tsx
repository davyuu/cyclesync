import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'expo-router';
import { ScrollView, StyleSheet, Text, View, Pressable } from 'react-native';
import { Card } from '@/components/Card';
import { Page } from '@/components/Page';
import { useAuth } from '@/features/auth/AuthProvider';
import { useProfile } from '@/features/onboarding/ProfileProvider';
import { getLocalTodayDateOnly } from '@/features/onboarding/validation';
import { calculateCycleInsights } from '@/features/cycles/cycleEngine';
import { getPeriods, type StoredPeriod } from '@/features/tracking/trackingService';
import { colors, radius, spacing } from '@/theme/tokens';

function dateLabel(date: string) {
  return new Intl.DateTimeFormat('en', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${date}T00:00:00.000Z`));
}

export default function DashboardScreen() {
  const { user } = useAuth();
  const { profile } = useProfile();
  const [periods, setPeriods] = useState<StoredPeriod[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const today = getLocalTodayDateOnly();

  const reload = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      setPeriods(await getPeriods(user.uid));
    } catch (loadError) {
      setError(
        loadError instanceof Error ? loadError.message : 'Unable to load your cycle history.',
      );
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    getPeriods(user.uid)
      .then((items) => {
        if (!active) return;
        setPeriods(items);
        setError(null);
      })
      .catch((loadError: unknown) => {
        if (!active) return;
        setError(
          loadError instanceof Error ? loadError.message : 'Unable to load your cycle history.',
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user]);

  const cycleProfile = profile?.cycleProfile;
  const insights = useMemo(
    () =>
      cycleProfile
        ? calculateCycleInsights({
            periods: periods.map(({ id, startDate, endDate }) => ({ id, startDate, endDate })),
            cycleLengthPreference: cycleProfile.cycleLengthPreference,
            periodLengthPreference: cycleProfile.periodLengthPreference,
            lastPeriodStartDate: cycleProfile.lastPeriodStartDate,
            asOfDate: today,
          })
        : null,
    [cycleProfile, periods, today],
  );

  return (
    <Page>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View>
            <Text style={styles.eyebrow}>CYCLESYNC</Text>
            <Text accessibilityRole="header" style={styles.heading}>
              Your cycle, at a glance
            </Text>
          </View>
          <View
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={styles.avatar}
          >
            <Text style={styles.avatarText}>♡</Text>
          </View>
        </View>

        <Card style={styles.hero}>
          <Text style={styles.heroLabel}>YOUR CYCLE</Text>
          {loading ? (
            <Text style={styles.heroTitle}>Loading your cycle…</Text>
          ) : error ? (
            <Text style={styles.heroCopy}>Your cycle information could not be loaded.</Text>
          ) : insights?.anchorStartDate ? (
            <>
              <Text style={styles.heroTitle}>
                {insights.cycleDay ? `Cycle day ${insights.cycleDay}` : 'Cycle estimate'}
              </Text>
              <Text style={styles.heroCopy}>
                {insights.phase === 'unknown'
                  ? 'Your current phase is uncertain.'
                  : `Estimated ${insights.phase} phase.`}
              </Text>
              <View style={styles.pill}>
                <Text style={styles.pillText}>Confidence: {insights.confidence}</Text>
              </View>
            </>
          ) : (
            <>
              <Text style={styles.heroTitle}>Your space, your pace.</Text>
              <Text style={styles.heroCopy}>
                Add a period date to begin building your cycle history and estimates.
              </Text>
              <View style={styles.pill}>
                <Text style={styles.pillText}>Getting started</Text>
              </View>
            </>
          )}
        </Card>

        {error ? (
          <View style={styles.errorNotice}>
            <Text accessibilityRole="alert" style={styles.errorText}>
              {error}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Retry loading cycle history"
              onPress={() => void reload()}
              style={styles.retryButton}
            >
              <Text style={styles.retryText}>Try again</Text>
            </Pressable>
          </View>
        ) : null}

        {insights?.anchorStartDate ? (
          <Card>
            <Text accessibilityRole="header" style={styles.sectionTitle}>
              Coming up
            </Text>
            <View style={styles.summaryRow}>
              <View style={styles.summaryItem}>
                <Text style={styles.summaryLabel}>Next period estimate</Text>
                <Text style={styles.summaryValue}>
                  {insights.nextPeriodDate ? dateLabel(insights.nextPeriodDate) : 'Not available'}
                </Text>
              </View>
              <View style={styles.summaryItem}>
                <Text style={styles.summaryLabel}>Ovulation estimate</Text>
                <Text style={styles.summaryValue}>
                  {insights.estimatedOvulationDate
                    ? dateLabel(insights.estimatedOvulationDate)
                    : 'Not available'}
                </Text>
              </View>
            </View>
            <Text style={styles.cardCopy}>{insights.confidenceReasons.join(' ')}</Text>
            <Text style={styles.disclaimer}>
              Cycle estimates are informational only and are not medical advice or contraception.
            </Text>
          </Card>
        ) : null}

        <Text accessibilityRole="header" style={styles.sectionTitle}>
          Quick actions
        </Text>
        <Link href="/(tabs)/calendar" asChild>
          <Pressable accessibilityRole="button" style={styles.actionCard}>
            <Text style={styles.cardTitle}>Manage period history</Text>
            <Text style={styles.cardCopy}>
              Add, edit or review recorded period dates and estimates.
            </Text>
          </Pressable>
        </Link>
        <Link href="/(tabs)/tracking" asChild>
          <Pressable accessibilityRole="button" style={styles.actionCard}>
            <Text style={styles.cardTitle}>Daily check-in</Text>
            <Text style={styles.cardCopy}>
              Record flow, mood, symptoms, energy, sleep and private notes.
            </Text>
          </Pressable>
        </Link>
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
    gap: spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  eyebrow: { color: colors.plum, fontSize: 11, fontWeight: '800', letterSpacing: 2 },
  heading: {
    color: colors.ink,
    fontSize: 25,
    fontWeight: '700',
    marginTop: spacing.xs,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.blush,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: colors.plum, fontSize: 23 },
  hero: { backgroundColor: colors.lavender, borderColor: colors.lavender },
  heroLabel: { color: colors.plum, fontSize: 11, fontWeight: '800', letterSpacing: 1.5 },
  heroTitle: {
    color: colors.ink,
    fontSize: 27,
    fontWeight: '700',
    marginTop: spacing.sm,
  },
  heroCopy: {
    color: colors.secondaryInk,
    fontSize: 15,
    lineHeight: 23,
    marginTop: spacing.sm,
  },
  pill: {
    alignSelf: 'flex-start',
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    marginTop: spacing.md,
  },
  pillText: { color: colors.plum, fontWeight: '700', fontSize: 12 },
  sectionTitle: {
    color: colors.ink,
    fontSize: 18,
    fontWeight: '700',
    marginTop: spacing.sm,
  },
  summaryRow: { flexDirection: 'row', gap: spacing.md },
  summaryItem: { flex: 1, gap: spacing.xs },
  summaryLabel: { color: colors.muted, fontSize: 12, fontWeight: '700' },
  summaryValue: { color: colors.ink, fontSize: 15, fontWeight: '700' },
  cardTitle: { color: colors.ink, fontSize: 16, fontWeight: '700' },
  cardCopy: {
    color: colors.secondaryInk,
    fontSize: 14,
    lineHeight: 21,
    marginTop: spacing.xs,
  },
  actionCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.card,
    padding: spacing.lg,
  },
  errorNotice: {
    backgroundColor: colors.blush,
    borderRadius: radius.control,
    padding: spacing.md,
    gap: spacing.sm,
  },
  errorText: { color: '#8F3047', fontSize: 13, lineHeight: 19 },
  retryButton: {
    minHeight: 44,
    alignSelf: 'flex-start',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radius.control,
    backgroundColor: colors.surface,
  },
  retryText: { color: colors.plum, fontSize: 13, fontWeight: '700' },
  disclaimer: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 18,
    marginTop: spacing.xs,
  },
});
