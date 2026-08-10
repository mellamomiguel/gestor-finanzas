export type TransactionType =
  | 'income'
  | 'expense'
  | 'salary'
  | 'investment'
  | 'transfer';

export type Direction = 'in' | 'out';

export type AccountType = 'available' | 'savings';

export type Frequency = 'weekly' | 'monthly' | 'every_n_months' | 'yearly';

export interface Account {
  id: string;
  name: string;
  type: AccountType;
  initialBalanceCents: number;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  name: string;
  icon: string | null;
  sortOrder: number;
  isSystem: boolean;
  isArchived: boolean;
  createdAt: string;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  amountCents: number;
  direction: Direction | null;
  accountId: string | null;
  destinationAccountId: string | null;
  categoryId: string | null;
  title: string | null;
  note: string | null;
  occurredOn: string;
  recurringRuleId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface RecurringRule {
  id: string;
  name: string;
  amountCents: number;
  accountId: string;
  categoryId: string | null;
  frequency: Frequency;
  intervalValue: number;
  startDate: string;
  nextDueDate: string;
  note: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AppSetting {
  key: string;
  value: string | null;
}

export interface TransactionDraft {
  type: TransactionType;
  amountCents: number;
  direction: Direction | null;
  accountId: string | null;
  destinationAccountId: string | null;
  categoryId: string | null;
  title: string | null;
  note: string | null;
  occurredOn: string;
  recurringRuleId?: string | null;
}

export interface AccountDraft {
  name: string;
  type: AccountType;
  initialBalanceCents: number;
}

export interface CategoryDraft {
  name: string;
  icon?: string | null;
}

export interface RecurringDraft {
  name: string;
  amountCents: number;
  accountId: string;
  categoryId: string | null;
  frequency: Frequency;
  intervalValue: number;
  startDate: string;
  nextDueDate: string;
  note: string | null;
}

export interface MoneyOverview {
  availableCents: number;
  savingsCents: number;
  totalCents: number;
  hasNegativeBalance: boolean;
}

export interface PeriodSummary {
  incomeCents: number;
  salaryCents: number;
  otherIncomeCents: number;
  expenseCents: number;
  investmentOutCents: number;
  investmentInCents: number;
  savingsGeneratedCents: number;
  cashBalanceCents: number;
}

export interface SalaryCycleSummary extends PeriodSummary {
  salaryDate: string;
  salaryAmountCents: number;
  daysElapsed: number;
  averageDailyExpenseCents: number;
  salaryExpenseRate: number | null;
}

export interface CategoryBreakdown {
  categoryId: string | null;
  categoryName: string;
  amountCents: number;
  percentage: number;
  transactionCount: number;
  averageTicketCents: number;
}

export interface MonthlySummary extends PeriodSummary {
  month: string;
  label: string;
}

export interface BackupPayload {
  schemaVersion: 1;
  exportedAt: string;
  accounts: Account[];
  categories: Category[];
  transactions: Transaction[];
  recurringRules: RecurringRule[];
  settings: Record<string, string | null>;
}
