import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { ChevronLeft as ChevronLeftIcon } from '../icons';
import { ChevronRight as ChevronRightIcon } from '../icons';

export interface PaginationProps {
  /** 1-based. */
  page: number;
  onPageChange: (page: number) => void;
  total: number;
  pageSize: number;
  pageSizeOptions?: number[];
  onPageSizeChange?: (size: number) => void;
  showRange?: boolean;
  /** What's being counted, e.g. "reports". */
  noun?: string;
}

/** Page numbers with ellipses: 1 … 4 5 6 … 12 */
function pageList(page: number, count: number): (number | 'gap')[] {
  if (count <= 7) return Array.from({ length: count }, (_, i) => i + 1);
  const set = new Set([1, count, page - 1, page, page + 1]);
  if (page <= 3) [2, 3, 4].forEach((p) => set.add(p));
  if (page >= count - 2) [count - 3, count - 2, count - 1].forEach((p) => set.add(p));
  const pages = [...set].filter((p) => p >= 1 && p <= count).sort((a, b) => a - b);
  const out: (number | 'gap')[] = [];
  pages.forEach((p, i) => {
    if (i && p - pages[i - 1] > 1) out.push('gap');
    out.push(p);
  });
  return out;
}

/** Poly Pagination: moves between pages of a long list, with the range shown and a page-size picker. */
export function Pagination({ page, onPageChange, total, pageSize, pageSizeOptions, onPageSizeChange, showRange = true, noun = 'results' }: PaginationProps) {
  const count = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  const btn = { minWidth: 36, height: 36, px: 0, fontVariantNumeric: 'tabular-nums' } as const;

  return (
    <Stack
      component="nav"
      aria-label="Pagination"
      direction={{ xs: 'column', sm: 'row' }}
      spacing={1.5}
      sx={{ alignItems: { xs: 'stretch', sm: 'center' }, justifyContent: 'space-between' }}
    >
      <Stack direction="row" spacing={2} sx={{ alignItems: 'center', justifyContent: { xs: 'space-between', sm: 'flex-start' } }}>
        {showRange && (
          <Typography variant="body2" sx={{ color: 'text.secondary', fontVariantNumeric: 'tabular-nums' }}>
            {total ? `${from}–${to} of ${total} ${noun}` : `No ${noun}`}
          </Typography>
        )}
        {pageSizeOptions && onPageSizeChange && (
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <Typography variant="body2" component="label" htmlFor="poly-page-size" sx={{ color: 'text.secondary' }}>
              Per page
            </Typography>
            <Select
              size="small"
              value={pageSize}
              inputProps={{ id: 'poly-page-size' }}
              onChange={(e) => {
                onPageSizeChange(Number(e.target.value));
                onPageChange(1);
              }}
              sx={{ height: 32, fontSize: '0.875rem', '& .MuiSelect-select': { py: 0.5 } }}
            >
              {pageSizeOptions.map((n) => (
                <MenuItem key={n} value={n}>
                  {n}
                </MenuItem>
              ))}
            </Select>
          </Stack>
        )}
      </Stack>

      <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', justifyContent: { xs: 'center', sm: 'flex-end' } }}>
        <IconButton aria-label="Previous page" disabled={page <= 1} onClick={() => onPageChange(page - 1)} sx={{ width: 36, height: 36 }}>
          <ChevronLeftIcon fontSize="small" />
        </IconButton>
        {/* Numbers on wider screens, "Page x of y" on phones */}
        <Box sx={{ display: { xs: 'none', sm: 'flex' }, gap: 0.5 }}>
          {pageList(page, count).map((p, i) =>
            p === 'gap' ? (
              <Box key={`g${i}`} aria-hidden sx={{ ...btn, display: 'grid', placeItems: 'center', color: 'text.secondary' }}>
                …
              </Box>
            ) : (
              <Button
                key={p}
                variant={p === page ? 'outlined' : 'text'}
                aria-current={p === page ? 'page' : undefined}
                aria-label={`Page ${p}`}
                onClick={() => onPageChange(p)}
                sx={{ ...btn, color: p === page ? 'text.primary' : 'text.secondary', fontWeight: p === page ? 600 : 500 }}
              >
                {p}
              </Button>
            ),
          )}
        </Box>
        <Typography variant="body2" sx={{ display: { xs: 'block', sm: 'none' }, px: 1.5, fontVariantNumeric: 'tabular-nums' }}>
          Page {page} of {count}
        </Typography>
        <IconButton aria-label="Next page" disabled={page >= count} onClick={() => onPageChange(page + 1)} sx={{ width: 36, height: 36 }}>
          <ChevronRightIcon fontSize="small" />
        </IconButton>
      </Stack>
    </Stack>
  );
}
