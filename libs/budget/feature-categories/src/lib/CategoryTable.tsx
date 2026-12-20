import {
  getMovePatches,
  type Category,
  type CategoryNode,
} from '@coinjar/shared-domain';
import ArchiveOutlined from '@mui/icons-material/ArchiveOutlined';
import ArrowDownward from '@mui/icons-material/ArrowDownward';
import ArrowUpward from '@mui/icons-material/ArrowUpward';
import DeleteOutlined from '@mui/icons-material/DeleteOutlined';
import EditOutlined from '@mui/icons-material/EditOutlined';
import ExpandLess from '@mui/icons-material/ExpandLess';
import ExpandMore from '@mui/icons-material/ExpandMore';
import PlaylistAdd from '@mui/icons-material/PlaylistAdd';
import UnarchiveOutlined from '@mui/icons-material/UnarchiveOutlined';
import Chip from '@mui/material/Chip';
import IconButton from '@mui/material/IconButton';
import Paper from '@mui/material/Paper';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import { messages } from './messages';

export interface CategoryTableActions {
  onToggleCollapsed: (id: string) => void;
  onAddSub: (parent: Category) => void;
  onRename: (category: Category) => void;
  onMove: (patches: { id: string; order: number }[]) => void;
  onToggleArchived: (category: Category, children: Category[]) => void;
  onDelete: (category: Category) => void;
}

interface CategoryTableProps extends CategoryTableActions {
  nodes: CategoryNode[];
  collapsedIds: readonly string[];
}

interface RowProps extends CategoryTableActions {
  category: Category;
  children: Category[];
  /** Siblings in the same group, used to work out the move buttons. */
  siblings: Category[];
  depth: 0 | 1;
  expanded?: boolean;
}

function CategoryRow({
  category,
  children,
  siblings,
  depth,
  expanded,
  onToggleCollapsed,
  onAddSub,
  onRename,
  onMove,
  onToggleArchived,
  onDelete,
}: RowProps) {
  const { name } = category;
  const canMoveUp = getMovePatches(siblings, category.id, 'up').length > 0;
  const canMoveDown = getMovePatches(siblings, category.id, 'down').length > 0;
  const hasChildren = children.length > 0;

  return (
    <TableRow hover>
      {/* Only the name is dimmed: the restore button must stay clearly usable. */}
      <TableCell
        sx={{ pl: depth === 0 ? 1 : 7, opacity: category.archived ? 0.6 : 1 }}
      >
        {depth === 0 && hasChildren ? (
          <IconButton
            size="small"
            aria-expanded={expanded}
            aria-label={
              expanded ? messages.row.collapse(name) : messages.row.expand(name)
            }
            onClick={() => onToggleCollapsed(category.id)}
          >
            {expanded ? (
              <ExpandLess fontSize="small" />
            ) : (
              <ExpandMore fontSize="small" />
            )}
          </IconButton>
        ) : depth === 0 ? (
          // Keeps names of top-level leaves aligned with the ones that expand.
          <span style={{ display: 'inline-block', width: 34 }} />
        ) : null}
        <Typography
          component="span"
          sx={{
            fontWeight: depth === 0 ? 600 : 400,
            ml: depth === 0 ? 0.5 : 0,
          }}
        >
          {name}
        </Typography>
        {category.archived ? (
          <Chip size="small" label={messages.table.archived} sx={{ ml: 1.5 }} />
        ) : null}
        {depth === 0 && hasChildren ? (
          <Typography
            component="span"
            variant="body2"
            color="text.secondary"
            sx={{ ml: 1.5 }}
          >
            {messages.table.subcategoryCount(children.length)}
          </Typography>
        ) : null}
      </TableCell>
      <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
        {depth === 0 ? (
          <IconButton
            size="small"
            aria-label={messages.row.addSub(name)}
            onClick={() => onAddSub(category)}
          >
            <PlaylistAdd fontSize="small" />
          </IconButton>
        ) : null}
        <IconButton
          size="small"
          aria-label={messages.row.moveUp(name)}
          disabled={!canMoveUp}
          onClick={() => onMove(getMovePatches(siblings, category.id, 'up'))}
        >
          <ArrowUpward fontSize="small" />
        </IconButton>
        <IconButton
          size="small"
          aria-label={messages.row.moveDown(name)}
          disabled={!canMoveDown}
          onClick={() => onMove(getMovePatches(siblings, category.id, 'down'))}
        >
          <ArrowDownward fontSize="small" />
        </IconButton>
        <IconButton
          size="small"
          aria-label={messages.row.rename(name)}
          onClick={() => onRename(category)}
        >
          <EditOutlined fontSize="small" />
        </IconButton>
        <IconButton
          size="small"
          aria-label={
            category.archived
              ? messages.row.restore(name)
              : messages.row.archive(name)
          }
          onClick={() => onToggleArchived(category, children)}
        >
          {category.archived ? (
            <UnarchiveOutlined fontSize="small" />
          ) : (
            <ArchiveOutlined fontSize="small" />
          )}
        </IconButton>
        <IconButton
          size="small"
          aria-label={messages.row.delete(name)}
          onClick={() => onDelete(category)}
        >
          <DeleteOutlined fontSize="small" />
        </IconButton>
      </TableCell>
    </TableRow>
  );
}

export function CategoryTable({
  nodes,
  collapsedIds,
  ...actions
}: CategoryTableProps) {
  const topLevel = nodes.map((node) => node.category);

  return (
    <TableContainer component={Paper} variant="outlined">
      <Table aria-label={messages.table.label}>
        <TableHead>
          <TableRow>
            <TableCell>{messages.table.name}</TableCell>
            <TableCell align="right">{messages.table.actions}</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {nodes.flatMap(({ category, children }) => {
            const expanded = !collapsedIds.includes(category.id);
            return [
              <CategoryRow
                key={category.id}
                {...actions}
                category={category}
                children={children}
                siblings={topLevel}
                depth={0}
                expanded={expanded}
              />,
              ...(expanded
                ? children.map((child) => (
                    <CategoryRow
                      key={child.id}
                      {...actions}
                      category={child}
                      children={[]}
                      siblings={children}
                      depth={1}
                    />
                  ))
                : []),
            ];
          })}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
