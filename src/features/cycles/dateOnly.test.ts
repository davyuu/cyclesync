import { addDays, differenceInDays, isDateOnly, median } from './dateOnly';

describe('date-only calendar utilities', () => {
  it('validates real calendar dates including leap days', () => {
    expect(isDateOnly('2024-02-29')).toBe(true);
    expect(isDateOnly('2025-02-29')).toBe(false);
    expect(isDateOnly('2026-13-01')).toBe(false);
    expect(isDateOnly('2026-2-01')).toBe(false);
    expect(isDateOnly('0000-01-01')).toBe(false);
  });

  it('adds days across leap day and year boundaries without local timezone shifts', () => {
    expect(addDays('2024-02-28', 1)).toBe('2024-02-29');
    expect(addDays('2024-02-29', 1)).toBe('2024-03-01');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2027-01-01', -1)).toBe('2026-12-31');
  });

  it('calculates calendar-day differences', () => {
    expect(differenceInDays('2024-03-01', '2024-02-28')).toBe(2);
    expect(differenceInDays('2027-01-01', '2026-12-31')).toBe(1);
  });

  it('rejects malformed arithmetic inputs', () => {
    expect(() => addDays('2026-02-30', 1)).toThrow();
    expect(() => addDays('2026-02-01', 1.5)).toThrow();
    expect(() => differenceInDays('bad', '2026-01-01')).toThrow();
  });

  it('returns a median for odd and even collections and null for no values', () => {
    expect(median([28, 30, 29])).toBe(29);
    expect(median([28, 30])).toBe(29);
    expect(median([])).toBeNull();
  });
});
