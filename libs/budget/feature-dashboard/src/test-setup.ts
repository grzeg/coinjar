import { configure } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';

// Role queries are slow in jsdom and CI runners are busy: give findBy/waitFor room.
configure({ asyncUtilTimeout: 5000 });
