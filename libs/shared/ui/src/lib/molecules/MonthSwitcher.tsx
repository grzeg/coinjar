import ChevronLeft from '@mui/icons-material/ChevronLeft';
import ChevronRight from '@mui/icons-material/ChevronRight';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

export interface MonthSwitcherProps {
  /** Already formatted, e.g. "wrzesień 2026". The component is domain-agnostic. */
  label: string;
  previousLabel: string;
  nextLabel: string;
  onPrevious: () => void;
  onNext: () => void;
}

export function MonthSwitcher({
  label,
  previousLabel,
  nextLabel,
  onPrevious,
  onNext,
}: MonthSwitcherProps) {
  return (
    <Stack
      direction="row"
      sx={{ alignItems: 'center', justifyContent: 'space-between' }}
    >
      <IconButton
        size="small"
        color="inherit"
        aria-label={previousLabel}
        onClick={onPrevious}
      >
        <ChevronLeft />
      </IconButton>
      <Typography
        component="span"
        aria-live="polite"
        sx={{ fontWeight: 600, textTransform: 'capitalize' }}
      >
        {label}
      </Typography>
      <IconButton
        size="small"
        color="inherit"
        aria-label={nextLabel}
        onClick={onNext}
      >
        <ChevronRight />
      </IconButton>
    </Stack>
  );
}
