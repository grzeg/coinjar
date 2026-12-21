import {
  formatAmount,
  formatMonthShort,
  fromGrosze,
} from '@coinjar/shared-util';
import Box from '@mui/material/Box';
import { useTheme } from '@mui/material/styles';
import { BarChart } from '@mui/x-charts/BarChart';
import type { YearlySummary } from '@coinjar/shared-domain';
import { messages } from './messages';

const compact = new Intl.NumberFormat('pl-PL', { notation: 'compact' });

interface YearlyChartProps {
  summary: YearlySummary;
}

/** Income and expenses per month. The table below holds the exact numbers. */
export function YearlyChart({ summary }: YearlyChartProps) {
  const theme = useTheme();
  const months = Array.from({ length: 12 }, (_, i) =>
    formatMonthShort(
      `${String(summary.year)}-${String(i + 1).padStart(2, '0')}`,
    ),
  );

  return (
    // One image for assistive tech: the exact numbers are in the table below.
    <Box role="img" aria-label={messages.chartLabel}>
      <BarChart
        height={280}
        xAxis={[{ scaleType: 'band', data: months }]}
        yAxis={[
          {
            valueFormatter: (value: number) =>
              compact.format(fromGrosze(value)),
          },
        ]}
        series={[
          {
            label: messages.sections.income,
            data: summary.income.months,
            color: theme.palette.income.main,
            valueFormatter: (value) =>
              value === null ? '' : formatAmount(value),
          },
          {
            label: messages.sections.expense,
            data: summary.expenses.months,
            color: theme.palette.expense.main,
            valueFormatter: (value) =>
              value === null ? '' : formatAmount(value),
          },
        ]}
      />
    </Box>
  );
}
