// Custom design tokens (CLAUDE.md section 8): income and expense colours,
// sidebar colours and a typography variant for amounts.

export interface SidebarPalette {
  background: string;
  text: string;
  textMuted: string;
  hover: string;
  active: string;
  activeText: string;
  divider: string;
}

declare module '@mui/material/styles' {
  interface Palette {
    income: Palette['primary'];
    expense: Palette['primary'];
    sidebar: SidebarPalette;
  }

  interface PaletteOptions {
    income?: PaletteOptions['primary'];
    expense?: PaletteOptions['primary'];
    sidebar?: SidebarPalette;
  }

  interface TypographyVariants {
    /** Big money figure (KPI cards). Tabular figures. */
    amount: React.CSSProperties;
  }

  interface TypographyVariantsOptions {
    amount?: React.CSSProperties;
  }
}

declare module '@mui/material/Typography' {
  interface TypographyPropsVariantOverrides {
    amount: true;
  }
}
