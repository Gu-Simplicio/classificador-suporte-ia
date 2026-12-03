import { readFileSync } from 'node:fs';
import Database from 'better-sqlite3';
import { fileURLToPath } from 'node:url';

const schemaPath = fileURLToPath(new URL('../../specs/schema.sql', import.meta.url));

export function createDatabase(dbPath) {
  const db = new Database(dbPath);
  db.pragma('foreign_keys = ON');
  db.exec(readFileSync(schemaPath, 'utf8'));
  return db;
}
