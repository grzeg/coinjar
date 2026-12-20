import { ApiError } from '@coinjar/budget-data-access';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import { useState } from 'react';
import { messages } from './messages';

interface DeleteCategoryDialogProps {
  name: string;
  onConfirm: () => Promise<void>;
  onClose: () => void;
}

export function DeleteCategoryDialog({
  name,
  onConfirm,
  onClose,
}: DeleteCategoryDialogProps) {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function confirm() {
    setError(null);
    setPending(true);
    try {
      await onConfirm();
      onClose();
    } catch (caught) {
      // Typically 409: the category is used, so it can only be archived.
      setError(
        caught instanceof ApiError ? caught.message : messages.actionError,
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle>{messages.delete.title(name)}</DialogTitle>
      <DialogContent>
        {error ? (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        ) : null}
        <DialogContentText>{messages.delete.body}</DialogContentText>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>{messages.delete.cancel}</Button>
        <Button
          color="error"
          variant="contained"
          loading={pending}
          onClick={() => void confirm()}
        >
          {messages.delete.confirm}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
