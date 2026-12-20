import { createTheme, type Theme } from '@mui/material/styles';
import { plPL } from '@mui/material/locale';
import './theme-augmentation';

// Variable font is loaded by the app (`@fontsource-variable/ibm-plex-sans`).
const fontFamily =
  '"IBM Plex Sans Variable", "IBM Plex Sans", system-ui, -apple-system, "Segoe UI", sans-serif';

type Mode = 'light' | 'dark';

const palettes = {
  light: {
    primary: { main: '#1d5fa8', contrastText: '#ffffff' },
    income: { main: '#176c4c', contrastText: '#ffffff' },
    expense: { main: '#b23a2e', contrastText: '#ffffff' },
    error: { main: '#b23a2e' },
    background: { default: '#f2f4f7', paper: '#ffffff' },
    text: { primary: '#14202e', secondary: '#55657a' },
    divider: '#dce2ea',
    sidebar: {
      background: '#0e2238',
      text: '#e3ebf5',
      textMuted: '#9db0c6',
      hover: '#16304d',
      active: '#1f3d5f',
      activeText: '#ffffff',
      divider: '#243d58',
    },
  },
  dark: {
    primary: { main: '#6ba6e8', contrastText: '#08111b' },
    income: { main: '#4fc59a', contrastText: '#08111b' },
    expense: { main: '#f0877b', contrastText: '#08111b' },
    error: { main: '#f0877b' },
    background: { default: '#0b1520', paper: '#122030' },
    text: { primary: '#e6edf5', secondary: '#9aaec4' },
    divider: '#22344a',
    sidebar: {
      background: '#08111b',
      text: '#e3ebf5',
      textMuted: '#8499b0',
      hover: '#102033',
      active: '#183049',
      activeText: '#ffffff',
      divider: '#1b2d42',
    },
  },
} as const;

function createAppTheme(mode: Mode): Theme {
  const { sidebar, ...palette } = palettes[mode];

  return createTheme(
    {
      palette: { mode, ...palette, sidebar },
      shape: { borderRadius: 6 },
      typography: {
        fontFamily,
        h4: { fontSize: '1.5rem', fontWeight: 600, letterSpacing: '-0.01em' },
        h5: { fontSize: '1.25rem', fontWeight: 600 },
        h6: { fontSize: '1.0625rem', fontWeight: 600 },
        body1: { fontSize: '0.9375rem', lineHeight: 1.55 },
        body2: { fontSize: '0.875rem', lineHeight: 1.5 },
        button: { fontWeight: 600, textTransform: 'none' },
        amount: {
          fontSize: '1.75rem',
          fontWeight: 600,
          lineHeight: 1.2,
          fontVariantNumeric: 'tabular-nums',
        },
      },
      components: {
        MuiCssBaseline: {
          styleOverrides: {
            body: { fontVariantNumeric: 'lining-nums' },
          },
        },
        MuiButton: {
          defaultProps: { disableElevation: true },
        },
        MuiPaper: {
          defaultProps: { elevation: 0 },
        },
        MuiTextField: {
          defaultProps: { size: 'small' },
        },
        MuiTable: {
          defaultProps: { size: 'small' },
        },
        MuiTableCell: {
          styleOverrides: {
            root: ({ theme }) => ({
              // Amounts line up by digit; right-align with align="right".
              fontVariantNumeric: 'tabular-nums',
              paddingBlock: theme.spacing(0.75),
              paddingInline: theme.spacing(2),
              borderBottomColor: theme.palette.divider,
            }),
            head: ({ theme }) => ({
              fontWeight: 600,
              color: theme.palette.text.secondary,
              backgroundColor: theme.palette.background.paper,
              borderBottomWidth: 2,
            }),
          },
        },
        MuiTableRow: {
          styleOverrides: {
            root: ({ theme }) => ({
              '&.MuiTableRow-hover:hover': {
                backgroundColor: theme.palette.action.hover,
              },
            }),
          },
        },
        MuiLinearProgress: {
          styleOverrides: {
            root: { height: 6, borderRadius: 3 },
            bar: { borderRadius: 3 },
          },
        },
      },
    },
    plPL,
  );
}

// Built once at module level: themes are static, so no memoisation is needed.
export const lightTheme = createAppTheme('light');
export const darkTheme = createAppTheme('dark');
