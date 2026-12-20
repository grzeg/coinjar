import {
  categoryListSchema,
  categorySchema,
  type Category,
  type CategoryPatch,
  type NewCategory,
} from '@coinjar/shared-domain';
import { request, requestVoid } from '../http/http-client';

export function getCategories(signal?: AbortSignal): Promise<Category[]> {
  return request('/categories', categoryListSchema, { signal });
}

export function createCategory(category: NewCategory): Promise<Category> {
  return request('/categories', categorySchema, {
    method: 'POST',
    body: category,
  });
}

export function updateCategory(
  id: string,
  patch: CategoryPatch,
): Promise<Category> {
  return request(`/categories/${id}`, categorySchema, {
    method: 'PATCH',
    body: patch,
  });
}

/** Fails with 409 when the category is used: archive it instead. */
export function deleteCategory(id: string): Promise<void> {
  return requestVoid(`/categories/${id}`, { method: 'DELETE' });
}
