/// <reference types="node" />
import type { SQLiteDatabase } from 'expo-sqlite';
// Node's built-in SQLite (the same engine the iPhone uses), so database tests run real SQL.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { DatabaseSync } = require('node:sqlite') as typeof import('node:sqlite');

type Param = string | number | null;
const plain = <T,>(row: unknown) => (row ? ({ ...(row as object) } as T) : null);

/** An in-memory database with the same async API the app uses from expo-sqlite. */
export function testDb(): SQLiteDatabase {
  const db = new DatabaseSync(':memory:');
  const args = (params: unknown[]) => (params.length === 1 && Array.isArray(params[0]) ? params[0] : params) as Param[];
  const api = {
    async execAsync(sql: string) {
      db.exec(sql);
    },
    async runAsync(sql: string, ...params: unknown[]) {
      const r = db.prepare(sql).run(...args(params));
      return { lastInsertRowId: Number(r.lastInsertRowid), changes: Number(r.changes) };
    },
    async getFirstAsync<T>(sql: string, ...params: unknown[]) {
      return plain<T>(db.prepare(sql).get(...args(params)));
    },
    async getAllAsync<T>(sql: string, ...params: unknown[]) {
      return db.prepare(sql).all(...args(params)).map((r) => plain<T>(r) as T);
    },
    async withTransactionAsync(task: () => Promise<void>) {
      db.exec('BEGIN');
      try {
        await task();
        db.exec('COMMIT');
      } catch (e) {
        db.exec('ROLLBACK');
        throw e;
      }
    },
  };
  return api as unknown as SQLiteDatabase;
}
