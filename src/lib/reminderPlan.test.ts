import { describe, expect, test } from '@jest/globals';
import { defaultPrefs, MAX_PENDING, planEvents, planReminders, planRoutine, sanitizePrefs, type ReminderPrefs } from './reminderPlan';

const on = (patch: Partial<ReminderPrefs>): ReminderPrefs => ({ ...defaultPrefs, ...patch });
const now = new Date('2026-12-06T12:00:00Z');

describe('event reminders', () => {
  const prefs = on({ events: { on: true, minutesBefore: 30 } });
  const events = [
    { kind: 'selfcare', start_at: '2026-12-06T15:00:00Z' },
    { kind: 'caregiving', start_at: '2026-12-07T09:00:00Z' },
    { kind: 'joy', start_at: '2026-12-08T10:00:00Z' },
  ];

  test('never reveal what the event is on the lock screen', () => {
    const plan = planEvents(prefs, events, now);
    expect(plan).toHaveLength(3);
    expect(plan.map((p) => p.body)).toEqual([
      'Something on your calendar in 30 minutes.',
      'Something on your calendar in 30 minutes.',
      'Something lovely is coming up soon.',
    ]);
  });

  test('arrive the chosen time before the event', () => {
    const [first] = planEvents(prefs, events, now);
    expect(first.trigger).toEqual({ kind: 'date', date: new Date('2026-12-06T14:30:00Z') });
  });

  test('skip events whose reminder time has passed, or with unreadable dates', () => {
    const plan = planEvents(prefs, [{ kind: 'rest', start_at: '2026-12-06T12:10:00Z' }, { kind: 'rest', start_at: 'not a date' }], now);
    expect(plan).toHaveLength(0);
  });

  test('are off unless turned on', () => {
    expect(planEvents(defaultPrefs, events, now)).toHaveLength(0);
  });
});

test('break reminders start one interval after the day begins', () => {
  const plan = planRoutine(on({ breaks: { on: true, everyHours: 3, from: 9, to: 18 } }));
  expect(plan.map((p) => p.trigger)).toEqual([
    { kind: 'daily', hour: 12, minute: 0 },
    { kind: 'daily', hour: 15, minute: 0 },
  ]);
});

test('never schedules more than iOS allows', () => {
  const many = Array.from({ length: 200 }, (_, i) => ({ kind: 'rest', start_at: new Date(now.getTime() + (i + 1) * 3600000).toISOString() }));
  const prefs = on({ events: { on: true, minutesBefore: 15 }, water: { on: true }, meals: { on: true } });
  expect(planReminders(prefs, many, now)).toHaveLength(MAX_PENDING);
});

describe('sanitizePrefs', () => {
  test('keeps valid saved settings', () => {
    const saved = on({ morning: { on: true, hour: 7, minute: 15 } });
    expect(sanitizePrefs(JSON.parse(JSON.stringify(saved)))).toEqual(saved);
  });

  test('a zero or odd break interval falls back to a safe default (no endless loop)', () => {
    const p = sanitizePrefs({ breaks: { on: true, everyHours: 0, from: 9, to: 18 } });
    expect(p.breaks.everyHours).toBe(3);
    expect(planRoutine(p).length).toBeLessThan(10);
  });

  test.each([null, 'text', 42, [], { morning: { hour: 99, minute: -5 } }, { breaks: { from: 20, to: 8 } }])(
    'repairs malformed settings: %p',
    (raw) => {
      const p = sanitizePrefs(raw);
      expect(p.morning.hour).toBeGreaterThanOrEqual(0);
      expect(p.morning.hour).toBeLessThanOrEqual(23);
      expect(p.breaks.from).toBeLessThan(p.breaks.to);
    },
  );
});

test('a sensitive appointment title never reaches a reminder', () => {
  const prefs = on({ events: { on: true, minutesBefore: 15 } });
  const event = { kind: 'selfcare', start_at: '2026-12-06T16:00:00Z', title: 'Oncology: chemo session 3' } as { kind: string; start_at: string };
  const [reminder] = planReminders(prefs, [event], now);
  expect(JSON.stringify(reminder)).not.toMatch(/Oncology|chemo/i);
  expect(reminder.body).toBe('Something on your calendar in 15 minutes.');
});
