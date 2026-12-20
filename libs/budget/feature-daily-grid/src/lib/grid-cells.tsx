import TableCell, { type TableCellProps } from '@mui/material/TableCell';
import { styled } from '@mui/material/styles';
import type { ComponentType } from 'react';

// styled() instead of `sx` on every cell: the grid has thousands of them
// (CLAUDE.md section 8).

export const NAME_WIDTH = 210;
export const TOTAL_WIDTH = 104;

const stickyBase = { position: 'sticky' as const };

// Explicit types: the inferred ones of exported styled() cannot be written in
// the .d.ts of a library.
export const NameCell: ComponentType<TableCellProps> = styled(TableCell)(
  ({ theme }) => ({
    ...stickyBase,
    left: 0,
    zIndex: 2,
    minWidth: NAME_WIDTH,
    maxWidth: NAME_WIDTH,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    backgroundColor: theme.palette.background.paper,
  }),
);

export const TotalCell: ComponentType<TableCellProps> = styled(TableCell)(
  ({ theme }) => ({
    ...stickyBase,
    left: NAME_WIDTH,
    zIndex: 2,
    minWidth: TOTAL_WIDTH,
    textAlign: 'right',
    fontWeight: 600,
    whiteSpace: 'nowrap',
    backgroundColor: theme.palette.background.paper,
    borderRight: `1px solid ${theme.palette.divider}`,
  }),
);

interface DayProps {
  weekend?: boolean;
  today?: boolean;
}

const forwardDayProps = (prop: PropertyKey) =>
  prop !== 'weekend' && prop !== 'today';

export const DayHead: ComponentType<TableCellProps & DayProps> = styled(
  TableCell,
  {
    shouldForwardProp: forwardDayProps,
  },
)<DayProps>(({ theme, weekend, today }) => ({
  minWidth: 66,
  padding: theme.spacing(0.5, 0.5),
  textAlign: 'center',
  lineHeight: 1.2,
  ...(weekend && { backgroundColor: theme.palette.action.hover }),
  ...(today && {
    boxShadow: `inset 0 -3px 0 ${theme.palette.primary.main}`,
    color: theme.palette.primary.main,
  }),
}));

export const DayCell: ComponentType<TableCellProps & DayProps> = styled(
  TableCell,
  {
    shouldForwardProp: forwardDayProps,
  },
)<DayProps>(({ theme, weekend, today }) => ({
  minWidth: 66,
  padding: theme.spacing(0.5, 0.75),
  textAlign: 'right',
  fontSize: theme.typography.body2.fontSize,
  ...(weekend && { backgroundColor: theme.palette.action.hover }),
  ...(today && { backgroundColor: theme.palette.action.selected }),
  '&[data-cell]': { cursor: 'pointer' },
  '&[data-cell]:hover': { backgroundColor: theme.palette.action.selected },
  '&[data-cell]:focus-visible': {
    outline: `2px solid ${theme.palette.primary.main}`,
    outlineOffset: -2,
  },
}));
