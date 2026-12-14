import type { ReactNode } from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';

export interface AuthLayoutProps {
  children: ReactNode;
  /** Logo or product name. Sits in the brand panel, and above the form on phones. */
  brand?: ReactNode;
  /** A short quote or line for the brand panel. */
  quote?: { text: string; author?: string };
  /** `split` shows a brand panel beside the form; `centered` is the form alone. */
  variant?: 'split' | 'centered';
  footer?: ReactNode;
}

/** Poly AuthLayout: brand panel + form, or a centered form. */
export function AuthLayout({ children, brand, quote, variant = 'split', footer }: AuthLayoutProps) {
  const split = variant === 'split';
  return (
    <Box sx={{ minHeight: '100%', display: 'grid', gridTemplateColumns: { xs: '1fr', md: split ? '1fr 1fr' : '1fr' }, bgcolor: 'background.default' }}>
      {split && (
        <Box
          sx={(t) => ({
            display: { xs: 'none', md: 'flex' },
            flexDirection: 'column',
            justifyContent: 'space-between',
            p: 5,
            color: 'common.white',
            background: `linear-gradient(160deg, ${t.palette.primary.main} 0%, ${alpha(t.palette.primary.dark, 0.95)} 100%)`,
            borderRight: 1,
            borderColor: 'divider',
          })}
        >
          <Box>{brand}</Box>
          {quote && (
            <Box component="figure" sx={{ m: 0, maxWidth: 460 }}>
              <Typography component="blockquote" sx={{ m: 0, fontSize: '1.25rem', lineHeight: 1.5, fontWeight: 500 }}>
                “{quote.text}”
              </Typography>
              {quote.author && (
                <Typography component="figcaption" variant="body2" sx={{ mt: 1.5, opacity: 0.8 }}>
                  {quote.author}
                </Typography>
              )}
            </Box>
          )}
        </Box>
      )}
      <Box sx={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', px: 2, py: 5 }}>
          <Box sx={{ width: '100%', maxWidth: 380 }}>
            {brand && <Box sx={{ display: split ? { md: 'none' } : 'block', mb: 4 }}>{brand}</Box>}
            {children}
          </Box>
        </Box>
        {footer && (
          <Box sx={{ px: 2, pb: 3, textAlign: 'center' }}>
            <Typography variant="caption" sx={{ color: 'text.secondary' }}>
              {footer}
            </Typography>
          </Box>
        )}
      </Box>
    </Box>
  );
}
