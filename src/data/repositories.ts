import { SQLiteDatabase } from 'expo-sqlite';

import {
  Account,
  AccountDraft,
  BackupPayload,
  Category,
  CategoryDraft,
  RecurringDraft,
  RecurringRule,
  Transaction,
  TransactionDraft,
} from '@/src/types/finance';
import { createId } from '@/src/utils/id';

interface AccountRow {
  id: string;
  name: string;
  type: Account['type'];
  initial_balance_cents: number;
  is_archived: number;
  created_at: string;
  updated_at: string;
}

interface CategoryRow {
  id: string;
  name: string;
  icon: string | null;
  sort_order: number;
  is_system: number;
  is_archived: number;
  created_at: string;
}

interface TransactionRow {
  id: string;
  type: Transaction['type'];
  amount_cents: number;
  direction: Transaction['direction'];
  account_id: string | null;
  destination_account_id: string | null;
  category_id: string | null;
  title: string | null;
  note: string | null;
  occurred_on: string;
  recurring_rule_id: string | null;
  created_at: string;
  updated_at: string;
}

interface RecurringRow {
  id: string;
  name: string;
  amount_cents: number;
  account_id: string;
  category_id: string | null;
  frequency: RecurringRule['frequency'];
  interval_value: number;
  start_date: string;
  next_due_date: string;
  note: string | null;
  is_active: number;
  created_at: string;
  updated_at: string;
}

const mapAccount = (row: AccountRow): Account => ({
  id: row.id,
  name: row.name,
  type: row.type,
  initialBalanceCents: row.initial_balance_cents,
  isArchived: row.is_archived === 1,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

const mapCategory = (row: CategoryRow): Category => ({
  id: row.id,
  name: row.name,
  icon: row.icon,
  sortOrder: row.sort_order,
  isSystem: row.is_system === 1,
  isArchived: row.is_archived === 1,
  createdAt: row.created_at,
});

const mapTransaction = (row: TransactionRow): Transaction => ({
  id: row.id,
  type: row.type,
  amountCents: row.amount_cents,
  direction: row.direction,
  accountId: row.account_id,
  destinationAccountId: row.destination_account_id,
  categoryId: row.category_id,
  title: row.title,
  note: row.note,
  occurredOn: row.occurred_on,
  recurringRuleId: row.recurring_rule_id,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

const mapRecurring = (row: RecurringRow): RecurringRule => ({
  id: row.id,
  name: row.name,
  amountCents: row.amount_cents,
  accountId: row.account_id,
  categoryId: row.category_id,
  frequency: row.frequency,
  intervalValue: row.interval_value,
  startDate: row.start_date,
  nextDueDate: row.next_due_date,
  note: row.note,
  isActive: row.is_active === 1,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

export class AccountRepository {
  constructor(private readonly db: SQLiteDatabase) {}

  findAll(includeArchived = true): Account[] {
    const query = includeArchived
      ? 'SELECT * FROM accounts ORDER BY is_archived ASC, created_at ASC'
      : 'SELECT * FROM accounts WHERE is_archived = 0 ORDER BY created_at ASC';
    return this.db.getAllSync<AccountRow>(query).map(mapAccount);
  }

  findById(id: string): Account | null {
    const row = this.db.getFirstSync<AccountRow>('SELECT * FROM accounts WHERE id = ?', id);
    return row ? mapAccount(row) : null;
  }

  create(draft: AccountDraft): Account {
    const id = createId();
    const now = new Date().toISOString();
    this.db.runSync(
      `INSERT INTO accounts (id, name, type, initial_balance_cents, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      id,
      draft.name.trim(),
      draft.type,
      draft.initialBalanceCents,
      now,
      now,
    );
    return this.findById(id) as Account;
  }

  update(id: string, draft: Pick<AccountDraft, 'name' | 'type'>): void {
    this.db.runSync(
      'UPDATE accounts SET name = ?, type = ?, updated_at = ? WHERE id = ?',
      draft.name.trim(),
      draft.type,
      new Date().toISOString(),
      id,
    );
  }

  archive(id: string): void {
    this.db.runSync('UPDATE accounts SET is_archived = 1, updated_at = ? WHERE id = ?', new Date().toISOString(), id);
  }

  restore(id: string): void {
    this.db.runSync('UPDATE accounts SET is_archived = 0, updated_at = ? WHERE id = ?', new Date().toISOString(), id);
  }
}

export class CategoryRepository {
  constructor(private readonly db: SQLiteDatabase) {}

  findAll(includeArchived = true): Category[] {
    const query = includeArchived
      ? 'SELECT * FROM categories ORDER BY is_archived ASC, sort_order ASC, name ASC'
      : 'SELECT * FROM categories WHERE is_archived = 0 ORDER BY sort_order ASC, name ASC';
    return this.db.getAllSync<CategoryRow>(query).map(mapCategory);
  }

  create(draft: CategoryDraft): Category {
    const id = createId();
    this.db.runSync(
      `INSERT INTO categories (id, name, icon, sort_order, is_system, is_archived, created_at)
       VALUES (?, ?, ?, (SELECT COALESCE(MAX(sort_order), -1) + 1 FROM categories), 0, 0, ?)`,
      id,
      draft.name.trim(),
      draft.icon ?? null,
      new Date().toISOString(),
    );
    return this.findById(id) as Category;
  }

  findById(id: string): Category | null {
    const row = this.db.getFirstSync<CategoryRow>('SELECT * FROM categories WHERE id = ?', id);
    return row ? mapCategory(row) : null;
  }

  updateName(id: string, name: string): void {
    this.db.runSync('UPDATE categories SET name = ? WHERE id = ?', name.trim(), id);
  }

  archive(id: string): void {
    this.db.runSync('UPDATE categories SET is_archived = 1 WHERE id = ?', id);
  }

  restore(id: string): void {
    this.db.runSync('UPDATE categories SET is_archived = 0 WHERE id = ?', id);
  }
}

export class TransactionRepository {
  constructor(private readonly db: SQLiteDatabase) {}

  findAll(): Transaction[] {
    return this.db
      .getAllSync<TransactionRow>('SELECT * FROM transactions ORDER BY occurred_on DESC, created_at DESC')
      .map(mapTransaction);
  }

  findById(id: string): Transaction | null {
    const row = this.db.getFirstSync<TransactionRow>('SELECT * FROM transactions WHERE id = ?', id);
    return row ? mapTransaction(row) : null;
  }

  create(draft: TransactionDraft): Transaction {
    const id = createId();
    const now = new Date().toISOString();
    this.db.runSync(
      `INSERT INTO transactions
       (id, type, amount_cents, direction, account_id, destination_account_id, category_id, title, note, occurred_on, recurring_rule_id, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      id,
      draft.type,
      draft.amountCents,
      draft.direction,
      draft.accountId,
      draft.destinationAccountId,
      draft.categoryId,
      draft.title?.trim() || null,
      draft.note?.trim() || null,
      draft.occurredOn,
      draft.recurringRuleId ?? null,
      now,
      now,
    );
    return this.findById(id) as Transaction;
  }

  update(id: string, draft: TransactionDraft): void {
    this.db.runSync(
      `UPDATE transactions SET
       type = ?, amount_cents = ?, direction = ?, account_id = ?, destination_account_id = ?, category_id = ?,
       title = ?, note = ?, occurred_on = ?, recurring_rule_id = ?, updated_at = ?
       WHERE id = ?`,
      draft.type,
      draft.amountCents,
      draft.direction,
      draft.accountId,
      draft.destinationAccountId,
      draft.categoryId,
      draft.title?.trim() || null,
      draft.note?.trim() || null,
      draft.occurredOn,
      draft.recurringRuleId ?? null,
      new Date().toISOString(),
      id,
    );
  }

  delete(id: string): void {
    this.db.runSync('DELETE FROM transactions WHERE id = ?', id);
  }
}

export class RecurringRepository {
  constructor(private readonly db: SQLiteDatabase) {}

  findAll(): RecurringRule[] {
    return this.db
      .getAllSync<RecurringRow>('SELECT * FROM recurring_rules ORDER BY is_active DESC, next_due_date ASC')
      .map(mapRecurring);
  }

  create(draft: RecurringDraft): RecurringRule {
    const id = createId();
    const now = new Date().toISOString();
    this.db.runSync(
      `INSERT INTO recurring_rules
       (id, name, amount_cents, account_id, category_id, frequency, interval_value, start_date, next_due_date, note, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      id,
      draft.name.trim(),
      draft.amountCents,
      draft.accountId,
      draft.categoryId,
      draft.frequency,
      draft.intervalValue,
      draft.startDate,
      draft.nextDueDate,
      draft.note?.trim() || null,
      now,
      now,
    );
    return this.findById(id) as RecurringRule;
  }

  update(id: string, draft: RecurringDraft): void {
    this.db.runSync(
      `UPDATE recurring_rules SET
       name = ?, amount_cents = ?, account_id = ?, category_id = ?, frequency = ?, interval_value = ?,
       start_date = ?, next_due_date = ?, note = ?, updated_at = ?
       WHERE id = ?`,
      draft.name.trim(),
      draft.amountCents,
      draft.accountId,
      draft.categoryId,
      draft.frequency,
      draft.intervalValue,
      draft.startDate,
      draft.nextDueDate,
      draft.note?.trim() || null,
      new Date().toISOString(),
      id,
    );
  }

  findById(id: string): RecurringRule | null {
    const row = this.db.getFirstSync<RecurringRow>('SELECT * FROM recurring_rules WHERE id = ?', id);
    return row ? mapRecurring(row) : null;
  }

  updateNextDueDate(id: string, nextDueDate: string): void {
    this.db.runSync(
      'UPDATE recurring_rules SET next_due_date = ?, updated_at = ? WHERE id = ?',
      nextDueDate,
      new Date().toISOString(),
      id,
    );
  }

  setActive(id: string, isActive: boolean): void {
    this.db.runSync(
      'UPDATE recurring_rules SET is_active = ?, updated_at = ? WHERE id = ?',
      isActive ? 1 : 0,
      new Date().toISOString(),
      id,
    );
  }

  delete(id: string): void {
    this.db.runSync('DELETE FROM recurring_rules WHERE id = ?', id);
  }
}

export class SettingsRepository {
  constructor(private readonly db: SQLiteDatabase) {}

  get(key: string): string | null {
    const row = this.db.getFirstSync<{ value: string | null }>('SELECT value FROM app_settings WHERE key = ?', key);
    return row?.value ?? null;
  }

  set(key: string, value: string): void {
    this.db.runSync(
      `INSERT INTO app_settings (key, value) VALUES (?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
      key,
      value,
    );
  }

  all(): Record<string, string | null> {
    const rows = this.db.getAllSync<{ key: string; value: string | null }>('SELECT key, value FROM app_settings');
    return rows.reduce<Record<string, string | null>>((settings, row) => {
      settings[row.key] = row.value;
      return settings;
    }, {});
  }
}

export class BackupRepository {
  constructor(private readonly db: SQLiteDatabase) {}

  exportData(): BackupPayload {
    const accounts = new AccountRepository(this.db).findAll();
    const categories = new CategoryRepository(this.db).findAll();
    const transactions = new TransactionRepository(this.db).findAll();
    const recurringRules = new RecurringRepository(this.db).findAll();
    const settings = new SettingsRepository(this.db).all();
    return { schemaVersion: 1, exportedAt: new Date().toISOString(), accounts, categories, transactions, recurringRules, settings };
  }

  replaceData(payload: BackupPayload): void {
    this.db.withTransactionSync(() => {
      this.db.execSync('DELETE FROM transactions; DELETE FROM recurring_rules; DELETE FROM categories; DELETE FROM accounts; DELETE FROM app_settings;');
      payload.accounts.forEach((account) => {
        this.db.runSync(
          `INSERT INTO accounts (id, name, type, initial_balance_cents, is_archived, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          account.id,
          account.name,
          account.type,
          account.initialBalanceCents,
          account.isArchived ? 1 : 0,
          account.createdAt,
          account.updatedAt,
        );
      });
      payload.categories.forEach((category) => {
        this.db.runSync(
          `INSERT INTO categories (id, name, icon, sort_order, is_system, is_archived, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          category.id,
          category.name,
          category.icon,
          category.sortOrder,
          category.isSystem ? 1 : 0,
          category.isArchived ? 1 : 0,
          category.createdAt,
        );
      });
      payload.recurringRules.forEach((rule) => {
        this.db.runSync(
          `INSERT INTO recurring_rules
           (id, name, amount_cents, account_id, category_id, frequency, interval_value, start_date, next_due_date, note, is_active, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          rule.id,
          rule.name,
          rule.amountCents,
          rule.accountId,
          rule.categoryId,
          rule.frequency,
          rule.intervalValue,
          rule.startDate,
          rule.nextDueDate,
          rule.note,
          rule.isActive ? 1 : 0,
          rule.createdAt,
          rule.updatedAt,
        );
      });
      payload.transactions.forEach((transaction) => {
        this.db.runSync(
          `INSERT INTO transactions
           (id, type, amount_cents, direction, account_id, destination_account_id, category_id, title, note, occurred_on, recurring_rule_id, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          transaction.id,
          transaction.type,
          transaction.amountCents,
          transaction.direction,
          transaction.accountId,
          transaction.destinationAccountId,
          transaction.categoryId,
          transaction.title,
          transaction.note,
          transaction.occurredOn,
          transaction.recurringRuleId,
          transaction.createdAt,
          transaction.updatedAt,
        );
      });
      Object.entries(payload.settings).forEach(([key, value]) => {
        this.db.runSync('INSERT INTO app_settings (key, value) VALUES (?, ?)', key, value);
      });
    });
  }
}

export interface FinanceRepositories {
  db: SQLiteDatabase;
  accounts: AccountRepository;
  categories: CategoryRepository;
  transactions: TransactionRepository;
  recurring: RecurringRepository;
  settings: SettingsRepository;
  backup: BackupRepository;
}

export function createRepositories(db: SQLiteDatabase): FinanceRepositories {
  return {
    db,
    accounts: new AccountRepository(db),
    categories: new CategoryRepository(db),
    transactions: new TransactionRepository(db),
    recurring: new RecurringRepository(db),
    settings: new SettingsRepository(db),
    backup: new BackupRepository(db),
  };
}
