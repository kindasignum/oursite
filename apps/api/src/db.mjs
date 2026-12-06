// SQLite через встроенный модуль Node (node:sqlite): ни npm-пакетов, ни компиляции.
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';

export function openDb(dir) {
  fs.mkdirSync(dir, { recursive: true });
  const db = new DatabaseSync(path.join(dir, 'kitchen.db'));
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS households(
      id TEXT PRIMARY KEY, code TEXT UNIQUE NOT NULL, created_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS users(
      id TEXT PRIMARY KEY, email TEXT UNIQUE NOT NULL, name TEXT NOT NULL,
      gender TEXT NOT NULL DEFAULT 'm', pass TEXT NOT NULL,
      household_id TEXT NOT NULL REFERENCES households(id), created_at INTEGER NOT NULL);
    -- общие данные пары: recipes, menu, pantry, shop, ny, nutdata
    CREATE TABLE IF NOT EXISTS hstate(
      household_id TEXT NOT NULL, key TEXT NOT NULL, value TEXT NOT NULL,
      version INTEGER NOT NULL, updated_at INTEGER NOT NULL, updated_by TEXT,
      PRIMARY KEY(household_id, key));
    -- личные данные: prefs (избранное, оценки), nut (цель и дневник КБЖУ)
    CREATE TABLE IF NOT EXISTS ustate(
      user_id TEXT NOT NULL, key TEXT NOT NULL, value TEXT NOT NULL,
      version INTEGER NOT NULL, updated_at INTEGER NOT NULL,
      PRIMARY KEY(user_id, key));
    CREATE TABLE IF NOT EXISTS media(
      id TEXT PRIMARY KEY, household_id TEXT NOT NULL, ext TEXT NOT NULL, created_at INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS users_household ON users(household_id);
  `);
  return db;
}
