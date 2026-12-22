export type CycleProfileInput = {
  displayName: string;
  cycleLengthPreference: number;
  periodLengthPreference: number;
  lastPeriodStartDate: string | null;
};

export type CycleProfileErrors = Partial<Record<keyof CycleProfileInput, string>>;

export function getLocalTodayDateOnly(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function isValidDateOnly(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export function validateCycleProfileInput(
  input: CycleProfileInput,
  today = getLocalTodayDateOnly(),
): CycleProfileErrors {
  const errors: CycleProfileErrors = {};
  const displayName = input.displayName.trim();

  if (!displayName) {
    errors.displayName = 'Enter a name to continue.';
  } else if (displayName.length > 60) {
    errors.displayName = 'Use 60 characters or fewer.';
  }

  if (
    !Number.isInteger(input.cycleLengthPreference) ||
    input.cycleLengthPreference < 15 ||
    input.cycleLengthPreference > 60
  ) {
    errors.cycleLengthPreference = 'Choose a cycle length from 15 to 60 days.';
  }

  if (
    !Number.isInteger(input.periodLengthPreference) ||
    input.periodLengthPreference < 1 ||
    input.periodLengthPreference > 15
  ) {
    errors.periodLengthPreference = 'Choose a period length from 1 to 15 days.';
  } else if (input.periodLengthPreference > input.cycleLengthPreference) {
    errors.periodLengthPreference = 'Period length cannot exceed cycle length.';
  }

  if (input.lastPeriodStartDate) {
    if (!isValidDateOnly(input.lastPeriodStartDate)) {
      errors.lastPeriodStartDate = 'Enter a valid date in YYYY-MM-DD format.';
    } else if (input.lastPeriodStartDate > today) {
      errors.lastPeriodStartDate = 'The last period date cannot be in the future.';
    }
  }

  return errors;
}
