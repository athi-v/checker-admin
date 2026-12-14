import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { ShieldOutlined } from './poly/icons';

export function Logo() {
  return (
    <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center', minWidth: 0 }}>
      <Box sx={{ width: 30, height: 30, borderRadius: 2, bgcolor: 'primary.main', color: 'primary.contrastText', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
        <ShieldOutlined sx={{ fontSize: 18 }} />
      </Box>
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="body1" noWrap sx={{ fontWeight: 700, lineHeight: 1.2, fontSize: '0.9375rem' }}>
          Checker Admin
        </Typography>
        <Typography variant="caption" noWrap component="div" sx={{ color: 'text.secondary' }}>
          Check Before You Pay · staff only
        </Typography>
      </Box>
    </Stack>
  );
}
