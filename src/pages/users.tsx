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
import { EmptyState } from '../components/poly/components/empty-state';
import { Field, Page, ReportStatusPill, TrustPill } from '../components/ui';
import { TRUST_HELP, TRUST_LABEL, setTrust, useAdmin } from '../lib/store';
import { timeAgo } from '../lib/format';
import type { AppUser, Report, Trust } from '../lib/types';
import type { Go } from '../App';

type Filter = Trust | 'all';
const hideSm = { display: { xs: 'none', md: 'table-cell' } } as const;

function stats(u: AppUser, reports: Report[]) {
  const mine = reports.filter((r) => r.submittedBy === u.id);
  const approved = mine.filter((r) => r.status === 'approved' || r.status === 'hidden').length;
  const rejected = mine.filter((r) => r.status === 'rejected').length;
  return { mine, approved, rejected, decided: approved + rejected };
}

/** A hint, never automatic: an admin decides. */
function suggestion(u: AppUser, s: ReturnType<typeof stats>): string | null {
  if (u.trust === 'new' && s.approved >= 3 && s.rejected === 0) return `All ${s.approved} of their reports were approved. Consider making them Trusted.`;
  if ((u.trust === 'new' || u.trust === 'trusted') && s.rejected >= 2 && s.rejected >= s.approved) return `${s.rejected} of their ${s.decided} reviewed reports were rejected. Consider limiting them.`;
  return null;
}

export function UsersPage({ go, openId, onCloseItem }: { go: Go; openId?: string; onCloseItem: () => void }) {
  const data = useAdmin();
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const list = data.users
    .filter((u) => filter === 'all' || u.trust === filter)
    .filter((u) => !q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q))
    .sort((a, b) => b.joinedAt - a.joinedAt);
  const open = openId ? data.users.find((u) => u.id === openId) : undefined;
  const count = (f: Filter) => data.users.filter((u) => f === 'all' || u.trust === f).length;

  return (
    <Page title="Users" description="People who send reports on the public app. Trust decides whether their reports wait for review.">
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5} sx={{ mb: 2, alignItems: { md: 'center' } }}>
        <Box sx={{ overflowX: 'auto', flexShrink: 0, mx: { xs: -2, md: 0 }, px: { xs: 2, md: 0 } }}>
          <SegmentedControl<Filter>
            ariaLabel="Show users"
            value={filter}
            onChange={setFilter}
            options={(['all', 'new', 'trusted', 'limited', 'banned'] as Filter[]).map((f) => ({ value: f, label: `${f === 'all' ? 'All' : TRUST_LABEL[f]} ${count(f)}` }))}
          />
        </Box>
        <Box sx={{ flex: 1 }}>
          <SearchBar placeholder="Search name or email" value={query} onChange={setQuery} />
        </Box>
      </Stack>

      <Paper variant="outlined" sx={{ overflow: 'hidden' }}>
        {list.length ? (
          <Box sx={{ overflowX: 'auto' }}>
            <Table size="small" sx={{ '& td, & th': { py: 1.25 } }}>
              <TableHead>
                <TableRow>
                  <TableCell>User</TableCell>
                  <TableCell sx={hideSm}>Joined</TableCell>
                  <TableCell align="right">Reports</TableCell>
                  <TableCell sx={hideSm} align="right">
                    Rejected
                  </TableCell>
                  <TableCell>Trust</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {list.map((u) => {
                  const s = stats(u, data.reports);
                  const hint = suggestion(u, s);
                  return (
                    <TableRow key={u.id} hover onClick={() => go('users', u.id)} sx={{ cursor: 'pointer' }}>
                      <TableCell>
                        <Link component="button" variant="body2" underline="hover" color="inherit" onClick={(e) => (e.stopPropagation(), go('users', u.id))} sx={{ fontWeight: 600, textAlign: 'left' }}>
                          {u.name}
                        </Link>
                        <Typography variant="caption" component="div" sx={{ color: 'text.secondary' }}>
                          {u.email}
                        </Typography>
                      </TableCell>
                      <TableCell sx={hideSm}>{timeAgo(u.joinedAt)}</TableCell>
                      <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>
                        {s.mine.length}
                      </TableCell>
                      <TableCell align="right" sx={{ ...hideSm, fontVariantNumeric: 'tabular-nums', color: s.rejected ? 'error.main' : undefined }}>
                        {s.rejected}
                      </TableCell>
                      <TableCell>
                        <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
                          <TrustPill trust={u.trust} />
                          {hint && <I.InfoOutlined fontSize="small" sx={{ color: 'text.secondary' }} aria-label={hint} titleAccess={hint} />}
                        </Stack>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </Box>
        ) : (
          <EmptyState icon={<I.Search />} title="No users match" description="Try another search or trust level." />
        )}
      </Paper>

      {open && <UserDialog key={open.id} user={open} go={go} onClose={onCloseItem} />}
    </Page>
  );
}

function UserDialog({ user: u, go, onClose }: { user: AppUser; go: Go; onClose: () => void }) {
  const theme = useTheme();
  const phone = useMediaQuery(theme.breakpoints.down('sm'));
  const data = useAdmin();
  const [trust, setT] = useState<Trust>(u.trust);
  const [note, setNote] = useState('');
  const s = stats(u, data.reports);
  const hint = suggestion(u, s);
  const changed = trust !== u.trust;
  // Restricting someone needs a reason they could be told if they ask.
  const needsNote = changed && (trust === 'banned' || trust === 'limited');

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm" fullScreen={phone} aria-labelledby="user-title">
      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', px: 3, pt: 2.5, pb: 1.5 }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography id="user-title" variant="h3" component="h2" noWrap>
            {u.name}
          </Typography>
          <Typography variant="caption" sx={{ color: 'text.secondary' }}>
            {u.email} · joined {timeAgo(u.joinedAt)}
          </Typography>
        </Box>
        <TrustPill trust={u.trust} />
        <IconButton aria-label="Close" onClick={onClose} edge="end">
          <I.Close />
        </IconButton>
      </Stack>
      <Divider />

      <DialogContent sx={{ display: 'grid', gap: 2.5 }}>
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 2 }}>
          <Field label="Reports sent">{s.mine.length}</Field>
          <Field label="Approved">{s.approved}</Field>
          <Field label="Rejected">{s.rejected}</Field>
        </Box>
        {hint && <Alert severity="info">{hint}</Alert>}
        {u.note && (
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            Note: {u.note}
          </Typography>
        )}

        <Paper variant="outlined" sx={{ p: 2 }}>
          <Typography variant="h4" component="h3">
            Trust
          </Typography>
          <Box sx={{ mt: 1.5, overflowX: 'auto' }}>
            <SegmentedControl<Trust> ariaLabel="Trust level" value={trust} onChange={setT} options={(['new', 'trusted', 'limited', 'banned'] as Trust[]).map((t) => ({ value: t, label: TRUST_LABEL[t] }))} />
          </Box>
          <Typography variant="body2" sx={{ color: 'text.secondary', mt: 1 }}>
            {TRUST_HELP[trust]}
          </Typography>
          {changed && (
            <Stack spacing={1.5} sx={{ mt: 1.5 }}>
              <TextField label={needsNote ? 'Why? (required)' : 'Why? (optional)'} multiline minRows={2} value={note} onChange={(e) => setNote(e.target.value)} />
              <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
                <Button onClick={() => (setT(u.trust), setNote(''))}>Cancel</Button>
                <Button
                  variant="contained"
                  color={trust === 'banned' ? 'error' : 'primary'}
                  disabled={needsNote && !note.trim()}
                  onClick={() => {
                    setTrust(u.id, trust, note);
                    setNote('');
                  }}
                >
                  {trust === 'banned' ? 'Ban user' : `Set to ${TRUST_LABEL[trust]}`}
                </Button>
              </Stack>
            </Stack>
          )}
        </Paper>

        <Box>
          <Typography variant="h4" component="h3" sx={{ mb: 1 }}>
            Their reports
          </Typography>
          {s.mine.length ? (
            <Stack spacing={1}>
              {[...s.mine]
                .sort((a, b) => b.createdAt - a.createdAt)
                .map((r) => (
                  <ButtonBase key={r.id} onClick={() => go('queue', r.id)} sx={{ display: 'flex', justifyContent: 'space-between', gap: 1, textAlign: 'left', p: 1.5, borderRadius: 2, border: 1, borderColor: 'divider', '&:hover': { bgcolor: 'action.hover' } }}>
                    <Box sx={{ minWidth: 0 }}>
                      <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>
                        {r.bank} {r.accountNumber}
                      </Typography>
                      <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                        {r.category} · {timeAgo(r.createdAt)}
                        {r.rejectReason ? ` · ${r.rejectReason}` : ''}
                      </Typography>
                    </Box>
                    <ReportStatusPill status={r.status} />
                  </ButtonBase>
                ))}
            </Stack>
          ) : (
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              No reports yet.
            </Typography>
          )}
        </Box>
      </DialogContent>
    </Dialog>
  );
}
