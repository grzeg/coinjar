import {
  useCopyPlan,
  useMonthlySummary,
  usePlan,
  useSetPlanEntry,
} from '@coinjar/budget-data-access';
import type { CategoryType } from '@coinjar/shared-domain';
import { KpiCard } from '@coinjar/shared-ui';
import { addMonths, formatMonthLabel, isMonthKey } from '@coinjar/shared-util';
import ContentCopy from '@mui/icons-material/ContentCopy';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { messages } from './messages';
import { PlanTable } from './PlanTable';

export function PlanPage() {
  const { month = '' } = useParams();

  return (
    <Stack spacing={3}>
      <Typography variant="h4" component="h1">
        {messages.title}
      </Typography>
      {isMonthKey(month) ? (
        <MonthPlan month={month} />
      ) : (
        <Alert severity="error">{messages.invalidMonth}</Alert>
      )}
    </Stack>
  );
}

function MonthPlan({ month }: { month: string }) {
  const { summary, isPending, isError, refetch } = useMonthlySummary(month);
  const previousMonth = addMonths(month, -1);
  const previousPlan = usePlan(previousMonth);
  const setPlanEntry = useSetPlanEntry();
  const copyPlan = useCopyPlan();

  const [tab, setTab] = useState<CategoryType>('expense');
  const [confirmCopy, setConfirmCopy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  if (isPending) {
    return (
      <Stack spacing={2} aria-busy="true" aria-label={messages.table.label}>
        <Skeleton variant="rounded" height={116} />
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} variant="rounded" height={40} />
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

  if (summary.categories.length === 0) {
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

  const previousLabel = formatMonthLabel(previousMonth);
  const hasPlan = summary.plannedIncome !== 0 || summary.plannedExpenses !== 0;
  // Copying an empty plan would wipe this month's plan: only offer real plans.
  const canCopy = (previousPlan.data?.length ?? 0) > 0;

  function runCopy() {
    setError(null);
    setNotice(null);
    copyPlan.mutate(
      { month, fromMonth: previousMonth },
      {
        onSuccess: () => setNotice(messages.copy.done(previousLabel)),
        onError: () => setError(messages.copyError),
      },
    );
  }

  return (
    <>
      <Box
        component="section"
        aria-label={messages.summaryLabel}
        sx={{
          display: 'grid',
          gap: 2,
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
        }}
      >
        <KpiCard
          title={messages.plannedIncome}
          grosze={summary.plannedIncome}
          tone="income"
        />
        <KpiCard
          title={messages.plannedExpenses}
          grosze={summary.plannedExpenses}
        />
        <KpiCard
          title={messages.leftToAllocate}
          grosze={summary.leftToAllocate}
          tone="signed"
          caption={messages.leftToAllocateCaption}
        />
      </Box>

      {error ? (
        <Alert severity="error" onClose={() => setError(null)}>
          {error}
        </Alert>
      ) : null}
      {notice ? (
        <Alert severity="success" onClose={() => setNotice(null)}>
          {notice}
        </Alert>
      ) : null}

      <Stack
        direction="row"
        sx={{
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 2,
          flexWrap: 'wrap',
        }}
      >
        <Tabs
          value={tab}
          onChange={(_event, value: CategoryType) => setTab(value)}
          aria-label={messages.tabsLabel}
        >
          <Tab value="expense" label={messages.tabs.expense} />
          <Tab value="income" label={messages.tabs.income} />
        </Tabs>
        <Stack sx={{ alignItems: 'flex-end' }}>
          <Button
            variant="outlined"
            startIcon={<ContentCopy />}
            disabled={!canCopy || copyPlan.isPending}
            onClick={() => (hasPlan ? setConfirmCopy(true) : runCopy())}
          >
            {messages.copy.button(previousLabel)}
          </Button>
          {!previousPlan.isPending && !canCopy ? (
            <Typography variant="caption" color="text.secondary">
              {messages.copy.nothingToCopy(previousLabel)}
            </Typography>
          ) : null}
        </Stack>
      </Stack>

      <PlanTable
        rows={summary.categories.filter((row) => row.type === tab)}
        onSave={(categoryId, planned) => {
          setError(null);
          setNotice(null);
          setPlanEntry.mutate(
            { month, categoryId, planned },
            { onError: () => setError(messages.saveError) },
          );
        }}
      />

      {confirmCopy ? (
        <Dialog
          open
          onClose={() => setConfirmCopy(false)}
          fullWidth
          maxWidth="xs"
        >
          <DialogTitle>{messages.copy.confirmTitle(previousLabel)}</DialogTitle>
          <DialogContent>
            <DialogContentText>{messages.copy.confirmBody}</DialogContentText>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setConfirmCopy(false)}>
              {messages.copy.cancel}
            </Button>
            <Button
              color="error"
              variant="contained"
              onClick={() => {
                setConfirmCopy(false);
                runCopy();
              }}
            >
              {messages.copy.confirm}
            </Button>
          </DialogActions>
        </Dialog>
      ) : null}
    </>
  );
}
