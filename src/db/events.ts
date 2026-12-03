import type { SQLiteDatabase } from 'expo-sqlite';
import type { EventKind } from '@/content/kinds';

export type EventFull = {
  id: number;
  title: string;
  kind: EventKind;
  start_at: string; // ISO UTC
  end_at: string | null;
  notes: string | null;
  joy_item_id: number | null;
};

export type EventDraft = {
  id?: number;
  title: string;
  kind: EventKind;
  start: Date;
  end: Date | null;
  notes: string;
  joyItemId?: number | null;
};

export function validateEvent(d: EventDraft): string | null {
  if (!d.title.trim()) return 'Give it a short name.';
  if (d.title.trim().length > 80) return 'Keep the name under 80 characters.';
  if (d.end && d.end.getTime() <= d.start.getTime()) return 'The end time needs to be after the start.';
  if (d.notes.length > 2000) return 'Notes can be up to 2,000 characters.';
  return null;
}

export async function saveEvent(db: SQLiteDatabase, d: EventDraft): Promise<number> {
  const args = [d.title.trim(), d.kind, d.start.toISOString(), d.end ? d.end.toISOString() : null, d.notes.trim() || null, d.joyItemId ?? null] as const;
  if (d.id != null) {
    await db.runAsync('UPDATE events SET title = ?, kind = ?, start_at = ?, end_at = ?, notes = ?, joy_item_id = ? WHERE id = ?', ...args, d.id);
    return d.id;
  }
  const r = await db.runAsync('INSERT INTO events (title, kind, start_at, end_at, notes, joy_item_id) VALUES (?, ?, ?, ?, ?, ?)', ...args);
  return r.lastInsertRowId;
}

export async function deleteEvent(db: SQLiteDatabase, id: number) {
  await db.runAsync('DELETE FROM events WHERE id = ?', id);
}

export async function getEvent(db: SQLiteDatabase, id: number) {
  return db.getFirstAsync<EventFull>('SELECT * FROM events WHERE id = ?', id);
}

/** Events whose start falls in [from, to). Times are compared as UTC ISO strings. */
export async function eventsBetween(db: SQLiteDatabase, from: Date, to: Date, kinds?: EventKind[]) {
  if (kinds && kinds.length) {
    const ph = kinds.map(() => '?').join(',');
    return db.getAllAsync<EventFull>(
      `SELECT * FROM events WHERE start_at >= ? AND start_at < ? AND kind IN (${ph}) ORDER BY start_at`,
      from.toISOString(), to.toISOString(), ...kinds,
    );
  }
  return db.getAllAsync<EventFull>(
    'SELECT * FROM events WHERE start_at >= ? AND start_at < ? ORDER BY start_at',
    from.toISOString(), to.toISOString(),
  );
}

export async function upcomingEvents(db: SQLiteDatabase, kinds: EventKind[], limit = 5) {
  const ph = kinds.map(() => '?').join(',');
  return db.getAllAsync<EventFull>(
    `SELECT * FROM events WHERE start_at >= ? AND kind IN (${ph}) ORDER BY start_at LIMIT ?`,
    new Date().toISOString(), ...kinds, limit,
  );
}

export function toDraft(e: EventFull): EventDraft {
  return {
    id: e.id,
    title: e.title,
    kind: e.kind,
    start: new Date(e.start_at),
    end: e.end_at ? new Date(e.end_at) : null,
    notes: e.notes ?? '',
    joyItemId: e.joy_item_id,
  };
}

export function newDraft(kind: EventKind, title = '', start?: Date): EventDraft {
  const s = start ? new Date(start) : new Date();
  if (!start) {
    s.setMinutes(0, 0, 0);
    s.setHours(Math.min(s.getHours() + 1, 23));
  }
  return { title, kind, start: s, end: null, notes: '' };
}
