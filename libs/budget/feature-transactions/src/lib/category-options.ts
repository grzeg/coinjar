import {
  buildCategoryTree,
  getLeafCategories,
  type Category,
} from '@coinjar/shared-domain';

export interface CategoryOption {
  value: string;
  label: string;
}

/** Leaves in tree order, labelled "Parent › Leaf" (a top-level leaf like "800+" is just its name). */
function leafOptions(
  categories: readonly Category[],
  include: (category: Category) => boolean,
  suffix: (category: Category) => string,
): CategoryOption[] {
  const leafIds = new Set(getLeafCategories(categories).map((c) => c.id));
  return buildCategoryTree(categories).flatMap(({ category, children }) =>
    [category, ...children]
      .filter((c) => leafIds.has(c.id) && include(c))
      .map((c) => ({
        value: c.id,
        label: `${c.parentId === null ? c.name : `${category.name} › ${c.name}`}${suffix(c)}`,
      })),
  );
}

/**
 * For forms: archived categories are left out, except `keepId` (editing an old
 * transaction must still show the category it already uses).
 */
export function getCategoryOptions(
  categories: readonly Category[],
  keepId?: string,
): CategoryOption[] {
  return leafOptions(
    categories,
    (c) => !c.archived || c.id === keepId,
    () => '',
  );
}

/** For filters: history reaches archived categories too, so they stay, marked. */
export function getFilterCategoryOptions(
  categories: readonly Category[],
): CategoryOption[] {
  return leafOptions(
    categories,
    () => true,
    (c) => (c.archived ? ' (zarchiwizowana)' : ''),
  );
}

/** id -> plain label for every leaf (archived too), for showing history. */
export function getCategoryLabels(
  categories: readonly Category[],
): Map<string, string> {
  return new Map(
    leafOptions(
      categories,
      () => true,
      () => '',
    ).map((option) => [option.value, option.label]),
  );
}
