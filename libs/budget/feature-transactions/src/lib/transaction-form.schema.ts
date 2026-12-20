import { isDateKey, toGrosze } from '@coinjar/shared-util';
import { z } from 'zod';
import { messages } from './messages';

// Form values are what the user types (amount is text, with a comma or a dot).
// `toNewTransaction` converts them to the domain payload on submit.
export const transactionFormSchema = z.object({
  date: z.string().refine(isDateKey, messages.form.dateInvalid),
  categoryId: z.string().min(1, messages.form.categoryRequired),
  amount: z
    .string()
    .trim()
    .min(1, messages.form.amountRequired)
    .refine((value) => {
      const grosze = toGrosze(value);
      return grosze !== null && grosze > 0;
    }, messages.form.amountInvalid),
  note: z.string().trim().max(200, messages.form.noteTooLong),
});

export type TransactionFormValues = z.infer<typeof transactionFormSchema>;

export function toNewTransaction(values: TransactionFormValues) {
  const amount = toGrosze(values.amount);
  if (amount === null) {
    // The schema already rejected this: reaching here is a programming error.
    throw new Error(`Invalid amount: ${values.amount}`);
  }
  return {
    date: values.date,
    amount,
    categoryId: values.categoryId,
    ...(values.note ? { note: values.note } : {}),
  };
}
