import nx from '@nx/eslint-plugin';
import reactHooks from 'eslint-plugin-react-hooks';

// Packages a layer must not import (CLAUDE.md section 16.2). Keeps the lower
// layers framework-free: domain and util stay pure TypeScript.
const UI_FRAMEWORKS = [
  'react',
  'react-dom',
  'react-router',
  '@mui/*',
  '@emotion/*',
];
const DATA_AND_STATE_LIBS = ['zustand', '@tanstack/*', 'msw'];

export default [
  ...nx.configs['flat/base'],
  ...nx.configs['flat/typescript'],
  ...nx.configs['flat/javascript'],
  {
    ignores: [
      '**/dist',
      '**/storybook-static',
      '**/out-tsc',
      '**/vite.config.*.timestamp*',
      '**/vitest.config.*.timestamp*',
      '**/test-output',
      '**/playwright-report',
      '**/test-results',
    ],
  },
  {
    files: ['**/*.ts', '**/*.tsx', '**/*.js', '**/*.jsx'],
    rules: {
      '@nx/enforce-module-boundaries': [
        'error',
        {
          enforceBuildableLibDependency: true,
          allow: ['^.*/eslint(\\.base)?\\.config\\.[cm]?[jt]s$'],
          depConstraints: [
            // Layers (CLAUDE.md section 4).
            {
              sourceTag: 'type:app',
              onlyDependOnLibsWithTags: [
                'type:feature',
                'type:ui',
                'type:util',
                'type:domain',
                'type:data-access',
                'type:state',
              ],
            },
            {
              // A feature never imports another feature.
              sourceTag: 'type:feature',
              onlyDependOnLibsWithTags: [
                'type:ui',
                'type:util',
                'type:domain',
                'type:data-access',
                'type:state',
              ],
            },
            {
              sourceTag: 'type:data-access',
              onlyDependOnLibsWithTags: ['type:domain', 'type:util'],
              bannedExternalImports: [
                'react-router',
                '@mui/*',
                '@emotion/*',
                'zustand',
              ],
            },
            {
              sourceTag: 'type:state',
              onlyDependOnLibsWithTags: ['type:domain', 'type:util'],
              bannedExternalImports: [
                'react-router',
                '@mui/*',
                '@emotion/*',
                '@tanstack/*',
                'msw',
              ],
            },
            {
              // UI components are domain-agnostic.
              sourceTag: 'type:ui',
              onlyDependOnLibsWithTags: ['type:util'],
              bannedExternalImports: [...DATA_AND_STATE_LIBS, 'react-router'],
            },
            {
              sourceTag: 'type:domain',
              onlyDependOnLibsWithTags: ['type:util'],
              bannedExternalImports: [
                ...UI_FRAMEWORKS,
                ...DATA_AND_STATE_LIBS,
                'react-hook-form',
              ],
            },
            {
              sourceTag: 'type:util',
              onlyDependOnLibsWithTags: [],
              bannedExternalImports: [
                ...UI_FRAMEWORKS,
                ...DATA_AND_STATE_LIBS,
                'react-hook-form',
              ],
            },
            // Scopes: shared code must not depend on a business domain.
            {
              sourceTag: 'scope:shared',
              onlyDependOnLibsWithTags: ['scope:shared'],
            },
            {
              sourceTag: 'scope:budget',
              onlyDependOnLibsWithTags: ['scope:budget', 'scope:shared'],
            },
          ],
        },
      ],
    },
  },
  {
    // Rules of React + React Compiler diagnostics for every TS file,
    // not only JSX (nx 'flat/react' covers *.tsx only, hooks may live in *.ts).
    files: ['**/*.ts', '**/*.tsx'],
    plugins: { 'react-hooks': reactHooks },
    rules: reactHooks.configs.flat.recommended.rules,
  },
];
