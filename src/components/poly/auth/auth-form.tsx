import { useState, type FormEvent, type ReactNode } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { VisibilityOutlined as VisibilityOutlinedIcon } from '../icons';
import { VisibilityOffOutlined as VisibilityOffOutlinedIcon } from '../icons';
import { AuthError } from '../../../lib/auth';

export interface AuthValues {
  name: string;
  email: string;
  password: string;
}

export interface AuthFormProps {
  mode: 'signIn' | 'signUp';
  /** Throw an AuthError to show its message; any other error shows a generic one. */
  onSubmit: (values: AuthValues) => Promise<void>;
  onSwitchMode?: () => void;
  onForgotPassword?: () => void;
  providers?: { id: string; label: string; icon?: ReactNode; onClick: () => void }[];
  terms?: ReactNode;
  title?: string;
  description?: ReactNode;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validate(v: AuthValues, signUp: boolean) {
  const e: Partial<Record<keyof AuthValues, string>> = {};
  if (signUp && !v.name.trim()) e.name = 'Enter your name.';
  if (!v.email.trim()) e.email = 'Enter your email.';
  else if (!EMAIL.test(v.email.trim())) e.email = 'Enter a valid email, like you@example.com.';
  if (!v.password) e.password = 'Enter your password.';
  else if (signUp && v.password.length < 8) e.password = 'Use at least 8 characters.';
  return e;
}

/** Poly AuthForm: sign in and sign up, checked after the first submit. */
export function AuthForm({ mode, onSubmit, onSwitchMode, onForgotPassword, providers, terms, title, description }: AuthFormProps) {
  const signUp = mode === 'signUp';
  const [values, setValues] = useState<AuthValues>({ name: '', email: '', password: '' });
  const [submitted, setSubmitted] = useState(false);
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const errors = submitted ? validate(values, signUp) : {};
  const set = (k: keyof AuthValues) => (e: React.ChangeEvent<HTMLInputElement>) => setValues((v) => ({ ...v, [k]: e.target.value }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    setError('');
    const found = validate(values, signUp);
    if (Object.keys(found).length) {
      document.getElementById(`auth-${Object.keys(found)[0]}`)?.focus();
      return;
    }
    setBusy(true);
    try {
      await onSubmit(values);
    } catch (err) {
      setError(err instanceof AuthError ? err.message : 'Something went wrong. Try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Box component="form" noValidate onSubmit={submit}>
      <Typography component="h1" variant="h5" sx={{ fontWeight: 700 }}>
        {title ?? (signUp ? 'Create an account' : 'Welcome back')}
      </Typography>
      <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.75 }}>
        {description ?? (signUp ? 'Enter your details to get started.' : 'Sign in to your account.')}
      </Typography>

      {providers && providers.length > 0 && (
        <>
          <Stack spacing={1} sx={{ mt: 3 }}>
            {providers.map((p) => (
              <Button key={p.id} variant="outlined" color="inherit" startIcon={p.icon} onClick={p.onClick} disabled={busy} fullWidth>
                Continue with {p.label}
              </Button>
            ))}
          </Stack>
          <Divider sx={{ my: 3, typography: 'caption', color: 'text.secondary' }}>or</Divider>
        </>
      )}

      {error && (
        <Alert severity="error" role="alert" sx={{ mt: 3 }}>
          {error}
        </Alert>
      )}

      <Stack spacing={2} sx={{ mt: providers?.length ? 0 : 3 }}>
        {signUp && (
          <TextField
            id="auth-name"
            label="Name"
            autoComplete="name"
            value={values.name}
            onChange={set('name')}
            error={!!errors.name}
            helperText={errors.name}
            disabled={busy}
          />
        )}
        <TextField
          id="auth-email"
          label="Email"
          type="email"
          autoComplete="email"
          value={values.email}
          onChange={set('email')}
          error={!!errors.email}
          helperText={errors.email}
          disabled={busy}
        />
        <Box>
          <TextField
            id="auth-password"
            label="Password"
            type={show ? 'text' : 'password'}
            autoComplete={signUp ? 'new-password' : 'current-password'}
            value={values.password}
            onChange={set('password')}
            error={!!errors.password}
            helperText={errors.password ?? (signUp ? 'At least 8 characters.' : undefined)}
            disabled={busy}
            slotProps={{
              input: {
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton size="small" edge="end" aria-label={show ? 'Hide password' : 'Show password'} onClick={() => setShow((s) => !s)}>
                      {show ? <VisibilityOffOutlinedIcon fontSize="small" /> : <VisibilityOutlinedIcon fontSize="small" />}
                    </IconButton>
                  </InputAdornment>
                ),
              },
            }}
          />
          {!signUp && onForgotPassword && (
            <Box sx={{ textAlign: 'right', mt: 0.75 }}>
              <Link component="button" type="button" variant="body2" onClick={onForgotPassword}>
                Forgot password?
              </Link>
            </Box>
          )}
        </Box>
        <Button type="submit" variant="contained" size="large" disabled={busy} fullWidth startIcon={busy ? <CircularProgress size={16} color="inherit" /> : undefined}>
          {busy ? (signUp ? 'Creating account…' : 'Signing in…') : signUp ? 'Create account' : 'Sign in'}
        </Button>
      </Stack>

      {terms && (
        <Typography variant="caption" component="p" sx={{ color: 'text.secondary', mt: 2, textAlign: 'center' }}>
          {terms}
        </Typography>
      )}

      {onSwitchMode && (
        <Typography variant="body2" sx={{ mt: 3, textAlign: 'center', color: 'text.secondary' }}>
          {signUp ? 'Already have an account? ' : 'New here? '}
          <Link component="button" type="button" variant="body2" onClick={onSwitchMode} sx={{ fontWeight: 600, verticalAlign: 'baseline' }}>
            {signUp ? 'Sign in' : 'Create an account'}
          </Link>
        </Typography>
      )}
    </Box>
  );
}
