import { calculateCycleInsights, type PeriodRecord } from './cycleEngine';

const period = (id: string, startDate: string, endDate: string | null = null): PeriodRecord => ({
  id,
  startDate,
  endDate,
});

const base = {
  cycleLengthPreference: 28,
  periodLengthPreference: 5,
  asOfDate: '2026-03-15',
};

describe('calculateCycleInsights', () => {
  it('returns no estimates when no period anchor exists', () => {
    const result = calculateCycleInsights({ ...base, periods: [] });
    expect(result.anchorStartDate).toBeNull();
    expect(result.cycleDay).toBeNull();
    expect(result.phase).toBe('unknown');
    expect(result.nextPeriodDate).toBeNull();
    expect(result.confidence).toBe('none');
    expect(result.isUsingPreferenceFallback).toBe(true);
    expect(result.observedCycles).toEqual([]);
    expect(result.observedPeriodDurations).toEqual([]);
  });

  it('uses the onboarding last-period date and configured cycle length as a low-confidence fallback', () => {
    const result = calculateCycleInsights({
      ...base,
      periods: [],
      lastPeriodStartDate: '2026-03-01',
    });
    expect(result.cycleDay).toBe(15);
    expect(result.nextPeriodDate).toBe('2026-03-29');
    expect(result.confidence).toBe('low');
    expect(result.confidenceReasons).toContain(
      'Using your cycle-length preference until more period history is available.',
    );
  });

  it('uses the median of recent observed cycles rather than the configured default', () => {
    const result = calculateCycleInsights({
      ...base,
      periods: [
        period('p1', '2025-12-01', '2025-12-05'),
        period('p2', '2025-12-29', '2026-01-02'),
        period('p3', '2026-01-26', '2026-01-30'),
        period('p4', '2026-02-23', '2026-02-27'),
      ],
    });
    expect(result.observedCycleLengths).toEqual([28, 28, 28]);
    expect(result.typicalCycleLength).toBe(28);
    expect(result.typicalPeriodLength).toBe(5);
    expect(result.observedCycles).toEqual([
      { startDate: '2025-12-01', nextStartDate: '2025-12-29', lengthDays: 28 },
      { startDate: '2025-12-29', nextStartDate: '2026-01-26', lengthDays: 28 },
      { startDate: '2026-01-26', nextStartDate: '2026-02-23', lengthDays: 28 },
    ]);
    expect(result.observedPeriodDurations).toEqual([
      { id: 'p1', startDate: '2025-12-01', endDate: '2025-12-05', lengthDays: 5 },
      { id: 'p2', startDate: '2025-12-29', endDate: '2026-01-02', lengthDays: 5 },
      { id: 'p3', startDate: '2026-01-26', endDate: '2026-01-30', lengthDays: 5 },
      { id: 'p4', startDate: '2026-02-23', endDate: '2026-02-27', lengthDays: 5 },
    ]);
    expect(result.nextPeriodDate).toBe('2026-03-23');
    expect(result.estimatedOvulationDate).toBe('2026-03-09');
    expect(result.fertileWindow).toEqual({ start: '2026-03-04', end: '2026-03-10' });
    expect(result.confidence).toBe('high');
    expect(result.phase).toBe('luteal');
  });

  it('marks an actual ongoing period as menstrual using the configured duration', () => {
    const result = calculateCycleInsights({
      ...base,
      asOfDate: '2026-03-03',
      periods: [period('p1', '2026-03-01')],
    });
    expect(result.phase).toBe('menstrual');
    expect(result.cycleDay).toBe(3);
    expect(result.actualPeriods).toEqual([{ id: 'p1', startDate: '2026-03-01', endDate: null }]);
  });

  it('uses the actual end date when a recorded period is complete', () => {
    const result = calculateCycleInsights({
      ...base,
      asOfDate: '2026-03-05',
      periods: [period('p1', '2026-03-01', '2026-03-02')],
    });
    expect(result.phase).toBe('follicular');
  });

  it('ignores invalid records, duplicate starts and impossible cycle intervals', () => {
    const result = calculateCycleInsights({
      ...base,
      periods: [
        period('bad', '2026-02-30'),
        period('a', '2026-01-01'),
        period('duplicate', '2026-01-01'),
        period('too-close', '2026-01-10'),
        period('b', '2026-01-29'),
      ],
    });
    expect(result.actualPeriods.map((item) => item.id)).toEqual(['a', 'too-close', 'b']);
    expect(result.observedCycleLengths).toEqual([19]);
    expect(result.observedCycles).toEqual([
      { startDate: '2026-01-10', nextStartDate: '2026-01-29', lengthDays: 19 },
    ]);
  });

  it('filters a single extreme outlier when enough history exists', () => {
    const result = calculateCycleInsights({
      ...base,
      periods: [
        period('p1', '2025-10-01'),
        period('p2', '2025-10-29'),
        period('p3', '2025-11-26'),
        period('p4', '2026-01-23'),
        period('p5', '2026-02-20'),
      ],
    });
    expect(result.observedCycleLengths).toEqual([28, 28, 58, 28]);
    expect(result.typicalCycleLength).toBe(28);
  });

  it('lowers confidence and widens the estimate when cycle lengths vary', () => {
    const result = calculateCycleInsights({
      ...base,
      asOfDate: '2025-12-15',
      periods: [period('p1', '2025-10-01'), period('p2', '2025-10-26'), period('p3', '2025-11-28')],
    });
    expect(result.typicalCycleLength).toBe(29);
    expect(result.confidence).toBe('moderate');
    expect(result.nextPeriodRange?.end).toBe('2025-12-31');
  });

  it('does not extend a completed period beyond its recorded end date', () => {
    const result = calculateCycleInsights({
      ...base,
      asOfDate: '2026-03-04',
      periods: [period('p1', '2026-03-01', '2026-03-02')],
    });
    expect(result.phase).toBe('follicular');
  });

  it('handles dates before the recorded anchor without negative cycle days', () => {
    const result = calculateCycleInsights({
      ...base,
      asOfDate: '2026-02-01',
      periods: [period('p1', '2026-02-10')],
    });
    expect(result.cycleDay).toBeNull();
    expect(result.phase).toBe('unknown');
  });

  it('validates the reference date and cycle preferences', () => {
    expect(() => calculateCycleInsights({ ...base, asOfDate: '2026-02-30', periods: [] })).toThrow(
      'asOfDate',
    );
    expect(() =>
      calculateCycleInsights({ ...base, cycleLengthPreference: 14, periods: [] }),
    ).toThrow('cycleLengthPreference');
    expect(() =>
      calculateCycleInsights({ ...base, periodLengthPreference: 29, periods: [] }),
    ).toThrow('periodLengthPreference');
  });

  it('accepts the shortest and longest plausible cycle lengths and ignores out-of-range intervals', () => {
    const result = calculateCycleInsights({
      ...base,
      periods: [
        period('p1', '2025-01-01'),
        period('too-short', '2025-01-15'),
        period('p2', '2025-01-30'),
        period('p3', '2025-03-31'),
        period('too-long', '2025-05-31'),
      ],
    });
    expect(result.observedCycleLengths).toEqual([15, 60]);
    expect(result.typicalCycleLength).toBe(38);
    expect(result.nextPeriodDate).toBe('2025-07-08');
  });

  it('returns an unknown phase after the predicted date range has passed', () => {
    const result = calculateCycleInsights({
      ...base,
      asOfDate: '2026-04-15',
      periods: [period('p1', '2026-02-01')],
    });
    expect(result.phase).toBe('unknown');
    expect(result.confidence).toBe('low');
    expect(result.confidenceReasons).toContain(
      'The predicted date range has passed; the current phase is uncertain.',
    );
  });

  it('handles leap-year and year-end predictions', () => {
    const leap = calculateCycleInsights({
      ...base,
      asOfDate: '2024-02-20',
      periods: [period('p1', '2024-01-25')],
      lastPeriodStartDate: null,
    });
    expect(leap.nextPeriodDate).toBe('2024-02-22');

    const yearEnd = calculateCycleInsights({
      ...base,
      asOfDate: '2026-12-31',
      periods: [period('p1', '2026-12-20')],
    });
    expect(yearEnd.nextPeriodDate).toBe('2027-01-17');
  });
});
