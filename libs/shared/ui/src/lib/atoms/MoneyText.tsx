import Typography from '@mui/material/Typography';
import { formatPLN } from '@coinjar/shared-util';

export type MoneyTone = 'neutral' | 'income' | 'expense' | 'signed';

export interface MoneyTextProps {
  /** Amount in grosze (integer). Never złoty. */
  grosze: number;
  /**
   * `neutral` uses the text colour, `income` and `expense` the token colours,
   * `signed` marks a negative amount (e.g. an overspent difference) in the error colour.
   */
  tone?: MoneyTone;
  bold?: boolean;
}

const toneColor = {
  neutral: 'text.primary',
  income: 'income.main',
  expense: 'expense.main',
} as const;

export function MoneyText({
  grosze,
  tone = 'neutral',
  bold = false,
}: MoneyTextProps) {
  const color =
    tone === 'signed'
      ? grosze < 0
        ? 'error.main'
        : 'text.primary'
      : toneColor[tone];

  return (
    <Typography
      component="span"
      // Inherit the size: a table cell, a KPI figure or a sentence sets its own.
      variant="inherit"
      sx={{
        color,
        fontWeight: bold ? 600 : 'inherit',
        fontVariantNumeric: 'tabular-nums',
        whiteSpace: 'nowrap',
      }}
    >
      {formatPLN(grosze)}
    </Typography>
  );
}
