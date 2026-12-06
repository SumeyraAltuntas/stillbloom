import { expect, test } from '@jest/globals';
import { nextOpenPeriod, openEarlier } from './rituals';

const rituals = [
  { period: 'morning', done: 1 },
  { period: 'afternoon', done: 0 },
  { period: 'evening', done: 0 },
];

test('the plant points to the current part of the day first', () => {
  expect(nextOpenPeriod(rituals, 'evening')).toBe('evening');
  expect(nextOpenPeriod(rituals, 'morning')).toBe('afternoon');
  expect(nextOpenPeriod(rituals.map((r) => ({ ...r, done: 1 })), 'morning')).toBeNull();
});

test('only earlier, still-open parts of today are pointed back to', () => {
  expect(openEarlier(rituals, 'evening', 'evening')).toEqual([{ period: 'afternoon', open: 1 }]);
  expect(openEarlier(rituals, 'morning', 'morning')).toEqual([]);
});
