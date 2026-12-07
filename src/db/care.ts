import type { SQLiteDatabase } from 'expo-sqlite';
import { addDays, dayKey } from '@/lib/dates';
import { upcomingEvents, type EventFull } from './events';
import { listLetters, type Letter } from './letters';

export type CareTask = { id: number; title: string; recipient: string | null; due_at: string | null; done: number };
export type Contact = { id: number; name: string; role: string | null; phone: string | null; is_backup: number; notes: string | null };
export type Boundary = { id: number; text: string };
export type Checkin = { id: number; day: string; kind: string; data: string | null; created_at: string };

export type Wellbeing = { energy: number; stress: number; support: number };
export type WeeklyReview = { energy: string; support: string; forMe: string; need: string };

export type CareData = {
  tasks: CareTask[];
  contacts: Contact[];
  boundaries: Boundary[];
  careEvents: EventFull[];
  myEvents: EventFull[];
  restEvents: EventFull[];
  todayWellbeing: Wellbeing | null;
  lastReview: { day: string; data: WeeklyReview } | null;
  lastBurnout: { day: string; count: number } | null;
  journal: Letter[];
};

function parse<T>(s: string | null): T | null {
  if (!s) return null;
  try {
    return JSON.parse(s) as T;
  } catch {
    return null;
  }
}

export async function loadCare(db: SQLiteDatabase): Promise<CareData> {
  const [tasks, contacts, boundaries, careEvents, myEvents, restEvents, journal] = await Promise.all([
    db.getAllAsync<CareTask>('SELECT * FROM care_tasks ORDER BY done, due_at IS NULL, due_at, id DESC'),
    db.getAllAsync<Contact>('SELECT * FROM contacts ORDER BY is_backup DESC, name COLLATE NOCASE'),
    db.getAllAsync<Boundary>('SELECT id, text FROM boundaries ORDER BY id'),
    upcomingEvents(db, ['caregiving'], 6),
    upcomingEvents(db, ['selfcare'], 6),
    upcomingEvents(db, ['rest'], 6),
    listLetters(db, { kind: 'care_journal', preview: true }),
  ]);
  const wb = await db.getFirstAsync<Checkin>("SELECT * FROM checkins WHERE kind = 'wellbeing' AND day = ? ORDER BY id DESC LIMIT 1", dayKey());
  const review = await db.getFirstAsync<Checkin>("SELECT * FROM checkins WHERE kind = 'weekly_review' ORDER BY id DESC LIMIT 1");
  const burnout = await db.getFirstAsync<Checkin>("SELECT * FROM checkins WHERE kind = 'burnout' ORDER BY id DESC LIMIT 1");
  const reviewData = review ? parse<WeeklyReview>(review.data) : null;
  const burnoutData = burnout ? parse<{ count: number }>(burnout.data) : null;
  return {
    tasks,
    contacts,
    boundaries,
    careEvents,
    myEvents,
    restEvents,
    todayWellbeing: wb ? parse<Wellbeing>(wb.data) : null,
    lastReview: review && reviewData ? { day: review.day, data: reviewData } : null,
    lastBurnout: burnout && burnoutData ? { day: burnout.day, count: burnoutData.count } : null,
    journal,
  };
}

export async function saveCheckin(db: SQLiteDatabase, kind: 'wellbeing' | 'weekly_review' | 'burnout', data: object) {
  const day = dayKey();
  if (kind === 'wellbeing') {
    // One statement: the database keeps a single wellbeing check-in per day and replaces it in
    // place, so a failed save always leaves the earlier answer.
    await db.runAsync(
      `INSERT INTO checkins (day, kind, data) VALUES (?, 'wellbeing', ?)
       ON CONFLICT(day) WHERE kind = 'wellbeing' DO UPDATE SET data = excluded.data`,
      day,
      JSON.stringify(data),
    );
    return;
  }
  await db.runAsync('INSERT INTO checkins (day, kind, data) VALUES (?, ?, ?)', day, kind, JSON.stringify(data));
}

export function reviewDue(last: { day: string } | null) {
  if (!last) return true;
  return last.day <= dayKey(addDays(new Date(), -7));
}

// Tasks
export type TaskDraft = { id?: number; title: string; recipient: string; due: Date | null };
export function validateTask(d: TaskDraft) {
  if (!d.title.trim()) return 'What needs doing?';
  if (d.title.length > 120) return 'Keep it under 120 characters.';
  if (d.recipient.length > 60) return 'Keep the name under 60 characters.';
  return null;
}
export async function saveTask(db: SQLiteDatabase, d: TaskDraft) {
  const args = [d.title.trim(), d.recipient.trim() || null, d.due ? d.due.toISOString() : null] as const;
  if (d.id != null) await db.runAsync('UPDATE care_tasks SET title = ?, recipient = ?, due_at = ? WHERE id = ?', ...args, d.id);
  else await db.runAsync('INSERT INTO care_tasks (title, recipient, due_at) VALUES (?, ?, ?)', ...args);
}
export async function toggleTask(db: SQLiteDatabase, id: number, done: boolean) {
  await db.runAsync('UPDATE care_tasks SET done = ? WHERE id = ?', done ? 1 : 0, id);
}
export async function deleteTask(db: SQLiteDatabase, id: number) {
  await db.runAsync('DELETE FROM care_tasks WHERE id = ?', id);
}
export async function clearDoneTasks(db: SQLiteDatabase) {
  await db.runAsync('DELETE FROM care_tasks WHERE done = 1');
}

// Contacts
export type ContactDraft = { id?: number; name: string; role: string; phone: string; isBackup: boolean; notes: string };
export function validateContact(d: ContactDraft) {
  if (!d.name.trim()) return 'Add a name.';
  if (d.name.length > 60 || d.role.length > 60) return 'Keep names and roles under 60 characters.';
  if (d.phone && !/^[0-9+()\-.\s]{3,25}$/.test(d.phone.trim())) return 'That phone number looks unusual. Use digits, spaces, + or -.';
  return null;
}
export async function saveContact(db: SQLiteDatabase, d: ContactDraft) {
  const args = [d.name.trim(), d.role.trim() || null, d.phone.trim() || null, d.isBackup ? 1 : 0, d.notes.trim() || null] as const;
  if (d.id != null) await db.runAsync('UPDATE contacts SET name = ?, role = ?, phone = ?, is_backup = ?, notes = ? WHERE id = ?', ...args, d.id);
  else await db.runAsync('INSERT INTO contacts (name, role, phone, is_backup, notes) VALUES (?, ?, ?, ?, ?)', ...args);
}
export async function deleteContact(db: SQLiteDatabase, id: number) {
  await db.runAsync('DELETE FROM contacts WHERE id = ?', id);
}

// Boundaries
export async function addBoundary(db: SQLiteDatabase, text: string) {
  await db.runAsync('INSERT INTO boundaries (text) VALUES (?)', text.trim());
}
export async function deleteBoundary(db: SQLiteDatabase, id: number) {
  await db.runAsync('DELETE FROM boundaries WHERE id = ?', id);
}

export const boundaryIdeas = [
  'It is okay to say no, or not yet.',
  'I don’t have to answer every call right away.',
  'Asking for help is a strength, not a failure.',
  'I take a real lunch break. Plates, not paper towels.',
  'One evening a week is mine, all mine.',
  'I can love someone and still love my own space.',
];

// Burnout reflection: these are signs to notice, never a diagnosis.
export const burnoutSigns = [
  'I feel tired even after resting',
  'I have stopped doing things I used to enjoy',
  'I feel irritable, resentful or numb more often',
  'My sleep has changed a lot',
  'I am getting sick more often',
  'I have been skipping my own health appointments',
  'I feel alone in this',
  'I feel guilty when I take time for myself',
  'I am using food, alcohol or screens to cope more than usual',
  'I feel hopeless or trapped',
];
