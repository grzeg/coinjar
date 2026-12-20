import {
  useCreateTransaction,
  useDeleteTransaction,
  useTransactions,
} from '@coinjar/budget-data-access';
import { FormTextField, MoneyText } from '@coinjar/shared-ui';
import { formatDateKeyLong, toGrosze } from '@coinjar/shared-util';
import { zodResolver } from '@hookform/resolvers/zod';
import DeleteOutlined from '@mui/icons-material/DeleteOutlined';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import IconButton from '@mui/material/IconButton';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemText from '@mui/material/ListItemText';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import type { CellTarget } from './GridTable';
import { messages } from './messages';

const cellFormSchema = z.object({
  amount: z
    .string()
    .trim()
    .min(1, messages.dialog.amountRequired)
    .refine((value) => {
      const grosze = toGrosze(value);
      return grosze !== null && grosze > 0;
    }, messages.dialog.amountInvalid),
  note: z.string().trim().max(200, messages.dialog.noteTooLong),
});
type CellFormValues = z.infer<typeof cellFormSchema>;

interface CellDialogProps {
  month: string;
  target: CellTarget;
  onClose: () => void;
}

/** Transactions of one category on one day, with a quick way to add another. */
export function CellDialog({ month, target, onClose }: CellDialogProps) {
  const date = `${month}-${String(target.day).padStart(2, '0')}`;
  // The same cached list as the grid: it updates as soon as a mutation does.
  const transactions = useTransactions(month);
  const createTransaction = useCreateTransaction();
  const deleteTransaction = useDeleteTransaction();
  const [error, setError] = useState<string | null>(null);

  const inCell = (transactions.data ?? []).filter(
    (t) => t.categoryId === target.categoryId && t.date === date,
  );

  const { control, handleSubmit, resetField, setFocus } =
    useForm<CellFormValues>({
      resolver: zodResolver(cellFormSchema),
      defaultValues: { amount: '', note: '' },
    });

  const submit = handleSubmit((values) => {
    setError(null);
    const amount = toGrosze(values.amount);
    if (amount === null) return;
    createTransaction.mutate(
      {
        date,
        amount,
        categoryId: target.categoryId,
        ...(values.note ? { note: values.note } : {}),
      },
      { onError: () => setError(messages.dialog.addError) },
    );
    // Optimistic: ready for the next entry at once (resetField keeps focus working).
    resetField('amount');
    resetField('note');
    setFocus('amount');
  });

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>
        {messages.dialog.title(target.label, formatDateKeyLong(date))}
      </DialogTitle>
      <DialogContent>
        <Stack spacing={2}>
          {error ? (
            <Alert severity="error" onClose={() => setError(null)}>
              {error}
            </Alert>
          ) : null}

          {inCell.length === 0 ? (
            <Typography color="text.secondary">
              {messages.dialog.none}
            </Typography>
          ) : (
            <List dense disablePadding aria-label={messages.dialog.list}>
              {inCell.map((transaction) => {
                const what = transaction.note ?? messages.dialog.noNote;
                return (
                  <ListItem
                    key={transaction.id}
                    divider
                    secondaryAction={
                      <IconButton
                        edge="end"
                        size="small"
                        aria-label={messages.dialog.delete(what)}
                        onClick={() => {
                          setError(null);
                          deleteTransaction.mutate(transaction.id, {
                            onError: () =>
                              setError(messages.dialog.deleteError),
                          });
                        }}
                      >
                        <DeleteOutlined fontSize="small" />
                      </IconButton>
                    }
                  >
                    <ListItemText primary={what} />
                    <Typography sx={{ pr: 4 }}>
                      <MoneyText grosze={transaction.amount} />
                    </Typography>
                  </ListItem>
                );
              })}
            </List>
          )}

          <form
            noValidate
            aria-label={messages.dialog.addForm}
            onSubmit={(event) => void submit(event)}
          >
            <Stack
              direction="row"
              useFlexGap
              sx={{ gap: 2, alignItems: 'flex-start', flexWrap: 'wrap' }}
            >
              <FormTextField
                control={control}
                name="amount"
                label={messages.dialog.amount}
                placeholder={messages.dialog.amountHint}
                autoFocus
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
                label={messages.dialog.note}
                sx={{ flex: '1 1 180px' }}
              />
              <Button type="submit" variant="contained" sx={{ height: 40 }}>
                {messages.dialog.add}
              </Button>
            </Stack>
          </form>
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>{messages.dialog.close}</Button>
      </DialogActions>
    </Dialog>
  );
}
