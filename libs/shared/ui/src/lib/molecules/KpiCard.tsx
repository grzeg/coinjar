import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import type { ReactNode } from 'react';
import { MoneyText, type MoneyTone } from '../atoms/MoneyText';

export interface KpiCardProps {
  title: string;
  /** Amount in grosze. Pass `valueText` instead for non-money figures. */
  grosze?: number;
  valueText?: string;
  tone?: MoneyTone;
  /** One short line under the figure, e.g. "z planowanych 20 100,00 zł". */
  caption?: ReactNode;
}

export function KpiCard({
  title,
  grosze,
  valueText,
  tone = 'neutral',
  caption,
}: KpiCardProps) {
  return (
    <Paper
      variant="outlined"
      component="section"
      aria-label={title}
      sx={{ p: 2.5, minWidth: 220 }}
    >
      <Typography variant="body2" color="text.secondary">
        {title}
      </Typography>
      <Typography variant="amount" component="p" sx={{ mt: 0.5 }}>
        {grosze === undefined ? (
          valueText
        ) : (
          <MoneyText grosze={grosze} tone={tone} bold />
        )}
      </Typography>
      {caption ? (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          {caption}
        </Typography>
      ) : null}
    </Paper>
  );
}
