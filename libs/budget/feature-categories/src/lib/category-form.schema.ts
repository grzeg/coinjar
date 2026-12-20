import { categoryTypeSchema } from '@coinjar/shared-domain';
import { z } from 'zod';
import { messages } from './messages';

// The form schema differs from the domain one: only what the user types.
// Order, archived flag and parent are decided by the page.
export const categoryFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, messages.form.nameRequired)
    .max(60, messages.form.nameTooLong),
  type: categoryTypeSchema,
});

export type CategoryFormValues = z.infer<typeof categoryFormSchema>;
