import {
  calculateAccountBalance,
  calculateCategoryBreakdown,
  calculateMoneyOverview,
  calculateMonthRates,
  calculatePercentageChange,
  calculateSalaryCycle,
  summarizePeriod,
} from '@/src/domain/finance';
import { parseMoneyInput } from '@/src/domain/money';
import { nextRecurringDate, nextRecurringDateFor, recurringMonthlyEquivalent } from '@/src/domain/recurring';
import { Account, Category, RecurringRule, Transaction } from '@/src/types/finance';

const account = (id: string, type: Account['type'], initialBalanceCents: number): Account => ({
  id,
  name: id,
  type,
  initialBalanceCents,
  isArchived: false,
  createdAt: '2026-08-01T00:00:00.000Z',
  updatedAt: '2026-08-01T00:00:00.000Z',
});

const transaction = (overrides: Partial<Transaction>): Transaction => ({
  id: 'tx',
  type: 'expense',
  amountCents: 0,
  direction: 'out',
  accountId: 'main',
  destinationAccountId: null,
  categoryId: null,
  title: null,
  note: null,
  occurredOn: '2026-08-10',
  recurringRuleId: null,
  createdAt: '2026-08-10T00:00:00.000Z',
  updatedAt: '2026-08-10T00:00:00.000Z',
  ...overrides,
});

describe('money parsing', () => {
  it('converts Spanish input into integer cents without floats', () => {
    expect(parseMoneyInput('32,50')).toBe(3250);
    expect(parseMoneyInput('1.234,56')).toBe(123456);
    expect(parseMoneyInput('1.234')).toBe(123400);
    expect(parseMoneyInput('32,500')).toBeNull();
  });
});

describe('ledger balances', () => {
  const accounts = [account('main', 'available', 120000), account('savings', 'savings', 400000)];
  const transactions = [
    transaction({ id: 'salary', type: 'salary', amountCents: 145000, direction: 'in' }),
    transaction({ id: 'expense', type: 'expense', amountCents: 4000, direction: 'out' }),
    transaction({ id: 'income', type: 'income', amountCents: 2000, direction: 'in' }),
    transaction({ id: 'investment-out', type: 'investment', amountCents: 15000, direction: 'out' }),
    transaction({ id: 'investment-in', type: 'investment', amountCents: 35000, direction: 'in' }),
    transaction({ id: 'transfer', type: 'transfer', amountCents: 50000, direction: null, accountId: 'main', destinationAccountId: 'savings' }),
  ];

  it('applies income, expense, investment and transfer effects to an account', () => {
    expect(calculateAccountBalance(accounts[0], transactions)).toBe(233000);
    expect(calculateAccountBalance(accounts[1], transactions)).toBe(450000);
  });

  it('does not count transfers as income or expense and keeps investment separate', () => {
    const summary = summarizePeriod(transactions, '2026-08-01', '2026-08-31');
    expect(summary.incomeCents).toBe(147000);
    expect(summary.salaryCents).toBe(145000);
    expect(summary.expenseCents).toBe(4000);
    expect(summary.investmentOutCents).toBe(15000);
    expect(summary.investmentInCents).toBe(35000);
    expect(summary.savingsGeneratedCents).toBe(143000);
    expect(summary.cashBalanceCents).toBe(163000);
  });

  it('calculates current available, savings and total money from accounts', () => {
    expect(calculateMoneyOverview(accounts, transactions)).toEqual({
      availableCents: 233000,
      savingsCents: 450000,
      totalCents: 683000,
      hasNegativeBalance: false,
    });
  });

  it('allows negative balances', () => {
    expect(calculateAccountBalance(account('red', 'available', 0), [transaction({ accountId: 'red', amountCents: 100 })])).toBe(-100);
    expect(calculateMoneyOverview([account('red', 'available', 0)], [transaction({ accountId: 'red', amountCents: 100 })]).hasNegativeBalance).toBe(true);
  });
});

describe('statistics', () => {
  const categories: Category[] = [
    { id: 'restaurants', name: 'Restaurantes', icon: null, sortOrder: 0, isSystem: true, isArchived: false, createdAt: '' },
    { id: 'transport', name: 'Transporte', icon: null, sortOrder: 1, isSystem: true, isArchived: false, createdAt: '' },
  ];
  const transactions = [
    transaction({ id: 'salary', type: 'salary', amountCents: 150000, direction: 'in', occurredOn: '2026-07-31' }),
    transaction({ id: 'restaurant-1', type: 'expense', amountCents: 3000, categoryId: 'restaurants' }),
    transaction({ id: 'restaurant-2', type: 'expense', amountCents: 7000, categoryId: 'restaurants' }),
    transaction({ id: 'transport', type: 'expense', amountCents: 6000, categoryId: 'transport' }),
    transaction({ id: 'other', type: 'income', amountCents: 4200, direction: 'in' }),
  ];

  it('calculates a salary cycle including the salary date', () => {
    const cycle = calculateSalaryCycle(transactions, '2026-08-10');
    expect(cycle?.salaryAmountCents).toBe(150000);
    expect(cycle?.expenseCents).toBe(16000);
    expect(cycle?.otherIncomeCents).toBe(4200);
    expect(cycle?.daysElapsed).toBe(11);
    expect(cycle?.salaryExpenseRate).toBeCloseTo(10.666, 2);
  });

  it('ranks categories and calculates average ticket', () => {
    const breakdown = calculateCategoryBreakdown(transactions, categories, '2026-08-01', '2026-08-31');
    expect(breakdown[0]).toMatchObject({ categoryName: 'Restaurantes', amountCents: 10000, transactionCount: 2, averageTicketCents: 5000, percentage: 62.5 });
  });

  it('handles zero denominators for rates and comparisons', () => {
    expect(calculateMonthRates(summarizePeriod([], '2026-08-01', '2026-08-31'))).toEqual({ expenseRate: null, savingsRate: null, investmentRate: null });
    expect(calculatePercentageChange(100, 0)).toBeNull();
    expect(calculatePercentageChange(110, 100)).toBe(10);
  });
});

describe('recurring rules', () => {
  const rule: RecurringRule = {
    id: 'netflix', name: 'Netflix', amountCents: 1399, accountId: 'main', categoryId: null, frequency: 'monthly', intervalValue: 1,
    startDate: '2026-01-31', nextDueDate: '2026-01-31', note: null, isActive: true, createdAt: '', updatedAt: '',
  };

  it('advances monthly dates without overflowing February', () => {
    expect(nextRecurringDate(rule)).toBe('2026-02-28');
  });

  it('calculates the next date for a new recurring movement', () => {
    expect(nextRecurringDateFor('monthly', 1, '2026-08-31')).toBe('2026-09-30');
    expect(nextRecurringDateFor('every_n_months', 3, '2026-08-11')).toBe('2026-11-11');
  });

  it('normalizes annual recurring costs to a monthly equivalent', () => {
    expect(recurringMonthlyEquivalent({ ...rule, amountCents: 45000, frequency: 'yearly' })).toBe(3750);
    expect(recurringMonthlyEquivalent({ ...rule, amountCents: 1399, frequency: 'monthly' })).toBe(1399);
  });
});
