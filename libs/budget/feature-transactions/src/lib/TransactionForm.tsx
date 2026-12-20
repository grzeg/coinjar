import { ApiError } from '@coinjar/budget-data-access';
import { FormSelect, FormTextField } from '@coinjar/shared-ui';
import { zodResolver } from '@hookform/resolvers/zod';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import type { CategoryOption } from './category-options';
import { messages } from './messages';
import {
  transactionFormSchema,
  type TransactionFormValues,
} from './transaction-form.schema';

interface TransactionFormProps {
  categoryOptions: readonly CategoryOption[];
  defaultValues: TransactionFormValues;
  submitLabel: string;
  /**
   * May return a promise: a rejection is shown in the form and the values stay.
   * Fast entry passes a synchronous function (optimistic update, errors surface elsewhere).
   */
  onSubmit: (values: TransactionFormValues) => void | Promise<void>;
  /** Fast entry: after saving, clear amount and note but keep date and category. */
  resetAfterSubmit?: boolean;
  /** Extra buttons next to submit (e.g. "Anuluj" in the edit dialog). */
  extraActions?: React.ReactNode;
  id?: string;
}

export function TransactionForm({
  categoryOptions,
  defaultValues,
  submitLabel,
  onSubmit,
  resetAfterSubmit = false,
  extraActions,
  id,
}: TransactionFormProps) {
  const [submitError, setSubmitError] = useState<string | null>(null);
  const { control, handleSubmit, resetField, setFocus, formState } =
    useForm<TransactionFormValues>({
      resolver: zodResolver(transactionFormSchema),
      defaultValues,
    });

  const submit = handleSubmit(async (values) => {
    setSubmitError(null);
    try {
      await onSubmit(values);
    } catch (error) {
      setSubmitError(
        error instanceof ApiError ? error.message : messages.saveError,
      );
      return;
    }
    if (resetAfterSubmit) {
      // Keep date and category for the next entry (CLAUDE.md section 8).
      // Not `reset()`: it drops the field registry, so `setFocus` right after
      // it would find nothing to focus.
      resetField('amount');
      resetField('note');
      setFocus('amount');
    }
  });

  return (
    <form id={id} noValidate onSubmit={(event) => void submit(event)}>
      <Stack spacing={2}>
        {submitError ? <Alert severity="error">{submitError}</Alert> : null}
        <Stack
          direction="row"
          useFlexGap
          sx={{ flexWrap: 'wrap', gap: 2, alignItems: 'flex-start' }}
        >
          <FormTextField
            control={control}
            name="date"
            label={messages.form.date}
            type="date"
            slotProps={{ inputLabel: { shrink: true } }}
            sx={{ width: 170 }}
          />
          <FormSelect
            control={control}
            name="categoryId"
            label={messages.form.category}
            options={categoryOptions}
            sx={{ minWidth: 260, flex: '1 1 260px' }}
          />
          <FormTextField
            control={control}
            name="amount"
            label={messages.form.amount}
            placeholder={messages.form.amountHint}
            autoFocus={resetAfterSubmit}
            slotProps={{
              htmlInput: {
                inputMode: 'decimal',
                style: { textAlign: 'right' },
              },
            }}
            sx={{ width: 140 }}
          />
          <FormTextField
            control={control}
            name="note"
            label={messages.form.note}
            sx={{ minWidth: 200, flex: '2 1 200px' }}
          />
          {extraActions}
          <Button
            type="submit"
            variant="contained"
            loading={formState.isSubmitting}
            // Same height as the outlined small fields.
            sx={{ height: 40 }}
          >
            {submitLabel}
          </Button>
        </Stack>
      </Stack>
    </form>
  );
}
