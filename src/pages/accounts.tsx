import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import ButtonBase from '@mui/material/ButtonBase';
import Dialog from '@mui/material/Dialog';
import DialogContent from '@mui/material/DialogContent';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import Link from '@mui/material/Link';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';
import * as I from '../components/poly/icons';
import { SearchBar } from '../components/poly/components/search-bar';
import { SegmentedControl } from '../components/poly/components/segmented-control';
import { Pagination } from '../components/poly/components/pagination';
import { EmptyState } from '../components/poly/components/empty-state';
import { AccountStatusPill, DisputeStatusPill, Field, Page, ReportStatusPill } from '../components/ui';
import { ACCOUNT_STATUS_LABEL, accountSummaries, normaliseAccount, setAccountStatus, useAdmin, type AccountSummary } from '../lib/store';
import { rand, timeAgo } from '../lib/format';
import type { AccountStatus } from '../lib/types';
import type { Go } from '../App';

type Filter = AccountStatus | 'all' | 'disputed';
const PAGE = 20;
const hideSm = { display: { xs: 'none', md: 'table-cell' } } as const;
const statusOf = (a: AccountSummary): AccountStatus => a.record?.status ?? 'unverified';

/** What the public Account check shows for each status. */
const PUBLIC_TEXT: Record<AccountStatus, (a: AccountSummary) => string> = {
  unverified: (a) => (a.live ? `"${a.live} people reported this account." Warns, but doesn’t say it’s confirmed.` : 'No warning: nothing about this account is public yet.'),
  confirmed: (a) => `"Confirmed scam account. ${a.live} report${a.live === 1 ? '' : 's'}." The strongest warning.`,
  cleared: () => '"No scam reports for this account." Old reports stay hidden.',
};

export function AccountsPage({ go, openId, onCloseItem }: { go: Go; openId?: string; onCloseItem: () => void }) {
  const data = useAdmin();
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const all = accountSummaries(data);
  const q = query.trim().toLowerCase();
  const match = (a: AccountSummary) => (filter === 'all' ? true : filter === 'disputed' ? a.openDisputes > 0 : statusOf(a) === filter);
  const list = all
    .filter(match)
    .filter((a) => !q || a.key.includes(q.replace(/\D/g, '') || '¬') || [a.bank, ...a.names].some((v) => v.toLowerCase().includes(q)));
  const shown = list.slice((page - 1) * PAGE, page * PAGE);
  const open = openId ? all.find((a) => a.key === normaliseAccount(openId)) : undefined;
  const count = (f: Filter) => all.filter((a) => (f === 'all' ? true : f === 'disputed' ? a.openDisputes > 0 : statusOf(a) === f)).length;

  return (
    <Page title="Accounts" description="One record per reported bank account. Its status decides what the public Account check says about it.">
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5} sx={{ mb: 2, alignItems: { md: 'center' } }}>
        <Box sx={{ overflowX: 'auto', flexShrink: 0, mx: { xs: -2, md: 0 }, px: { xs: 2, md: 0 } }}>
          <SegmentedControl<Filter>
            ariaLabel="Show accounts"
            value={filter}
            onChange={(f) => (setFilter(f), setPage(1))}
            options={(['all', 'confirmed', 'unverified', 'cleared', 'disputed'] as Filter[]).map((f) => ({
              value: f,
              label: `${f === 'all' ? 'All' : f === 'disputed' ? 'Disputed' : ACCOUNT_STATUS_LABEL[f]} ${count(f)}`,
            }))}
          />
        </Box>
        <Box sx={{ flex: 1 }}>
          <SearchBar placeholder="Search account number, bank or name" value={query} onChange={(v) => (setQuery(v), setPage(1))} />
        </Box>
      </Stack>

      <Paper variant="outlined" sx={{ overflow: 'hidden' }}>
        {shown.length ? (
          <Box sx={{ overflowX: 'auto' }}>
            <Table size="small" sx={{ '& td, & th': { py: 1.25 } }}>
              <TableHead>
                <TableRow>
                  <TableCell>Account</TableCell>
                  <TableCell align="right">Reports</TableCell>
                  <TableCell sx={hideSm} align="right">
                    Reported lost
                  </TableCell>
                  <TableCell sx={hideSm}>Last report</TableCell>
                  <TableCell>Status</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {shown.map((a) => (
                  <TableRow key={a.key} hover onClick={() => go('accounts', a.key)} sx={{ cursor: 'pointer' }}>
                    <TableCell>
                      <Link component="button" variant="body2" underline="hover" color="inherit" onClick={(e) => (e.stopPropagation(), go('accounts', a.key))} sx={{ fontWeight: 600, textAlign: 'left' }}>
                        {a.bank} {a.accountNumber}
                      </Link>
                      <Typography variant="caption" component="div" sx={{ color: 'text.secondary' }} noWrap>
                        {a.names.join(', ') || 'No name given'}
                      </Typography>
                    </TableCell>
                    <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>
                      {a.live} live
                      {a.pending > 0 && (
                        <Typography variant="caption" component="div" sx={{ color: 'warning.main' }}>
                          {a.pending} waiting
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell sx={{ ...hideSm, fontVariantNumeric: 'tabular-nums' }} align="right">
                      {a.totalLost ? rand.format(a.totalLost) : '—'}
                    </TableCell>
                    <TableCell sx={hideSm}>{timeAgo(a.lastSeen)}</TableCell>
                    <TableCell>
                      <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
                        <AccountStatusPill status={statusOf(a)} />
                        {a.openDisputes > 0 && <I.Scale fontSize="small" sx={{ color: 'warning.main' }} aria-label="Has an open dispute" />}
                      </Stack>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Box>
        ) : (
          <EmptyState icon={<I.Search />} title="No accounts match" description="Try another search or status." />
        )}
      </Paper>
      {list.length > PAGE && (
        <Box sx={{ mt: 2 }}>
          <Pagination page={page} onPageChange={setPage} total={list.length} pageSize={PAGE} noun="accounts" />
        </Box>
      )}

      {open && <AccountDialog key={open.key} account={open} go={go} onClose={onCloseItem} />}
    </Page>
  );
}

function AccountDialog({ account: a, go, onClose }: { account: AccountSummary; go: Go; onClose: () => void }) {
  const theme = useTheme();
  const phone = useMediaQuery(theme.breakpoints.down('sm'));
  const data = useAdmin();
  const current = statusOf(a);
  const [status, setStatus] = useState<AccountStatus>(current);
  const [note, setNote] = useState('');
  const disputes = data.disputes.filter((d) => normaliseAccount(d.accountNumber) === a.key);
  const changed = status !== current;
  // Confirming is a strong public statement: ask for the evidence.
  const needsNote = changed && status !== 'unverified';

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="md" fullScreen={phone} aria-labelledby="account-title">
      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', px: 3, pt: 2.5, pb: 1.5 }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography id="account-title" variant="h3" component="h2" noWrap>
            {a.bank} {a.accountNumber}
          </Typography>
          <Typography variant="caption" sx={{ color: 'text.secondary' }}>
            First reported {timeAgo(a.firstSeen)} · last {timeAgo(a.lastSeen)}
          </Typography>
        </Box>
        <AccountStatusPill status={current} />
        <IconButton aria-label="Close" onClick={onClose} edge="end">
          <I.Close />
        </IconButton>
      </Stack>
      <Divider />

      <DialogContent sx={{ display: 'grid', gap: 2.5 }}>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', sm: 'repeat(4, 1fr)' }, gap: 2 }}>
          <Field label="Names given">{a.names.join(', ') || '—'}</Field>
          <Field label="Live reports">{a.live}</Field>
          <Field label="Waiting">{a.pending}</Field>
          <Field label="Reported lost">{a.totalLost ? rand.format(a.totalLost) : '—'}</Field>
        </Box>

        <Paper variant="outlined" sx={{ p: 2 }}>
          <Typography variant="h4" component="h3">
            Status
          </Typography>
          {a.record?.note && (
            <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
              “{a.record.note}” · {a.record.updatedBy}, {timeAgo(a.record.updatedAt)}
            </Typography>
          )}
          <Box sx={{ mt: 1.5, overflowX: 'auto' }}>
            <SegmentedControl<AccountStatus>
              ariaLabel="Account status"
              value={status}
              onChange={setStatus}
              options={(['unverified', 'confirmed', 'cleared'] as AccountStatus[]).map((s) => ({ value: s, label: ACCOUNT_STATUS_LABEL[s] }))}
            />
          </Box>
          <Alert severity={status === 'confirmed' ? 'warning' : 'info'} icon={<I.VisibilityOutlined fontSize="inherit" />} sx={{ mt: 1.5 }}>
            <strong>The public sees:</strong> {PUBLIC_TEXT[status](a)}
          </Alert>
          {changed && (
            <Stack spacing={1.5} sx={{ mt: 1.5 }}>
              <TextField
                label={needsNote ? 'Why? (required, goes in the audit log)' : 'Why? (optional)'}
                multiline
                minRows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                helperText={status === 'confirmed' ? 'E.g. "3 separate victims with matching evidence" or "bank confirmed".' : undefined}
              />
              <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
                <Button onClick={() => (setStatus(current), setNote(''))}>Cancel</Button>
                <Button
                  variant="contained"
                  disabled={needsNote && !note.trim()}
                  onClick={() => {
                    setAccountStatus(a.accountNumber, a.bank, status, note);
                    setNote('');
                  }}
                >
                  Set to {ACCOUNT_STATUS_LABEL[status]}
                </Button>
              </Stack>
            </Stack>
          )}
        </Paper>

        {disputes.length > 0 && (
          <Box>
            <Typography variant="h4" component="h3" sx={{ mb: 1 }}>
              Disputes
            </Typography>
            <Stack spacing={1}>
              {disputes.map((d) => (
                <ButtonBase key={d.id} onClick={() => go('disputes', d.id)} sx={{ display: 'flex', justifyContent: 'space-between', gap: 1, textAlign: 'left', p: 1.5, borderRadius: 2, border: 1, borderColor: 'divider', '&:hover': { bgcolor: 'action.hover' } }}>
                  <Typography variant="body2">
                    {d.name} · {timeAgo(d.createdAt)}
                  </Typography>
                  <DisputeStatusPill status={d.status} />
                </ButtonBase>
              ))}
            </Stack>
          </Box>
        )}

        <Box>
          <Typography variant="h4" component="h3" sx={{ mb: 1 }}>
            Reports ({a.reports.length})
          </Typography>
          <Stack spacing={1}>
            {[...a.reports]
              .sort((x, y) => y.createdAt - x.createdAt)
              .map((r) => (
                <ButtonBase key={r.id} onClick={() => go('queue', r.id)} sx={{ display: 'block', textAlign: 'left', p: 1.5, borderRadius: 2, border: 1, borderColor: 'divider', '&:hover': { bgcolor: 'action.hover' } }}>
                  <Stack direction="row" spacing={1} sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      {r.category}
                      {r.amount ? ` · ${rand.format(r.amount)}` : ''}
                    </Typography>
                    <ReportStatusPill status={r.status} />
                  </Stack>
                  <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                    {r.description}
                  </Typography>
                  <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                    {r.id} · {timeAgo(r.createdAt)}
                  </Typography>
                </ButtonBase>
              ))}
          </Stack>
        </Box>
      </DialogContent>
    </Dialog>
  );
}
