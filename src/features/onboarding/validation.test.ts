import {
  getLocalTodayDateOnly,
  isValidDateOnly,
  validateCycleProfileInput,
} from './validation';

const validInput = {
  displayName: 'Taylor',
  cycleLengthPreference: 28,
  periodLengthPreference: 5,
  lastPeriodStartDate: '2026-02-28',
};

describe('cycle profile validation', () => {
  it('accepts the default cycle preferences and an optional date', () => {
    expect(validateCycleProfileInput(validInput, '2026-03-01')).toEqual({});
  });

  it('requires a display name and limits its length', () => {
    expect(validateCycleProfileInput({ ...validInput, displayName: ' ' }).displayName).toBeTruthy();
    expect(
      validateCycleProfileInput({ ...validInput, displayName: 'x'.repeat(61) }).displayName,
    ).toBeTruthy();
  });

  it('validates cycle and period length ranges', () => {
    expect(
      validateCycleProfileInput({ ...validInput, cycleLengthPreference: 14 })
        .cycleLengthPreference,
    ).toBeTruthy();
    expect(
      validateCycleProfileInput({ ...validInput, cycleLengthPreference: 61 })
        .cycleLengthPreference,
    ).toBeTruthy();
    expect(
      validateCycleProfileInput({ ...validInput, periodLengthPreference: 0 })
        .periodLengthPreference,
    ).toBeTruthy();
    expect(
      validateCycleProfileInput({ ...validInput, periodLengthPreference: 16 })
        .periodLengthPreference,
    ).toBeTruthy();
  });

  it('does not allow period duration to exceed cycle length', () => {
    expect(
      validateCycleProfileInput({
        ...validInput,
        cycleLengthPreference: 4,
        periodLengthPreference: 5,
      }).periodLengthPreference,
    ).toBeTruthy();
  });

  it('accepts an omitted last period date', () => {
    expect(
      validateCycleProfileInput({ ...validInput, lastPeriodStartDate: null }, '2026-03-01'),
    ).toEqual({});
  });

  it('rejects invalid and future date-only values', () => {
    expect(
      validateCycleProfileInput({ ...validInput, lastPeriodStartDate: '2026-02-30' }, '2026-03-01')
        .lastPeriodStartDate,
    ).toBeTruthy();
    expect(
      validateCycleProfileInput({ ...validInput, lastPeriodStartDate: '2026-03-02' }, '2026-03-01')
        .lastPeriodStartDate,
    ).toBeTruthy();
    expect(
      validateCycleProfileInput({ ...validInput, lastPeriodStartDate: '03/01/2026' }, '2026-03-01')
        .lastPeriodStartDate,
    ).toBeTruthy();
  });

  it('validates leap days and formats local today without UTC conversion', () => {
    expect(isValidDateOnly('2024-02-29')).toBe(true);
    expect(isValidDateOnly('2025-02-29')).toBe(false);
    expect(getLocalTodayDateOnly(new Date(2026, 0, 2, 23, 30))).toBe('2026-01-02');
  });
});
