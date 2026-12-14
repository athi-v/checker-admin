import { useState, type ReactNode } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip, { type ChipProps } from '@mui/material/Chip';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import type { AccountStatus, DisputeStatus, ReportStatus, Trust } from '../lib/types';
import { ACCOUNT_STATUS_LABEL, TRUST_LABEL } from '../lib/store';

/** Page body: a heading row with optional actions, then the content. */
export function Page({ title, description, actions, children, maxWidth = 1200 }: { title?: ReactNode; description?: ReactNode; actions?: ReactNode; children: ReactNode; maxWidth?: number }) {
  return (
    <Box sx={{ px: { xs: 2, md: 4 }, py: { xs: 2, md: 3 }, maxWidth, mx: 'auto' }}>
      {(title || description || actions) && (
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ mb: 2.5, alignItems: { sm: 'flex-end' }, justifyContent: 'space-between' }}>
          <Box sx={{ minWidth: 0 }}>
            {title && (
              <Typography variant="h2" component="h2">
                {title}
              </Typography>
            )}
            {description && (
              <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5, maxWidth: 640 }}>
                {description}
              </Typography>
            )}
          </Box>
          {actions && <Stack direction="row" spacing={1} sx={{ flexShrink: 0, flexWrap: 'wrap' }}>{actions}</Stack>}
        </Stack>
      )}
      {children}
    </Box>
  );
}

type Tone = 'neutral' | 'good' | 'warn' | 'bad' | 'info';
const TONE: Record<Tone, ChipProps['sx']> = {
  neutral: { bgcolor: 'secondary.main', color: 'text.secondary' },
  info: { bgcolor: 'secondary.main', color: 'text.primary' },
  good: { bgcolor: (t) => (t.palette.mode === 'light' ? '#e6f4ea' : 'rgba(83,197,86,.15)'), color: 'success.main' },
  warn: { bgcolor: (t) => (t.palette.mode === 'light' ? '#fdf1e1' : 'rgba(245,180,84,.15)'), color: 'warning.main' },
  bad: { bgcolor: (t) => (t.palette.mode === 'light' ? '#fbe9e9' : 'rgba(225,122,122,.15)'), color: 'error.main' },
};

/** A small status pill. Colour backs up the text, never replaces it. */
export function Pill({ tone = 'neutral', label }: { tone?: Tone; label: string }) {
  return <Chip size="small" label={label} sx={{ ...(TONE[tone] as object), fontWeight: 600, border: 0 }} />;
}

const REPORT: Record<ReportStatus, [Tone, string]> = {
  pending: ['warn', 'Pending'],
  approved: ['good', 'Live'],
  rejected: ['neutral', 'Rejected'],
  hidden: ['info', 'Hidden'],
  merged: ['neutral', 'Merged'],
};
export const ReportStatusPill = ({ status }: { status: ReportStatus }) => <Pill tone={REPORT[status][0]} label={REPORT[status][1]} />;

const DISPUTE: Record<DisputeStatus, [Tone, string]> = {
  open: ['warn', 'Open'],
  investigating: ['info', 'Investigating'],
  upheld: ['good', 'Upheld'],
  rejected: ['neutral', 'Rejected'],
};
export const DisputeStatusPill = ({ status }: { status: DisputeStatus }) => <Pill tone={DISPUTE[status][0]} label={DISPUTE[status][1]} />;

const ACCOUNT: Record<AccountStatus, Tone> = { unverified: 'neutral', confirmed: 'bad', cleared: 'good' };
export const AccountStatusPill = ({ status }: { status: AccountStatus }) => <Pill tone={ACCOUNT[status]} label={ACCOUNT_STATUS_LABEL[status]} />;

const TRUST: Record<Trust, Tone> = { new: 'neutral', trusted: 'good', limited: 'warn', banned: 'bad' };
export const TrustPill = ({ trust }: { trust: Trust }) => <Pill tone={TRUST[trust]} label={TRUST_LABEL[trust]} />;

/** Label and value, stacked. */
export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Box sx={{ minWidth: 0 }}>
      <Typography variant="caption" component="div" sx={{ color: 'text.secondary' }}>
        {label}
      </Typography>
      <Typography variant="body2" component="div" sx={{ fontWeight: 500, overflowWrap: 'anywhere' }}>
        {children}
      </Typography>
    </Box>
  );
}

/**
 * Confirms a decision and asks for the reason, which goes in the audit log.
 * Decisions people may challenge later (disputes) require a note.
 */
export function NoteDialog({
  open,
  title,
  description,
  confirmLabel,
  danger,
  requireNote,
  noteLabel = 'Note for the audit log',
  onClose,
  onConfirm,
}: {
  open: boolean;
  title: string;
  description?: ReactNode;
  confirmLabel: string;
  danger?: boolean;
  requireNote?: boolean;
  noteLabel?: string;
  onClose: () => void;
  onConfirm: (note: string) => void;
}) {
  const [note, setNote] = useState('');
  const [tried, setTried] = useState(false);
  const missing = requireNote && !note.trim();
  const close = () => {
    setNote('');
    setTried(false);
    onClose();
  };
  return (
    <Dialog open={open} onClose={close} fullWidth maxWidth="xs">
      <DialogTitle sx={{ fontWeight: 600 }}>{title}</DialogTitle>
      <DialogContent>
        {description && (
          <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2 }}>
            {description}
          </Typography>
        )}
        <TextField
          autoFocus
          multiline
          minRows={3}
          label={requireNote ? noteLabel : `${noteLabel} (optional)`}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          error={tried && missing}
          helperText={tried && missing ? 'Say why, so the decision can be explained later.' : undefined}
        />
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={close}>Cancel</Button>
        <Button
          variant="contained"
          color={danger ? 'error' : 'primary'}
          onClick={() => {
            setTried(true);
            if (missing) return;
            onConfirm(note.trim());
            close();
          }}
        >
          {confirmLabel}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
