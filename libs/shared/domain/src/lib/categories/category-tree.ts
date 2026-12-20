import type { Category } from '../schemas/category.js';

export interface CategoryNode {
  category: Category;
  /** Subcategories sorted by `order`. Empty for a top-level leaf. */
  children: Category[];
}

const byOrder = (a: Category, b: Category) => a.order - b.order;

/** Groups categories into a two-level tree, both levels sorted by `order`. */
export function buildCategoryTree(
  categories: readonly Category[],
): CategoryNode[] {
  const childrenByParent = new Map<string, Category[]>();
  for (const category of categories) {
    if (category.parentId !== null) {
      const siblings = childrenByParent.get(category.parentId) ?? [];
      siblings.push(category);
      childrenByParent.set(category.parentId, siblings);
    }
  }

  return categories
    .filter((category) => category.parentId === null)
    .toSorted(byOrder)
    .map((category) => ({
      category,
      children: (childrenByParent.get(category.id) ?? []).toSorted(byOrder),
    }));
}

/**
 * Leaves are categories without children: subcategories and top-level
 * categories that have none (e.g. income "800+"). Transactions and plan
 * entries are assigned to leaves only. Archived children still count as
 * children, because history may point to them.
 */
export function getLeafCategories(categories: readonly Category[]): Category[] {
  const parentIds = new Set(
    categories.flatMap((category) =>
      category.parentId === null ? [] : [category.parentId],
    ),
  );
  return categories.filter((category) => !parentIds.has(category.id));
}

/** Leaves that can be picked in forms: archived categories are hidden. */
export function getSelectableLeafCategories(
  categories: readonly Category[],
): Category[] {
  return getLeafCategories(categories).filter((category) => !category.archived);
}

export function isLeafCategory(
  categories: readonly Category[],
  categoryId: string,
): boolean {
  return getLeafCategories(categories).some(
    (category) => category.id === categoryId,
  );
}

export interface OrderPatch {
  id: string;
  order: number;
}

/**
 * Moves one category up or down among its siblings (same parent, same type),
 * returning the `order` changes to save. Normally that is a swap of two values.
 * When siblings share an order (so a swap would do nothing) the whole group is
 * renumbered 0..n-1 first. Returns [] at either end of the list.
 */
export function getMovePatches(
  siblings: readonly Category[],
  id: string,
  direction: 'up' | 'down',
): OrderPatch[] {
  const sorted = siblings.toSorted(byOrder);
  const index = sorted.findIndex((category) => category.id === id);
  const neighbourIndex = direction === 'up' ? index - 1 : index + 1;
  const current = sorted[index];
  const neighbour = sorted[neighbourIndex];
  if (!current || !neighbour) {
    return [];
  }

  const hasTies = sorted.some(
    (category, i) => i > 0 && category.order === sorted[i - 1]?.order,
  );
  if (!hasTies) {
    return [
      { id: current.id, order: neighbour.order },
      { id: neighbour.id, order: current.order },
    ];
  }

  const reordered = [...sorted];
  reordered[index] = neighbour;
  reordered[neighbourIndex] = current;
  return reordered
    .map((category, order) => ({ id: category.id, order }))
    .filter(
      ({ id: categoryId, order }) =>
        sorted.find((c) => c.id === categoryId)?.order !== order,
    );
}
