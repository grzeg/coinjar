import { z } from 'zod';

// Vite exposes env values as strings; a missing flag means "off".
const booleanFlag = z
  .enum(['true', 'false'])
  .default('false')
  .transform((value) => value === 'true');

// Vercel sets unused variables to an empty string; treat it as "not set".
const optionalString = z
  .string()
  .optional()
  .transform((value) => value || undefined);

const variables = z.object({
  VITE_DATA_SOURCE: z
    .enum(['msw', 'supabase', ''])
    .default('msw')
    .transform((value) => value || 'msw'),
  VITE_SUPABASE_URL: optionalString.pipe(z.url().optional()),
  VITE_SUPABASE_PUBLISHABLE_KEY: optionalString,
  VITE_ENABLE_MSW: booleanFlag,
  VITE_API_CHAOS: booleanFlag,
  VITE_APPINSIGHTS_CONNECTION_STRING: optionalString,
  VITE_APP_VERSION: z.string().min(1).default('dev'),
});

// A union of the two sources, so the Supabase values are typed as present.
const envSchema = variables.transform((env, ctx) => {
  const {
    VITE_DATA_SOURCE: source,
    VITE_SUPABASE_URL: url,
    VITE_SUPABASE_PUBLISHABLE_KEY: publishableKey,
    ...rest
  } = env;
  if (source === 'msw') return { ...rest, supabase: undefined };
  if (url && publishableKey) {
    // No mock API (and no "demo mode" notice) next to a real database.
    return {
      ...rest,
      VITE_ENABLE_MSW: false,
      supabase: { url, publishableKey },
    };
  }
  for (const name of [
    'VITE_SUPABASE_URL',
    'VITE_SUPABASE_PUBLISHABLE_KEY',
  ] as const) {
    if (!env[name]) {
      ctx.addIssue({
        code: 'custom',
        path: [name],
        message: 'Required when VITE_DATA_SOURCE=supabase',
      });
    }
  }
  return z.NEVER;
});

export type Env = z.infer<typeof envSchema>;

export function parseEnv(raw: Record<string, unknown>): Env {
  const result = envSchema.safeParse(raw);
  if (!result.success) {
    // Fail fast: a misconfigured deployment should break loudly at startup.
    throw new Error(
      `Invalid environment variables:\n${z.prettifyError(result.error)}`,
    );
  }
  return result.data;
}

// Everything prefixed VITE_ ends up in the public bundle. Never put secrets here.
export const env = parseEnv(import.meta.env);
