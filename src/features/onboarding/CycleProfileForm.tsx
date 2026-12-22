import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { colors, radius, spacing } from '@/theme/tokens';
import {
  validateCycleProfileInput,
  type CycleProfileErrors,
  type CycleProfileInput,
} from '@/features/onboarding/validation';

type InitialValues = {
  displayName: string;
  cycleLengthPreference: number;
  periodLengthPreference: number;
  lastPeriodStartDate: string | null;
};

type Props = {
  initialValues: InitialValues;
  submitLabel: string;
  onSubmit: (input: CycleProfileInput) => Promise<void>;
};

export function CycleProfileForm({ initialValues, submitLabel, onSubmit }: Props) {
  const [displayName, setDisplayName] = useState(initialValues.displayName);
  const [cycleLength, setCycleLength] = useState(String(initialValues.cycleLengthPreference));
  const [periodLength, setPeriodLength] = useState(String(initialValues.periodLengthPreference));
  const [lastPeriodStartDate, setLastPeriodStartDate] = useState(
    initialValues.lastPeriodStartDate ?? '',
  );
  const [errors, setErrors] = useState<CycleProfileErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async () => {
    const input: CycleProfileInput = {
      displayName,
      cycleLengthPreference: Number(cycleLength),
      periodLengthPreference: Number(periodLength),
      lastPeriodStartDate: lastPeriodStartDate.trim() || null,
    };
    const nextErrors = validateCycleProfileInput(input);
    setErrors(nextErrors);
    setFormError(null);
    if (Object.keys(nextErrors).length > 0) return;

    setSaving(true);
    try {
      await onSubmit(input);
    } catch (submitError) {
      setFormError(
        submitError instanceof Error ? submitError.message : 'Unable to save your profile.',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.form}>
      <View style={styles.field}>
        <Text style={styles.label}>What should we call you?</Text>
        <TextInput
          accessibilityLabel="Display name"
          autoCapitalize="words"
          onChangeText={setDisplayName}
          placeholder="Your name"
          style={styles.input}
          value={displayName}
        />
        {errors.displayName ? <Text style={styles.error}>{errors.displayName}</Text> : null}
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>Typical cycle length</Text>
        <Text style={styles.hint}>From the first day of one period to the next.</Text>
        <View style={styles.numberField}>
          <TextInput
            accessibilityLabel="Typical cycle length in days"
            keyboardType="number-pad"
            onChangeText={setCycleLength}
            style={styles.numberInput}
            value={cycleLength}
          />
          <Text style={styles.unit}>days</Text>
        </View>
        {errors.cycleLengthPreference ? (
          <Text style={styles.error}>{errors.cycleLengthPreference}</Text>
        ) : null}
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>Typical period duration</Text>
        <View style={styles.numberField}>
          <TextInput
            accessibilityLabel="Typical period duration in days"
            keyboardType="number-pad"
            onChangeText={setPeriodLength}
            style={styles.numberInput}
            value={periodLength}
          />
          <Text style={styles.unit}>days</Text>
        </View>
        {errors.periodLengthPreference ? (
          <Text style={styles.error}>{errors.periodLengthPreference}</Text>
        ) : null}
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>First day of your last period (optional)</Text>
        <Text style={styles.hint}>You can skip this and add it later.</Text>
        <TextInput
          accessibilityLabel="Last period start date"
          onChangeText={setLastPeriodStartDate}
          placeholder="YYYY-MM-DD"
          style={styles.input}
          value={lastPeriodStartDate}
        />
        {errors.lastPeriodStartDate ? (
          <Text style={styles.error}>{errors.lastPeriodStartDate}</Text>
        ) : null}
      </View>

      {formError ? (
        <Text accessibilityRole="alert" style={styles.error}>
          {formError}
        </Text>
      ) : null}

      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: saving }}
        disabled={saving}
        onPress={handleSubmit}
        style={({ pressed }) => [styles.button, pressed && styles.pressed]}
      >
        {saving ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.buttonText}>{submitLabel}</Text>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.lg },
  field: { gap: spacing.xs },
  label: { color: colors.ink, fontSize: 15, fontWeight: '700' },
  hint: { color: colors.muted, fontSize: 12, lineHeight: 18 },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.control,
    backgroundColor: colors.surface,
    color: colors.ink,
    paddingHorizontal: spacing.md,
    fontSize: 15,
  },
  numberField: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.control,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
  },
  numberInput: { flex: 1, color: colors.ink, fontSize: 15, paddingVertical: spacing.sm },
  unit: { color: colors.muted, fontSize: 13 },
  error: { color: '#A33D50', fontSize: 12, lineHeight: 18 },
  button: {
    minHeight: 50,
    borderRadius: radius.control,
    backgroundColor: colors.plum,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  pressed: { opacity: 0.8 },
  buttonText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
});
