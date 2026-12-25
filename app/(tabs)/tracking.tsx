import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Card } from '@/components/Card';
import { Page } from '@/components/Page';
import { getLocalTodayDateOnly } from '@/features/onboarding/validation';
import { useAuth } from '@/features/auth/AuthProvider';
import { getMonthGridDates } from '@/features/tracking/calendarUtils';
import {
  deleteDailyLog,
  getDailyLogs,
  saveDailyLog,
  type StoredDailyLog,
} from '@/features/tracking/trackingService';
import {
  emptyDailyLog,
  FLOW_OPTIONS,
  MOOD_OPTIONS,
  type DailyLogInput,
} from '@/features/tracking/validation';
import { isDateOnly } from '@/features/cycles/dateOnly';
import { colors, radius, spacing } from '@/theme/tokens';

const SYMPTOM_HINT =
  'cramps, bloating, headache, acne, fatigue, breast tenderness, back pain, cravings, nausea';

function monthDateFor(date: string) {
  return `${date.slice(0, 7)}-01`;
}

function optionalNumber(value: string): number | null {
  return value.trim() ? Number(value) : null;
}

export default function TrackingScreen() {
  const { user } = useAuth();
  const today = getLocalTodayDateOnly();
  const [form, setForm] = useState<DailyLogInput>(() => emptyDailyLog(today));
  const [monthDate, setMonthDate] = useState(monthDateFor(today));
  const [logs, setLogs] = useState<StoredDailyLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);
  const [editingLogId, setEditingLogId] = useState<string | null>(null);
  const gridDates = useMemo(() => getMonthGridDates(monthDate), [monthDate]);

  const reload = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setLoadError(null);
    try {
      const nextLogs = await getDailyLogs(user.uid, gridDates[0], gridDates[gridDates.length - 1]);
      setLogs(nextLogs);
      setError(null);
    } catch (loadError) {
      setLoadError(
        loadError instanceof Error ? loadError.message : 'Unable to load your daily logs.',
      );
    } finally {
      setLoading(false);
    }
  }, [gridDates, user]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    getDailyLogs(user.uid, gridDates[0], gridDates[gridDates.length - 1])
      .then((nextLogs) => {
        if (!active) return;
        setLogs(nextLogs);
        setError(null);
        setLoadError(null);
      })
      .catch((loadError: unknown) => {
        if (!active) return;
        setLoadError(
          loadError instanceof Error ? loadError.message : 'Unable to load your daily logs.',
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [gridDates, user]);

  const updateForm = <K extends keyof DailyLogInput>(key: K, value: DailyLogInput[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const updateDate = (value: string) => {
    updateForm('date', value);
    if (isDateOnly(value)) {
      setLoading(true);
      setMonthDate(monthDateFor(value));
    }
  };

  const submit = async () => {
    if (!user) return;
    setSaving(true);
    setError(null);
    setSavedMessage(null);
    try {
      await saveDailyLog(user.uid, form);
      await reload();
      setSavedMessage(
        editingLogId ? 'Your daily check-in was updated.' : 'Your daily check-in was saved.',
      );
      setEditingLogId(null);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Unable to save this check-in.');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (log: StoredDailyLog) => {
    if (!user) return;
    setSaving(true);
    setError(null);
    try {
      await deleteDailyLog(user.uid, log.id);
      if (form.date === log.date) setForm(emptyDailyLog(log.date));
      if (editingLogId === log.id) setEditingLogId(null);
      await reload();
    } catch (deleteError) {
      setError(
        deleteError instanceof Error ? deleteError.message : 'Unable to delete this check-in.',
      );
    } finally {
      setSaving(false);
    }
  };

  const selectLog = (log: StoredDailyLog) => {
    setForm({
      date: log.date,
      flow: log.flow,
      mood: log.mood,
      symptoms: log.symptoms,
      energy: log.energy,
      sleepHours: log.sleepHours,
      sleepQuality: log.sleepQuality,
      exerciseNote: log.exerciseNote,
      privateNotes: log.privateNotes,
      sexualActivity: log.sexualActivity,
    });
    setEditingLogId(log.id);
    setSavedMessage(null);
    setError(null);
  };

  const cancelEdit = () => {
    setForm(emptyDailyLog(today));
    setEditingLogId(null);
    setSavedMessage(null);
    setError(null);
  };

  const toggleSymptom = (symptom: string) => {
    updateForm(
      'symptoms',
      form.symptoms.includes(symptom)
        ? form.symptoms.filter((item) => item !== symptom)
        : [...form.symptoms, symptom],
    );
  };

  return (
    <Page>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.eyebrow}>DAILY CHECK-IN</Text>
        <Text accessibilityRole="header" style={styles.title}>
          How are you today?
        </Text>
        <Text style={styles.description}>
          Every field is optional. A quick check-in is enough, and you can edit or delete it later.
        </Text>

        <Card>
          <Text accessibilityRole="header" style={styles.sectionTitle}>
            {editingLogId ? 'Edit your entry' : 'Your entry'}
          </Text>
          <Text style={styles.label}>Date (YYYY-MM-DD)</Text>
          <TextInput
            accessibilityLabel="Daily log date"
            autoCapitalize="none"
            editable={!editingLogId}
            onChangeText={updateDate}
            placeholder="YYYY-MM-DD"
            style={styles.input}
            value={form.date}
          />
          {editingLogId ? (
            <Text style={styles.helper}>
              The date stays fixed while editing so this entry keeps its saved date.
            </Text>
          ) : null}

          <Text style={styles.label}>Flow</Text>
          <View style={styles.chips}>
            {FLOW_OPTIONS.map((flow) => (
              <ChoiceChip
                key={flow}
                label={flow === 'none' ? 'None' : flow[0].toUpperCase() + flow.slice(1)}
                selected={form.flow === flow}
                onPress={() => updateForm('flow', form.flow === flow ? null : flow)}
              />
            ))}
          </View>

          <Text style={styles.label}>Mood</Text>
          <View style={styles.chips}>
            {MOOD_OPTIONS.map((mood) => (
              <ChoiceChip
                key={mood}
                label={mood[0].toUpperCase() + mood.slice(1)}
                selected={form.mood === mood}
                onPress={() => updateForm('mood', form.mood === mood ? null : mood)}
              />
            ))}
          </View>

          <Text style={styles.label}>Symptoms (choose any)</Text>
          <View style={styles.chips}>
            {[
              'cramps',
              'bloating',
              'headache',
              'acne',
              'fatigue',
              'breast tenderness',
              'back pain',
              'cravings',
              'nausea',
              'mood changes',
            ].map((symptom) => (
              <ChoiceChip
                key={symptom}
                label={symptom}
                selected={form.symptoms.includes(symptom)}
                onPress={() => toggleSymptom(symptom)}
              />
            ))}
          </View>
          <Text style={styles.helper}>You can add custom symptoms in the field below.</Text>
          <TextInput
            accessibilityLabel="Symptoms"
            onChangeText={(value) =>
              updateForm(
                'symptoms',
                value
                  .split(',')
                  .map((item) => item.trim())
                  .filter(Boolean),
              )
            }
            placeholder={SYMPTOM_HINT}
            style={styles.input}
            value={form.symptoms.join(', ')}
          />

          <Text style={styles.label}>Energy</Text>
          <View style={styles.chips}>
            {[1, 2, 3, 4, 5].map((value) => (
              <ChoiceChip
                key={value}
                label={String(value)}
                selected={form.energy === value}
                onPress={() => updateForm('energy', form.energy === value ? null : value)}
              />
            ))}
          </View>

          <Text style={styles.label}>Sleep duration (hours)</Text>
          <TextInput
            accessibilityLabel="Sleep duration in hours"
            keyboardType="decimal-pad"
            onChangeText={(value) => updateForm('sleepHours', optionalNumber(value))}
            placeholder="e.g. 7.5"
            style={styles.input}
            value={form.sleepHours === null ? '' : String(form.sleepHours)}
          />
          <Text style={styles.label}>Sleep quality</Text>
          <View style={styles.chips}>
            {[1, 2, 3, 4, 5].map((value) => (
              <ChoiceChip
                key={value}
                label={String(value)}
                selected={form.sleepQuality === value}
                onPress={() =>
                  updateForm('sleepQuality', form.sleepQuality === value ? null : value)
                }
              />
            ))}
          </View>

          <Text style={styles.label}>Exercise (optional)</Text>
          <TextInput
            accessibilityLabel="Exercise note"
            onChangeText={(value) => updateForm('exerciseNote', value || null)}
            placeholder="Movement or activity"
            style={styles.input}
            value={form.exerciseNote ?? ''}
          />

          <View style={styles.privateSection}>
            <Text style={styles.privateTitle}>Private details</Text>
            <Text style={styles.helper}>
              Private notes and sexual activity are stored separately from your daily log and are
              never included in partner sharing.
            </Text>
            <Text style={styles.label}>Private notes</Text>
            <TextInput
              accessibilityLabel="Private notes"
              multiline
              onChangeText={(value) => updateForm('privateNotes', value || null)}
              placeholder="Only you can see these notes"
              style={[styles.input, styles.multiline]}
              textAlignVertical="top"
              value={form.privateNotes ?? ''}
            />
            <Text style={styles.label}>Sexual activity (optional)</Text>
            <TextInput
              accessibilityLabel="Private sexual activity note"
              onChangeText={(value) => updateForm('sexualActivity', value || null)}
              placeholder="Private detail"
              style={styles.input}
              value={form.sexualActivity ?? ''}
            />
          </View>

          <Pressable
            accessibilityRole="button"
            disabled={saving}
            onPress={() => void submit()}
            style={styles.primaryButton}
          >
            <Text style={styles.primaryButtonText}>
              {saving ? 'Saving…' : editingLogId ? 'Update check-in' : 'Save check-in'}
            </Text>
          </Pressable>
          {editingLogId ? (
            <Pressable
              accessibilityRole="button"
              disabled={saving}
              onPress={cancelEdit}
              style={styles.retryButton}
            >
              <Text style={styles.retryText}>Cancel edit</Text>
            </Pressable>
          ) : null}
          {savedMessage ? <Text style={styles.success}>{savedMessage}</Text> : null}
          {error ? (
            <Text accessibilityRole="alert" style={styles.error}>
              {error}
            </Text>
          ) : null}
        </Card>

        <Card>
          <Text accessibilityRole="header" style={styles.sectionTitle}>
            Saved check-ins
          </Text>
          {loading ? <Text style={styles.helper}>Loading your check-ins…</Text> : null}
          {loadError ? (
            <View style={styles.errorNotice}>
              <Text accessibilityRole="alert" style={styles.error}>
                {loadError}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Retry loading daily check-ins"
                onPress={() => void reload()}
                style={styles.retryButton}
              >
                <Text style={styles.retryText}>Try again</Text>
              </Pressable>
            </View>
          ) : null}
          {!loading && !loadError && logs.length === 0 ? (
            <Text style={styles.helper}>No check-ins for this month yet.</Text>
          ) : null}
          {[...logs].reverse().map((log) => (
            <View key={log.id} style={styles.logRow}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`View check-in for ${log.date}`}
                onPress={() => selectLog(log)}
                style={styles.logSummary}
              >
                <Text style={styles.logDate}>{log.date}</Text>
                <Text style={styles.helper}>
                  {[log.flow, log.mood, ...log.symptoms].filter(Boolean).join(' · ') ||
                    'No details entered'}
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Edit check-in for ${log.date}`}
                onPress={() => selectLog(log)}
                style={styles.textButton}
              >
                <Text style={styles.textButtonText}>Edit</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Delete check-in for ${log.date}`}
                disabled={saving}
                onPress={() => void remove(log)}
                style={styles.textButton}
              >
                <Text style={styles.deleteText}>Delete</Text>
              </Pressable>
            </View>
          ))}
        </Card>
      </ScrollView>
    </Page>
  );
}

type ChoiceChipProps = {
  label: string;
  selected: boolean;
  onPress: () => void;
};

function ChoiceChip({ label, selected, onPress }: ChoiceChipProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.chip, selected && styles.selectedChip]}
    >
      <Text style={[styles.chipText, selected && styles.selectedChipText]}>{label}</Text>
    </Pressable>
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
  sectionTitle: { color: colors.ink, fontSize: 17, fontWeight: '700' },
  label: { color: colors.secondaryInk, fontSize: 12, fontWeight: '700', marginTop: spacing.sm },
  helper: { color: colors.muted, fontSize: 11, lineHeight: 17 },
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
  multiline: { minHeight: 88 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  chip: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    minHeight: 44,
    justifyContent: 'center',
    paddingVertical: spacing.sm,
  },
  selectedChip: { backgroundColor: colors.lavender, borderColor: colors.plum },
  chipText: { color: colors.secondaryInk, fontSize: 12 },
  selectedChipText: { color: colors.plum, fontWeight: '700' },
  privateSection: {
    backgroundColor: colors.canvas,
    borderRadius: radius.control,
    padding: spacing.md,
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  privateTitle: { color: colors.ink, fontSize: 15, fontWeight: '700' },
  primaryButton: {
    backgroundColor: colors.plum,
    borderRadius: radius.control,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  primaryButtonText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  success: { color: colors.plum, fontSize: 13, fontWeight: '700' },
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
  error: { color: '#A13F52', fontSize: 13, lineHeight: 19 },
  logRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.sm,
  },
  logSummary: { flex: 1, gap: 3 },
  logDate: { color: colors.ink, fontSize: 13, fontWeight: '700' },
  textButton: { minWidth: 44, minHeight: 44, justifyContent: 'center', padding: spacing.xs },
  textButtonText: { color: colors.plum, fontSize: 12, fontWeight: '700' },
  deleteText: { color: '#A13F52', fontSize: 12, fontWeight: '700' },
});
