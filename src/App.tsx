import { useEffect, useMemo, useState, type ReactNode } from 'react';
import Box from '@mui/material/Box';
import CssBaseline from '@mui/material/CssBaseline';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { ThemeProvider } from '@mui/material/styles';
import * as I from './components/poly/icons';
import { createPolyTheme } from './components/poly/theme';
import { AppShell } from './components/poly/navigation/app-shell';
import type { SidebarSection } from './components/poly/navigation/sidebar';
import { ErrorBoundary } from './components/error-boundary';
import { Logo } from './components/logo';
import { ACCESS, signOut, useStaff } from './lib/auth';
import { resetDemoData, useAdmin } from './lib/store';
import { SignInPage } from './pages/sign-in';
import { DashboardPage } from './pages/dashboard';
import { QueuePage } from './pages/queue';
import { DisputesPage } from './pages/disputes';
import { AccountsPage } from './pages/accounts';
import { UsersPage } from './pages/users';
import { AuditPage } from './pages/audit';

/** Opens a page, optionally with one item (a report, dispute, account or user) opened on it. */
export type Go = (page: string, id?: string) => void;

const titles: Record<string, string> = {
  dashboard: 'Dashboard',
  queue: 'Report queue',
  disputes: 'Disputes',
  accounts: 'Accounts',
  users: 'Users',
  audit: 'Audit log',
};
const HOME = 'dashboard';

// Routes are plain paths: /queue, /queue/r3, /accounts/0001234567.
const fromPath = () => {
  const [page, id] = location.pathname.replace(/^\/+/, '').split('/');
  return { page: page in titles ? page : HOME, id: page in titles && id ? decodeURIComponent(id) : undefined };
};

export default function App() {
  const systemDark = useMediaQuery('(prefers-color-scheme: dark)');
  const [mode, setMode] = useState<'light' | 'dark' | null>(() => (localStorage.getItem('admin-theme') as 'light' | 'dark' | null) ?? null);
  const dark = mode ? mode === 'dark' : systemDark;
  const theme = useMemo(() => createPolyTheme({ mode: dark ? 'dark' : 'light' }), [dark]);

  const staff = useStaff();
  const data = useAdmin();
  const [route, setRoute] = useState(fromPath);

  // Pages this role can't open fall back to the dashboard.
  const allowed = staff ? ACCESS[staff.role] : [];
  const page = allowed.includes(route.page) ? route.page : HOME;
  const id = page === route.page ? route.id : undefined;

  useEffect(() => {
    const onPop = () => setRoute(fromPath());
    addEventListener('popstate', onPop);
    return () => removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    document.title = staff ? `${titles[page]} · Checker Admin` : 'Sign in · Checker Admin';
    const want = staff ? `/${page}${id ? `/${encodeURIComponent(id)}` : ''}` : '/sign-in';
    if (location.pathname !== want) history.replaceState(null, '', want);
  }, [page, id, staff]);

  const go: Go = (p, itemId) => {
    setRoute({ page: p, id: itemId });
    history.pushState(null, '', `/${p}${itemId ? `/${encodeURIComponent(itemId)}` : ''}`);
  };
  /** Closing an item drops its id from the address without adding a history step. */
  const closeItem = () => {
    setRoute({ page, id: undefined });
    history.replaceState(null, '', `/${page}`);
  };

  const toggleTheme = () => {
    const next = dark ? 'light' : 'dark';
    setMode(next);
    localStorage.setItem('admin-theme', next);
  };

  if (!staff) {
    return (
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <SignInPage />
      </ThemeProvider>
    );
  }

  const pending = data.reports.filter((r) => r.status === 'pending').length;
  const openDisputes = data.disputes.filter((d) => d.status === 'open' || d.status === 'investigating').length;

  const sections: SidebarSection[] = [
    { items: [{ id: 'dashboard', label: 'Dashboard', icon: <I.SpaceDashboardOutlined /> }] },
    {
      title: 'Moderation',
      items: [
        { id: 'queue', label: 'Report queue', icon: <I.Inbox />, badge: pending || undefined },
        { id: 'disputes', label: 'Disputes', icon: <I.Scale />, badge: openDisputes || undefined },
        { id: 'accounts', label: 'Accounts', icon: <I.AccountBalanceOutlined /> },
      ],
    },
    {
      title: 'Admin',
      items: [
        { id: 'users', label: 'Users', icon: <I.GroupsOutlined /> },
        { id: 'audit', label: 'Audit log', icon: <I.ScrollText /> },
      ],
    },
  ]
    .map((s) => ({ ...s, items: s.items.filter((i) => allowed.includes(i.id)) }))
    .filter((s) => s.items.length);

  const pages: Record<string, ReactNode> = {
    dashboard: <DashboardPage go={go} />,
    queue: <QueuePage go={go} openId={id} onCloseItem={closeItem} />,
    disputes: <DisputesPage go={go} openId={id} onCloseItem={closeItem} />,
    accounts: <AccountsPage go={go} openId={id} onCloseItem={closeItem} />,
    users: <UsersPage go={go} openId={id} onCloseItem={closeItem} />,
    audit: <AuditPage />,
  };

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AppShell
        sidebar={{
          sections,
          value: page,
          onChange: (p) => go(p),
          header: <Logo />,
          user: { name: staff.name, email: `${staff.email} · ${staff.role === 'admin' ? 'Admin' : 'Moderator'}` },
          userMenu: [
            {
              label: 'Reset demo data',
              icon: <I.RestartAlt />,
              onClick: () => {
                if (confirm('Put the demo reports, disputes and users back as they started? Your changes here will be lost.')) resetDemoData();
              },
            },
            { label: 'Sign out', icon: <I.LogoutOutlined />, onClick: signOut },
          ],
          footer: (
            <Box sx={{ p: 1.5, borderRadius: 2, bgcolor: 'secondary.main' }}>
              <Typography variant="caption" component="div" sx={{ fontWeight: 600 }}>
                Demo data
              </Typography>
              <Typography variant="caption" component="div" sx={{ color: 'text.secondary', mt: 0.25 }}>
                Saved in this browser only, not shared with the public app yet.
              </Typography>
            </Box>
          ),
        }}
        appBar={{
          title: titles[page],
          actions: (
            <Tooltip title={dark ? 'Light mode' : 'Dark mode'}>
              <IconButton aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'} onClick={toggleTheme}>
                {dark ? <I.LightModeOutlined fontSize="small" /> : <I.DarkModeOutlined fontSize="small" />}
              </IconButton>
            </Tooltip>
          ),
        }}
      >
        <ErrorBoundary key={page} onHome={() => go(HOME)}>
          {pages[page]}
        </ErrorBoundary>
      </AppShell>
    </ThemeProvider>
  );
}
