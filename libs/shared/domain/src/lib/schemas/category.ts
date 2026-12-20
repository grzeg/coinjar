import { z } from 'zod';
import { idSchema } from './common.js';

export const categoryTypeSchema = z.enum(['income', 'expense']);
export type CategoryType = z.infer<typeof categoryTypeSchema>;

export const categorySchema = z.object({
  id: idSchema,
  name: z.string().trim().min(1).max(60),
  type: categoryTypeSchema,
  /** null = top-level category. */
  parentId: idSchema.nullable(),
  order: z.int().nonnegative(),
  archived: z.boolean(),
  color: z
    .string()
    .regex(/^#[0-9a-f]{6}$/i)
    .optional(),
});
export type Category = z.infer<typeof categorySchema>;

/** Payload for creating a category: the id is assigned by the API. */
export const newCategorySchema = categorySchema.omit({ id: true });
export type NewCategory = z.infer<typeof newCategorySchema>;

/** Partial update (rename, archive, reorder, recolour). Type and parent never change. */
export const categoryPatchSchema = newCategorySchema
  .pick({ name: true, order: true, archived: true, color: true })
  .partial();
export type CategoryPatch = z.infer<typeof categoryPatchSchema>;
