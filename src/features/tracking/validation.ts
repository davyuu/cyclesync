import { isDateOnly } from '@/features/cycles/dateOnly';
import type { PeriodRecord } from '@/features/cycles/cycleEngine';

export type PeriodInput = {
  startDate: string;
  endDate: string | null;
};

export type PeriodErrors = Partial<Record<keyof PeriodInput | 'overlap', string>>;

export const FLOW_OPTIONS = ['none', 'spotting', 'light', 'medium', 'heavy'] as const;
export const MOOD_OPTIONS = ['happy', 'calm', 'energetic', 'sad', 'anxious', 'irritable'] as const;

export type Flow = (typeof FLOW_OPTIONS)[number] | null;
export type Mood = (typeof MOOD_OPTIONS)[number] | null;

export type DailyLogInput = {
  date: string;
  flow: Flow;
  mood: Mood;
  symptoms: string[];
  energy: number | null;
  sleepHours: number | null;
  sleepQuality: number | null;
  exerciseNote: string | null;
  privateNotes: string | null;
  sexualActivity: string | null;
};

export type DailyLogErrors = Partial<Record<keyof DailyLogInput, string>>;

function overlaps(left: PeriodInput, right: PeriodRecord): boolean {
  const leftEnd = left.endDate ?? '9999-12-31';
  const rightEnd = right.endDate ?? '9999-12-31';
  return left.startDate <= rightEnd && right.startDate <= leftEnd;
}

export function validatePeriodInput(
  input: PeriodInput,
  existingPeriods: PeriodRecord[] = [],
  excludeId?: string,
): PeriodErrors {
  const errors: PeriodErrors = {};
  if (!isDateOnly(input.startDate)) {
    errors.startDate = 'Enter a valid start date in YYYY-MM-DD format.';
  }
  if (input.endDate !== null) {
    if (!isDateOnly(input.endDate)) {
      errors.endDate = 'Enter a valid end date in YYYY-MM-DD format.';
    } else if (isDateOnly(input.startDate) && input.endDate < input.startDate) {
      errors.endDate = 'End date cannot be before the start date.';
    }
  }
  if (!errors.startDate && !errors.endDate) {
    const conflict = existingPeriods.some(
      (period) => period.id !== excludeId && overlaps(input, period),
    );
    if (conflict) {
      errors.overlap =
        'This period overlaps another recorded period. Update the existing dates first.';
    }
  }
  return errors;
}

export function validateDailyLogInput(input: DailyLogInput): DailyLogErrors {
  const errors: DailyLogErrors = {};
  if (!isDateOnly(input.date)) errors.date = 'Enter a valid date in YYYY-MM-DD format.';
  if (input.flow !== null && !FLOW_OPTIONS.includes(input.flow)) {
    errors.flow = 'Choose a valid flow option.';
  }
  if (input.mood !== null && !MOOD_OPTIONS.includes(input.mood)) {
    errors.mood = 'Choose a valid mood option.';
  }
  if (
    input.symptoms.length > 20 ||
    input.symptoms.some((symptom) => !symptom.trim() || symptom.trim().length > 40)
  ) {
    errors.symptoms = 'Use up to 20 symptoms, each 1–40 characters.';
  }
  if (
    input.energy !== null &&
    (!Number.isInteger(input.energy) || input.energy < 1 || input.energy > 5)
  ) {
    errors.energy = 'Energy must be a whole number from 1 to 5.';
  }
  if (
    input.sleepHours !== null &&
    (!Number.isFinite(input.sleepHours) || input.sleepHours < 0.5 || input.sleepHours > 24)
  ) {
    errors.sleepHours = 'Sleep duration must be between 0.5 and 24 hours.';
  }
  if (
    input.sleepQuality !== null &&
    (!Number.isInteger(input.sleepQuality) || input.sleepQuality < 1 || input.sleepQuality > 5)
  ) {
    errors.sleepQuality = 'Sleep quality must be a whole number from 1 to 5.';
  }
  if (input.exerciseNote !== null && input.exerciseNote.length > 280) {
    errors.exerciseNote = 'Exercise notes must be 280 characters or fewer.';
  }
  if (input.privateNotes !== null && input.privateNotes.length > 2000) {
    errors.privateNotes = 'Private notes must be 2,000 characters or fewer.';
  }
  if (input.sexualActivity !== null && input.sexualActivity.length > 120) {
    errors.sexualActivity = 'This field must be 120 characters or fewer.';
  }
  return errors;
}

export function emptyDailyLog(date: string): DailyLogInput {
  return {
    date,
    flow: null,
    mood: null,
    symptoms: [],
    energy: null,
    sleepHours: null,
    sleepQuality: null,
    exerciseNote: null,
    privateNotes: null,
    sexualActivity: null,
  };
}
