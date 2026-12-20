import { ApiError } from '@coinjar/budget-data-access';
import { FormSelect, FormTextField } from '@coinjar/shared-ui';
import { zodResolver } from '@hookform/resolvers/zod';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Stack from '@mui/material/Stack';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import {
  categoryFormSchema,
  type CategoryFormValues,
} from './category-form.schema';
import { messages } from './messages';

export type CategoryFormTarget =
  | { mode: 'create'; type: CategoryFormValues['type'] }
  | { mode: 'create-sub'; parentName: string; type: CategoryFormValues['type'] }
  | { mode: 'rename'; name: string; type: CategoryFormValues['type'] };

interface CategoryFormDialogProps {
  target: CategoryFormTarget;
  /** Throws on failure; the dialog shows the message and stays open. */
  onSubmit: (values: CategoryFormValues) => Promise<void>;
  onClose: () => void;
}

function titleFor(target: CategoryFormTarget): string {
  switch (target.mode) {
    case 'create':
      return messages.form.createTitle;
    case 'create-sub':
      return messages.form.createSubTitle(target.parentName);
    case 'rename':
      return messages.form.renameTitle(target.name);
  }
}

/**
 * Mount it only while it is open (`{target ? <CategoryFormDialog … /> : null}`):
 * a fresh mount means fresh form state, with no reset effects.
 */
export function CategoryFormDialog({
  target,
  onSubmit,
  onClose,
}: CategoryFormDialogProps) {
  const [submitError, setSubmitError] = useState<string | null>(null);
  const { control, handleSubmit, formState } = useForm<CategoryFormValues>({
    resolver: zodResolver(categoryFormSchema),
    defaultValues: {
      name: target.mode === 'rename' ? target.name : '',
      type: target.type,
    },
  });

  const submit = handleSubmit(async (values) => {
    setSubmitError(null);
    try {
      await onSubmit(values);
      onClose();
    } catch (error) {
      setSubmitError(
        error instanceof ApiError ? error.message : messages.actionError,
      );
    }
  });

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="xs">
      <form noValidate onSubmit={(event) => void submit(event)}>
        <DialogTitle>{titleFor(target)}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            {submitError ? <Alert severity="error">{submitError}</Alert> : null}
            <FormTextField
              control={control}
              name="name"
              label={messages.form.name}
              autoFocus
              fullWidth
            />
            {target.mode === 'create' ? (
              <FormSelect
                control={control}
                name="type"
                label={messages.form.type}
                fullWidth
                options={[
                  { value: 'expense', label: messages.form.expense },
                  { value: 'income', label: messages.form.income },
                ]}
              />
            ) : null}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>{messages.form.cancel}</Button>
          <Button
            type="submit"
            variant="contained"
            loading={formState.isSubmitting}
          >
            {messages.form.save}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
