import { calculateCycleInsights } from '@/features/cycles/cycleEngine';
import {
  formatMonthLabel,
  getCalendarDayMarkers,
  getMonthGridDates,
  isDateInMonth,
  shiftMonth,
} from './calendarUtils';

describe('calendar date helpers', () => {
  it('builds a six-week Sunday-first grid around the selected month', () => {
    const dates = getMonthGridDates('2026-03-12');
    expect(dates).toHaveLength(42);
    expect(dates[0]).toBe('2026-03-01');
    expect(dates[41]).toBe('2026-04-11');
  });

  it('handles months that begin later in the week and leap February', () => {
    const march = getMonthGridDates('2025-03-01');
    expect(march[0]).toBe('2025-02-23');
    const february = getMonthGridDates('2024-02-01');
    expect(february[0]).toBe('2024-01-28');
    expect(february).toContain('2024-02-29');
  });

  it('shifts months across year boundaries', () => {
    expect(shiftMonth('2026-12-22', 1)).toBe('2027-01-01');
    expect(shiftMonth('2027-01-01', -1)).toBe('2026-12-01');
  });

  it('formats month labels and identifies outside-month dates', () => {
    expect(formatMonthLabel('2026-03-01')).toBe('March 2026');
    expect(isDateInMonth('2026-02-28', '2026-03-01')).toBe(false);
    expect(isDateInMonth('2026-03-31', '2026-03-01')).toBe(true);
  });

  it('distinguishes actual periods, predicted periods, fertile window, ovulation and logs', () => {
    const insights = calculateCycleInsights({
      periods: [{ id: 'p1', startDate: '2026-03-01', endDate: '2026-03-05' }],
      cycleLengthPreference: 28,
      periodLengthPreference: 5,
      asOfDate: '2026-03-10',
    });
    const actual = getCalendarDayMarkers(
      '2026-03-03',
      insights.actualPeriods,
      insights,
      [],
      '2026-03-10',
    );
    expect(actual.actualPeriod).toBe(true);
    expect(actual.predictedPeriod).toBe(false);

    const predicted = getCalendarDayMarkers(
      '2026-03-29',
      insights.actualPeriods,
      insights,
      ['2026-03-29'],
      '2026-03-10',
    );
    expect(predicted.predictedPeriod).toBe(true);
    expect(predicted.hasLog).toBe(true);

    const fertile = getCalendarDayMarkers(
      '2026-03-15',
      insights.actualPeriods,
      insights,
      [],
      '2026-03-10',
    );
    expect(fertile.fertileWindow).toBe(true);
    expect(fertile.ovulation).toBe(true);
  });

  it('rejects invalid month inputs', () => {
    expect(() => getMonthGridDates('2026-02-30')).toThrow();
    expect(() => shiftMonth('bad', 1)).toThrow();
  });
});
