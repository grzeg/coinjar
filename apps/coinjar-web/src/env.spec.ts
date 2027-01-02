import { parseEnv } from './env';

describe('parseEnv', () => {
  it('applies defaults when variables are missing', () => {
    expect(parseEnv({})).toEqual({
      VITE_ENABLE_MSW: false,
      VITE_API_CHAOS: false,
      VITE_APPINSIGHTS_CONNECTION_STRING: undefined,
      VITE_APP_VERSION: 'dev',
      supabase: undefined,
    });
  });

  it('needs no Supabase variables for the mock data source', () => {
    const env = parseEnv({ VITE_DATA_SOURCE: '', VITE_SUPABASE_URL: '' });

    expect(env.supabase).toBeUndefined();
  });

  it('returns the Supabase settings for the supabase source', () => {
    const env = parseEnv({
      VITE_DATA_SOURCE: 'supabase',
      VITE_SUPABASE_URL: 'http://127.0.0.1:54321',
      VITE_SUPABASE_PUBLISHABLE_KEY: 'test-key',
    });

    expect(env.supabase).toEqual({
      url: 'http://127.0.0.1:54321',
      publishableKey: 'test-key',
    });
  });

  it('turns the mock API off for the supabase source', () => {
    const env = parseEnv({
      VITE_DATA_SOURCE: 'supabase',
      VITE_SUPABASE_URL: 'http://127.0.0.1:54321',
      VITE_SUPABASE_PUBLISHABLE_KEY: 'test-key',
      VITE_ENABLE_MSW: 'true',
    });

    expect(env.VITE_ENABLE_MSW).toBe(false);
  });

  it('fails fast when the supabase source lacks its variables', () => {
    expect(() => parseEnv({ VITE_DATA_SOURCE: 'supabase' })).toThrow(
      /VITE_SUPABASE_PUBLISHABLE_KEY/,
    );
  });

  it('parses boolean flags', () => {
    const env = parseEnv({ VITE_ENABLE_MSW: 'true', VITE_API_CHAOS: 'false' });

    expect(env.VITE_ENABLE_MSW).toBe(true);
    expect(env.VITE_API_CHAOS).toBe(false);
  });

  it('treats empty strings as not set', () => {
    expect(
      parseEnv({ VITE_APPINSIGHTS_CONNECTION_STRING: '' })
        .VITE_APPINSIGHTS_CONNECTION_STRING,
    ).toBeUndefined();
  });

  it('fails fast on an invalid flag', () => {
    expect(() => parseEnv({ VITE_ENABLE_MSW: 'yes' })).toThrow(
      /VITE_ENABLE_MSW/,
    );
  });
});
