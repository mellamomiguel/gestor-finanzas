import { openDatabaseSync, SQLiteDatabase } from 'expo-sqlite';

import { DEFAULT_CATEGORIES } from '@/src/constants/finance';
import { createId } from '@/src/utils/id';

let database: SQLiteDatabase | null = null;

const INITIAL_SCHEMA = `
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS accounts (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    type TEXT NOT NULL CHECK(type IN ('available', 'savings')),
    initial_balance_cents INTEGER NOT NULL DEFAULT 0,
    is_archived INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS categories (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    icon TEXT,
    sort_order INTEGER NOT NULL DEFAULT 0,
    is_system INTEGER NOT NULL DEFAULT 0,
    is_archived INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS transactions (
    id TEXT PRIMARY KEY NOT NULL,
    type TEXT NOT NULL CHECK(type IN ('income', 'expense', 'salary', 'investment', 'transfer')),
    amount_cents INTEGER NOT NULL CHECK(amount_cents > 0),
    direction TEXT CHECK(direction IN ('in', 'out')),
    account_id TEXT,
    destination_account_id TEXT,
    category_id TEXT,
    title TEXT,
    note TEXT,
    occurred_on TEXT NOT NULL,
    recurring_rule_id TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY(account_id) REFERENCES accounts(id),
    FOREIGN KEY(destination_account_id) REFERENCES accounts(id),
    FOREIGN KEY(category_id) REFERENCES categories(id)
  );

  CREATE TABLE IF NOT EXISTS recurring_rules (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    amount_cents INTEGER NOT NULL CHECK(amount_cents > 0),
    account_id TEXT NOT NULL,
    category_id TEXT,
    frequency TEXT NOT NULL CHECK(frequency IN ('weekly', 'monthly', 'every_n_months', 'yearly')),
    interval_value INTEGER NOT NULL DEFAULT 1,
    start_date TEXT NOT NULL,
    next_due_date TEXT NOT NULL,
    note TEXT,
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY(account_id) REFERENCES accounts(id),
    FOREIGN KEY(category_id) REFERENCES categories(id)
  );

  CREATE TABLE IF NOT EXISTS app_settings (
    key TEXT PRIMARY KEY NOT NULL,
    value TEXT
  );

  CREATE INDEX IF NOT EXISTS idx_transactions_occurred_on ON transactions(occurred_on);
  CREATE INDEX IF NOT EXISTS idx_transactions_type ON transactions(type);
  CREATE INDEX IF NOT EXISTS idx_transactions_account ON transactions(account_id);
  CREATE INDEX IF NOT EXISTS idx_transactions_category ON transactions(category_id);
  CREATE INDEX IF NOT EXISTS idx_transactions_recurring ON transactions(recurring_rule_id);
`;

export function getDatabase(): SQLiteDatabase {
  if (!database) {
    database = openDatabaseSync('finanzas.db');
    initializeDatabase(database);
  }
  return database;
}

function initializeDatabase(db: SQLiteDatabase): void {
  const versionRow = db.getFirstSync<{ user_version: number }>('PRAGMA user_version');
  const currentVersion = versionRow?.user_version ?? 0;

  if (currentVersion < 1) {
    db.withTransactionSync(() => {
      db.execSync(INITIAL_SCHEMA);
      db.runSync('PRAGMA user_version = 1');
    });
  } else {
    db.execSync('PRAGMA foreign_keys = ON');
  }

  seedCategories(db);
}

function seedCategories(db: SQLiteDatabase): void {
  const count = db.getFirstSync<{ count: number }>('SELECT COUNT(*) as count FROM categories');
  if ((count?.count ?? 0) > 0) {
    return;
  }

  const now = new Date().toISOString();
  db.withTransactionSync(() => {
    DEFAULT_CATEGORIES.forEach((category, index) => {
      db.runSync(
        `INSERT INTO categories (id, name, icon, sort_order, is_system, is_archived, created_at)
         VALUES (?, ?, ?, ?, 1, 0, ?)`,
        createId(),
        category.name,
        category.icon ?? null,
        index,
        now,
      );
    });
  });
}
