# Checker Admin

Staff tool for Check Before You Pay: moderate community reports, handle disputes, set account status, manage users and see the audit log.

```bash
npm install
npm run dev      # http://localhost:5174 (the public app uses 5173)
```

Demo staff accounts (shown on the sign-in screen):

| Role | Email | Password | Can open |
|---|---|---|---|
| Admin | admin@checker.demo | demo-admin | Everything |
| Moderator | mod@checker.demo | demo-mod | Dashboard, Report queue, Disputes, Accounts |

## Demo data

Everything is kept in this browser's localStorage and isn't shared with the public app yet.
"Reset demo data" in the user menu puts it back as it started.

## Before launch

- **Data:** replace the functions in `src/lib/store.ts` with Supabase queries. Pages only call those functions, so the UI doesn't change.
- **Auth:** replace `src/lib/auth.ts` with Supabase Auth. Keep staff roles on the server (a `staff` table or a role claim), and enforce them with row-level security. Hiding a page in the UI is not protection.
- **Audit log:** write entries on the server, in the same transaction as the change, and don't let anyone update or delete them.
- **Hosting:** put it on its own subdomain, keep `noindex`, and consider limiting access by IP or adding 2FA for staff.
