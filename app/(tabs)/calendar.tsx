import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Card } from '@/components/Card';
import { Page } from '@/components/Page';
import { calculateCycleInsights, type PeriodRecord } from '@/features/cycles/cycleEngine';
import { getLocalTodayDateOnly } from '@/features/onboarding/validation';
import { useAuth } from '@/features/auth/AuthProvider';
import { useProfile } from '@/features/onboarding/ProfileProvider';
import {
  formatMonthLabel,
  getCalendarDayMarkers,
  getMonthGridDates,
  isDateInMonth,
  shiftMonth,
} from '@/features/tracking/calendarUtils';
import {
  deletePeriod,
  getDailyLogs,
  getPeriods,
  savePeriod,
  type StoredPeriod,
} from '@/features/tracking/trackingService';
import { validatePeriodInput } from '@/features/tracking/validation';
import { colors, radius, spacing } from '@/theme/tokens';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function dateLabel(date: string) {
  return new Intl.DateTimeFormat('en', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${date}T00:00:00.000Z`));
}

export default function CalendarScreen() {
  const { user } = useAuth();
  const { profile } = useProfile();
  const today = getLocalTodayDateOnly();
  const [monthDate, setMonthDate] = useState(`${today.slice(0, 7)}-01`);
  const [periods, setPeriods] = useState<StoredPeriod[]>([]);
  const [loggedDates, setLoggedDates] = useState<string[]>([]);
  const [selectedDate, setSelectedDate] = useState(today);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>();
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const gridDates = useMemo(() => getMonthGridDates(monthDate), [monthDate]);

  const reload = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setLoadError(null);
    try {
      const [nextPeriods, nextLogs] = await Promise.all([
        getPeriods(user.uid),
        getDailyLogs(user.uid, gridDates[0], gridDates[gridDates.length - 1]),
      ]);
      setPeriods(nextPeriods);
      setLoggedDates(nextLogs.map((log) => log.date));
      setLoadError(null);
    } catch (loadError) {
      setLoadError(
        loadError instanceof Error ? loadError.message : 'Unable to load your calendar.',
      );
    } finally {
      setLoading(false);
    }
  }, [gridDates, user]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    Promise.all([
      getPeriods(user.uid),
      getDailyLogs(user.uid, gridDates[0], gridDates[gridDates.length - 1]),
    ])
      .then(([nextPeriods, nextLogs]) => {
        if (!active) return;
        setPeriods(nextPeriods);
        setLoggedDates(nextLogs.map((log) => log.date));
        setLoadError(null);
      })
      .catch((loadError: unknown) => {
        if (!active) return;
        setLoadError(
          loadError instanceof Error ? loadError.message : 'Unable to load your calendar.',
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [gridDates, user]);

  const cycleProfile = profile?.cycleProfile;
  const periodRecords = useMemo<PeriodRecord[]>(
    () =>
      periods.map(({ id, startDate: start, endDate: end }) => ({
        id,
        startDate: start,
        endDate: end,
      })),
    [periods],
  );
  const insights = useMemo(
    () =>
      cycleProfile
        ? calculateCycleInsights({
            periods: periodRecords,
            cycleLengthPreference: cycleProfile.cycleLengthPreference,
            periodLengthPreference: cycleProfile.periodLengthPreference,
            lastPeriodStartDate: cycleProfile.lastPeriodStartDate,
            asOfDate: today,
          })
        : null,
    [cycleProfile, periodRecords, today],
  );
  const selectedMarkers = insights
    ? getCalendarDayMarkers(selectedDate, periodRecords, insights, loggedDates, today)
    : null;

  const openNewPeriod = () => {
    setEditingId(undefined);
    setStartDate(today);
    setEndDate('');
    setError(null);
    setFormOpen(true);
  };

  const openEditPeriod = (period: StoredPeriod) => {
    setEditingId(period.id);
    setStartDate(period.startDate);
    setEndDate(period.endDate ?? '');
    setError(null);
    setFormOpen(true);
  };

  const submitPeriod = async () => {
    if (!user) return;
    const input = { startDate, endDate: endDate.trim() || null };
    const errors = validatePeriodInput(input, periodRecords, editingId);
    if (Object.keys(errors).length > 0) {
      setError(Object.values(errors)[0] ?? 'Check the period dates.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await savePeriod(user.uid, input, editingId);
      setFormOpen(false);
      setEditingId(undefined);
      await reload();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Unable to save this period.');
    } finally {
      setSaving(false);
    }
  };

  const removePeriod = async (periodId: string) => {
    if (!user) return;
    setSaving(true);
    setError(null);
    try {
      await deletePeriod(user.uid, periodId);
      await reload();
    } catch (deleteError) {
      setError(
        deleteError instanceof Error ? deleteError.message : 'Unable to delete this period.',
      );
    } finally {
      setSaving(false);
    }
  };

  const predictedPeriodEnd =
    insights?.nextPeriodDate && insights.typicalPeriodLength
      ? dateLabel(
          new Date(
            new Date(`${insights.nextPeriodDate}T00:00:00.000Z`).getTime() +
              (insights.typicalPeriodLength - 1) * 86_400_000,
          )
            .toISOString()
            .slice(0, 10),
        )
      : null;

  return (
    <Page>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.eyebrow}>YOUR HISTORY</Text>
        <Text accessibilityRole="header" style={styles.title}>
          Calendar
        </Text>
        <Text style={styles.description}>
          Recorded dates and estimates are shown separately. Select a day to see its markers.
        </Text>

        <Card>
          <View style={styles.monthHeader}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Previous month"
              onPress={() => {
                setLoading(true);
                setMonthDate((current) => shiftMonth(current, -1));
              }}
              style={styles.monthArrow}
            >
              <Text style={styles.monthArrowText}>‹</Text>
            </Pressable>
            <Text style={styles.monthTitle}>{formatMonthLabel(monthDate)}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Next month"
              onPress={() => {
                setLoading(true);
                setMonthDate((current) => shiftMonth(current, 1));
              }}
              style={styles.monthArrow}
            >
              <Text style={styles.monthArrowText}>›</Text>
            </Pressable>
          </View>

          <View style={styles.weekRow}>
            {WEEKDAYS.map((day) => (
              <Text key={day} style={styles.weekday}>
                {day}
              </Text>
            ))}
          </View>

          <View style={styles.grid}>
            {gridDates.map((date) => {
              const markers = insights
                ? getCalendarDayMarkers(date, periodRecords, insights, loggedDates, today)
                : null;
              const selected = selectedDate === date;
              const labels = [
                markers?.actualPeriod ? 'actual period' : '',
                markers?.predictedPeriod ? 'predicted period' : '',
                markers?.fertileWindow ? 'estimated fertile window' : '',
                markers?.ovulation ? 'estimated ovulation' : '',
                markers?.hasLog ? 'daily log' : '',
              ].filter(Boolean);
              return (
                <Pressable
                  key={date}
                  accessibilityRole="button"
                  accessibilityState={{ selected: date === selectedDate }}
                  accessibilityLabel={`${dateLabel(date)}${labels.length ? `, ${labels.join(', ')}` : ''}`}
                  onPress={() => setSelectedDate(date)}
                  style={[
                    styles.day,
                    !isDateInMonth(date, monthDate) && styles.outsideDay,
                    markers?.fertileWindow && styles.fertileDay,
                    markers?.actualPeriod && styles.actualDay,
                    markers?.predictedPeriod && styles.predictedDay,
                    markers?.ovulation && styles.ovulationDay,
                    selected && styles.selectedDay,
                  ]}
                >
                  <Text
                    style={[
                      styles.dayNumber,
                      !isDateInMonth(date, monthDate) && styles.outsideNumber,
                    ]}
                  >
                    {Number(date.slice(-2))}
                  </Text>
                  <Text style={styles.markerText}>
                    {markers?.actualPeriod ? '●' : markers?.predictedPeriod ? '◌' : ''}
                    {markers?.fertileWindow ? '◇' : ''}
                    {markers?.ovulation ? '✦' : ''}
                    {markers?.hasLog ? '•' : ''}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.legend}>
            <Text style={styles.legendItem}>● Recorded period</Text>
            <Text style={styles.legendItem}>◌ Predicted period</Text>
            <Text style={styles.legendItem}>◇ Fertile estimate</Text>
            <Text style={styles.legendItem}>✦ Estimated ovulation</Text>
            <Text style={styles.legendItem}>• Daily log</Text>
          </View>

          <View style={styles.selectedSummary}>
            <Text accessibilityRole="header" style={styles.selectedTitle}>
              {dateLabel(selectedDate)}
            </Text>
            <Text style={styles.copy}>
              {selectedMarkers
                ? [
                    selectedMarkers.actualPeriod ? 'Recorded period' : '',
                    selectedMarkers.predictedPeriod ? 'Predicted period' : '',
                    selectedMarkers.fertileWindow ? 'Estimated fertile window' : '',
                    selectedMarkers.ovulation ? 'Estimated ovulation' : '',
                    selectedMarkers.hasLog ? 'Daily log saved' : '',
                  ]
                    .filter(Boolean)
                    .join(' · ') || 'No period or log markers for this date.'
                : 'Cycle details are not available.'}
            </Text>
          </View>
        </Card>

        {insights ? (
          <Card>
            <Text style={styles.sectionTitle}>Cycle estimates</Text>
            <View style={styles.estimateRow}>
              <View style={styles.estimate}>
                <Text style={styles.estimateLabel}>Next period</Text>
                <Text style={styles.estimateValue}>
                  {insights.nextPeriodDate ? dateLabel(insights.nextPeriodDate) : 'Not enough data'}
                </Text>
                {predictedPeriodEnd ? (
                  <Text style={styles.smallCopy}>Estimated through {predictedPeriodEnd}</Text>
                ) : null}
              </View>
              <View style={styles.estimate}>
                <Text style={styles.estimateLabel}>Cycle day</Text>
                <Text style={styles.estimateValue}>{insights.cycleDay ?? '—'}</Text>
                <Text style={styles.smallCopy}>
                  {insights.phase === 'unknown' ? 'Phase uncertain' : `${insights.phase} phase`}
                </Text>
              </View>
            </View>
            <Text style={styles.copy}>
              Estimated ovulation:{' '}
              {insights.estimatedOvulationDate
                ? dateLabel(insights.estimatedOvulationDate)
                : 'Not available'}
            </Text>
            <Text style={styles.copy}>
              Estimate confidence: {insights.confidence}. {insights.confidenceReasons.join(' ')}
            </Text>
            <Text style={styles.disclaimer}>
              Cycle and fertile-window estimates are informational only, not medical advice or
              contraception.
            </Text>
          </Card>
        ) : null}

        {insights ? (
          <Card>
            <Text accessibilityRole="header" style={styles.sectionTitle}>
              Recorded cycle history
            </Text>
            <View style={styles.estimateRow}>
              <View style={styles.estimate}>
                <Text style={styles.estimateLabel}>Typical cycle</Text>
                <Text style={styles.estimateValue}>
                  {insights.observedCycles.length > 0
                    ? `${insights.typicalCycleLength} days`
                    : 'Not enough history'}
                </Text>
                <Text style={styles.smallCopy}>
                  {insights.observedCycles.length > 0
                    ? `Based on ${insights.observedCycles.length} recent recorded ${insights.observedCycles.length === 1 ? 'interval' : 'intervals'}`
                    : 'Record two period start dates to see cycle length.'}
                </Text>
              </View>
              <View style={styles.estimate}>
                <Text style={styles.estimateLabel}>Typical period</Text>
                <Text style={styles.estimateValue}>
                  {insights.observedPeriodDurations.length > 0
                    ? `${insights.typicalPeriodLength} days`
                    : 'Not enough history'}
                </Text>
                <Text style={styles.smallCopy}>
                  {insights.observedPeriodDurations.length > 0
                    ? `Based on ${insights.observedPeriodDurations.length} completed ${insights.observedPeriodDurations.length === 1 ? 'period' : 'periods'}`
                    : 'Add an end date to a recorded period to see its duration.'}
                </Text>
              </View>
            </View>

            <View style={styles.historySection}>
              <Text style={styles.estimateLabel}>Recent recorded cycles</Text>
              {insights.observedCycles.length === 0 ? (
                <Text style={styles.copy}>
                  No complete cycle intervals yet. A cycle interval is measured between two recorded
                  period start dates.
                </Text>
              ) : (
                [...insights.observedCycles]
                  .reverse()
                  .slice(0, 4)
                  .map((cycle) => (
                    <View
                      key={`${cycle.startDate}-${cycle.nextStartDate}`}
                      style={styles.historyRow}
                    >
                      <View style={styles.historyText}>
                        <Text style={styles.periodDate}>{dateLabel(cycle.startDate)}</Text>
                        <Text style={styles.smallCopy}>
                          Next recorded start: {dateLabel(cycle.nextStartDate)}
                        </Text>
                      </View>
                      <Text style={styles.historyValue}>{cycle.lengthDays} days</Text>
                    </View>
                  ))
              )}
              {insights.observedCycles.length > 1 ? (
                <Text style={styles.smallCopy}>
                  Recent recorded cycle lengths range from{' '}
                  {Math.min(...insights.observedCycles.map((cycle) => cycle.lengthDays))} to{' '}
                  {Math.max(...insights.observedCycles.map((cycle) => cycle.lengthDays))} days.
                </Text>
              ) : null}
            </View>

            <View style={styles.historySection}>
              <Text style={styles.estimateLabel}>Recent completed periods</Text>
              {insights.observedPeriodDurations.length === 0 ? (
                <Text style={styles.copy}>
                  No completed period durations yet. Add an end date to a recorded period to include
                  its duration.
                </Text>
              ) : (
                [...insights.observedPeriodDurations]
                  .reverse()
                  .slice(0, 3)
                  .map((period) => (
                    <View key={period.id} style={styles.historyRow}>
                      <View style={styles.historyText}>
                        <Text style={styles.periodDate}>{dateLabel(period.startDate)}</Text>
                        <Text style={styles.smallCopy}>Through {dateLabel(period.endDate)}</Text>
                      </View>
                      <Text style={styles.historyValue}>{period.lengthDays} days</Text>
                    </View>
                  ))
              )}
            </View>
            <Text style={styles.disclaimer}>
              These summaries use recorded period dates only. Future dates shown above are estimates
              and are not included in this history.
            </Text>
          </Card>
        ) : null}

        <Card>
          <View style={styles.sectionHeader}>
            <Text accessibilityRole="header" style={styles.sectionTitle}>
              Period history
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={openNewPeriod}
              style={styles.smallButton}
            >
              <Text style={styles.smallButtonText}>Add period</Text>
            </Pressable>
          </View>
          {formOpen ? (
            <View style={styles.form}>
              <Text style={styles.fieldLabel}>{editingId ? 'Edit period' : 'New period'}</Text>
              <Text style={styles.fieldLabel}>Start date (YYYY-MM-DD)</Text>
              <TextInput
                accessibilityLabel="Period start date"
                autoCapitalize="none"
                onChangeText={setStartDate}
                placeholder="YYYY-MM-DD"
                style={styles.input}
                value={startDate}
              />
              <Text style={styles.fieldLabel}>End date (optional; leave blank if ongoing)</Text>
              <TextInput
                accessibilityLabel="Period end date"
                autoCapitalize="none"
                onChangeText={setEndDate}
                placeholder="YYYY-MM-DD"
                style={styles.input}
                value={endDate}
              />
              <View style={styles.actionRow}>
                <Pressable
                  accessibilityRole="button"
                  disabled={saving}
                  onPress={() => void submitPeriod()}
                  style={styles.primaryButton}
                >
                  <Text style={styles.primaryButtonText}>{saving ? 'Saving…' : 'Save period'}</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setFormOpen(false)}
                  style={styles.secondaryButton}
                >
                  <Text style={styles.secondaryButtonText}>Cancel</Text>
                </Pressable>
              </View>
            </View>
          ) : null}
          {loading ? <Text style={styles.copy}>Loading your period history…</Text> : null}
          {!loading && !loadError && periods.length === 0 ? (
            <Text style={styles.copy}>
              No recorded periods yet. Add your first period to build your history.
            </Text>
          ) : null}
          {[...periods].reverse().map((period) => (
            <View key={period.id} style={styles.periodRow}>
              <View style={styles.periodText}>
                <Text style={styles.periodDate}>{dateLabel(period.startDate)}</Text>
                <Text style={styles.smallCopy}>
                  {period.endDate ? `Through ${dateLabel(period.endDate)}` : 'Ongoing period'}
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Edit period starting ${dateLabel(period.startDate)}`}
                onPress={() => openEditPeriod(period)}
                style={styles.textButton}
              >
                <Text style={styles.textButtonText}>Edit</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Delete period starting ${dateLabel(period.startDate)}`}
                disabled={saving}
                onPress={() => void removePeriod(period.id)}
                style={styles.textButton}
              >
                <Text style={styles.deleteText}>Delete</Text>
              </Pressable>
            </View>
          ))}
        </Card>
        {error ? (
          <Text accessibilityRole="alert" style={styles.error}>
            {error}
          </Text>
        ) : null}
        {loadError ? (
          <View style={styles.errorNotice}>
            <Text accessibilityRole="alert" style={styles.error}>
              {loadError}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Retry loading calendar"
              onPress={() => void reload()}
              style={styles.retryButton}
            >
              <Text style={styles.retryText}>Try again</Text>
            </Pressable>
          </View>
        ) : null}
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
  eyebrow: { color: colors.plum, fontSize: 11, fontWeight: '800', letterSpacing: 1.5 },
  title: { color: colors.ink, fontSize: 30, fontWeight: '700' },
  description: { color: colors.secondaryInk, fontSize: 14, lineHeight: 21 },
  monthHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  monthTitle: { color: colors.ink, fontSize: 18, fontWeight: '700' },
  monthArrow: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.blush,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthArrowText: { color: colors.plum, fontSize: 26, lineHeight: 30 },
  weekRow: { flexDirection: 'row' },
  weekday: {
    width: '14.2857%',
    textAlign: 'center',
    color: colors.muted,
    fontSize: 11,
    fontWeight: '700',
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  day: {
    width: '14.2857%',
    minHeight: 48,
    borderWidth: 1,
    borderColor: 'transparent',
    borderRadius: radius.control,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 3,
  },
  outsideDay: { backgroundColor: colors.canvas },
  actualDay: { backgroundColor: colors.rose },
  predictedDay: { borderStyle: 'dashed', borderColor: colors.plum },
  fertileDay: { backgroundColor: colors.lavender },
  ovulationDay: { borderWidth: 2, borderColor: colors.plum },
  selectedDay: { borderWidth: 2, borderColor: colors.ink },
  dayNumber: { color: colors.ink, fontSize: 13, fontWeight: '700' },
  outsideNumber: { color: colors.muted },
  markerText: { color: colors.plum, fontSize: 10, height: 13, fontWeight: '800' },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.sm },
  legendItem: { color: colors.secondaryInk, fontSize: 11 },
  selectedSummary: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.md,
    gap: spacing.xs,
  },
  selectedTitle: { color: colors.ink, fontWeight: '700', fontSize: 14 },
  sectionTitle: { color: colors.ink, fontSize: 17, fontWeight: '700' },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  estimateRow: { flexDirection: 'row', gap: spacing.md },
  estimate: { flex: 1, gap: 4 },
  estimateLabel: { color: colors.muted, fontSize: 12, fontWeight: '700' },
  estimateValue: { color: colors.ink, fontSize: 15, fontWeight: '700' },
  historySection: { gap: spacing.xs },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.sm,
  },
  historyText: { flex: 1, gap: 2 },
  historyValue: { color: colors.ink, fontSize: 13, fontWeight: '700' },
  smallCopy: { color: colors.muted, fontSize: 11, lineHeight: 16 },
  copy: { color: colors.secondaryInk, fontSize: 13, lineHeight: 19 },
  disclaimer: { color: colors.muted, fontSize: 11, lineHeight: 16 },
  smallButton: {
    minHeight: 44,
    justifyContent: 'center',
    backgroundColor: colors.blush,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  smallButtonText: { color: colors.plum, fontSize: 12, fontWeight: '700' },
  form: {
    backgroundColor: colors.canvas,
    borderRadius: radius.control,
    padding: spacing.md,
    gap: spacing.sm,
  },
  fieldLabel: { color: colors.secondaryInk, fontSize: 12, fontWeight: '700' },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.control,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    color: colors.ink,
    fontSize: 14,
  },
  actionRow: { flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' },
  primaryButton: {
    backgroundColor: colors.plum,
    borderRadius: radius.control,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  primaryButtonText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  secondaryButton: {
    backgroundColor: colors.surface,
    borderRadius: radius.control,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  secondaryButtonText: { color: colors.secondaryInk, fontWeight: '700', fontSize: 13 },
  periodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.sm,
  },
  periodText: { flex: 1, gap: 3 },
  periodDate: { color: colors.ink, fontSize: 13, fontWeight: '700' },
  textButton: { minWidth: 44, minHeight: 44, justifyContent: 'center', padding: spacing.xs },
  textButtonText: { color: colors.plum, fontWeight: '700', fontSize: 12 },
  deleteText: { color: '#A13F52', fontWeight: '700', fontSize: 12 },
  errorNotice: {
    backgroundColor: colors.blush,
    borderRadius: radius.control,
    padding: spacing.md,
    gap: spacing.sm,
  },
  retryButton: {
    minHeight: 44,
    alignSelf: 'flex-start',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radius.control,
    backgroundColor: colors.surface,
  },
  retryText: { color: colors.plum, fontSize: 13, fontWeight: '700' },
  error: { color: '#8F3047', fontSize: 13, lineHeight: 19 },
});
