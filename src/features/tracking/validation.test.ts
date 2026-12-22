import { emptyDailyLog, validateDailyLogInput, validatePeriodInput } from './validation';

describe('period validation', () => {
  it('accepts valid and ongoing periods', () => {
    expect(validatePeriodInput({ startDate: '2026-03-01', endDate: '2026-03-05' })).toEqual({});
    expect(validatePeriodInput({ startDate: '2026-03-01', endDate: null })).toEqual({});
  });

  it('rejects invalid dates and reversed ranges', () => {
    expect(validatePeriodInput({ startDate: '2026-02-30', endDate: null }).startDate).toBeDefined();
    expect(
      validatePeriodInput({ startDate: '2026-03-05', endDate: '2026-03-01' }).endDate,
    ).toBeDefined();
  });

  it('rejects overlapping periods but allows adjacent periods', () => {
    const existing = [{ id: 'p1', startDate: '2026-03-01', endDate: '2026-03-05' }];
    expect(
      validatePeriodInput({ startDate: '2026-03-04', endDate: '2026-03-07' }, existing).overlap,
    ).toBeDefined();
    expect(
      validatePeriodInput({ startDate: '2026-03-06', endDate: '2026-03-08' }, existing),
    ).toEqual({});
  });

  it('does not allow a new period to overlap an ongoing period', () => {
    const existing = [{ id: 'p1', startDate: '2026-03-01', endDate: null }];
    expect(
      validatePeriodInput({ startDate: '2026-03-10', endDate: null }, existing).overlap,
    ).toBeDefined();
  });

  it('excludes the period being edited from overlap checks', () => {
    const existing = [{ id: 'p1', startDate: '2026-03-01', endDate: '2026-03-05' }];
    expect(
      validatePeriodInput({ startDate: '2026-03-02', endDate: '2026-03-06' }, existing, 'p1'),
    ).toEqual({});
  });
});

describe('daily log validation', () => {
  it('creates an empty optional daily log', () => {
    expect(emptyDailyLog('2026-03-01')).toEqual({
      date: '2026-03-01',
      flow: null,
      mood: null,
      symptoms: [],
      energy: null,
      sleepHours: null,
      sleepQuality: null,
      exerciseNote: null,
      privateNotes: null,
      sexualActivity: null,
    });
  });

  it('accepts an entry with optional values', () => {
    expect(
      validateDailyLogInput({
        ...emptyDailyLog('2026-03-01'),
        flow: 'light',
        mood: 'calm',
        symptoms: ['cramps', 'headache'],
        energy: 3,
        sleepHours: 7.5,
        sleepQuality: 4,
        exerciseNote: 'Walked',
        privateNotes: 'Private note',
        sexualActivity: 'Optional private detail',
      }),
    ).toEqual({});
  });

  it('rejects invalid dates, flow, mood, symptoms and numeric ranges', () => {
    const errors = validateDailyLogInput({
      ...emptyDailyLog('2026-02-30'),
      flow: 'invalid' as never,
      mood: 'invalid' as never,
      symptoms: Array.from({ length: 21 }, () => 'symptom'),
      energy: 6,
      sleepHours: 25,
      sleepQuality: 0,
    });
    expect(Object.keys(errors)).toEqual(
      expect.arrayContaining([
        'date',
        'flow',
        'mood',
        'symptoms',
        'energy',
        'sleepHours',
        'sleepQuality',
      ]),
    );
  });

  it('enforces text limits for optional fields', () => {
    const errors = validateDailyLogInput({
      ...emptyDailyLog('2026-03-01'),
      exerciseNote: 'x'.repeat(281),
      privateNotes: 'x'.repeat(2001),
      sexualActivity: 'x'.repeat(121),
    });
    expect(errors.exerciseNote).toBeDefined();
    expect(errors.privateNotes).toBeDefined();
    expect(errors.sexualActivity).toBeDefined();
  });
});
