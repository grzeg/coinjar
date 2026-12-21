import { useYearlySummary } from '@coinjar/budget-data-access';
import { MonthSwitcher } from '@coinjar/shared-ui';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { lazy, Suspense } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { messages } from './messages';
import { YearlyTable } from './YearlyTable';

// The chart library is large and only this page needs it, so it loads on demand.
const YearlyChart = lazy(() =>
  import('./YearlyChart').then((module) => ({ default: module.YearlyChart })),
);

const isYear = (value: string) => /^\d{4}$/.test(value);

export function YearlyPage() {
  const { year = '' } = useParams();
  const navigate = useNavigate();
  const valid = isYear(year);

  return (
    <Stack spacing={2}>
      <Stack
        direction="row"
        useFlexGap
        sx={{
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 2,
          flexWrap: 'wrap',
        }}
      >
        <Typography variant="h4" component="h1">
          {messages.title}
        </Typography>
        {valid ? (
          <Stack sx={{ width: 180 }}>
            <MonthSwitcher
              label={year}
              previousLabel={messages.year.previous}
              nextLabel={messages.year.next}
              onPrevious={() =>
                void navigate(`/year/${String(Number(year) - 1)}`)
              }
              onNext={() => void navigate(`/year/${String(Number(year) + 1)}`)}
            />
          </Stack>
        ) : null}
      </Stack>
      {valid ? (
        <YearContent year={year} />
      ) : (
        <Alert severity="error">{messages.invalidYear}</Alert>
      )}
    </Stack>
  );
}

function YearContent({ year }: { year: string }) {
  const { summary, isPending, isError, refetch } = useYearlySummary(year);

  if (isPending) {
    return (
      <Stack spacing={1} aria-busy="true" aria-label={messages.tableLabel}>
        {Array.from({ length: 8 }, (_, i) => (
          <Skeleton key={i} variant="rounded" height={34} />
        ))}
      </Stack>
    );
  }

  if (isError || !summary) {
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

  const hasData = summary.income.total !== 0 || summary.expenses.total !== 0;
  if (!hasData) {
    return (
      <Stack spacing={2} sx={{ alignItems: 'flex-start', py: 3 }}>
        <Typography variant="h6" component="h2">
          {messages.empty.title}
        </Typography>
        <Typography color="text.secondary">{messages.empty.body}</Typography>
        <Button
          component={Link}
          to={`/month/${year}-01/transactions`}
          variant="contained"
        >
          {messages.empty.action}
        </Button>
      </Stack>
    );
  }

  return (
    <>
      <Suspense fallback={<Skeleton variant="rounded" height={280} />}>
        <YearlyChart summary={summary} />
      </Suspense>
      <YearlyTable summary={summary} />
      <Typography variant="body2" color="text.secondary">
        {messages.averageNote(summary.monthsElapsed)}
      </Typography>
    </>
  );
}
