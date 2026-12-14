import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import { AuthLayout } from '../components/poly/auth/auth-layout';
import { AuthForm } from '../components/poly/auth/auth-form';
import { Logo } from '../components/logo';
import { DEMO_STAFF, signIn } from '../lib/auth';

/** Staff sign-in. There's no sign-up: staff accounts are created by an admin. */
export function SignInPage() {
  return (
    <AuthLayout variant="centered" brand={<Logo />} footer="Staff only. Every action you take here is recorded in the audit log.">
      <AuthForm mode="signIn" title="Staff sign in" description="Moderate reports, handle disputes and manage users." onSubmit={({ email, password }) => signIn(email, password)} />
      {/* A note, not an alert: screen readers shouldn't announce it on load. */}
      <Alert severity="info" role="note" sx={{ mt: 3 }}>
        <strong>Demo accounts</strong>
        {DEMO_STAFF.map((s) => (
          <Box key={s.email} sx={{ mt: 0.5, fontVariantNumeric: 'tabular-nums' }}>
            {s.role === 'admin' ? 'Admin' : 'Moderator'}: {s.email} / {s.password}
          </Box>
        ))}
      </Alert>
    </AuthLayout>
  );
}
