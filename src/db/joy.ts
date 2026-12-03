import type { SQLiteDatabase } from 'expo-sqlite';
import type { JoyStatus } from '@/content/kinds';
import { getSetting, setSetting } from './home';

export type JoyItem = {
  id: number;
  title: string;
  category: string;
  status: JoyStatus;
  notes: string | null;
  cost: number | null;
  memory: string | null;
  completed_at: string | null;
  created_at: string;
  event_id: number | null;
  event_start: string | null;
};

export type JoyDraft = {
  id?: number;
  title: string;
  category: string;
  status: JoyStatus;
  notes: string;
  cost: number | null;
  memory: string;
  when: Date | null;
};

export type JoyData = {
  items: JoyItem[];
  budget: number | null;
  spentThisMonth: number;
  completedThisMonth: number;
};

function monthStart(d = new Date()) {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

export async function loadJoy(db: SQLiteDatabase): Promise<JoyData> {
  const items = await db.getAllAsync<JoyItem>(
    `SELECT j.*, e.id AS event_id, e.start_at AS event_start
       FROM joy_items j
       LEFT JOIN events e ON e.id = (SELECT id FROM events WHERE joy_item_id = j.id ORDER BY start_at DESC LIMIT 1)
      ORDER BY
        CASE j.status WHEN 'planned' THEN 0 WHEN 'idea' THEN 1 WHEN 'postponed' THEN 2 ELSE 3 END,
        e.start_at IS NULL, e.start_at, j.completed_at DESC, j.created_at DESC`,
  );
  const budgetRaw = await getSetting(db, 'joy_budget');
  const start = monthStart().toISOString();
  const spent = await db.getFirstAsync<{ s: number | null; n: number }>(
    "SELECT SUM(cost) AS s, COUNT(*) AS n FROM joy_items WHERE status = 'completed' AND completed_at >= ?",
    start,
  );
  return {
    items,
    budget: budgetRaw ? Number(budgetRaw) : null,
    spentThisMonth: spent?.s ?? 0,
    completedThisMonth: spent?.n ?? 0,
  };
}

export function validateJoy(d: JoyDraft): string | null {
  if (!d.title.trim()) return 'Give it a name, however small.';
  if (d.title.trim().length > 80) return 'Keep the name under 80 characters.';
  if (d.notes.length > 2000 || d.memory.length > 4000) return 'That is a little long. Try trimming the notes.';
  return null;
}

/** Saves the item and keeps its calendar event in sync with the chosen date. */
export async function saveJoy(db: SQLiteDatabase, d: JoyDraft, existingEventId: number | null): Promise<void> {
  let status = d.status;
  if (d.when && status === 'idea') status = 'planned';

  await db.withTransactionAsync(async () => {
    let id = d.id;
    const completedAt = status === 'completed' ? new Date().toISOString() : null;
    if (id != null) {
      const prev = await db.getFirstAsync<{ status: string; completed_at: string | null }>(
        'SELECT status, completed_at FROM joy_items WHERE id = ?', id,
      );
      const keepCompletedAt = prev?.status === 'completed' && status === 'completed' ? prev.completed_at : completedAt;
      await db.runAsync(
        'UPDATE joy_items SET title = ?, category = ?, status = ?, notes = ?, cost = ?, memory = ?, completed_at = ? WHERE id = ?',
        d.title.trim(), d.category, status, d.notes.trim() || null, d.cost, d.memory.trim() || null, keepCompletedAt, id,
      );
    } else {
      const r = await db.runAsync(
        'INSERT INTO joy_items (title, category, status, notes, cost, memory, completed_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
        d.title.trim(), d.category, status, d.notes.trim() || null, d.cost, d.memory.trim() || null, completedAt,
      );
      id = r.lastInsertRowId;
    }

    if (d.when) {
      if (existingEventId != null) {
        await db.runAsync('UPDATE events SET title = ?, start_at = ? WHERE id = ?', d.title.trim(), d.when.toISOString(), existingEventId);
      } else {
        await db.runAsync(
          "INSERT INTO events (title, kind, start_at, joy_item_id) VALUES (?, 'joy', ?, ?)",
          d.title.trim(), d.when.toISOString(), id,
        );
      }
    } else if (existingEventId != null && status !== 'completed') {
      // Date cleared: remove it from the calendar. Completed items keep their date as a memory.
      await db.runAsync('DELETE FROM events WHERE id = ?', existingEventId);
    }
  });
}

export async function setJoyStatus(db: SQLiteDatabase, id: number, status: JoyStatus) {
  await db.runAsync(
    'UPDATE joy_items SET status = ?, completed_at = ? WHERE id = ?',
    status, status === 'completed' ? new Date().toISOString() : null, id,
  );
}

export async function deleteJoy(db: SQLiteDatabase, id: number) {
  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM events WHERE joy_item_id = ?', id);
    await db.runAsync('DELETE FROM joy_items WHERE id = ?', id);
  });
}

export async function setBudget(db: SQLiteDatabase, amount: number | null) {
  await setSetting(db, 'joy_budget', amount == null ? '' : String(amount));
}
