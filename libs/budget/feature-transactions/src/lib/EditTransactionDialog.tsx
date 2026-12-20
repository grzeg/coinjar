import type { Transaction } from '@coinjar/shared-domain';
import { formatAmountInput } from '@coinjar/shared-util';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import type { CategoryOption } from './category-options';
import { messages } from './messages';
import { TransactionForm } from './TransactionForm';
import type { TransactionFormValues } from './transaction-form.schema';

interface EditTransactionDialogProps {
  transaction: Transaction;
  categoryOptions: readonly CategoryOption[];
  /** Throws on failure: the dialog shows the message and stays open. */
  onSubmit: (values: TransactionFormValues) => Promise<void>;
  onClose: () => void;
}

/** Mount only while open, so every opening starts with fresh form state. */
export function EditTransactionDialog({
  transaction,
  categoryOptions,
  onSubmit,
  onClose,
}: EditTransactionDialogProps) {
  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="md">
      <DialogTitle>{messages.form.editTitle}</DialogTitle>
      <DialogContent>
        <TransactionForm
          categoryOptions={categoryOptions}
          submitLabel={messages.form.save}
          defaultValues={{
            date: transaction.date,
            categoryId: transaction.categoryId,
            amount: formatAmountInput(transaction.amount),
            note: transaction.note ?? '',
          }}
          onSubmit={async (values) => {
            await onSubmit(values);
            onClose();
          }}
          extraActions={
            <Button onClick={onClose} sx={{ height: 40 }}>
              {messages.form.cancel}
            </Button>
          }
        />
      </DialogContent>
    </Dialog>
  );
}
