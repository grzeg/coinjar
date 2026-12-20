import type {
  YearlyRow,
  YearlySummary,
  YearlyTotals,
} from '@coinjar/shared-domain';
import { formatAmount, formatMonthShort } from '@coinjar/shared-util';
import ExpandLess from '@mui/icons-material/ExpandLess';
import ExpandMore from '@mui/icons-material/ExpandMore';
import IconButton from '@mui/material/IconButton';
import Paper from '@mui/material/Paper';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import { styled, type Theme } from '@mui/material/styles';
import { useState } from 'react';
import { Link } from 'react-router';
import { messages } from './messages';

const NAME_WIDTH = 230;

// Not exported, so no explicit declaration types are needed.
const NameCell = styled(TableCell)(({ theme }) => ({
  position: 'sticky',
  left: 0,
  zIndex: 2,
  minWidth: NAME_WIDTH,
  maxWidth: NAME_WIDTH,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
  backgroundColor: theme.palette.background.paper,
}));

const NumberCell = styled(TableCell, {
  shouldForwardProp: (prop) => prop !== 'negative' && prop !== 'strong',
})<{ negative?: boolean; strong?: boolean }>(({ theme, negative, strong }) => ({
  minWidth: 84,
  textAlign: 'right',
  whiteSpace: 'nowrap',
  ...(strong && { fontWeight: 600 }),
  ...(negative && { color: theme.palette.error.main }),
}));

// A sticky cell must stay opaque, so the row tint is layered over the paper colour.
const tint = (theme: Theme) => ({
  backgroundImage: `linear-gradient(${theme.palette.action.hover}, ${theme.palette.action.hover})`,
});

const text = (grosze: number) => (grosze === 0 ? '' : formatAmount(grosze));

interface YearlyTableProps {
  summary: YearlySummary;
}

export function YearlyTable({ summary }: YearlyTableProps) {
  const [expanded, setExpanded] = useState<readonly string[]>([]);
  const toggle = (id: string) =>
    setExpanded((current) =>
      current.includes(id)
        ? current.filter((other) => other !== id)
        : [...current, id],
    );

  const monthKeys = Array.from(
    { length: 12 },
    (_, i) => `${String(summary.year)}-${String(i + 1).padStart(2, '0')}`,
  );

  const numbers = (
    row: { months: readonly number[]; total: number; average: number },
    options: { strong?: boolean; signed?: boolean } = {},
  ) => (
    <>
      {row.months.map((amount, i) => (
        <NumberCell
          key={monthKeys[i]}
          strong={options.strong}
          negative={options.signed && amount < 0}
        >
          {text(amount)}
        </NumberCell>
      ))}
      <NumberCell strong negative={options.signed && row.total < 0}>
        {formatAmount(row.total)}
      </NumberCell>
      <NumberCell negative={options.signed && row.average < 0}>
        {formatAmount(row.average)}
      </NumberCell>
    </>
  );

  function categoryRows(row: YearlyRow) {
    const isOpen = expanded.includes(row.categoryId);
    const parent = (
      <TableRow
        key={row.categoryId}
        hover
        sx={row.children.length > 0 ? { bgcolor: 'action.hover' } : undefined}
      >
        <NameCell
          component="th"
          scope="row"
          sx={[{ fontWeight: 600 }, row.children.length > 0 && tint]}
          title={row.name}
        >
          {row.children.length > 0 ? (
            <IconButton
              size="small"
              aria-expanded={isOpen}
              aria-label={
                isOpen ? messages.collapse(row.name) : messages.expand(row.name)
              }
              onClick={() => toggle(row.categoryId)}
              sx={{ mr: 0.5, ml: -0.5 }}
            >
              {isOpen ? (
                <ExpandLess fontSize="small" />
              ) : (
                <ExpandMore fontSize="small" />
              )}
            </IconButton>
          ) : (
            <span style={{ display: 'inline-block', width: 28 }} />
          )}
          {row.name}
        </NameCell>
        {numbers(row)}
      </TableRow>
    );
    const children = isOpen
      ? row.children.map((child) => (
          <TableRow key={child.categoryId} hover>
            <NameCell
              component="th"
              scope="row"
              sx={{ pl: 7 }}
              title={child.name}
            >
              {child.name}
            </NameCell>
            {numbers(child)}
          </TableRow>
        ))
      : [];
    return [parent, ...children];
  }

  const totalsRow = (label: string, totals: YearlyTotals, signed = false) => (
    <TableRow key={label}>
      <NameCell component="th" scope="row" sx={{ fontWeight: 700 }}>
        {label}
      </NameCell>
      {numbers(totals, { strong: true, signed })}
    </TableRow>
  );

  return (
    <TableContainer
      component={Paper}
      variant="outlined"
      sx={{ maxHeight: 'min(74dvh, 840px)' }}
    >
      <Table
        stickyHeader
        aria-label={messages.tableLabel}
        sx={{ width: 'max-content', minWidth: '100%' }}
      >
        <TableHead>
          <TableRow>
            <NameCell component="th" scope="col" sx={{ zIndex: 4 }}>
              {messages.category}
            </NameCell>
            {monthKeys.map((key) => (
              <NumberCell key={key} component="th" scope="col">
                <Link
                  to={`/month/${key}`}
                  aria-label={messages.monthLink(
                    `${formatMonthShort(key)} ${String(summary.year)}`,
                  )}
                  style={{ color: 'inherit', textDecoration: 'none' }}
                >
                  {formatMonthShort(key)}
                </Link>
              </NumberCell>
            ))}
            <NumberCell component="th" scope="col" strong>
              {messages.total}
            </NumberCell>
            <NumberCell component="th" scope="col">
              {messages.average}
            </NumberCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {(['income', 'expense'] as const).flatMap((type) => {
            const rows = summary.rows.filter((row) => row.type === type);
            if (rows.length === 0) return [];
            return [
              <TableRow key={`${type}-header`}>
                <NameCell
                  component="th"
                  scope="rowgroup"
                  sx={{ fontWeight: 700 }}
                  colSpan={15}
                >
                  {messages.sections[type]}
                </NameCell>
              </TableRow>,
              ...rows.flatMap(categoryRows),
              totalsRow(
                messages.totalOf[type],
                type === 'income' ? summary.income : summary.expenses,
              ),
            ];
          })}
          {totalsRow(messages.balance, summary.balance, true)}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
