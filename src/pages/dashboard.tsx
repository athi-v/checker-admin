import { useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import ButtonBase from '@mui/material/ButtonBase';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useTheme } from '@mui/material/styles';
import { BarChart } from '@mui/x-charts/BarChart';
import * as I from '../components/poly/icons';
import { StatCard } from '../components/poly/charts/stat-card';
import { ChartCard } from '../components/poly/charts/chart-card';
import { chartPalette } from '../components/poly/theme';
import { Page, Pill } from '../components/ui';
import { findPersonalInfo, possibleDuplicates, useAdmin } from '../lib/store';
import { useStaff } from '../lib/auth';
import { rand, timeAgo } from '../lib/format';
import type { Go } from '../App';

const DAY = 86_400_000;

export function DashboardPage({ go }: { go: Go }) {
  const theme = useTheme();
  const data = useAdmin();
  const staff = useStaff();
  const [now] = useState(() => Date.now());

  const pending = data.reports.filter((r) => r.status === 'pending');
  const oldest = pending.reduce((m, r) => Math.min(m, r.createdAt), now);
  const disputes = data.disputes.filter((d) => d.status === 'open' || d.status === 'investigating');
  const inRange = (from: number, to: number) => data.reports.filter((r) => r.createdAt > now - from * DAY && r.createdAt <= now - to * DAY && r.status !== 'merged');
  const week = inRange(7, 0);
  const lastWeek = inRange(14, 7);
  const delta = lastWeek.length ? ((week.length - lastWeek.length) / lastWeek.length) * 100 : undefined;
  const lost30 = inRange(30, 0).filter((r) => r.status !== 'rejected').reduce((s, r) => s + (r.amount ?? 0), 0);
  const perDay = (days: number) =>
    Array.from({ length: days }, (_, i) => data.reports.filter((r) => r.status !== 'merged' && r.createdAt > now - (days - i) * DAY && r.createdAt <= now - (days - i - 1) * DAY).length);

  // What a moderator should look at first.
  const withInfo = pending.filter((r) => findPersonalInfo(r.description).length);
  const dupes = pending.filter((r) => possibleDuplicates(r, data.reports).length);
  const attention = [
    { show: pending.length > 0, tone: 'warn' as const, label: `${pending.length} report${pending.length === 1 ? '' : 's'} waiting`, detail: `Oldest sent ${timeAgo(oldest)}`, to: () => go('queue') },
    { show: disputes.some((d) => d.status === 'open'), tone: 'warn' as const, label: `${disputes.filter((d) => d.status === 'open').length} new dispute${disputes.filter((d) => d.status === 'open').length === 1 ? '' : 's'}`, detail: 'Decide whether to hide the reports while you check', to: () => go('disputes') },
    { show: withInfo.length > 0, tone: 'bad' as const, label: `${withInfo.length} with personal information`, detail: 'ID or phone numbers to remove before approving', to: () => go('queue', withInfo[0]?.id) },
    { show: dupes.length > 0, tone: 'info' as const, label: `${dupes.length} possible duplicate${dupes.length === 1 ? '' : 's'}`, detail: 'Same account and sender, or same amount on the same day', to: () => go('queue', dupes[0]?.id) },
  ].filter((a) => a.show);

  // Scam types this week, most reported first.
  const types = Object.entries(week.reduce<Record<string, number>>((m, r) => ((m[r.category] = (m[r.category] ?? 0) + 1), m), {})).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const maxType = types[0]?.[1] ?? 1;

  const days = data.checksPerDay.map((_, i) => new Date(now - (data.checksPerDay.length - 1 - i) * DAY));
  const dayLabel = (d: Date) => d.toLocaleDateString('en-ZA', { day: 'numeric', month: 'short' });
  const checksTotal = data.checksPerDay.reduce((a, b) => a + b, 0);

  return (
    <Page>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', lg: 'repeat(4, 1fr)' }, gap: 2 }}>
        <StatCard label="Waiting for review" value={pending.length} icon={<I.Inbox />} deltaLabel={pending.length ? `oldest ${timeAgo(oldest)}` : 'queue is clear'} />
        <StatCard label="Open disputes" value={disputes.length} icon={<I.Scale />} deltaLabel={`${disputes.filter((d) => d.status === 'investigating').length} being investigated`} />
        <StatCard label="Reports this week" value={week.length} delta={delta} deltaLabel="vs last week" icon={<I.FlagOutlined />} trend={perDay(14)} />
        <StatCard label="Reported lost, 30 days" value={rand.format(lost30)} icon={<I.PaymentsOutlined />} deltaLabel="excludes rejected reports" />
      </Box>

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '3fr 2fr' }, gap: 2, mt: 2 }}>
        <ChartCard title="Checks on the public app" description={`${checksTotal.toLocaleString('en-ZA')} checks in the last 30 days`}>
          <Box sx={{ height: 240, mx: -1 }}>
            <BarChart
              height={240}
              series={[{ data: data.checksPerDay, label: 'Checks', color: chartPalette[theme.palette.mode][0] }]}
              xAxis={[{ scaleType: 'band', data: days, valueFormatter: (d: Date, ctx) => (ctx.location === 'tick' ? d.toLocaleDateString('en-ZA', { day: 'numeric' }) : dayLabel(d)), tickLabelInterval: (_, i) => i % 5 === 4, categoryGapRatio: 0.35 }]}
              yAxis={[{ width: 36, tickMinStep: 50 }]}
              grid={{ horizontal: true }}
              borderRadius={4}
              hideLegend
              margin={{ top: 8, right: 8, bottom: 0, left: 0 }}
              sx={{ '& .MuiChartsGrid-line': { strokeOpacity: 0.5 }, '& .MuiChartsAxis-line, & .MuiChartsAxis-tick': { display: 'none' } }}
            />
          </Box>
        </ChartCard>

        <ChartCard title="Needs attention" description={attention.length ? 'Start at the top.' : undefined}>
          {attention.length ? (
            <Stack spacing={1}>
              {attention.map((a) => (
                <ButtonBase
                  key={a.label}
                  onClick={a.to}
                  sx={{ display: 'flex', justifyContent: 'space-between', gap: 1.5, textAlign: 'left', p: 1.5, borderRadius: 2, border: 1, borderColor: 'divider', '&:hover': { bgcolor: 'action.hover' } }}
                >
                  <Box sx={{ minWidth: 0 }}>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      {a.label}
                    </Typography>
                    <Typography variant="caption" component="div" sx={{ color: 'text.secondary' }}>
                      {a.detail}
                    </Typography>
                  </Box>
                  <I.ChevronRight fontSize="small" sx={{ color: 'text.secondary' }} />
                </ButtonBase>
              ))}
            </Stack>
          ) : (
            <Stack spacing={1} sx={{ alignItems: 'center', py: 4, color: 'text.secondary' }}>
              <I.CheckCircleOutlineOutlined />
              <Typography variant="body2">Nothing waiting. Nice work.</Typography>
            </Stack>
          )}
        </ChartCard>
      </Box>

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: staff?.role === 'admin' ? '1fr 1fr' : '1fr' }, gap: 2, mt: 2 }}>
        <ChartCard title="Scam types this week" description="Watch for a type that suddenly jumps: it may be worth a warning on the public app.">
          {types.length ? (
            <Stack spacing={1.5} component="ol" sx={{ m: 0, p: 0, listStyle: 'none' }}>
              {types.map(([name, n]) => (
                <Box component="li" key={name}>
                  <Stack direction="row" sx={{ justifyContent: 'space-between', mb: 0.5 }}>
                    <Typography variant="body2">{name}</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
                      {n}
                    </Typography>
                  </Stack>
                  <Box aria-hidden sx={{ height: 6, borderRadius: 3, bgcolor: 'secondary.main', overflow: 'hidden' }}>
                    <Box sx={{ height: '100%', width: `${(n / maxType) * 100}%`, bgcolor: chartPalette[theme.palette.mode][0], borderRadius: 3 }} />
                  </Box>
                </Box>
              ))}
            </Stack>
          ) : (
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              No reports this week.
            </Typography>
          )}
        </ChartCard>

        {staff?.role === 'admin' && (
          <ChartCard
            title="Recent staff activity"
            action={
              <Button size="small" onClick={() => go('audit')} endIcon={<I.ArrowForward sx={{ fontSize: 16 }} />}>
                Audit log
              </Button>
            }
          >
            <Stack spacing={1.5}>
              {data.audit.slice(0, 6).map((e) => (
                <Stack key={e.id} direction="row" spacing={1.5} sx={{ alignItems: 'flex-start' }}>
                  <Pill tone={e.actor === 'System' ? 'neutral' : 'info'} label={e.actor} />
                  <Box sx={{ minWidth: 0, flex: 1 }}>
                    <Typography variant="body2" noWrap>
                      {e.action} · <Box component="span" sx={{ color: 'text.secondary' }}>{e.target}</Box>
                    </Typography>
                    <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                      {timeAgo(e.at)}
                    </Typography>
                  </Box>
                </Stack>
              ))}
            </Stack>
          </ChartCard>
        )}
      </Box>
    </Page>
  );
}
