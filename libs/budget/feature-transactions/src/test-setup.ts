import { configure } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';

// Role queries are slow in jsdom and CI runners are slower than laptops:
// the default 1 s is too tight for findBy/waitFor.
configure({ asyncUtilTimeout: 5000 });
