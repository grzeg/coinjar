import { useDailyGrid } from '@coinjar/budget-data-access';
import { isMonthKey, toMonthKey } from '@coinjar/shared-util';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { CellDialog } from './CellDialog';
import { GridTable, type CellTarget } from './GridTable';
import { messages } from './messages';

/** The day to highlight: today, but only when the viewed month is the current one. */
function todayDayIn(month: string): number | null {
  const today = new Date();
  return toMonthKey(today) === month ? today.getDate() : null;
}

export function DailyGridPage() {
  const { month = '' } = useParams();

  return (
    <Stack spacing={2}>
      <Typography variant="h4" component="h1">
        {messages.title}
      </Typography>
      {isMonthKey(month) ? (
        <MonthGrid month={month} />
      ) : (
        <Alert severity="error">{messages.invalidMonth}</Alert>
      )}
    </Stack>
  );
}

function MonthGrid({ month }: { month: string }) {
  const { grid, isPending, isError, refetch } = useDailyGrid(month);
  const [openCell, setOpenCell] = useState<CellTarget | null>(null);

  if (isPending) {
    return (
      <Stack spacing={1} aria-busy="true" aria-label={messages.tableLabel}>
        {Array.from({ length: 8 }, (_, i) => (
          <Skeleton key={i} variant="rounded" height={34} />
        ))}
      </Stack>
    );
  }

  if (isError || !grid) {
    return (
      <Alert
        severity="error"
        action={
          <Button color="inherit" size="small" onClick={() => void refetch()}>
            {messages.retry}
          </Button>
        }
      >
        {messages.loadError}
      </Alert>
    );
  }

  if (grid.rows.length === 0) {
    return (
      <Stack spacing={2} sx={{ alignItems: 'flex-start', py: 3 }}>
        <Typography variant="h6" component="h2">
          {messages.empty.title}
        </Typography>
        <Typography color="text.secondary">{messages.empty.body}</Typography>
        <Button component={Link} to="/categories" variant="contained">
          {messages.empty.action}
        </Button>
      </Stack>
    );
  }

  return (
    <>
      <Typography variant="body2" color="text.secondary">
        {messages.hint}
      </Typography>
      <GridTable
        grid={grid}
        month={month}
        todayDay={todayDayIn(month)}
        onOpenCell={setOpenCell}
      />
      {openCell ? (
        <CellDialog
          month={month}
          target={openCell}
          onClose={() => setOpenCell(null)}
        />
      ) : null}
    </>
  );
}
