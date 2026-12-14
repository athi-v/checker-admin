import { createElement } from 'react';
import { alpha, createTheme, type Theme } from '@mui/material/styles';
import * as I from './icons';

/**
 * Poly theme for Material UI, rebuilt from the Poly docs (poly-ui.netlify.app/docs/react/theming).
 * Neutral zinc palette, Inter, 8px corners, no ripples or elevation shadows.
 */
export interface PolyThemeOptions {
  mode?: 'light' | 'dark';
  /** Accent for buttons, selected items and focus rings. Leave out for the neutral look. */
  primary?: string;
  radius?: number;
  fontFamily?: string;
}

const tokens = {
  light: {
    primary: '#18181b',
    primaryFg: '#fafafa',
    // Softened from pure white: a light grey page with near-white cards on top.
    secondary: '#ededef',
    bg: '#f5f5f6',
    paper: '#fbfbfb',
    fg: '#09090b',
    // A touch darker than zinc-500 so it keeps 4.5:1 on the grey page.
    muted: '#68686f',
    border: '#e4e4e7',
    accentHover: '#e4e4e7',
    error: '#c81e1e',
    success: '#006c10',
    warning: '#b45309',
    ring: '#18181b',
  },
  dark: {
    primary: '#fafafa',
    primaryFg: '#18181b',
    secondary: '#27272a',
    bg: '#09090b',
    paper: '#09090b',
    fg: '#fafafa',
    muted: '#a1a1aa',
    border: '#27272a',
    accentHover: '#27272a',
    error: '#e17a7a',
    success: '#53c556',
    warning: '#f5b454',
    ring: '#d4d4d8',
  },
} as const;

/** Eight series colours per mode, for charts. */
export const chartPalette = {
  light: ['#2563eb', '#db2777', '#0d9488', '#d97706', '#7c3aed', '#dc2626', '#16a34a', '#475569'],
  dark: ['#60a5fa', '#f472b6', '#2dd4bf', '#fbbf24', '#a78bfa', '#f87171', '#4ade80', '#94a3b8'],
};

/**
 * Muted status colours for charts (scam / caution / no red flags), toned to sit with the
 * zinc palette. Validated per mode for lightness, chroma and colour-blind separation.
 * Amber is under 3:1 on white, so status charts always carry a legend and tooltip too.
 */
export const statusColors = {
  light: { critical: '#c0524c', warning: '#d1a75a', good: '#3d9159' },
  dark: { critical: '#c0524c', warning: '#bf9549', good: '#3d9159' },
} as const;

export function useChartColors(theme: Theme) {
  return chartPalette[theme.palette.mode];
}

export function createPolyTheme({
  mode = 'light',
  primary,
  radius = 8,
  fontFamily = '"Inter Variable", Inter, "Segoe UI", Roboto, system-ui, sans-serif',
}: PolyThemeOptions = {}) {
  const t = tokens[mode];
  const main = primary ?? t.primary;
  const contrast = primary ? '#ffffff' : t.primaryFg;

  return createTheme({
    palette: {
      mode,
      primary: { main, contrastText: contrast },
      secondary: { main: t.secondary, contrastText: t.fg },
      background: { default: t.bg, paper: t.paper },
      text: { primary: t.fg, secondary: t.muted },
      divider: t.border,
      error: { main: t.error },
      success: { main: t.success },
      warning: { main: t.warning },
      action: { hover: alpha(t.accentHover, mode === 'light' ? 0.6 : 0.8) },
    },
    shape: { borderRadius: radius },
    typography: {
      fontFamily,
      h1: { fontSize: '1.875rem', fontWeight: 700, letterSpacing: '-0.025em' },
      h2: { fontSize: '1.5rem', fontWeight: 600, letterSpacing: '-0.02em' },
      h3: { fontSize: '1.125rem', fontWeight: 600, letterSpacing: '-0.01em' },
      h4: { fontSize: '1rem', fontWeight: 600 },
      subtitle1: { fontWeight: 500 },
      body1: { fontSize: '0.9375rem' },
      body2: { fontSize: '0.875rem' },
      caption: { fontSize: '0.75rem' },
      button: { textTransform: 'none', fontWeight: 500 },
    },
    components: {
      MuiButtonBase: { defaultProps: { disableRipple: true } },
      MuiPaper: {
        defaultProps: { elevation: 0 },
        styleOverrides: { root: { backgroundImage: 'none' } },
      },
      MuiCard: {
        defaultProps: { variant: 'outlined' },
      },
      MuiButton: {
        defaultProps: { disableElevation: true },
        styleOverrides: {
          root: {
            borderRadius: radius,
            '&:focus-visible': { outline: `2px solid ${t.ring}`, outlineOffset: 2 },
          },
          outlined: { borderColor: t.border, color: t.fg, '&:hover': { backgroundColor: t.secondary, borderColor: t.border } },
        },
      },
      MuiIconButton: {
        styleOverrides: {
          root: { borderRadius: radius, '&:focus-visible': { outline: `2px solid ${t.ring}`, outlineOffset: 2 } },
        },
      },
      MuiTextField: { defaultProps: { size: 'small', fullWidth: true } },
      MuiOutlinedInput: {
        styleOverrides: {
          root: {
            borderRadius: radius,
            '& .MuiOutlinedInput-notchedOutline': { borderColor: t.border },
            '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: t.ring, borderWidth: 1 },
          },
        },
      },
      MuiInputLabel: { styleOverrides: { root: { '&.Mui-focused': { color: t.fg } } } },
      MuiChip: {
        styleOverrides: {
          root: { borderRadius: 999, fontWeight: 500 },
          sizeSmall: { height: 22, fontSize: '0.75rem' },
        },
      },
      MuiListItemButton: {
        styleOverrides: {
          root: {
            borderRadius: radius,
            '&.Mui-selected': {
              backgroundColor: alpha(main, mode === 'light' ? 0.06 : 0.1),
              '&:hover': { backgroundColor: alpha(main, mode === 'light' ? 0.09 : 0.14) },
            },
          },
        },
      },
      MuiTooltip: {
        styleOverrides: { tooltip: { backgroundColor: t.fg, color: t.bg, fontSize: '0.75rem' } },
      },
      MuiTableCell: {
        styleOverrides: {
          root: { borderColor: t.border },
          head: { color: t.muted, fontWeight: 500, fontSize: '0.8125rem' },
        },
      },
      MuiAlert: {
        defaultProps: {
          iconMapping: {
            error: createElement(I.ErrorOutlineOutlined, { fontSize: 'inherit' }),
            warning: createElement(I.ReportProblemOutlined, { fontSize: 'inherit' }),
            info: createElement(I.InfoOutlined, { fontSize: 'inherit' }),
            success: createElement(I.CheckCircleOutlineOutlined, { fontSize: 'inherit' }),
          },
        },
        styleOverrides: { root: { borderRadius: radius, border: `1px solid ${t.border}` } },
      },
      MuiSelect: {
        defaultProps: { IconComponent: I.ChevronDown },
        styleOverrides: { icon: { fontSize: 18, right: 10 } },
      },
      MuiDrawer: { styleOverrides: { paper: { backgroundImage: 'none' } } },
    },
  });
}
