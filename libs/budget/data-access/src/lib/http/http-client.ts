import type { z } from 'zod';

/** Thrown for every failed API call, so callers deal with one error type. */
export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

function resolveUrl(path: string): string {
  // Absolute on purpose: Node's fetch (tests) cannot resolve relative URLs.
  const origin = globalThis.location?.origin ?? 'http://localhost';
  return new URL(`/api${path}`, origin).toString();
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  signal?: AbortSignal;
}

async function send(path: string, options: RequestOptions): Promise<Response> {
  const { method = 'GET', body, signal } = options;
  const response = await fetch(resolveUrl(path), {
    method,
    signal,
    headers:
      body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  if (!response.ok) {
    const payload: unknown = await response.json().catch(() => null);
    const message =
      payload !== null &&
      typeof payload === 'object' &&
      'message' in payload &&
      typeof payload.message === 'string'
        ? payload.message
        : response.statusText;
    throw new ApiError(
      response.status,
      message || `HTTP ${String(response.status)}`,
    );
  }
  return response;
}

/**
 * Calls the API and validates the response with Zod before it reaches the
 * app (CLAUDE.md section 14.1). Throws ApiError on failure.
 */
export async function request<TSchema extends z.ZodType>(
  path: string,
  schema: TSchema,
  options: RequestOptions = {},
): Promise<z.infer<TSchema>> {
  const response = await send(path, options);
  return schema.parse(await response.json());
}

/** For endpoints with no body in the response (DELETE). */
export async function requestVoid(
  path: string,
  options: RequestOptions = {},
): Promise<void> {
  await send(path, options);
}
