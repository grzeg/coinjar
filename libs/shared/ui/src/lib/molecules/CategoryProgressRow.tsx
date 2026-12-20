import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { formatPercent } from '@coinjar/shared-util';
import { MoneyText } from '../atoms/MoneyText';
import { ProgressBar } from '../atoms/ProgressBar';

export interface CategoryProgressRowProps {
  name: string;
  /** Grosze. */
  planned: number;
  /** Grosze. */
  actual: number;
  /** Income rows are not "overspent" above 100%. */
  type?: 'income' | 'expense';
}

export function CategoryProgressRow({
  name,
  planned,
  actual,
  type = 'expense',
}: CategoryProgressRowProps) {
  // Nothing planned: no percentage (CLAUDE.md section 6), shown as an em dash.
  const ratio = planned === 0 ? null : actual / planned;
  // planned - actual: negative means overspent.
  const difference = planned - actual;

  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: 'minmax(0, 1fr) auto auto',
        columnGap: 3,
        rowGap: 0.75,
        alignItems: 'baseline',
        py: 1.25,
        borderBottom: 1,
        borderColor: 'divider',
      }}
    >
      <Typography noWrap title={name} sx={{ fontWeight: 500 }}>
        {name}
      </Typography>
      <Typography variant="body2" component="span" sx={{ textAlign: 'right' }}>
        <MoneyText grosze={actual} /> / <MoneyText grosze={planned} />
      </Typography>
      <Typography
        variant="body2"
        component="span"
        sx={{
          minWidth: '3.5ch',
          textAlign: 'right',
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        {formatPercent(ratio)}
      </Typography>
      <Box
        sx={{
          gridColumn: '1 / -1',
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1fr) auto',
          columnGap: 3,
          alignItems: 'center',
        }}
      >
        <ProgressBar
          ratio={ratio}
          label={name}
          overLimitIsBad={type === 'expense'}
        />
        <Typography
          variant="body2"
          component="span"
          sx={{ minWidth: '12ch', textAlign: 'right' }}
        >
          <MoneyText grosze={difference} tone="signed" />
        </Typography>
      </Box>
    </Box>
  );
}
