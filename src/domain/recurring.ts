import { Frequency, RecurringRule, Transaction } from '@/src/types/finance';
import { addDays, addMonths } from '@/src/utils/dates';

export function nextRecurringDate(rule: RecurringRule, fromDate = rule.nextDueDate): string {
  return nextRecurringDateFor(rule.frequency, rule.intervalValue, fromDate);
}

export function nextRecurringDateFor(frequency: Frequency, intervalValue: number, fromDate: string): string {
  const interval = Math.max(1, intervalValue);
  switch (frequency) {
    case 'weekly':
      return addDays(fromDate, 7 * interval);
    case 'monthly':
      return addMonths(fromDate, interval);
    case 'every_n_months':
      return addMonths(fromDate, interval);
    case 'yearly':
      return addMonths(fromDate, 12 * interval);
  }
}

export function dueRecurringRules(rules: RecurringRule[], today: string): RecurringRule[] {
  return rules
    .filter((rule) => rule.isActive && rule.nextDueDate <= today)
    .sort((left, right) => left.nextDueDate.localeCompare(right.nextDueDate));
}

export function upcomingRecurringRules(
  rules: RecurringRule[],
  today: string,
  days = 30,
): RecurringRule[] {
  const endDate = addDays(today, days);
  return rules
    .filter((rule) => rule.isActive && rule.nextDueDate >= today && rule.nextDueDate <= endDate)
    .sort((left, right) => left.nextDueDate.localeCompare(right.nextDueDate));
}

export function recurringMonthlyEquivalent(rule: RecurringRule): number {
  if (rule.frequency === 'weekly') {
    return Math.round((rule.amountCents * 52) / 12);
  }
  if (rule.frequency === 'monthly') {
    return Math.round(rule.amountCents / rule.intervalValue);
  }
  if (rule.frequency === 'every_n_months') {
    return Math.round(rule.amountCents / (rule.intervalValue * 1));
  }
  return Math.round(rule.amountCents / (12 * rule.intervalValue));
}

export function isRecurringTransaction(transaction: Transaction): boolean {
  return Boolean(transaction.recurringRuleId);
}

export function frequencyLabel(frequency: Frequency, intervalValue: number): string {
  if (frequency === 'weekly') {
    return intervalValue === 1 ? 'Semanal' : `Cada ${intervalValue} semanas`;
  }
  if (frequency === 'monthly') {
    return intervalValue === 1 ? 'Mensual' : `Cada ${intervalValue} meses`;
  }
  if (frequency === 'every_n_months') {
    return `Cada ${intervalValue} meses`;
  }
  return intervalValue === 1 ? 'Anual' : `Cada ${intervalValue} años`;
}
