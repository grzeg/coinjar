import type { Category, CategoryType } from '../schemas/category.js';
import { buildCategoryTree } from './category-tree.js';

export interface AggregatedRow {
  categoryId: string;
  name: string;
  type: CategoryType;
  archived: boolean;
  /** One amount (grosze) per slot: days of a month, months of a year. */
  values: number[];
  total: number;
  /** Subcategories; empty for leaves. A parent row holds the sums of its children. */
  children: AggregatedRow[];
}

export const zeros = (length: number): number[] =>
  Array.from({ length }, () => 0);

export const sumOf = (values: readonly number[]): number =>
  values.reduce((a, b) => a + b, 0);

/** Slot-by-slot sum of several rows' values. */
export function sumValues(
  rows: readonly { values: readonly number[] }[],
  length: number,
): number[] {
  return rows.reduce(
    (sum, row) => sum.map((value, index) => value + (row.values[index] ?? 0)),
    zeros(length),
  );
}

// Archived categories stay visible only when they carry data.
const isVisible = (row: AggregatedRow) =>
  !row.archived || row.total !== 0 || row.children.length > 0;

/**
 * Turns "amounts per slot for each leaf category" into the two-level tree used
 * by the grid and the yearly table: parents are the sums of their children,
 * rows are sorted by `order`, empty archived categories are dropped.
 * Shared so every view agrees on what a parent row means.
 */
export function aggregateRows(
  categories: readonly Category[],
  valuesByCategory: ReadonlyMap<string, readonly number[]>,
  length: number,
): AggregatedRow[] {
  const leafRow = (category: Category): AggregatedRow => {
    const values = [...(valuesByCategory.get(category.id) ?? zeros(length))];
    return {
      categoryId: category.id,
      name: category.name,
      type: category.type,
      archived: category.archived,
      values,
      total: sumOf(values),
      children: [],
    };
  };

  return buildCategoryTree(categories)
    .map(({ category, children }) => {
      if (children.length === 0) return leafRow(category);
      const childRows = children.map(leafRow).filter(isVisible);
      const values = sumValues(childRows, length);
      return {
        categoryId: category.id,
        name: category.name,
        type: category.type,
        archived: category.archived,
        values,
        total: sumOf(values),
        children: childRows,
      };
    })
    .filter(isVisible);
}
