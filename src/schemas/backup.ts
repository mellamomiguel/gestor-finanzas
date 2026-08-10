import { z } from 'zod';

const accountSchema = z.object({
  id: z.string(),
  name: z.string(),
  type: z.enum(['available', 'savings']),
  initialBalanceCents: z.number().int(),
  isArchived: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

const categorySchema = z.object({
  id: z.string(),
  name: z.string(),
  icon: z.string().nullable(),
  sortOrder: z.number().int(),
  isSystem: z.boolean(),
  isArchived: z.boolean(),
  createdAt: z.string(),
});

const transactionSchema = z.object({
  id: z.string(),
  type: z.enum(['income', 'expense', 'salary', 'investment', 'transfer']),
  amountCents: z.number().int().positive(),
  direction: z.enum(['in', 'out']).nullable(),
  accountId: z.string().nullable(),
  destinationAccountId: z.string().nullable(),
  categoryId: z.string().nullable(),
  title: z.string().nullable(),
  note: z.string().nullable(),
  occurredOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  recurringRuleId: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

const recurringSchema = z.object({
  id: z.string(),
  name: z.string(),
  amountCents: z.number().int().positive(),
  accountId: z.string(),
  categoryId: z.string().nullable(),
  frequency: z.enum(['weekly', 'monthly', 'every_n_months', 'yearly']),
  intervalValue: z.number().int().positive(),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  nextDueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  note: z.string().nullable(),
  isActive: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const backupSchema = z.object({
  schemaVersion: z.literal(1),
  exportedAt: z.string(),
  accounts: z.array(accountSchema),
  categories: z.array(categorySchema),
  transactions: z.array(transactionSchema),
  recurringRules: z.array(recurringSchema),
  settings: z.record(z.string(), z.string().nullable()),
});
