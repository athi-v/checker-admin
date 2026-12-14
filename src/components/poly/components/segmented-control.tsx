import type { ReactNode } from 'react';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';

export type SegmentedOption<T extends string> = T | { value: T; label?: ReactNode; icon?: ReactNode; ariaLabel?: string };

export interface SegmentedControlProps<T extends string> {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  size?: 'sm' | 'md';
  fullWidth?: boolean;
}

/** Poly Segmented Control: two to five options in one row with exactly one picked. */
export function SegmentedControl<T extends string>({ options, value, onChange, ariaLabel, size = 'md', fullWidth }: SegmentedControlProps<T>) {
  const h = size === 'sm' ? 32 : 36;
  return (
    <ToggleButtonGroup
      exclusive
      value={value}
      onChange={(_, v: T | null) => v !== null && onChange(v)}
      aria-label={ariaLabel}
      fullWidth={fullWidth}
      sx={{
        p: 0.375,
        gap: 0.375,
        bgcolor: 'secondary.main',
        borderRadius: 2,
        height: h + 6,
        '& .MuiToggleButtonGroup-grouped': {
          border: 0,
          borderRadius: '6px !important',
          m: 0,
          px: 1.5,
          height: h,
          gap: 0.75,
          textTransform: 'none',
          fontSize: size === 'sm' ? '0.8125rem' : '0.875rem',
          fontWeight: 500,
          color: 'text.secondary',
          whiteSpace: 'nowrap',
          '&:hover': { bgcolor: 'transparent', color: 'text.primary' },
          '&.Mui-selected': {
            bgcolor: 'background.paper',
            color: 'text.primary',
            boxShadow: '0 1px 2px rgba(0,0,0,.08)',
            '&:hover': { bgcolor: 'background.paper' },
          },
          '&:focus-visible': { outline: 2, outlineColor: 'text.primary', outlineOffset: 1 },
          '& svg': { fontSize: 18 },
        },
      }}
    >
      {options.map((o) => {
        const opt = typeof o === 'string' ? { value: o, label: o } : o;
        return (
          <ToggleButton key={opt.value} value={opt.value} aria-label={opt.ariaLabel}>
            {opt.icon}
            {opt.label}
          </ToggleButton>
        );
      })}
    </ToggleButtonGroup>
  );
}
