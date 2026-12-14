import { useEffect, useState, type ReactNode } from 'react';
import Box from '@mui/material/Box';
import Drawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';
import { PanelLeft as MenuIcon } from '../icons';
import { Sidebar, type SidebarProps } from './sidebar';

export interface AppShellProps {
  sidebar: Omit<SidebarProps, 'collapsed' | 'onCollapsedChange'>;
  appBar?: { title?: ReactNode; actions?: ReactNode };
  children: ReactNode;
}

/**
 * The height left above the on-screen keyboard. `100dvh` ignores the keyboard on iOS (and on
 * Android without interactive-widget), which hides a bottom input behind it.
 */
function useVisibleHeight() {
  const [h, setH] = useState<number | null>(null);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const update = () => {
      // Only shrink for the keyboard; pinch-zoom also changes the visual viewport.
      setH(vv.scale > 1.01 ? null : Math.round(vv.height));
      // iOS scrolls the whole page up to show the field; put it back, the shell already fits.
      if (window.scrollY) window.scrollTo(0, 0);
    };
    update();
    vv.addEventListener('resize', update);
    return () => vv.removeEventListener('resize', update);
  }, []);
  return h;
}

/** Poly App Shell: a top bar, a sidebar that turns into a drawer on phones, and the page. */
export function AppShell({ sidebar, appBar, children }: AppShellProps) {
  const theme = useTheme();
  const desktop = useMediaQuery(theme.breakpoints.up('md'));
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const viewHeight = useVisibleHeight();

  const select = (id: string) => {
    sidebar.onChange(id);
    setOpen(false);
  };

  return (
    <Box sx={{ display: 'flex', height: viewHeight ? `${viewHeight}px` : '100dvh', bgcolor: 'background.default' }}>
      {desktop ? (
        <Sidebar {...sidebar} onChange={select} collapsed={collapsed} onCollapsedChange={setCollapsed} />
      ) : (
        // Full screen on phones and small tablets.
        <Drawer open={open} onClose={() => setOpen(false)} slotProps={{ paper: { sx: { width: '100%', height: viewHeight ? `${viewHeight}px` : '100dvh', borderRight: 0 } } }}>
          <Sidebar {...sidebar} onChange={select} width="100%" onClose={() => setOpen(false)} />
        </Drawer>
      )}

      <Box sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        <Stack
          component="header"
          direction="row"
         
          spacing={1.5} sx={{ alignItems: 'center',
            height: 64,
            px: { xs: 2, md: 4 },
            borderBottom: 1,
            borderColor: 'divider',
            flexShrink: 0,
            position: 'sticky',
            top: 0,
            bgcolor: 'background.default',
            zIndex: 2,
          }}
        >
          {!desktop && (
            <IconButton edge="start" aria-label="Open menu" onClick={() => setOpen(true)}>
              <MenuIcon />
            </IconButton>
          )}
          <Typography variant="h4" component="h1" noWrap sx={{ flex: 1 }}>
            {appBar?.title}
          </Typography>
          {appBar?.actions}
        </Stack>
        <Box component="main" sx={{ flex: 1, overflowY: 'auto' }}>
          {children}
        </Box>
      </Box>
    </Box>
  );
}
