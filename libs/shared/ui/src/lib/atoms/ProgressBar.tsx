import LinearProgress from '@mui/material/LinearProgress';

export interface ProgressBarProps {
  /** Realisation as a ratio: 0.5 = 50%, 1.2 = 120% (over the limit). null = nothing to compare. */
  ratio: number | null;
  /** Accessible name, e.g. the category name. */
  label: string;
  /** Spending bars turn red above 100%; income bars never do. */
  overLimitIsBad?: boolean;
}

export function ProgressBar({
  ratio,
  label,
  overLimitIsBad = true,
}: ProgressBarProps) {
  const value =
    ratio === null ? 0 : Math.round(Math.min(Math.max(ratio, 0), 1) * 100);
  const over = overLimitIsBad && ratio !== null && ratio > 1;

  return (
    <LinearProgress
      variant="determinate"
      value={value}
      color={over ? 'error' : 'primary'}
      aria-label={label}
      sx={{ bgcolor: 'action.hover' }}
    />
  );
}
