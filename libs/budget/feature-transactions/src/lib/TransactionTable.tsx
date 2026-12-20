import type { Transaction } from '@coinjar/shared-domain';
import { MoneyText } from '@coinjar/shared-ui';
import { formatDateKey } from '@coinjar/shared-util';
import DeleteOutlined from '@mui/icons-material/DeleteOutlined';
import EditOutlined from '@mui/icons-material/EditOutlined';
import IconButton from '@mui/material/IconButton';
import Paper from '@mui/material/Paper';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import { messages } from './messages';

interface TransactionTableProps {
  transactions: readonly Transaction[];
  /** id -> "Parent › Leaf". */
  categoryLabels: ReadonlyMap<string, string>;
  incomeCategoryIds: ReadonlySet<string>;
  onEdit: (transaction: Transaction) => void;
  onDelete: (transaction: Transaction) => void;
}

export function TransactionTable({
  transactions,
  categoryLabels,
  incomeCategoryIds,
  onEdit,
  onDelete,
}: TransactionTableProps) {
  return (
    // Fixed height + sticky header: long months scroll inside the table.
    <TableContainer
      component={Paper}
      variant="outlined"
      sx={{ maxHeight: 'min(70dvh, 760px)' }}
    >
      <Table stickyHeader aria-label={messages.table.label}>
        <TableHead>
          <TableRow>
            <TableCell sx={{ width: 120 }}>{messages.table.date}</TableCell>
            <TableCell>{messages.table.category}</TableCell>
            <TableCell>{messages.table.note}</TableCell>
            <TableCell align="right">{messages.table.amount}</TableCell>
            <TableCell align="right">{messages.table.actions}</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {transactions.map((transaction) => {
            const category = categoryLabels.get(transaction.categoryId) ?? '—';
            const date = formatDateKey(transaction.date);
            return (
              <TableRow key={transaction.id} hover>
                <TableCell sx={{ whiteSpace: 'nowrap' }}>{date}</TableCell>
                <TableCell>{category}</TableCell>
                <TableCell sx={{ color: 'text.secondary' }}>
                  {transaction.note}
                </TableCell>
                <TableCell align="right">
                  <MoneyText
                    grosze={transaction.amount}
                    tone={
                      incomeCategoryIds.has(transaction.categoryId)
                        ? 'income'
                        : 'neutral'
                    }
                  />
                </TableCell>
                <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                  <IconButton
                    size="small"
                    aria-label={messages.table.edit(category, date)}
                    onClick={() => onEdit(transaction)}
                  >
                    <EditOutlined fontSize="small" />
                  </IconButton>
                  <IconButton
                    size="small"
                    aria-label={messages.table.delete(category, date)}
                    onClick={() => onDelete(transaction)}
                  >
                    <DeleteOutlined fontSize="small" />
                  </IconButton>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
