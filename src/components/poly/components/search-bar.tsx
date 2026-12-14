import { useEffect, useRef, useState } from 'react';
import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';
import IconButton from '@mui/material/IconButton';
import InputBase from '@mui/material/InputBase';
import { Search as SearchIcon } from '../icons';
import { Close as CloseIcon } from '../icons';

export interface SearchBarProps {
  value?: string;
  onChange?: (value: string) => void;
  /** Runs once typing stops for `debounce` ms. */
  onSearch?: (value: string) => void;
  /** Runs on Enter. */
  onSubmit?: (value: string) => void;
  placeholder?: string;
  debounce?: number;
  /** A key that focuses the field from anywhere on the page, e.g. "/". */
  shortcut?: string;
  loading?: boolean;
  pill?: boolean;
}

/** Poly Search Bar: a search field with a clear button, a focus shortcut and debounced searching. */
export function SearchBar({ value, onChange, onSearch, onSubmit, placeholder = 'Search', debounce = 250, shortcut, loading, pill }: SearchBarProps) {
  const [inner, setInner] = useState(value ?? '');
  const text = value ?? inner;
  const input = useRef<HTMLInputElement>(null);
  const first = useRef(true);

  const set = (v: string) => {
    if (value === undefined) setInner(v);
    onChange?.(v);
  };

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (!onSearch) return;
    const t = setTimeout(() => onSearch(text), debounce);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);

  useEffect(() => {
    if (!shortcut) return;
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (e.key !== shortcut || e.ctrlKey || e.metaKey || e.altKey) return;
      if (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName)) return;
      e.preventDefault();
      input.current?.focus();
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [shortcut]);

  return (
    <Box
      role="search"
      component="form"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit?.(text);
      }}
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1,
        height: 40,
        pl: 1.5,
        pr: 0.5,
        border: 1,
        borderColor: 'divider',
        borderRadius: pill ? 999 : 2,
        bgcolor: 'background.paper',
        transition: 'border-color .15s',
        '&:focus-within': { borderColor: 'text.primary' },
      }}
    >
      <SearchIcon sx={{ fontSize: 20, color: 'text.secondary' }} />
      <InputBase
        inputRef={input}
        type="search"
        value={text}
        placeholder={placeholder}
        onChange={(e) => set(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Escape' && text) {
            e.preventDefault();
            set('');
          }
        }}
        inputProps={{ 'aria-label': placeholder }}
        sx={{ flex: 1, fontSize: '0.875rem', '& input::-webkit-search-cancel-button': { display: 'none' } }}
      />
      {loading && <CircularProgress size={16} aria-label="Searching" sx={{ color: 'text.secondary' }} />}
      {text && !loading && (
        <IconButton size="small" aria-label="Clear search" onClick={() => (set(''), input.current?.focus())}>
          <CloseIcon sx={{ fontSize: 16 }} />
        </IconButton>
      )}
      {shortcut && !text && (
        <Box
          component="kbd"
          aria-hidden
          sx={{ mr: 0.75, px: 0.75, fontSize: 11, fontFamily: 'inherit', color: 'text.secondary', border: 1, borderColor: 'divider', borderRadius: 1, lineHeight: '18px' }}
        >
          {shortcut}
        </Box>
      )}
    </Box>
  );
}
