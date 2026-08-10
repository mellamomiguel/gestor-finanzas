import { z } from 'zod';

import { parseMoneyInput } from '@/src/domain/money';

export const transactionFormSchema = z.object({
  amount: z
    .string()
    .min(1, 'Introduce una cantidad')
    .refine((value) => (parseMoneyInput(value) ?? 0) > 0, 'Introduce una cantidad válida'),
  accountId: z.string().min(1, 'Elige una cuenta'),
  destinationAccountId: z.string().nullable(),
  categoryId: z.string().nullable(),
  title: z.string().max(80, 'Máximo 80 caracteres'),
  note: z.string().max(240, 'Máximo 240 caracteres'),
  occurredOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Usa el formato AAAA-MM-DD'),
});

export type TransactionFormValues = z.infer<typeof transactionFormSchema>;
