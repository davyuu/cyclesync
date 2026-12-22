export type DateOnly = string & { readonly __dateOnly: unique symbol };

const DATE_ONLY_PATTERN = /^(\\d{4})-(\\d{2})-(\\d{2})$/;

export function isDateOnly(value: string): value is DateOnly {
  const match = DATE_ONLY_PATTERN.exec(value);
  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1 || month < 1 || month > 12 || day < 1 || day > 31) return false;

  const date = new Date(0);
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCFullYear(year, month - 1, day);
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function toEpochDay(value: DateOnly): number {
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(0);
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCFullYear(year, month - 1, day);
  return Math.floor(date.getTime() / 86_400_000);
}

function fromEpochDay(value: number): DateOnly {
  const date = new Date(value * 86_400_000);
  const year = String(date.getUTCFullYear()).padStart(4, '0');
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}` as DateOnly;
}

export function addDays(value: string, days: number): DateOnly {
  if (!isDateOnly(value) || !Number.isInteger(days)) {
    throw new Error('A valid date-only value and whole number of days are required.');
  }
  return fromEpochDay(toEpochDay(value) + days);
}

export function differenceInDays(later: string, earlier: string): number {
  if (!isDateOnly(later) || !isDateOnly(earlier)) {
    throw new Error('Both values must be valid YYYY-MM-DD dates.');
  }
  return toEpochDay(later) - toEpochDay(earlier);
}

export function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[middle - 1] + sorted[middle]) / 2
    : sorted[middle];
}
