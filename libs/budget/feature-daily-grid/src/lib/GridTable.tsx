import type {
  DailyGrid,
  DailyGridRow,
  DailyTotals,
} from '@coinjar/shared-domain';
import {
  formatAmount,
  formatDateKeyLong,
  formatWeekdayShort,
  weekdayIndex,
} from '@coinjar/shared-util';
import Paper from '@mui/material/Paper';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import type { Theme } from '@mui/material/styles';
import { useRef, useState, type KeyboardEvent, type MouseEvent } from 'react';
import { DayCell, DayHead, NameCell, TotalCell } from './grid-cells';
import { messages } from './messages';

export interface CellTarget {
  categoryId: string;
  /** "Parent › Leaf", or just the name of a top-level leaf. */
  label: string;
  /** 1-based day of the month. */
  day: number;
}

interface GridTableProps {
  grid: DailyGrid;
  month: string;
  /** Day of month to highlight, or null when the viewed month is not the current one. */
  todayDay: number | null;
  onOpenCell: (target: CellTarget) => void;
}

interface Leaf {
  row: DailyGridRow;
  label: string;
}

const pad = (day: number) => String(day).padStart(2, '0');
const cellKey = (categoryId: string, day: number) =>
  `${categoryId}|${String(day)}`;
// A sticky cell must stay opaque, so the row tint is layered over the paper colour.
const tint = (theme: Theme) => ({
  backgroundImage: `linear-gradient(${theme.palette.action.hover}, ${theme.palette.action.hover})`,
});

const text = (grosze: number) => (grosze === 0 ? '' : formatAmount(grosze));

/**
 * Spreadsheet-like grid: sticky header, name and total columns, one tab stop
 * with arrow-key navigation (Enter opens the cell). Clicks and keys are handled
 * once on the body (event delegation), not on thousands of cells.
 */
export function GridTable({
  grid,
  month,
  todayDay,
  onOpenCell,
}: GridTableProps) {
  const tableRef = useRef<HTMLTableElement>(null);
  const [activeKey, setActiveKey] = useState<string | null>(null);

  const days = Array.from({ length: grid.daysInMonth }, (_, i) => i + 1);
  const dateKeys = days.map((day) => `${month}-${pad(day)}`);
  const dayLabels = dateKeys.map(formatDateKeyLong);
  const weekdays = dateKeys.map((key) => ({
    name: formatWeekdayShort(key),
    weekend: [0, 6].includes(weekdayIndex(key)),
  }));

  const sections = (['expense', 'income'] as const).map((type) => ({
    type,
    rows: grid.rows.filter((row) => row.type === type),
    totals: type === 'expense' ? grid.expenses : grid.income,
  }));
  // Leaf rows in display order: the cells you can open, and the arrow-key order.
  const leaves: Leaf[] = sections.flatMap(({ rows }) =>
    rows.flatMap((row) =>
      row.children.length > 0
        ? row.children.map((child) => ({
            row: child,
            label: `${row.name} › ${child.name}`,
          }))
        : [{ row, label: row.name }],
    ),
  );
  const firstLeaf = leaves[0];
  const tabStop =
    activeKey ?? (firstLeaf ? cellKey(firstLeaf.row.categoryId, 1) : null);

  function moveTo(categoryId: string, day: number) {
    const key = cellKey(categoryId, day);
    setActiveKey(key);
    tableRef.current
      ?.querySelector<HTMLElement>(`[data-cell="${key}"]`)
      ?.focus();
  }

  function open(categoryId: string, day: number) {
    const leaf = leaves.find((item) => item.row.categoryId === categoryId);
    if (!leaf) return;
    setActiveKey(cellKey(categoryId, day));
    onOpenCell({ categoryId, label: leaf.label, day });
  }

  function targetOf(
    element: EventTarget,
  ): { categoryId: string; day: number } | null {
    const cell = (element as HTMLElement).closest<HTMLElement>('[data-cell]');
    const [categoryId, day] = (cell?.dataset['cell'] ?? '').split('|');
    return categoryId && day ? { categoryId, day: Number(day) } : null;
  }

  function handleClick(event: MouseEvent) {
    const target = targetOf(event.target);
    if (target) open(target.categoryId, target.day);
  }

  function handleKeyDown(event: KeyboardEvent) {
    const target = targetOf(event.target);
    if (!target) return;
    const index = leaves.findIndex(
      (leaf) => leaf.row.categoryId === target.categoryId,
    );
    const lastRow = leaves.length - 1;
    let nextIndex = index;
    let nextDay = target.day;

    switch (event.key) {
      case 'ArrowLeft':
        nextDay = Math.max(1, target.day - 1);
        break;
      case 'ArrowRight':
        nextDay = Math.min(grid.daysInMonth, target.day + 1);
        break;
      case 'ArrowUp':
        nextIndex = Math.max(0, index - 1);
        break;
      case 'ArrowDown':
        nextIndex = Math.min(lastRow, index + 1);
        break;
      case 'Home':
        nextDay = 1;
        break;
      case 'End':
        nextDay = grid.daysInMonth;
        break;
      case 'Enter':
      case ' ':
        event.preventDefault();
        open(target.categoryId, target.day);
        return;
      default:
        return;
    }
    event.preventDefault();
    const next = leaves[nextIndex];
    if (next) moveTo(next.row.categoryId, nextDay);
  }

  function dayCells(row: { days: readonly number[] }, leaf?: Leaf) {
    return days.map((day, i) => {
      const amount = row.days[i] ?? 0;
      const common = { weekend: weekdays[i]?.weekend, today: day === todayDay };
      if (!leaf) {
        return (
          <DayCell key={day} {...common}>
            {text(amount)}
          </DayCell>
        );
      }
      const key = cellKey(leaf.row.categoryId, day);
      return (
        <DayCell
          key={day}
          {...common}
          role="gridcell"
          data-cell={key}
          tabIndex={key === tabStop ? 0 : -1}
          aria-label={messages.cellLabel(
            leaf.label,
            dayLabels[i] ?? '',
            amount === 0 ? null : formatAmount(amount),
          )}
        >
          {text(amount)}
        </DayCell>
      );
    });
  }

  const totalsRow = (label: string, totals: DailyTotals) => (
    <TableRow key={label}>
      <NameCell component="th" scope="row" sx={{ fontWeight: 600 }}>
        {label}
      </NameCell>
      <TotalCell>{formatAmount(totals.total)}</TotalCell>
      {dayCells(totals)}
    </TableRow>
  );

  return (
    <TableContainer
      component={Paper}
      variant="outlined"
      sx={{ maxHeight: 'min(72dvh, 820px)' }}
    >
      <Table
        ref={tableRef}
        stickyHeader
        role="grid"
        aria-label={messages.tableLabel}
        sx={{ width: 'max-content', minWidth: '100%' }}
      >
        <TableHead>
          <TableRow>
            <NameCell component="th" scope="col" sx={{ zIndex: 4 }}>
              {messages.category}
            </NameCell>
            <TotalCell component="th" scope="col" sx={{ zIndex: 4 }}>
              {messages.total}
            </TotalCell>
            {days.map((day, i) => (
              <DayHead
                key={day}
                component="th"
                scope="col"
                weekend={weekdays[i]?.weekend}
                today={day === todayDay}
              >
                <strong>{day}</strong>
                <br />
                <span>{weekdays[i]?.name}</span>
              </DayHead>
            ))}
          </TableRow>
        </TableHead>
        <TableBody onClick={handleClick} onKeyDown={handleKeyDown}>
          {sections.flatMap(({ type, rows, totals }) =>
            rows.length === 0
              ? []
              : [
                  <TableRow key={`${type}-header`}>
                    <NameCell
                      component="th"
                      scope="rowgroup"
                      sx={{ fontWeight: 700 }}
                    >
                      {messages.sections[type]}
                    </NameCell>
                    <TotalCell />
                    {dayCells({ days: [] })}
                  </TableRow>,
                  ...rows.flatMap((row) =>
                    row.children.length === 0
                      ? [
                          <TableRow key={row.categoryId} hover>
                            <NameCell
                              component="th"
                              scope="row"
                              title={row.name}
                            >
                              {row.name}
                            </NameCell>
                            <TotalCell>{text(row.total)}</TotalCell>
                            {dayCells(row, { row, label: row.name })}
                          </TableRow>,
                        ]
                      : [
                          <TableRow
                            key={row.categoryId}
                            sx={{ bgcolor: 'action.hover' }}
                          >
                            <NameCell
                              component="th"
                              scope="row"
                              sx={[{ fontWeight: 600 }, tint]}
                              title={row.name}
                            >
                              {row.name}
                            </NameCell>
                            <TotalCell sx={tint}>{text(row.total)}</TotalCell>
                            {dayCells(row)}
                          </TableRow>,
                          ...row.children.map((child) => (
                            <TableRow key={child.categoryId} hover>
                              <NameCell
                                component="th"
                                scope="row"
                                sx={{ pl: 4 }}
                                title={child.name}
                              >
                                {child.name}
                              </NameCell>
                              <TotalCell>{text(child.total)}</TotalCell>
                              {dayCells(child, {
                                row: child,
                                label: `${row.name} › ${child.name}`,
                              })}
                            </TableRow>
                          )),
                        ],
                  ),
                  totalsRow(messages.totalOf[type], totals),
                ],
          )}
          {totalsRow(messages.balance, grid.balance)}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
