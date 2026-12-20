import {
  useCategories,
  useCreateTransaction,
  useDeleteTransaction,
  useTransactions,
  useUpdateTransaction,
} from '@coinjar/budget-data-access';
import { useUiStore } from '@coinjar/budget-state';
import type { Transaction } from '@coinjar/shared-domain';
import { MoneyText } from '@coinjar/shared-ui';
import {
  formatPLN,
  isMonthKey,
  toDateKey,
  toMonthKey,
} from '@coinjar/shared-util';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Paper from '@mui/material/Paper';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import { useParams } from 'react-router';
import {
  getCategoryLabels,
  getCategoryOptions,
  getFilterCategoryOptions,
} from './category-options';
import { DeleteTransactionDialog } from './DeleteTransactionDialog';
import { EditTransactionDialog } from './EditTransactionDialog';
import { messages } from './messages';
import { filterTransactions, sumTransactions } from './transaction-filters';
import { TransactionFilters } from './TransactionFilters';
import { TransactionForm } from './TransactionForm';
import { toNewTransaction } from './transaction-form.schema';
import { TransactionTable } from './TransactionTable';

/** Today when it falls in the viewed month, otherwise the 1st of that month. */
function defaultDate(month: string): string {
  const today = new Date();
  return toMonthKey(today) === month ? toDateKey(today) : `${month}-01`;
}

export function TransactionsPage() {
  const { month = '' } = useParams();

  if (!isMonthKey(month)) {
    return (
      <Stack spacing={2}>
        <Typography variant="h4" component="h1">
          {messages.title}
        </Typography>
        <Alert severity="error">{messages.invalidMonth}</Alert>
      </Stack>
    );
  }
  return <MonthTransactions month={month} />;
}

function MonthTransactions({ month }: { month: string }) {
  const transactionsQuery = useTransactions(month);
  const categoriesQuery = useCategories();
  const createTransaction = useCreateTransaction();
  const updateTransaction = useUpdateTransaction();
  const deleteTransaction = useDeleteTransaction();

  const filters = useUiStore((state) => state.transactionFilters);
  const setFilters = useUiStore((state) => state.setTransactionFilters);
  const resetFilters = useUiStore((state) => state.resetTransactionFilters);
  const lastCategoryId = useUiStore((state) => state.lastCategoryId);
  const setLastCategoryId = useUiStore((state) => state.setLastCategoryId);

  const [editing, setEditing] = useState<Transaction | null>(null);
  const [deleting, setDeleting] = useState<Transaction | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  function renderBody() {
    if (transactionsQuery.isPending || categoriesQuery.isPending) {
      return (
        <Stack spacing={1} aria-busy="true" aria-label={messages.table.label}>
          <Skeleton variant="rounded" height={72} />
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} variant="rounded" height={36} />
          ))}
        </Stack>
      );
    }

    if (transactionsQuery.isError || categoriesQuery.isError) {
      return (
        <Alert
          severity="error"
          action={
            <Button
              color="inherit"
              size="small"
              onClick={() => {
                void transactionsQuery.refetch();
                void categoriesQuery.refetch();
              }}
            >
              {messages.retry}
            </Button>
          }
        >
          {messages.loadError}
        </Alert>
      );
    }

    // Narrowed by the checks above: both queries have data from here on.
    const transactions = transactionsQuery.data;
    const categories = categoriesQuery.data;

    const formOptions = getCategoryOptions(categories);
    const labels = getCategoryLabels(categories);
    const incomeIds = new Set(
      categories.filter((c) => c.type === 'income').map((c) => c.id),
    );
    const visible = filterTransactions(transactions, categories, filters)
      // Newest first; for one day the latest entry goes on top (fast entry).
      .toReversed()
      .toSorted((a, b) => b.date.localeCompare(a.date));
    const totals = sumTransactions(visible, categories);
    const rememberedCategory = formOptions.some(
      (o) => o.value === lastCategoryId,
    )
      ? (lastCategoryId ?? '')
      : '';

    return (
      <>
        <Paper
          variant="outlined"
          sx={{ p: 2 }}
          component="section"
          aria-label={messages.form.label}
        >
          <TransactionForm
            // New month, new default date: remount instead of syncing state.
            key={month}
            categoryOptions={formOptions}
            submitLabel={messages.form.add}
            resetAfterSubmit
            defaultValues={{
              date: defaultDate(month),
              categoryId: rememberedCategory,
              amount: '',
              note: '',
            }}
            onSubmit={(values) => {
              setActionError(null);
              setLastCategoryId(values.categoryId);
              // Optimistic: the form is ready for the next entry right away.
              createTransaction.mutate(toNewTransaction(values), {
                onError: () => setActionError(messages.addError),
              });
            }}
          />
        </Paper>

        <TransactionFilters
          filters={filters}
          categoryOptions={getFilterCategoryOptions(categories)}
          onChange={setFilters}
          onReset={resetFilters}
        />

        {transactions.length === 0 ? (
          <Stack spacing={0.5} sx={{ py: 3 }}>
            <Typography variant="h6" component="h2">
              {messages.empty.title}
            </Typography>
            <Typography color="text.secondary">
              {messages.empty.body}
            </Typography>
          </Stack>
        ) : visible.length === 0 ? (
          <Stack spacing={2} sx={{ py: 3, alignItems: 'flex-start' }}>
            <Typography variant="h6" component="h2">
              {messages.noResults.title}
            </Typography>
            <Button variant="outlined" onClick={resetFilters}>
              {messages.noResults.action}
            </Button>
          </Stack>
        ) : (
          <>
            <Stack
              component="section"
              aria-label={messages.summary.label}
              direction="row"
              useFlexGap
              sx={{ gap: 4, flexWrap: 'wrap' }}
            >
              <Typography variant="body2" color="text.secondary">
                {messages.summary.income}:{' '}
                <MoneyText grosze={totals.income} tone="income" bold />
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {messages.summary.expenses}:{' '}
                <MoneyText grosze={totals.expenses} bold />
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {messages.summary.balance}:{' '}
                <MoneyText grosze={totals.balance} tone="signed" bold />
              </Typography>
            </Stack>
            <TransactionTable
              transactions={visible}
              categoryLabels={labels}
              incomeCategoryIds={incomeIds}
              onEdit={setEditing}
              onDelete={setDeleting}
            />
          </>
        )}

        {editing ? (
          <EditTransactionDialog
            transaction={editing}
            categoryOptions={getCategoryOptions(categories, editing.categoryId)}
            onClose={() => setEditing(null)}
            onSubmit={async (values) => {
              await updateTransaction.mutateAsync({
                id: editing.id,
                transaction: toNewTransaction(values),
              });
            }}
          />
        ) : null}
        {deleting ? (
          <DeleteTransactionDialog
            description={`${labels.get(deleting.categoryId) ?? ''}, ${formatPLN(deleting.amount)}`}
            onClose={() => setDeleting(null)}
            onConfirm={() => {
              setActionError(null);
              deleteTransaction.mutate(deleting.id, {
                onError: () => setActionError(messages.deleteError),
              });
            }}
          />
        ) : null}
      </>
    );
  }

  return (
    <Stack spacing={2}>
      <Typography variant="h4" component="h1">
        {messages.title}
      </Typography>
      {actionError ? (
        <Alert severity="error" onClose={() => setActionError(null)}>
          {actionError}
        </Alert>
      ) : null}
      {renderBody()}
    </Stack>
  );
}
