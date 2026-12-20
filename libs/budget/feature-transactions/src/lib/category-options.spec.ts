import type { Category } from '@coinjar/shared-domain';
import {
  getCategoryOptions,
  getFilterCategoryOptions,
} from './category-options';

const id = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const cat = (
  n: number,
  name: string,
  parentId: number | null,
  extra: Partial<Category> = {},
): Category => ({
  id: id(n),
  name,
  type: 'expense',
  parentId: parentId === null ? null : id(parentId),
  order: n,
  archived: false,
  ...extra,
});

const categories = [
  cat(1, 'Jedzenie', null),
  cat(2, 'Kawa', 1),
  cat(3, 'Alkohol', 1, { archived: true }),
  cat(4, '800+', null, { type: 'income' }),
];

describe('getCategoryOptions', () => {
  it('lists leaves with "Parent › Leaf" labels and skips parents and archived ones', () => {
    expect(getCategoryOptions(categories)).toEqual([
      { value: id(2), label: 'Jedzenie › Kawa' },
      { value: id(4), label: '800+' },
    ]);
  });

  it('keeps an archived category that an edited transaction already uses', () => {
    expect(getCategoryOptions(categories, id(3)).map((o) => o.label)).toContain(
      'Jedzenie › Alkohol',
    );
  });
});

describe('getFilterCategoryOptions', () => {
  it('includes archived leaves, marked as archived', () => {
    expect(getFilterCategoryOptions(categories).map((o) => o.label)).toEqual([
      'Jedzenie › Kawa',
      'Jedzenie › Alkohol (zarchiwizowana)',
      '800+',
    ]);
  });
});
