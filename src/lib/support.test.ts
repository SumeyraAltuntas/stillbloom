import { expect, test } from '@jest/globals';
import { needsGentleSupport } from './support';

const days = ['2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06']; // last is today
const moods = (...m: (number | null)[]) => m.flatMap((mood, i) => (mood == null ? [] : [{ day: days[i], mood }]));

test('offers support after several heavy days, including today', () => {
  expect(needsGentleSupport(moods(4, 5, null, 4), days)).toBe(true);
  expect(needsGentleSupport(moods(5, 5, 5, 5), days)).toBe(true);
});

test('stays quiet when today feels lighter', () => {
  expect(needsGentleSupport(moods(5, 5, 5, 2), days)).toBe(false);
});

test('stays quiet after just one or two hard days', () => {
  expect(needsGentleSupport(moods(1, 2, 5, 5), days)).toBe(false);
  expect(needsGentleSupport(moods(null, null, null, 5), days)).toBe(false);
});
