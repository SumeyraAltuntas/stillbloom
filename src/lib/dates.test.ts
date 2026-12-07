import { expect, test } from '@jest/globals';
import { addDays, dayKey, lastNDays } from './dates';

// Run in a time zone with daylight saving, so clock changes are exercised.
process.env.TZ = 'America/New_York';

test('a local day is the calendar date where the person is, not UTC', () => {
  // 11:30pm in New York is already the next day in UTC.
  expect(dayKey(new Date('2026-06-01T23:30:00-04:00'))).toBe('2026-06-01');
});

test('days step by calendar date across the spring clock change', () => {
  const before = new Date('2026-03-07T23:30:00-05:00'); // the night before clocks spring forward
  expect([1, 2].map((n) => dayKey(addDays(before, n)))).toEqual(['2026-03-08', '2026-03-09']);
});

test('the last week has seven distinct days across the autumn clock change', () => {
  const days = lastNDays(7, new Date('2026-11-04T00:30:00-05:00')).map((d) => dayKey(d));
  expect(days).toEqual(['2026-10-29', '2026-10-30', '2026-10-31', '2026-11-01', '2026-11-02', '2026-11-03', '2026-11-04']);
});
