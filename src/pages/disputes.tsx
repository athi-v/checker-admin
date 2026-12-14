import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import ButtonBase from '@mui/material/ButtonBase';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import Link from '@mui/material/Link';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';
import * as I from '../components/poly/icons';
import { SegmentedControl } from '../components/poly/components/segmented-control';
import { EmptyState } from '../components/poly/components/empty-state';
import { AccountStatusPill, DisputeStatusPill, Field, NoteDialog, Page, ReportStatusPill } from '../components/ui';
import { normaliseAccount, rejectDispute, startInvestigation, upholdDispute, useAdmin } from '../lib/store';
import { rand, timeAgo } from '../lib/format';
import type { Dispute } from '../lib/types';
import type { Go } from '../App';

type Filter = 'active' | 'resolved' | 'all';
const active = (d: Dispute) => d.status === 'open' || d.status === 'investigating';

export function DisputesPage({ go, openId, onCloseItem }: { go: Go; openId?: string; onCloseItem: () => void }) {
  const data = useAdmin();
  const [filter, setFilter] = useState<Filter>('active');
  const list = data.disputes
    .filter((d) => filter === 'all' || (filter === 'active') === active(d))
    .sort((a, b) => Number(active(b)) - Number(active(a)) || b.createdAt - a.createdAt);
  const open = openId ? data.disputes.find((d) => d.id === openId) : undefined;
  const count = (f: Filter) => data.disputes.filter((d) => f === 'all' || (f === 'active') === active(d)).length;

  return (
    <Page title="Disputes" description="People who say a reported account is theirs and they aren’t a scammer. Answer quickly: a wrong report can hurt an innocent person.">
      <Box sx={{ mb: 2 }}>
        <SegmentedControl<Filter>
          ariaLabel="Show disputes"
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'active', label: `Needs a decision ${count('active')}` },
            { value: 'resolved', label: `Resolved ${count('resolved')}` },
            { value: 'all', label: `All ${count('all')}` },
          ]}
        />
      </Box>

      {list.length ? (
        <Stack spacing={1.5}>
          {list.map((d) => {
            const n = data.reports.filter((r) => normaliseAccount(r.accountNumber) === normaliseAccount(d.accountNumber) && r.status !== 'merged' && r.status !== 'rejected').length;
            return (
              <Paper key={d.id} variant="outlined" sx={{ overflow: 'hidden' }}>
                <ButtonBase onClick={() => go('disputes', d.id)} sx={{ display: 'flex', width: '100%', textAlign: 'left', p: 2, gap: 2, alignItems: 'flex-start', '&:hover': { bgcolor: 'action.hover' } }}>
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 0.5 }}>
                      <Typography variant="body1" sx={{ fontWeight: 600 }}>
                        {d.bank} {d.accountNumber}
                      </Typography>
                      <DisputeStatusPill status={d.status} />
                    </Stack>
                    <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
                      {d.name} · {timeAgo(d.createdAt)} · {n} report{n === 1 ? '' : 's'} on this account
                    </Typography>
                    <Typography variant="body2" sx={{ mt: 1, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                      {d.reason}
                    </Typography>
                  </Box>
                  <I.ChevronRight fontSize="small" sx={{ color: 'text.secondary', mt: 0.5 }} />
                </ButtonBase>
              </Paper>
            );
          })}
        </Stack>
      ) : (
        <Paper variant="outlined">
          <EmptyState icon={<I.Scale />} title={filter === 'active' ? 'No disputes waiting' : 'No disputes'} description="When someone disputes a report on the public app, it shows up here." />
        </Paper>
      )}

      {open && <DisputeDialog key={open.id} dispute={open} go={go} onClose={onCloseItem} />}
    </Page>
  );
}

function DisputeDialog({ dispute: d, go, onClose }: { dispute: Dispute; go: Go; onClose: () => void }) {
  const theme = useTheme();
  const phone = useMediaQuery(theme.breakpoints.down('sm'));
  const data = useAdmin();
  const [confirm, setConfirm] = useState<'uphold' | 'reject' | null>(null);
  const key = normaliseAccount(d.accountNumber);
  const reports = data.reports.filter((r) => normaliseAccount(r.accountNumber) === key && r.status !== 'merged').sort((a, b) => b.createdAt - a.createdAt);
  const record = data.accounts[key];
  const hidden = reports.filter((r) => r.hiddenFor === d.id).length;
  const live = reports.filter((r) => r.status === 'approved').length;

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="md" fullScreen={phone} aria-labelledby="dispute-title">
      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', px: 3, pt: 2.5, pb: 1.5 }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography id="dispute-title" variant="h3" component="h2" noWrap>
            Dispute: {d.bank} {d.accountNumber}
          </Typography>
          <Typography variant="caption" sx={{ color: 'text.secondary' }}>
            {d.id} · sent {timeAgo(d.createdAt)}
          </Typography>
        </Box>
        <DisputeStatusPill status={d.status} />
        <IconButton aria-label="Close" onClick={onClose} edge="end">
          <I.Close />
        </IconButton>
      </Stack>
      <Divider />

      <DialogContent sx={{ display: 'grid', gap: 2.5 }}>
        {d.status === 'open' && live > 0 && (
          <Alert severity="warning">
            {live} report{live === 1 ? ' is' : 's are'} still public. If this could be identity theft or a mistake, hide {live === 1 ? 'it' : 'them'} while you check.
          </Alert>
        )}
        {d.status === 'investigating' && (
          <Alert severity="info">
            {hidden} report{hidden === 1 ? ' is' : 's are'} hidden while you check. Ask for proof, such as a SAPS case number or a letter from the bank, then decide.
          </Alert>
        )}
        {(d.status === 'upheld' || d.status === 'rejected') && (
          <Alert severity={d.status === 'upheld' ? 'success' : 'info'}>
            <strong>{d.status === 'upheld' ? 'Upheld' : 'Rejected'}</strong> by {d.resolvedBy} {d.resolvedAt && timeAgo(d.resolvedAt)}. {d.resolution}
          </Alert>
        )}

        <Paper variant="outlined" sx={{ p: 2 }}>
          <Typography variant="h4" component="h3" sx={{ mb: 1.5 }}>
            Their claim
          </Typography>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' }, gap: 2, mb: 2 }}>
            <Field label="Name">{d.name}</Field>
            <Field label="Email">
              <Link href={`mailto:${d.email}?subject=${encodeURIComponent(`Your dispute about ${d.bank} account ${maskTail(d.accountNumber)}`)}`}>{d.email}</Link>
            </Field>
            <Field label="Phone">{d.phone ?? '—'}</Field>
          </Box>
          <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>
            {d.reason}
          </Typography>
        </Paper>

        <Box>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
            <Typography variant="h4" component="h3">
              Reports on this account
            </Typography>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              <AccountStatusPill status={record?.status ?? 'unverified'} />
              <Button size="small" onClick={() => go('accounts', key)}>
                Account record
              </Button>
            </Stack>
          </Stack>
          {reports.length ? (
            <Stack spacing={1}>
              {reports.map((r) => (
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
                    {r.id} · {timeAgo(r.createdAt)} · name given: {r.accountName ?? '—'}
                  </Typography>
                </ButtonBase>
              ))}
            </Stack>
          ) : (
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              No reports for this account.
            </Typography>
          )}
        </Box>
      </DialogContent>

      {(d.status === 'open' || d.status === 'investigating') && (
        <>
          <Divider />
          <DialogActions sx={{ px: 3, py: 1.5, gap: 1, flexWrap: 'wrap' }}>
            {d.status === 'open' && (
              <Button startIcon={<I.VisibilityOffOutlined sx={{ fontSize: 18 }} />} onClick={() => startInvestigation(d.id)} sx={{ mr: 'auto' }}>
                Hide reports and investigate
              </Button>
            )}
            <Button variant="outlined" onClick={() => setConfirm('reject')}>
              Reject dispute
            </Button>
            <Button variant="contained" onClick={() => setConfirm('uphold')}>
              Uphold
            </Button>
          </DialogActions>
        </>
      )}

      <NoteDialog
        open={confirm === 'uphold'}
        title="Uphold this dispute?"
        description={`The account is marked Cleared and its ${reports.filter((r) => r.status !== 'rejected').length} report(s) are taken down for good. The Account check will stop warning about it.`}
        confirmLabel="Uphold and clear account"
        requireNote
        noteLabel="What proof did you see?"
        onClose={() => setConfirm(null)}
        onConfirm={(note) => upholdDispute(d.id, note)}
      />
      <NoteDialog
        open={confirm === 'reject'}
        title="Reject this dispute?"
        description={hidden ? `The ${hidden} hidden report(s) go back on the public app.` : 'The reports stay on the public app.'}
        confirmLabel="Reject dispute"
        requireNote
        noteLabel="Why do the reports stand?"
        onClose={() => setConfirm(null)}
        onConfirm={(note) => rejectDispute(d.id, note)}
      />
    </Dialog>
  );
}

const maskTail = (n: string) => `ending ${normaliseAccount(n).slice(-4)}`;
