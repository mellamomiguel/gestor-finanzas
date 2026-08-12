import {
  Account,
  Category,
  CategoryBreakdown,
  Direction,
  MoneyOverview,
  MonthlySummary,
  PeriodSummary,
  SalaryCycleSummary,
  Transaction,
} from '@/src/types/finance';
import {
  daysBetweenInclusive,
  formatMonthLabel,
  isDateBetween,
  monthRange,
  monthKey,
  parseLocalDate,
  previousMonth,
} from '@/src/utils/dates';

export function defaultDirection(type: Transaction['type']): Direction | null {
  if (type === 'income' || type === 'salary') {
    return 'in';
  }
  if (type === 'expense') {
    return 'out';
  }
  return null;
}

export function transactionEffectForAccount(transaction: Transaction, accountId: string): number {
  if (transaction.type === 'transfer') {
    if (transaction.accountId === accountId) {
      return -transaction.amountCents;
    }
    if (transaction.destinationAccountId === accountId) {
      return transaction.amountCents;
    }
    return 0;
  }

  if (transaction.accountId !== accountId) {
    return 0;
  }

  const direction = transaction.direction ?? defaultDirection(transaction.type);
  return direction === 'in' ? transaction.amountCents : -transaction.amountCents;
}

export function calculateAccountBalance(account: Account, transactions: Transaction[]): number {
  return (
    account.initialBalanceCents +
    transactions.reduce((balance, transaction) => balance + transactionEffectForAccount(transaction, account.id), 0)
  );
}

export function calculateBalances(accounts: Account[], transactions: Transaction[]): Record<string, number> {
  return accounts.reduce<Record<string, number>>((balances, account) => {
    balances[account.id] = calculateAccountBalance(account, transactions);
    return balances;
  }, {});
}

export function calculateMoneyOverview(accounts: Account[], transactions: Transaction[]): MoneyOverview {
  const balances = calculateBalances(accounts, transactions);
  const currentAccounts = accounts.filter((account) => !account.isArchived);
  const availableCents = currentAccounts
    .filter((account) => account.type === 'available')
    .reduce((total, account) => total + (balances[account.id] ?? 0), 0);
  const savingsCents = currentAccounts
    .filter((account) => account.type === 'savings')
    .reduce((total, account) => total + (balances[account.id] ?? 0), 0);

  return {
    availableCents,
    savingsCents,
    totalCents: availableCents + savingsCents,
    hasNegativeBalance: currentAccounts.some((account) => (balances[account.id] ?? 0) < 0),
  };
}

export function summarizePeriod(transactions: Transaction[], from: string, to: string): PeriodSummary {
  const summary: PeriodSummary = {
    incomeCents: 0,
    salaryCents: 0,
    otherIncomeCents: 0,
    expenseCents: 0,
    investmentOutCents: 0,
    investmentInCents: 0,
    savingsGeneratedCents: 0,
    cashBalanceCents: 0,
  };

  for (const transaction of transactions) {
    if (!isDateBetween(transaction.occurredOn, from, to)) {
      continue;
    }

    if (transaction.type === 'income') {
      summary.incomeCents += transaction.amountCents;
      summary.otherIncomeCents += transaction.amountCents;
    } else if (transaction.type === 'salary') {
      summary.incomeCents += transaction.amountCents;
      summary.salaryCents += transaction.amountCents;
    } else if (transaction.type === 'expense') {
      summary.expenseCents += transaction.amountCents;
    } else if (transaction.type === 'investment') {
      if (transaction.direction === 'in') {
        summary.investmentInCents += transaction.amountCents;
      } else {
        summary.investmentOutCents += transaction.amountCents;
      }
    }
  }

  summary.savingsGeneratedCents = summary.incomeCents - summary.expenseCents;
  summary.cashBalanceCents =
    summary.incomeCents -
    summary.expenseCents -
    summary.investmentOutCents +
    summary.investmentInCents;
  return summary;
}

export function getLatestSalary(transactions: Transaction[]): Transaction | null {
  return transactions
    .filter((transaction) => transaction.type === 'salary')
    .sort((left, right) => right.occurredOn.localeCompare(left.occurredOn))[0] ?? null;
}

export function calculateSalaryCycle(
  transactions: Transaction[],
  today: string,
): SalaryCycleSummary | null {
  const latestSalary = getLatestSalary(transactions);
  if (!latestSalary) {
    return null;
  }

  const summary = summarizePeriod(transactions, latestSalary.occurredOn, today);
  const daysElapsed = daysBetweenInclusive(latestSalary.occurredOn, today);
  return {
    ...summary,
    salaryDate: latestSalary.occurredOn,
    salaryAmountCents: latestSalary.amountCents,
    daysElapsed,
    averageDailyExpenseCents: Math.round(summary.expenseCents / daysElapsed),
    salaryExpenseRate:
      latestSalary.amountCents > 0 ? (summary.expenseCents / latestSalary.amountCents) * 100 : null,
  };
}

export function calculateCategoryBreakdown(
  transactions: Transaction[],
  categories: Category[],
  from: string,
  to: string,
): CategoryBreakdown[] {
  const names = new Map(categories.map((category) => [category.id, category.name]));
  const groups = new Map<string, { amountCents: number; count: number }>();

  for (const transaction of transactions) {
    if (transaction.type !== 'expense' || !isDateBetween(transaction.occurredOn, from, to)) {
      continue;
    }
    const key = transaction.categoryId ?? 'uncategorized';
    const current = groups.get(key) ?? { amountCents: 0, count: 0 };
    current.amountCents += transaction.amountCents;
    current.count += 1;
    groups.set(key, current);
  }

  const total = Array.from(groups.values()).reduce((sum, group) => sum + group.amountCents, 0);
  return Array.from(groups.entries())
    .map(([categoryId, group]) => ({
      categoryId: categoryId === 'uncategorized' ? null : categoryId,
      categoryName: categoryId === 'uncategorized' ? 'Sin categoría' : names.get(categoryId) ?? 'Archivada',
      amountCents: group.amountCents,
      percentage: total > 0 ? (group.amountCents / total) * 100 : 0,
      transactionCount: group.count,
      averageTicketCents: Math.round(group.amountCents / group.count),
    }))
    .sort((left, right) => right.amountCents - left.amountCents);
}

export function calculateMonthlySummaries(
  transactions: Transaction[],
  endingMonth: string,
  count = 6,
): MonthlySummary[] {
  const months: string[] = [];
  let current = endingMonth;
  for (let index = 0; index < count; index += 1) {
    months.unshift(current);
    current = previousMonth(current);
  }

  return months.map((month) => {
    const range = monthRange(month);
    return {
      month,
      label: formatMonthLabel(month),
      ...summarizePeriod(transactions, range.from, range.to),
    };
  });
}

export function calculatePercentageChange(current: number, previous: number): number | null {
  if (previous === 0) {
    return null;
  }
  return ((current - previous) / Math.abs(previous)) * 100;
}

export function calculateMonthComparison(
  transactions: Transaction[],
  month: string,
): Record<keyof PeriodSummary, number | null> {
  const currentRange = monthRange(month);
  const previous = previousMonth(month);
  const previousRange = monthRange(previous);
  const currentSummary = summarizePeriod(transactions, currentRange.from, currentRange.to);
  const previousSummary = summarizePeriod(transactions, previousRange.from, previousRange.to);

  return {
    incomeCents: calculatePercentageChange(currentSummary.incomeCents, previousSummary.incomeCents),
    salaryCents: calculatePercentageChange(currentSummary.salaryCents, previousSummary.salaryCents),
    otherIncomeCents: calculatePercentageChange(currentSummary.otherIncomeCents, previousSummary.otherIncomeCents),
    expenseCents: calculatePercentageChange(currentSummary.expenseCents, previousSummary.expenseCents),
    investmentOutCents: calculatePercentageChange(
      currentSummary.investmentOutCents,
      previousSummary.investmentOutCents,
    ),
    investmentInCents: calculatePercentageChange(currentSummary.investmentInCents, previousSummary.investmentInCents),
    savingsGeneratedCents: calculatePercentageChange(
      currentSummary.savingsGeneratedCents,
      previousSummary.savingsGeneratedCents,
    ),
    cashBalanceCents: calculatePercentageChange(currentSummary.cashBalanceCents, previousSummary.cashBalanceCents),
  };
}

export function calculateMonthRates(summary: PeriodSummary): {
  expenseRate: number | null;
  savingsRate: number | null;
  investmentRate: number | null;
} {
  if (summary.incomeCents <= 0) {
    return { expenseRate: null, savingsRate: null, investmentRate: null };
  }
  return {
    expenseRate: (summary.expenseCents / summary.incomeCents) * 100,
    savingsRate: (summary.savingsGeneratedCents / summary.incomeCents) * 100,
    investmentRate: (summary.investmentOutCents / summary.incomeCents) * 100,
  };
}

export function calculateTopExpenses(
  transactions: Transaction[],
  from: string,
  to: string,
  limit = 5,
): Transaction[] {
  return transactions
    .filter((transaction) => transaction.type === 'expense' && isDateBetween(transaction.occurredOn, from, to))
    .sort((left, right) => right.amountCents - left.amountCents)
    .slice(0, limit);
}

export function calculateDaysRemainingInMonth(today: string): number {
  const range = monthRange(monthKey(parseLocalDate(today)));
  return daysBetweenInclusive(today, range.to);
}
