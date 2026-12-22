import { addDays, differenceInDays, isDateOnly, median, type DateOnly } from './dateOnly';

export type PeriodRecord = {
  id: string;
  startDate: string;
  endDate: string | null;
};

export type CycleEngineInput = {
  periods: PeriodRecord[];
  cycleLengthPreference: number;
  periodLengthPreference: number;
  lastPeriodStartDate?: string | null;
  asOfDate: string;
};

export type Confidence = 'none' | 'low' | 'moderate' | 'high';
export type CyclePhase = 'menstrual' | 'follicular' | 'ovulation' | 'luteal' | 'unknown';

export type CycleInsights = {
  asOfDate: DateOnly;
  anchorStartDate: DateOnly | null;
  cycleDay: number | null;
  phase: CyclePhase;
  nextPeriodDate: DateOnly | null;
  nextPeriodRange: { start: DateOnly; end: DateOnly } | null;
  estimatedOvulationDate: DateOnly | null;
  fertileWindow: { start: DateOnly; end: DateOnly } | null;
  typicalCycleLength: number | null;
  typicalPeriodLength: number | null;
  observedCycleLengths: number[];
  observedPeriodLengths: number[];
  confidence: Confidence;
  confidenceReasons: string[];
  isUsingPreferenceFallback: boolean;
  actualPeriods: Array<{ id: string; startDate: DateOnly; endDate: DateOnly | null }>;
};

const MIN_CYCLE_DAYS = 15;
const MAX_CYCLE_DAYS = 60;
const MAX_HISTORY = 6;

function validPeriodRecords(periods: PeriodRecord[]) {
  return periods
    .filter(
      (period) =>
        typeof period.id === 'string' &&
        period.id.length > 0 &&
        isDateOnly(period.startDate) &&
        (period.endDate === null ||
          (isDateOnly(period.endDate) && period.endDate >= period.startDate)),
    )
    .map((period) => ({
      ...period,
      startDate: period.startDate as DateOnly,
      endDate: period.endDate as DateOnly | null,
    }))
    .sort((a, b) => a.startDate.localeCompare(b.startDate))
    .filter((period, index, all) => index === 0 || period.startDate !== all[index - 1].startDate);
}

function isValidPreference(value: number, minimum: number, maximum: number) {
  return Number.isInteger(value) && value >= minimum && value <= maximum;
}

function observedLengths(periods: ReturnType<typeof validPeriodRecords>) {
  return periods
    .slice(1)
    .map((period, index) => differenceInDays(period.startDate, periods[index].startDate))
    .filter((length) => length >= MIN_CYCLE_DAYS && length <= MAX_CYCLE_DAYS)
    .slice(-MAX_HISTORY);
}

function removeOutliers(lengths: number[]) {
  const centre = median(lengths);
  if (centre === null || lengths.length < 3) return lengths;

  const tolerance = Math.max(7, centre * 0.25);
  const retained = lengths.filter((length) => Math.abs(length - centre) <= tolerance);
  return retained.length > 0 ? retained : lengths;
}

function getConfidence(lengths: number[], irregular: boolean, hasAnchor: boolean): Confidence {
  if (!hasAnchor) return 'none';
  if (lengths.length < 2) return 'low';
  if (irregular) return 'moderate';
  return lengths.length >= 3 ? 'high' : 'moderate';
}

export function calculateCycleInsights(input: CycleEngineInput): CycleInsights {
  if (!isDateOnly(input.asOfDate)) {
    throw new Error('asOfDate must be a valid YYYY-MM-DD date.');
  }
  if (!isValidPreference(input.cycleLengthPreference, MIN_CYCLE_DAYS, MAX_CYCLE_DAYS)) {
    throw new Error('cycleLengthPreference must be an integer from 15 to 60.');
  }
  if (
    !isValidPreference(input.periodLengthPreference, 1, 15) ||
    input.periodLengthPreference > input.cycleLengthPreference
  ) {
    throw new Error(
      'periodLengthPreference must be an integer from 1 to 15 and no longer than the cycle.',
    );
  }

  const periods = validPeriodRecords(input.periods);
  const cycleLengths = observedLengths(periods);
  const typicalCycleLength = Math.round(
    median(removeOutliers(cycleLengths)) ?? input.cycleLengthPreference,
  );
  const periodLengths = periods
    .filter((period) => period.endDate !== null)
    .map((period) => differenceInDays(period.endDate as string, period.startDate) + 1)
    .filter((length) => length >= 1 && length <= 15)
    .slice(-MAX_HISTORY);
  const typicalPeriodLength = Math.round(median(periodLengths) ?? input.periodLengthPreference);

  const latestPeriod = periods[periods.length - 1] ?? null;
  const anchorStartDate =
    latestPeriod?.startDate ??
    (input.lastPeriodStartDate && isDateOnly(input.lastPeriodStartDate)
      ? (input.lastPeriodStartDate as DateOnly)
      : null);
  const confidenceReasons: string[] = [];
  const irregular =
    cycleLengths.length >= 2 && Math.max(...cycleLengths) - Math.min(...cycleLengths) >= 8;

  if (!anchorStartDate) {
    confidenceReasons.push('Add a period start date to begin estimates.');
  }
  if (anchorStartDate && cycleLengths.length === 0) {
    confidenceReasons.push(
      'Using your cycle-length preference until more period history is available.',
    );
  }
  if (cycleLengths.length === 1) {
    confidenceReasons.push('One completed cycle interval is available.');
  }
  if (irregular) {
    confidenceReasons.push(
      'Recorded cycle lengths vary, so date estimates have wider uncertainty.',
    );
  }
  if (cycleLengths.length >= 3 && !irregular) {
    confidenceReasons.push(
      'Based on at least three recent cycle intervals with a consistent pattern.',
    );
  }

  const confidence = getConfidence(cycleLengths, irregular, Boolean(anchorStartDate));
  const nextPeriodDate = anchorStartDate ? addDays(anchorStartDate, typicalCycleLength) : null;
  const uncertaintyDays =
    cycleLengths.length === 0
      ? 5
      : cycleLengths.length === 1
        ? 4
        : Math.min(
            7,
            Math.max(2, Math.ceil((Math.max(...cycleLengths) - Math.min(...cycleLengths)) / 2)),
          );
  const nextPeriodRange = nextPeriodDate
    ? {
        start: addDays(nextPeriodDate, -uncertaintyDays),
        end: addDays(nextPeriodDate, uncertaintyDays),
      }
    : null;
  const estimatedOvulationDate = nextPeriodDate ? addDays(nextPeriodDate, -14) : null;
  const fertileWindow = estimatedOvulationDate
    ? {
        start: addDays(estimatedOvulationDate, -5),
        end: addDays(estimatedOvulationDate, 1),
      }
    : null;

  const cycleDay =
    anchorStartDate && input.asOfDate >= anchorStartDate
      ? differenceInDays(input.asOfDate, anchorStartDate) + 1
      : null;
  const menstrualEndDate =
    latestPeriod?.endDate ??
    (anchorStartDate ? addDays(anchorStartDate, typicalPeriodLength - 1) : null);
  const predictionIsOverdue = Boolean(nextPeriodRange && input.asOfDate > nextPeriodRange.end);
  const effectiveConfidence: Confidence = predictionIsOverdue ? 'low' : confidence;
  if (predictionIsOverdue) {
    confidenceReasons.push('The predicted date range has passed; the current phase is uncertain.');
  }

  let phase: CyclePhase = 'unknown';
  if (predictionIsOverdue) {
    phase = 'unknown';
  } else if (cycleDay !== null && menstrualEndDate && input.asOfDate <= menstrualEndDate) {
    phase = 'menstrual';
  } else if (
    estimatedOvulationDate &&
    fertileWindow &&
    input.asOfDate >= fertileWindow.start &&
    input.asOfDate <= fertileWindow.end
  ) {
    phase = 'ovulation';
  } else if (estimatedOvulationDate && input.asOfDate > estimatedOvulationDate) {
    phase = 'luteal';
  } else if (cycleDay !== null) {
    phase = 'follicular';
  }

  return {
    asOfDate: input.asOfDate as DateOnly,
    anchorStartDate,
    cycleDay,
    phase,
    nextPeriodDate,
    nextPeriodRange,
    estimatedOvulationDate,
    fertileWindow,
    typicalCycleLength,
    typicalPeriodLength,
    observedCycleLengths: cycleLengths,
    observedPeriodLengths: periodLengths,
    confidence: effectiveConfidence,
    confidenceReasons,
    isUsingPreferenceFallback: cycleLengths.length === 0,
    actualPeriods: periods.map(({ id, startDate, endDate }) => ({ id, startDate, endDate })),
  };
}
