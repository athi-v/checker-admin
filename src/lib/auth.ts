import { useSyncExternalStore } from 'react';
import type { Role, Staff } from './types';

/**
 * Demo staff sign-in, kept in this browser only.
 *
 * Before launch, replace this with your auth provider (e.g. Supabase Auth) and keep each staff
 * member's role on the server: a role claim or a `staff` table checked by row-level security.
 * Hiding a page in the UI is not protection; the server must refuse admin actions from anyone else.
 */
const SESSION_KEY = 'checker-admin:session';
/** Signed out after 8 hours, so a shared or lost laptop doesn't stay signed in. */
const SESSION_MS = 8 * 3_600_000;

export class AuthError extends Error {}

/** Demo accounts, shown on the sign-in screen. */
export const DEMO_STAFF: (Staff & { password: string })[] = [
  { name: 'Admin', email: 'admin@checker.demo', role: 'admin', password: 'demo-admin' },
  { name: 'Moderator', email: 'mod@checker.demo', role: 'moderator', password: 'demo-mod' },
];

interface Session {
  staff: Staff;
  expires: number;
}

function read(): Session | null {
  try {
    const s = JSON.parse(localStorage.getItem(SESSION_KEY) ?? 'null') as Session | null;
    return s && s.expires > Date.now() ? s : null;
  } catch {
    return null;
  }
}

let session = read();
const listeners = new Set<() => void>();

function set(next: Session | null) {
  session = next;
  if (next) localStorage.setItem(SESSION_KEY, JSON.stringify(next));
  else localStorage.removeItem(SESSION_KEY);
  listeners.forEach((l) => l());
}

export function useStaff() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => session?.staff ?? null,
  );
}

/** The signed-in staff member's name, for the audit log. */
export const currentActor = () => session?.staff.name ?? 'System';

export async function signIn(email: string, password: string) {
  await new Promise((r) => setTimeout(r, 400));
  const s = DEMO_STAFF.find((x) => x.email === email.trim().toLowerCase() && x.password === password);
  // Same message either way, so the form doesn't reveal which emails are staff.
  if (!s) throw new AuthError('That email and password don’t match a staff account.');
  set({ staff: { name: s.name, email: s.email, role: s.role }, expires: Date.now() + SESSION_MS });
}

export function signOut() {
  set(null);
}

/** Pages each role can open. Moderators handle reports, disputes and accounts; admins also manage users and see the audit log. */
export const ACCESS: Record<Role, string[]> = {
  admin: ['dashboard', 'queue', 'disputes', 'accounts', 'users', 'audit'],
  moderator: ['dashboard', 'queue', 'disputes', 'accounts'],
};
