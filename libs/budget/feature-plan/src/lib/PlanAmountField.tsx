import { formatAmountInput, toGrosze } from '@coinjar/shared-util';
import TextField from '@mui/material/TextField';
import { useState } from 'react';
import { messages } from './messages';

interface PlanAmountFieldProps {
  name: string;
  /** Grosze, as stored. */
  planned: number;
  onSave: (grosze: number) => void;
}

/**
 * Uncontrolled on purpose: the value is read when the user leaves the field
 * (or presses Enter), so a plan with 100 rows does not re-render on every key.
 * The parent keys it by `planned`, so a change from the server (e.g. copying a
 * plan) re-initialises the input without any syncing effect.
 */
export function PlanAmountField({
  name,
  planned,
  onSave,
}: PlanAmountFieldProps) {
  const [error, setError] = useState(false);

  function commit(raw: string) {
    // An empty field means "nothing planned".
    const grosze = raw.trim() === '' ? 0 : toGrosze(raw);
    if (grosze === null || grosze < 0) {
      setError(true);
      return;
    }
    setError(false);
    if (grosze !== planned) onSave(grosze);
  }

  return (
    <TextField
      defaultValue={formatAmountInput(planned)}
      error={error}
      helperText={error ? messages.amountInvalid : undefined}
      onBlur={(event) => commit(event.target.value)}
      onKeyDown={(event) => {
        if (event.key === 'Enter')
          event.currentTarget.querySelector('input')?.blur();
      }}
      slotProps={{
        htmlInput: {
          'aria-label': messages.table.amountLabel(name),
          inputMode: 'decimal',
          style: { textAlign: 'right', fontVariantNumeric: 'tabular-nums' },
        },
      }}
      sx={{ width: 150 }}
    />
  );
}
