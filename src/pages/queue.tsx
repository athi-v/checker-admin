import { useMemo, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import Link from '@mui/material/Link';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';
import * as I from '../components/poly/icons';
import { SearchBar } from '../components/poly/components/search-bar';
import { SegmentedControl } from '../components/poly/components/segmented-control';
import { Pagination } from '../components/poly/components/pagination';
import { EmptyState } from '../components/poly/components/empty-state';
import { AccountStatusPill, Field, Page, ReportStatusPill, TrustPill } from '../components/ui';
import {
  REJECT_REASONS,
  approveReports,
  editReport,
  findPersonalInfo,
  hideReport,
  mergeReport,
  normaliseAccount,
  possibleDuplicates,
  rejectReports,
  removePersonalInfo,
  reopenReport,
  simulateIncomingReport,
  useAdmin,
} from '../lib/store';
import { CATEGORIES } from '../lib/categories';
import { useStaff } from '../lib/auth';
import { rand, timeAgo } from '../lib/format';
import type { Report, ReportStatus } from '../lib/types';
import type { Go } from '../App';

type Filter = ReportStatus | 'all';
const PAGE = 20;
const hideSm = { display: { xs: 'none', md: 'table-cell' } } as const;

/** Lets the moderator pick why, so the reason is consistent and shows in the audit log. */
function RejectButton({ onReject, label = 'Reject', size }: { onReject: (reason: string) => void; label?: string; size?: 'small' | 'medium' }) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  return (
    <>
      <Button variant="outlined" size={size} color="error" onClick={(e) => setAnchor(e.currentTarget)} endIcon={<I.ChevronDown sx={{ fontSize: 16 }} />} aria-haspopup="menu">
        {label}
      </Button>
      <Menu anchorEl={anchor} open={!!anchor} onClose={() => setAnchor(null)}>
        <Typography variant="caption" component="div" sx={{ px: 2, py: 0.75, color: 'text.secondary' }}>
          Why are you rejecting it?
        </Typography>
        {REJECT_REASONS.map((r) => (
          <MenuItem
            key={r}
            onClick={() => {
              setAnchor(null);
              onReject(r);
            }}
            sx={{ fontSize: '0.875rem' }}
          >
            {r}
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}

export function QueuePage({ go, openId, onCloseItem }: { go: Go; openId?: string; onCloseItem: () => void }) {
  const data = useAdmin();
  const [filter, setFilter] = useState<Filter>('pending');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string[]>([]);
  const users = useMemo(() => new Map(data.users.map((u) => [u.id, u])), [data.users]);

  const count = (f: Filter) => data.reports.filter((r) => f === 'all' || r.status === f).length;
  const q = query.trim().toLowerCase();
  const list = data.reports
    .filter((r) => filter === 'all' || r.status === filter)
    .filter((r) => !q || [r.accountNumber, r.bank, r.accountName, r.category, r.description, users.get(r.submittedBy)?.name].some((v) => v?.toLowerCase().includes(q)) || normaliseAccount(r.accountNumber).includes(q.replace(/\D/g, '') || '¬'))
    // Oldest first while reviewing, so nothing waits forever; newest first otherwise.
    .sort((a, b) => (filter === 'pending' ? a.createdAt - b.createdAt : b.createdAt - a.createdAt));
  const shown = list.slice((page - 1) * PAGE, page * PAGE);
  const pendingShown = shown.filter((r) => r.status === 'pending').map((r) => r.id);
  const sel = selected.filter((id) => data.reports.find((r) => r.id === id)?.status === 'pending');

  const open = openId ? data.reports.find((r) => r.id === openId) : undefined;
  /** After a decision, go straight to the next report waiting, like working through an inbox. */
  const next = (id: string) => {
    const waiting = data.reports.filter((r) => r.status === 'pending' && r.id !== id).sort((a, b) => a.createdAt - b.createdAt);
    if (waiting[0]) go('queue', waiting[0].id);
    else onCloseItem();
  };

  return (
    <Page
      title="Report queue"
      description="Reports only appear on the public app once approved. Check each one is a real scam, not a personal dispute, and remove personal information first."
      actions={
        <Tooltip describeChild title="Demo: pretends someone just sent a report from the public app. Trusted users' reports go live straight away.">
          <Button variant="outlined" startIcon={<I.Plus />} onClick={() => simulateIncomingReport()}>
            Simulate a report
          </Button>
        </Tooltip>
      }
    >
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5} sx={{ mb: 2, alignItems: { md: 'center' } }}>
        <Box sx={{ overflowX: 'auto', flexShrink: 0, mx: { xs: -2, md: 0 }, px: { xs: 2, md: 0 } }}>
          <SegmentedControl<Filter>
            ariaLabel="Show reports"
            value={filter}
            onChange={(f) => {
              setFilter(f);
              setPage(1);
              setSelected([]);
            }}
            options={(['pending', 'approved', 'hidden', 'rejected', 'all'] as Filter[]).map((f) => ({
              value: f,
              label: `${{ pending: 'Pending', approved: 'Live', hidden: 'Hidden', rejected: 'Rejected', merged: 'Merged', all: 'All' }[f]} ${count(f)}`,
            }))}
          />
        </Box>
        <Box sx={{ flex: 1 }}>
          <SearchBar
            placeholder="Search account, name, bank or text"
            shortcut="/"
            value={query}
            onChange={(v) => {
              setQuery(v);
              setPage(1);
            }}
          />
        </Box>
      </Stack>

      {sel.length > 0 && (
        <Paper variant="outlined" sx={{ mb: 2, px: 2, py: 1.25, display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap', bgcolor: 'secondary.main' }}>
          <Typography variant="body2" sx={{ fontWeight: 600, flex: 1 }}>
            {sel.length} selected
          </Typography>
          <Button size="small" onClick={() => setSelected([])}>
            Clear
          </Button>
          <RejectButton
            size="small"
            label={`Reject ${sel.length}`}
            onReject={(reason) => {
              rejectReports(sel, reason);
              setSelected([]);
            }}
          />
          <Button
            size="small"
            variant="contained"
            onClick={() => {
              approveReports(sel);
              setSelected([]);
            }}
          >
            Approve {sel.length}
          </Button>
        </Paper>
      )}

      <Paper variant="outlined" sx={{ overflow: 'hidden' }}>
        {shown.length ? (
          <Box sx={{ overflowX: 'auto' }}>
            <Table size="small" sx={{ '& td, & th': { py: 1.25 } }}>
              <TableHead>
                <TableRow>
                  <TableCell padding="checkbox">
                    <Checkbox
                      size="small"
                      disabled={!pendingShown.length}
                      checked={pendingShown.length > 0 && pendingShown.every((id) => sel.includes(id))}
                      indeterminate={pendingShown.some((id) => sel.includes(id)) && !pendingShown.every((id) => sel.includes(id))}
                      onChange={(e) => setSelected(e.target.checked ? [...new Set([...sel, ...pendingShown])] : sel.filter((id) => !pendingShown.includes(id)))}
                      slotProps={{ input: { 'aria-label': 'Select all waiting reports on this page' } }}
                    />
                  </TableCell>
                  <TableCell>Account</TableCell>
                  <TableCell sx={hideSm}>Scam type</TableCell>
                  <TableCell sx={hideSm} align="right">
                    Amount
                  </TableCell>
                  <TableCell sx={hideSm}>Sent by</TableCell>
                  <TableCell>Flags</TableCell>
                  <TableCell>Status</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {shown.map((r) => {
                  const u = users.get(r.submittedBy);
                  const info = findPersonalInfo(r.description);
                  const dupes = possibleDuplicates(r, data.reports);
                  return (
                    <TableRow key={r.id} hover onClick={() => go('queue', r.id)} sx={{ cursor: 'pointer' }} selected={sel.includes(r.id)}>
                      <TableCell padding="checkbox" onClick={(e) => e.stopPropagation()}>
                        {r.status === 'pending' && (
                          <Checkbox
                            size="small"
                            checked={sel.includes(r.id)}
                            onChange={(e) => setSelected(e.target.checked ? [...sel, r.id] : sel.filter((x) => x !== r.id))}
                            slotProps={{ input: { 'aria-label': `Select report ${r.id}` } }}
                          />
                        )}
                      </TableCell>
                      <TableCell>
                        <Link component="button" variant="body2" underline="hover" color="inherit" onClick={(e) => (e.stopPropagation(), go('queue', r.id))} sx={{ fontWeight: 600, textAlign: 'left' }}>
                          {r.bank} {r.accountNumber}
                        </Link>
                        <Typography variant="caption" component="div" sx={{ color: 'text.secondary' }}>
                          {r.accountName ?? 'No name given'} · {timeAgo(r.createdAt)}
                        </Typography>
                      </TableCell>
                      <TableCell sx={hideSm}>
                        <Typography variant="body2">{r.category}</Typography>
                      </TableCell>
                      <TableCell sx={{ ...hideSm, fontVariantNumeric: 'tabular-nums' }} align="right">
                        {r.amount ? rand.format(r.amount) : '—'}
                      </TableCell>
                      <TableCell sx={hideSm}>
                        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                          <Typography variant="body2" noWrap>
                            {u?.name ?? 'Unknown'}
                          </Typography>
                          {u && u.trust !== 'new' && <TrustPill trust={u.trust} />}
                        </Stack>
                      </TableCell>
                      <TableCell>
                        <Stack direction="row" spacing={0.75} sx={{ color: 'text.secondary' }}>
                          {info.length > 0 && (
                            <Tooltip title={`Personal information: ${[...new Set(info.map((i) => i.label.toLowerCase()))].join(', ')}`}>
                              <I.ReportProblemOutlined fontSize="small" sx={{ color: 'error.main' }} aria-label="Has personal information" />
                            </Tooltip>
                          )}
                          {dupes.length > 0 && r.status === 'pending' && (
                            <Tooltip title={`Possible duplicate of ${dupes.map((d) => d.id).join(', ')}`}>
                              <I.ContentCopy fontSize="small" aria-label="Possible duplicate" />
                            </Tooltip>
                          )}
                          {u?.trust === 'limited' && (
                            <Tooltip title="Sender is limited: check carefully">
                              <I.ShieldOutlined fontSize="small" sx={{ color: 'warning.main' }} aria-label="Sender is limited" />
                            </Tooltip>
                          )}
                        </Stack>
                      </TableCell>
                      <TableCell>
                        <ReportStatusPill status={r.status} />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </Box>
        ) : (
          <EmptyState
            icon={filter === 'pending' && !q ? <I.CheckCircleOutlineOutlined /> : <I.Search />}
            title={filter === 'pending' && !q ? 'The queue is clear' : 'No reports match'}
            description={filter === 'pending' && !q ? 'New reports from the public app will show up here.' : 'Try another search or status.'}
          />
        )}
      </Paper>
      {list.length > PAGE && (
        <Box sx={{ mt: 2 }}>
          <Pagination page={page} onPageChange={setPage} total={list.length} pageSize={PAGE} noun="reports" />
        </Box>
      )}

      {open && <ReviewDialog key={open.id} report={open} go={go} onClose={onCloseItem} onDone={() => next(open.id)} />}
    </Page>
  );
}

function ReviewDialog({ report: r, go, onClose, onDone }: { report: Report; go: Go; onClose: () => void; onDone: () => void }) {
  const theme = useTheme();
  const phone = useMediaQuery(theme.breakpoints.down('sm'));
  const data = useAdmin();
  const staff = useStaff();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({ description: r.description, category: r.category, accountName: r.accountName ?? '', amount: r.amount ? String(r.amount) : '' });

  const u = data.users.find((x) => x.id === r.submittedBy);
  const past = data.reports.filter((x) => x.submittedBy === r.submittedBy && x.id !== r.id);
  const info = findPersonalInfo(r.description);
  const dupes = possibleDuplicates(r, data.reports);
  const key = normaliseAccount(r.accountNumber);
  const others = data.reports.filter((x) => x.id !== r.id && normaliseAccount(x.accountNumber) === key && x.status !== 'merged');
  const record = data.accounts[key];
  const dispute = data.disputes.find((d) => normaliseAccount(d.accountNumber) === key && (d.status === 'open' || d.status === 'investigating'));

  const save = () => {
    editReport(r.id, { description: draft.description.trim(), category: draft.category, accountName: draft.accountName.trim() || undefined, amount: Number(draft.amount.replace(/\D/g, '')) || undefined });
    setEditing(false);
  };

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="md" fullScreen={phone} aria-labelledby="review-title">
      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', px: 3, pt: 2.5, pb: 1.5 }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography id="review-title" variant="h3" component="h2" noWrap>
            {r.bank} {r.accountNumber}
          </Typography>
          <Typography variant="caption" sx={{ color: 'text.secondary' }}>
            Report {r.id} · sent {timeAgo(r.createdAt)}
            {r.reviewedBy && r.status !== 'pending' && ` · reviewed by ${r.reviewedBy}`}
          </Typography>
        </Box>
        <ReportStatusPill status={r.status} />
        <IconButton aria-label="Close" onClick={onClose} edge="end">
          <I.Close />
        </IconButton>
      </Stack>
      <Divider />

      <DialogContent sx={{ display: 'grid', gap: 2.5 }}>
        {info.length > 0 && (
          <Alert
            severity="error"
            action={
              <Button
                color="inherit"
                size="small"
                startIcon={<I.Eraser sx={{ fontSize: 16 }} />}
                onClick={() => editReport(r.id, { description: removePersonalInfo(r.description), category: r.category, accountName: r.accountName, amount: r.amount })}
              >
                Remove
              </Button>
            }
          >
            <strong>Personal information in the text.</strong> {info.map((i) => `${i.label}: ${i.match}`).join(' · ')}. Remove it before this goes public, unless it’s the scammer’s own contact detail.
          </Alert>
        )}
        {dupes.length > 0 && r.status === 'pending' && (
          <Alert severity="info" icon={<I.ContentCopy fontSize="inherit" />}>
            <strong>Looks like a duplicate</strong> of {dupes.length === 1 ? 'report' : 'reports'}{' '}
            {dupes.map((d, i) => (
              <span key={d.id}>
                {i > 0 && ', '}
                <Link component="button" variant="body2" onClick={() => go('queue', d.id)} sx={{ verticalAlign: 'baseline' }}>
                  {d.id}
                </Link>
              </span>
            ))}
            . Merging stops it counting twice.
            <Stack direction="row" spacing={1} sx={{ mt: 1, flexWrap: 'wrap' }}>
              {dupes.map((d) => (
                <Button
                  key={d.id}
                  size="small"
                  variant="outlined"
                  startIcon={<I.Merge sx={{ fontSize: 16 }} />}
                  onClick={() => {
                    mergeReport(r.id, d.id);
                    onDone();
                  }}
                >
                  Merge into {d.id}
                </Button>
              ))}
            </Stack>
          </Alert>
        )}
        {dispute && (
          <Alert severity="warning" action={<Button color="inherit" size="small" onClick={() => go('disputes', dispute.id)}>Open</Button>}>
            <strong>This account has an {dispute.status === 'open' ? 'open dispute' : 'investigation'}.</strong> {dispute.name} says it isn’t a scam.
          </Alert>
        )}
        {r.status === 'rejected' && r.rejectReason && <Alert severity="info">Rejected: {r.rejectReason}</Alert>}
        {r.status === 'merged' && <Alert severity="info">Merged into report {r.mergedInto}. It no longer counts or shows.</Alert>}

        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', sm: 'repeat(4, 1fr)' }, gap: 2 }}>
          <Field label="Bank">{r.bank}</Field>
          <Field label="Account number">{r.accountNumber}</Field>
          <Field label="Name given">{r.accountName ?? '—'}</Field>
          <Field label="Amount lost">{r.amount ? rand.format(r.amount) : '—'}</Field>
        </Box>

        <Box>
          <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
            <Typography variant="h4" component="h3">
              What happened
            </Typography>
            {!editing && (
              <Button size="small" startIcon={<I.EditOutlined sx={{ fontSize: 16 }} />} onClick={() => (setDraft({ description: r.description, category: r.category, accountName: r.accountName ?? '', amount: r.amount ? String(r.amount) : '' }), setEditing(true))}>
                Edit
              </Button>
            )}
          </Stack>
          {editing ? (
            <Stack spacing={2}>
              <TextField label="What happened" multiline minRows={4} value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} helperText="Fix spelling or remove personal details. Don’t change what the person said happened." />
              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '2fr 1fr 1fr' }, gap: 2 }}>
                <TextField select label="Scam type" value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })}>
                  {CATEGORIES.map((c) => (
                    <MenuItem key={c} value={c}>
                      {c}
                    </MenuItem>
                  ))}
                </TextField>
                <TextField label="Name given" value={draft.accountName} onChange={(e) => setDraft({ ...draft, accountName: e.target.value })} />
                <TextField label="Amount (R)" inputMode="numeric" value={draft.amount} onChange={(e) => setDraft({ ...draft, amount: e.target.value })} />
              </Box>
              <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
                <Button onClick={() => setEditing(false)}>Cancel</Button>
                <Button variant="contained" onClick={save} disabled={!draft.description.trim()}>
                  Save changes
                </Button>
              </Stack>
            </Stack>
          ) : (
            <Paper variant="outlined" sx={{ p: 2, bgcolor: 'background.default' }}>
              <Typography variant="caption" component="div" sx={{ color: 'text.secondary', mb: 0.5 }}>
                {r.category}
              </Typography>
              <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>
                {r.description}
              </Typography>
              {r.screenshots.length === 0 && (
                <Typography variant="caption" component="div" sx={{ color: 'text.secondary', mt: 1 }}>
                  No screenshots attached.
                </Typography>
              )}
            </Paper>
          )}
        </Box>

        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
          <Paper variant="outlined" sx={{ p: 2 }}>
            <Typography variant="h4" component="h3" sx={{ mb: 1.5 }}>
              Sent by
            </Typography>
            {u ? (
              <Stack spacing={1}>
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {u.name}
                  </Typography>
                  <TrustPill trust={u.trust} />
                </Stack>
                <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                  {u.email} · joined {timeAgo(u.joinedAt)}
                </Typography>
                <Typography variant="body2">
                  {past.length} other report{past.length === 1 ? '' : 's'}: {past.filter((x) => x.status === 'approved').length} approved, {past.filter((x) => x.status === 'rejected').length} rejected
                </Typography>
                {u.note && (
                  <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                    Note: {u.note}
                  </Typography>
                )}
                {staff?.role === 'admin' && (
                  <Link component="button" variant="body2" onClick={() => go('users', u.id)} sx={{ alignSelf: 'flex-start' }}>
                    Manage user
                  </Link>
                )}
              </Stack>
            ) : (
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                Unknown sender
              </Typography>
            )}
          </Paper>
          <Paper variant="outlined" sx={{ p: 2 }}>
            <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
              <Typography variant="h4" component="h3">
                This account
              </Typography>
              <AccountStatusPill status={record?.status ?? 'unverified'} />
            </Stack>
            <Typography variant="body2">
              {others.length ? `${others.length} other report${others.length === 1 ? '' : 's'}: ${others.filter((x) => x.status === 'approved').length} live, ${others.filter((x) => x.status === 'pending').length} waiting` : 'First report for this account.'}
            </Typography>
            <Link component="button" variant="body2" onClick={() => go('accounts', key)} sx={{ mt: 1 }}>
              Open account record
            </Link>
          </Paper>
        </Box>
      </DialogContent>

      <Divider />
      <DialogActions sx={{ px: 3, py: 1.5, gap: 1, flexWrap: 'wrap' }}>
        {r.status === 'pending' ? (
          <>
            <Typography variant="caption" sx={{ color: 'text.secondary', flex: 1, display: { xs: 'none', sm: 'block' } }}>
              After you decide, the next waiting report opens.
            </Typography>
            <RejectButton
              onReject={(reason) => {
                rejectReports([r.id], reason);
                onDone();
              }}
            />
            <Button
              variant="contained"
              color={info.length ? 'warning' : 'primary'}
              disabled={editing}
              onClick={() => {
                approveReports([r.id]);
                onDone();
              }}
            >
              {info.length ? 'Approve anyway' : 'Approve'}
            </Button>
          </>
        ) : (
          <>
            {r.status === 'approved' && (
              <Button startIcon={<I.VisibilityOffOutlined sx={{ fontSize: 18 }} />} onClick={() => hideReport(r.id)}>
                Hide from public
              </Button>
            )}
            <Button variant="outlined" startIcon={<I.Replay sx={{ fontSize: 18 }} />} onClick={() => reopenReport(r.id)}>
              Back to queue
            </Button>
          </>
        )}
      </DialogActions>
    </Dialog>
  );
}
