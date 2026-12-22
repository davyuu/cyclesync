import { addDays, isDateOnly } from '@/features/cycles/dateOnly';
import type { CycleInsights, PeriodRecord } from '@/features/cycles/cycleEngine';

export type CalendarDayMarkers = {
  actualPeriod: boolean;
  predictedPeriod: boolean;
  fertileWindow: boolean;
  ovulation: boolean;
  hasLog: boolean;
};

export function shiftMonth(dateOnly: string, amount: number): string {
  if (!isDateOnly(dateOnly) || !Number.isInteger(amount)) {
    throw new Error('A valid date and whole number of months are required.');
  }
  const [year, month] = dateOnly.split('-').map(Number);
  const date = new Date(0);
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCFullYear(year, month - 1 + amount, 1);
  return [
    String(date.getUTCFullYear()).padStart(4, '0'),
    String(date.getUTCMonth() + 1).padStart(2, '0'),
    '01',
  ].join('-');
}

export function getMonthGridDates(monthDate: string): string[] {
  if (!isDateOnly(monthDate)) throw new Error('monthDate must be a valid YYYY-MM-DD date.');
  const firstDay = `${monthDate.slice(0, 7)}-01`;
  const weekday = new Date(`${firstDay}T00:00:00.000Z`).getUTCDay();
  const gridStart = addDays(firstDay, -weekday);
  return Array.from({ length: 42 }, (_, index) => addDays(gridStart, index));
}

export function isDateInMonth(date: string, monthDate: string): boolean {
  return date.slice(0, 7) === monthDate.slice(0, 7);
}

export function getCalendarDayMarkers(
  date: string,
  periods: PeriodRecord[],
  insights: CycleInsights,
  loggedDates: string[],
  asOfDate: string,
): CalendarDayMarkers {
  const actualPeriod = periods.some((period) => {
    if (date < period.startDate) return false;
    const endDate = period.endDate ?? asOfDate;
    return date <= endDate;
  });
  const predictedEnd =
    insights.nextPeriodDate && insights.typicalPeriodLength
      ? addDays(insights.nextPeriodDate, insights.typicalPeriodLength - 1)
      : null;
  const predictedPeriod = Boolean(
    !actualPeriod &&
      insights.nextPeriodDate &&
      predictedEnd &&
      date >= insights.nextPeriodDate &&
      date <= predictedEnd,
  );
  const fertileWindow = Boolean(
    insights.fertileWindow &&
      date >= insights.fertileWindow.start &&
      date <= insights.fertileWindow.end,
  );
  return {
    actualPeriod,
    predictedPeriod,
    fertileWindow,
    ovulation: date === insights.estimatedOvulationDate,
    hasLog: loggedDates.includes(date),
  };
}

export function formatMonthLabel(monthDate: string): string {
  if (!isDateOnly(monthDate)) throw new Error('monthDate must be a valid YYYY-MM-DD date.');
  const date = new Date(`${monthDate.slice(0, 7)}-01T00:00:00.000Z`);
  return new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
    date,
  );
}
