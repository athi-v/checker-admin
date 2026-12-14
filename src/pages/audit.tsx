import { useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import MenuItem from '@mui/material/MenuItem';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import * as I from '../components/poly/icons';
import { SearchBar } from '../components/poly/components/search-bar';
import { Pagination } from '../components/poly/components/pagination';
import { EmptyState } from '../components/poly/components/empty-state';
import { Page, Pill } from '../components/ui';
import { useAdmin } from '../lib/store';
import type { AuditEntry } from '../lib/types';

const PAGE = 25;
const when = (t: number) => new Date(t).toLocaleString('en-ZA', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

function downloadCsv(rows: AuditEntry[]) {
  const cell = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const csv = [['When', 'Who', 'Action', 'Target', 'Detail'], ...rows.map((e) => [new Date(e.at).toISOString(), e.actor, e.action, e.target, e.detail ?? ''])].map((r) => r.map(cell).join(',')).join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  a.download = `audit-log-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}

/** Every staff decision, newest first. Entries can't be edited or deleted. */
export function AuditPage() {
  const data = useAdmin();
  const [query, setQuery] = useState('');
  const [actor, setActor] = useState('all');
  const [page, setPage] = useState(1);
  const actors = [...new Set(data.audit.map((e) => e.actor))].sort();
  const q = query.trim().toLowerCase();
  const list = data.audit.filter((e) => (actor === 'all' || e.actor === actor) && (!q || [e.action, e.target, e.detail].some((v) => v?.toLowerCase().includes(q))));
  const shown = list.slice((page - 1) * PAGE, page * PAGE);

  return (
    <Page
      title="Audit log"
      description="Every decision staff made, and who made it. Use it to answer complaints and to check how new moderators are doing. Entries can’t be changed."
      actions={
        <Button variant="outlined" startIcon={<I.ArrowDownward />} onClick={() => downloadCsv(list)} disabled={!list.length}>
          Export CSV
        </Button>
      }
    >
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ mb: 2 }}>
        <Box sx={{ flex: 1 }}>
          <SearchBar placeholder="Search action, report, account or note" value={query} onChange={(v) => (setQuery(v), setPage(1))} />
        </Box>
        <TextField select label="Who" value={actor} onChange={(e) => (setActor(e.target.value), setPage(1))} sx={{ width: { sm: 200 } }}>
          <MenuItem value="all">Everyone</MenuItem>
          {actors.map((a) => (
            <MenuItem key={a} value={a}>
              {a}
            </MenuItem>
          ))}
        </TextField>
      </Stack>

      <Paper variant="outlined" sx={{ overflow: 'hidden' }}>
        {shown.length ? (
          <Box sx={{ overflowX: 'auto' }}>
            <Table size="small" sx={{ '& td, & th': { py: 1.25, verticalAlign: 'top' } }}>
              <TableHead>
                <TableRow>
                  <TableCell sx={{ whiteSpace: 'nowrap' }}>When</TableCell>
                  <TableCell>Who</TableCell>
                  <TableCell>What</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {shown.map((e) => (
                  <TableRow key={e.id}>
                    <TableCell sx={{ whiteSpace: 'nowrap', color: 'text.secondary', fontVariantNumeric: 'tabular-nums' }}>{when(e.at)}</TableCell>
                    <TableCell>
                      <Pill tone={e.actor === 'System' ? 'neutral' : 'info'} label={e.actor} />
                    </TableCell>
                    <TableCell sx={{ minWidth: 260 }}>
                      <Typography variant="body2">
                        <strong>{e.action}</strong> · {e.target}
                      </Typography>
                      {e.detail && (
                        <Typography variant="caption" component="div" sx={{ color: 'text.secondary' }}>
                          {e.detail}
                        </Typography>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Box>
        ) : (
          <EmptyState icon={<I.ScrollText />} title="Nothing found" description="Try another search or person." />
        )}
      </Paper>
      {list.length > PAGE && (
        <Box sx={{ mt: 2 }}>
          <Pagination page={page} onPageChange={setPage} total={list.length} pageSize={PAGE} noun="entries" />
        </Box>
      )}
    </Page>
  );
}
