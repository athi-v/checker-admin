import type { ReactNode } from 'react';
import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useTheme } from '@mui/material/styles';
import { SparkLineChart } from '@mui/x-charts/SparkLineChart';
import { lineClasses } from '@mui/x-charts/LineChart';
import { ArrowDownward as ArrowDownwardIcon } from '../icons';
import { ArrowUpward as ArrowUpwardIcon } from '../icons';

export interface StatCardProps {
  label: ReactNode;
  /** Already formatted. */
  value: ReactNode;
  /** Change in percent. */
  delta?: number;
  deltaLabel?: ReactNode;
  /** Down is good. */
  invert?: boolean;
  trend?: number[];
  icon?: ReactNode;
  bordered?: boolean;
}

/** Poly Stat Card: one key number with its change and an optional sparkline. */
export function StatCard({ label, value, delta, deltaLabel, invert = false, trend, icon, bordered = true }: StatCardProps) {
  const theme = useTheme();
  const up = (delta ?? 0) >= 0;
  const good = invert ? !up : up;
  const color = delta === undefined || delta === 0 ? 'text.secondary' : good ? 'success.main' : 'error.main';
  // The sparkline is decoration: one quiet neutral line. Good/bad lives in the delta text.
  const sparkColor = theme.palette.text.secondary;

  return (
    <Paper
      variant={bordered ? 'outlined' : 'elevation'}
      sx={{ p: bordered ? 2.5 : 0, display: 'flex', flexDirection: 'column', gap: 1, minWidth: 0, bgcolor: 'background.paper', containerType: 'inline-size' }}
    >
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
        <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 500 }}>
          {label}
        </Typography>
        {icon && <Box sx={{ color: 'text.secondary', display: 'flex', '& svg': { fontSize: 18 } }}>{icon}</Box>}
      </Stack>
      <Stack direction="row" spacing={2} sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
        {/* Shrinks with the card so big amounts (R 192 970) fit two-up on phones. */}
        <Typography noWrap sx={{ fontSize: 'clamp(20px, 14cqi, 28px)', fontWeight: 600, letterSpacing: '-0.02em', lineHeight: 1.2, minWidth: 0 }}>
          {value}
        </Typography>
        {trend && trend.length > 1 && (
          <Box
            aria-hidden
            sx={{
              width: 72,
              height: 32,
              flexShrink: 0,
              // Narrow card: drop the sparkline so the number never gets cut off.
              '@container (max-width: 200px)': { display: 'none' },
              // Quiet neutral sparkline: a thin line over a faint fill.
              [`& .${lineClasses.area}`]: { fillOpacity: '0.12 !important' },
              [`& .${lineClasses.line}`]: { strokeWidth: '2px !important' },
            }}
          >
            <SparkLineChart data={trend} height={32} width={72} color={sparkColor} curve="monotoneX" yAxis={{ min: 0, max: Math.max(...trend, 1) * 1.2 }} area margin={{ top: 4, bottom: 2, left: 2, right: 2 }} clipAreaOffset={{ top: 4, bottom: 2 }} />
          </Box>
        )}
      </Stack>
      {(delta !== undefined || deltaLabel) && (
        <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', minWidth: 0 }}>
          {delta !== undefined && (
            <Stack direction="row" sx={{ alignItems: 'center', color, flexShrink: 0 }}>
              {delta !== 0 && (up ? <ArrowUpwardIcon sx={{ fontSize: 14 }} /> : <ArrowDownwardIcon sx={{ fontSize: 14 }} />)}
              <Typography variant="caption" sx={{ fontWeight: 600 }}>
                {up ? '+' : '−'}
                {Math.abs(delta).toFixed(Math.abs(delta) < 10 ? 1 : 0)}%
              </Typography>
            </Stack>
          )}
          {deltaLabel && (
            // Dropped on narrow cards (two-up on phones) rather than cut off mid-word.
            <Typography variant="caption" noWrap sx={{ color: 'text.secondary', '@container (max-width: 190px)': { display: 'none' } }}>
              {deltaLabel}
            </Typography>
          )}
        </Stack>
      )}
    </Paper>
  );
}
