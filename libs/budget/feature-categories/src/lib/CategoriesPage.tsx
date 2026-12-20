import {
  ApiError,
  useBatchUpdateCategories,
  useCategories,
  useCreateCategory,
  useDeleteCategory,
  useUpdateCategory,
} from '@coinjar/budget-data-access';
import { useUiStore } from '@coinjar/budget-state';
import {
  buildCategoryTree,
  type Category,
  type CategoryType,
} from '@coinjar/shared-domain';
import Add from '@mui/icons-material/Add';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import type { CategoryFormValues } from './category-form.schema';
import {
  CategoryFormDialog,
  type CategoryFormTarget,
} from './CategoryFormDialog';
import { CategoryTable } from './CategoryTable';
import { DeleteCategoryDialog } from './DeleteCategoryDialog';
import { messages } from './messages';

type DialogState =
  | {
      kind: 'form';
      target: CategoryFormTarget;
      submit: (values: CategoryFormValues) => Promise<void>;
    }
  | { kind: 'delete'; category: Category };

const nextOrder = (siblings: readonly Category[]) =>
  siblings.reduce((max, category) => Math.max(max, category.order), -1) + 1;

export function CategoriesPage() {
  const categoriesQuery = useCategories();
  const createCategory = useCreateCategory();
  const updateCategory = useUpdateCategory();
  const batchUpdate = useBatchUpdateCategories();
  const deleteCategory = useDeleteCategory();

  const collapsedIds = useUiStore((state) => state.collapsedCategoryIds);
  const toggleCollapsed = useUiStore((state) => state.toggleCategoryCollapsed);

  const [tab, setTab] = useState<CategoryType>('expense');
  const [dialog, setDialog] = useState<DialogState | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const all = categoriesQuery.data;

  // Row actions that have no dialog: failures show up in a page-level alert.
  async function run(action: () => Promise<unknown>) {
    setActionError(null);
    try {
      await action();
    } catch (error) {
      const detail = error instanceof ApiError ? `: ${error.message}` : '';
      setActionError(`${messages.actionError}${detail}`);
    }
  }

  function openCreate() {
    if (!all) return;
    const siblings = all.filter((c) => c.parentId === null && c.type === tab);
    setDialog({
      kind: 'form',
      target: { mode: 'create', type: tab },
      submit: async ({ name, type }) => {
        const sameType = all.filter(
          (c) => c.parentId === null && c.type === type,
        );
        await createCategory.mutateAsync({
          name,
          type,
          parentId: null,
          order: nextOrder(type === tab ? siblings : sameType),
          archived: false,
        });
      },
    });
  }

  function openCreateSub(parent: Category) {
    if (!all) return;
    const siblings = all.filter((c) => c.parentId === parent.id);
    setDialog({
      kind: 'form',
      target: {
        mode: 'create-sub',
        parentName: parent.name,
        type: parent.type,
      },
      submit: async ({ name }) => {
        await createCategory.mutateAsync({
          name,
          type: parent.type,
          parentId: parent.id,
          order: nextOrder(siblings),
          archived: false,
        });
      },
    });
  }

  function openRename(category: Category) {
    setDialog({
      kind: 'form',
      target: { mode: 'rename', name: category.name, type: category.type },
      submit: async ({ name }) => {
        await updateCategory.mutateAsync({ id: category.id, patch: { name } });
      },
    });
  }

  function toggleArchived(category: Category, children: Category[]) {
    const archived = !category.archived;
    // Archiving a parent archives its subcategories too; restoring is per item.
    const updates = [
      { id: category.id, patch: { archived } },
      ...(archived
        ? children
            .filter((c) => !c.archived)
            .map((c) => ({ id: c.id, patch: { archived } }))
        : []),
    ];
    void run(() => batchUpdate.mutateAsync(updates));
  }

  function renderBody() {
    if (categoriesQuery.isPending) {
      return (
        <Stack spacing={1} aria-busy="true" aria-label={messages.table.label}>
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} variant="rounded" height={40} />
          ))}
        </Stack>
      );
    }

    if (categoriesQuery.isError) {
      return (
        <Alert
          severity="error"
          action={
            <Button
              color="inherit"
              size="small"
              onClick={() => void categoriesQuery.refetch()}
            >
              {messages.retry}
            </Button>
          }
        >
          {messages.loadError}
        </Alert>
      );
    }

    if (!all || all.length === 0) {
      return (
        <Stack spacing={2} sx={{ alignItems: 'flex-start', py: 4 }}>
          <Typography variant="h6" component="h2">
            {messages.empty.title}
          </Typography>
          <Typography color="text.secondary">{messages.empty.body}</Typography>
          <Button variant="contained" startIcon={<Add />} onClick={openCreate}>
            {messages.empty.action}
          </Button>
        </Stack>
      );
    }

    const nodes = buildCategoryTree(all).filter(
      (node) => node.category.type === tab,
    );
    return (
      <>
        <Tabs
          value={tab}
          onChange={(_event, value: CategoryType) => setTab(value)}
          aria-label={messages.tabsLabel}
        >
          <Tab value="expense" label={messages.tabs.expense} />
          <Tab value="income" label={messages.tabs.income} />
        </Tabs>
        {nodes.length === 0 ? (
          <Typography color="text.secondary">
            {messages.emptyTab[tab]}
          </Typography>
        ) : (
          <CategoryTable
            nodes={nodes}
            collapsedIds={collapsedIds}
            onToggleCollapsed={toggleCollapsed}
            onAddSub={openCreateSub}
            onRename={openRename}
            onMove={(patches) =>
              void run(() =>
                batchUpdate.mutateAsync(
                  patches.map(({ id, order }) => ({ id, patch: { order } })),
                ),
              )
            }
            onToggleArchived={toggleArchived}
            onDelete={(category) => setDialog({ kind: 'delete', category })}
          />
        )}
      </>
    );
  }

  return (
    <Stack spacing={2}>
      <Stack
        direction="row"
        sx={{ alignItems: 'center', justifyContent: 'space-between' }}
      >
        <Typography variant="h4" component="h1">
          {messages.title}
        </Typography>
        {all && all.length > 0 ? (
          <Button variant="contained" startIcon={<Add />} onClick={openCreate}>
            {messages.addCategory}
          </Button>
        ) : null}
      </Stack>

      {actionError ? (
        <Alert severity="error" onClose={() => setActionError(null)}>
          {actionError}
        </Alert>
      ) : null}

      {renderBody()}

      {dialog?.kind === 'form' ? (
        <CategoryFormDialog
          target={dialog.target}
          onSubmit={dialog.submit}
          onClose={() => setDialog(null)}
        />
      ) : null}
      {dialog?.kind === 'delete' ? (
        <DeleteCategoryDialog
          name={dialog.category.name}
          onConfirm={() => deleteCategory.mutateAsync(dialog.category.id)}
          onClose={() => setDialog(null)}
        />
      ) : null}
    </Stack>
  );
}
