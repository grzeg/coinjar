import type { CategoryRealisation } from '@coinjar/shared-domain';
import { MoneyText } from '@coinjar/shared-ui';
import Paper from '@mui/material/Paper';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import { messages } from './messages';
import { PlanAmountField } from './PlanAmountField';

interface PlanTableProps {
  rows: readonly CategoryRealisation[];
  onSave: (categoryId: string, grosze: number) => void;
}

function LeafRow({
  row,
  indent,
  onSave,
}: {
  row: CategoryRealisation;
  indent: boolean;
  onSave: PlanTableProps['onSave'];
}) {
  return (
    <TableRow hover>
      <TableCell sx={{ pl: indent ? 4 : 2, fontWeight: indent ? 400 : 600 }}>
        {row.name}
      </TableCell>
      <TableCell align="right">
        <PlanAmountField
          // Re-initialise when the stored value changes (save, copy from another month).
          key={`${row.categoryId}-${String(row.planned)}`}
          name={row.name}
          planned={row.planned}
          onSave={(grosze) => onSave(row.categoryId, grosze)}
        />
      </TableCell>
      <TableCell align="right">
        <MoneyText grosze={row.actual} />
      </TableCell>
    </TableRow>
  );
}

export function PlanTable({ rows, onSave }: PlanTableProps) {
  return (
    <TableContainer component={Paper} variant="outlined">
      <Table aria-label={messages.table.label}>
        <TableHead>
          <TableRow>
            <TableCell>{messages.table.category}</TableCell>
            <TableCell align="right">{messages.table.planned}</TableCell>
            <TableCell align="right">{messages.table.actual}</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.flatMap((row) =>
            row.children.length === 0
              ? [
                  <LeafRow
                    key={row.categoryId}
                    row={row}
                    indent={false}
                    onSave={onSave}
                  />,
                ]
              : [
                  // A parent row only shows sums: amounts are planned on leaves.
                  <TableRow
                    key={row.categoryId}
                    sx={{ bgcolor: 'action.hover' }}
                  >
                    <TableCell sx={{ fontWeight: 600 }}>{row.name}</TableCell>
                    <TableCell align="right">
                      <MoneyText grosze={row.planned} bold />
                    </TableCell>
                    <TableCell align="right">
                      <MoneyText grosze={row.actual} bold />
                    </TableCell>
                  </TableRow>,
                  ...row.children.map((child) => (
                    <LeafRow
                      key={child.categoryId}
                      row={child}
                      indent
                      onSave={onSave}
                    />
                  )),
                ],
          )}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
