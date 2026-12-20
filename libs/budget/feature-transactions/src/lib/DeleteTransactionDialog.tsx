import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import { messages } from './messages';

interface DeleteTransactionDialogProps {
  /** One line describing the transaction, e.g. "Kawa, 12,50 zł, 2026-09-24". */
  description: string;
  onConfirm: () => void;
  onClose: () => void;
}

export function DeleteTransactionDialog({
  description,
  onConfirm,
  onClose,
}: DeleteTransactionDialogProps) {
  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle>{messages.delete.title}</DialogTitle>
      <DialogContent>
        <DialogContentText>{description}</DialogContentText>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>{messages.delete.cancel}</Button>
        <Button
          color="error"
          variant="contained"
          onClick={() => {
            // Optimistic: the dialog closes at once, the row is already gone.
            onConfirm();
            onClose();
          }}
        >
          {messages.delete.confirm}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
