import { useMonthlySummary } from '@coinjar/budget-data-access';
import type { MonthlySummary } from '@coinjar/shared-domain';
import { KpiCard } from '@coinjar/shared-ui';
import { formatPLN, formatPercent, isMonthKey } from '@coinjar/shared-util';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { Link, useParams } from 'react-router';
import { messages } from './messages';
import { RealisationList } from './RealisationList';

export function DashboardPage() {
  const { month = '' } = useParams();

  return (
    <Stack spacing={3}>
      <Typography variant="h4" component="h1">
        {messages.title}
      </Typography>
      {isMonthKey(month) ? (
        <MonthDashboard month={month} />
      ) : (
        <Alert severity="error">{messages.invalidMonth}</Alert>
      )}
    </Stack>
  );
}

function isEmptyMonth(summary: MonthlySummary): boolean {
  return (
    summary.plannedIncome === 0 &&
    summary.plannedExpenses === 0 &&
    summary.actualIncome === 0 &&
    summary.actualExpenses === 0
  );
}

function MonthDashboard({ month }: { month: string }) {
  const { summary, isPending, isError, refetch } = useMonthlySummary(month);

  if (isPending) {
    return (
      <Stack spacing={2} aria-busy="true" aria-label={messages.kpiLabel}>
        <Box
          sx={{
            display: 'grid',
            gap: 2,
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          }}
        >
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} variant="rounded" height={116} />
          ))}
        </Box>
        <Skeleton variant="rounded" height={240} />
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

  if (isEmptyMonth(summary)) {
    return (
      <Stack spacing={2} sx={{ alignItems: 'flex-start', py: 3 }}>
        <Typography variant="h6" component="h2">
          {messages.empty.title}
        </Typography>
        <Typography color="text.secondary">{messages.empty.body}</Typography>
        <Stack direction="row" spacing={1}>
          <Button
            component={Link}
            to={`/month/${month}/plan`}
            variant="contained"
          >
            {messages.empty.plan}
          </Button>
          <Button
            component={Link}
            to={`/month/${month}/transactions`}
            variant="outlined"
          >
            {messages.empty.transactions}
          </Button>
        </Stack>
      </Stack>
    );
  }

  return (
    <>
      <Box
        component="section"
        aria-label={messages.kpiLabel}
        sx={{
          display: 'grid',
          gap: 2,
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
        }}
      >
        <KpiCard
          title={messages.kpi.income}
          grosze={summary.actualIncome}
          tone="income"
          caption={messages.kpi.ofPlanned(formatPLN(summary.plannedIncome))}
        />
        <KpiCard
          title={messages.kpi.expenses}
          grosze={summary.actualExpenses}
          caption={messages.kpi.ofPlanned(formatPLN(summary.plannedExpenses))}
        />
        <KpiCard
          title={messages.kpi.available}
          grosze={summary.availableToSpend}
          tone="signed"
          caption={messages.kpi.daysLeft(summary.daysLeft)}
        />
        <KpiCard
          title={messages.kpi.perDay}
          grosze={summary.averageAvailablePerDay}
          tone="signed"
          caption={messages.kpi.perDayCaption}
        />
        <KpiCard
          title={messages.kpi.leftToAllocate}
          grosze={summary.leftToAllocate}
          tone="signed"
          caption={messages.kpi.leftToAllocateCaption}
        />
        <KpiCard
          title={messages.kpi.incomeSpent}
          valueText={formatPercent(summary.incomeSpentRatio)}
          caption={messages.kpi.monthElapsed(
            formatPercent(summary.monthElapsedRatio),
          )}
        />
      </Box>

      <RealisationList rows={summary.categories} type="expense" />
      <RealisationList rows={summary.categories} type="income" />
    </>
  );
}
