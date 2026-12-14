import { useSyncExternalStore } from 'react';
import { currentActor } from './auth';
import { CATEGORIES } from './categories';
import type { AccountRecord, AccountStatus, AppUser, AuditEntry, Dispute, Report, Trust } from './types';

/**
 * Demo data layer, kept in this browser's localStorage.
 *
 * Every function here maps to one backend call later (a Supabase query or an API route).
 * Pages only use these functions and `useAdmin()`, so swapping in a real backend doesn't
 * touch the UI. Every change is written to the audit log with who did it.
 */
const KEY = 'checker-admin:v1';
const DAY = 86_400_000;
const HOUR = 3_600_000;

export interface AdminState {
  reports: Report[];
  disputes: Dispute[];
  /** Keyed by the account number, digits only. */
  accounts: Record<string, AccountRecord>;
  users: AppUser[];
  audit: AuditEntry[];
  /** Checks run on the public app per day, oldest first, last 30 days. */
  checksPerDay: number[];
  seededAt: number;
}

export const normaliseAccount = (n: string) => n.replace(/\D/g, '');
export const maskAccount = (n: string) => {
  const d = normaliseAccount(n);
  return d.length > 4 ? `••• ${d.slice(-4)}` : d;
};

// ---------- Demo data ----------

function seed(): AdminState {
  const now = Date.now();
  const users: AppUser[] = (
    [
      ['u1', 'Thandi Nkosi', 'thandi.n@example.com', 140, 'trusted'],
      ['u2', 'Pieter van Wyk', 'pieter.vw@example.com', 95, 'trusted'],
      ['u3', 'Ayesha Patel', 'ayesha.p@example.com', 60, 'new'],
      ['u4', 'Sipho Mahlangu', 'sipho.m@example.com', 44, 'new'],
      ['u5', 'Lerato Molefe', 'lerato.m@example.com', 30, 'new'],
      ['u6', 'Johan Botha', 'johan.b@example.com', 21, 'limited'],
      ['u7', 'Nomsa Zulu', 'nomsa.z@example.com', 18, 'new'],
      ['u8', 'Kyle Adams', 'kyle.a@example.com', 12, 'banned'],
      ['u9', 'Fatima Hendricks', 'fatima.h@example.com', 9, 'new'],
      ['u10', 'Bongani Khumalo', 'bongani.k@example.com', 4, 'new'],
      ['u11', 'Megan Jacobs', 'megan.j@example.com', 2, 'new'],
    ] as const
  ).map(([id, name, email, days, trust]) => ({ id, name, email, joinedAt: now - days * DAY, trust }));
  users.find((u) => u.id === 'u8')!.note = 'Sent 6 false reports about a former landlord.';
  users.find((u) => u.id === 'u6')!.note = 'Two reports turned out to be civil disputes, not scams.';

  // [account, bank, name, amount, category, description, days ago, status, user, extra]
  type Row = [string, string, string | undefined, number | undefined, string, string, number, Report['status'], string, Partial<Report>?];
  const rows: Row[] = [
    // Waiting for review
    ['0001234567', 'Capitec', 'T Mokoena', 5200, 'Fake rental deposit', 'Same "landlord" again, a cottage in Claremont this time. Wanted the deposit before I could view it.', 0.1, 'pending', 'u9'],
    ['0001234567', 'Capitec', 'T Mokoena', 5200, 'Fake rental deposit', 'Same "landlord" again, cottage in Claremont. Wanted deposit before viewing.', 0.09, 'pending', 'u9'],
    ['0007711223', 'FNB', 'Prime Movers', 2800, 'Online shopping', 'Paid for a couch on Marketplace. Seller said to call him on 082 555 0147 for delivery, then the number went dead.', 0.3, 'pending', 'u10'],
    ['0004433221', 'Absa', 'Dr M Naidoo', 1500, 'Job offer fee', 'Asked for my ID number for "registration" and I sent 9001015009087 before I realised. Then wanted a R1500 training fee.', 0.6, 'pending', 'u11'],
    ['00051007788', 'TymeBank', undefined, 99, 'Courier / customs fee', 'SMS from "SA Post Office" with a link to pay R99 to release a parcel.', 0.8, 'pending', 'u4'],
    ['0006655443', 'Absa', undefined, 12000, '"Safe account" / bank impersonation', 'Man said he was from Absa fraud and I must move my savings to a safe account. Email from absa-secure@outlook.com.', 1.1, 'pending', 'u3'],
    ['0008123456', 'Nedbank', 'My ex-tenant', 3000, 'Other', 'He owes me rent from last year and won’t pay. Everyone should know he is a thief.', 1.4, 'pending', 'u6'],
    ['0002233445', 'Capitec', 'N Dlamini', 600, 'Job offer fee', 'Security job in Durban, wanted money for uniform first.', 1.9, 'pending', 'u5'],
    // Live
    ['0001234567', 'Capitec', 'T Mokoena', 4500, 'Fake rental deposit', 'Advertised a flat in Rondebosch on Facebook Marketplace. Asked for a deposit before viewing, then blocked me.', 1, 'approved', 'u1'],
    ['0001234567', 'Capitec', 'T Mokoena', 6000, 'Fake rental deposit', 'Same "landlord", different flat. Wanted two months deposit via EFT.', 4, 'approved', 'u3'],
    ['0001234567', 'Capitec', 'T Mokoena', 3500, 'Fake rental deposit', 'Room in Observatory, same story.', 12, 'approved', 'u2'],
    ['00062145890', 'FNB', 'BuildRite Supplies', 48750, 'Invoice / changed banking details', 'Email looked like it came from our usual supplier, said banking details changed. Supplier never got the money.', 2, 'approved', 'u2'],
    ['00062145890', 'FNB', 'BuildRite Supplies', 23400, 'Invoice / changed banking details', 'We were hit by the same fake BuildRite email. Accountant paid before calling.', 15, 'approved', 'u1'],
    ['0009876543', 'Standard Bank', 'J Smith', 1200, 'Online shopping', 'Sold a PS5 on a WhatsApp group. Paid, never delivered, number now off.', 3, 'approved', 'u4'],
    ['00051009988', 'TymeBank', undefined, 350, 'Courier / customs fee', 'SMS said my parcel was held at customs and I must pay R350 clearance.', 6, 'approved', 'u7'],
    ['0004455667', 'Nedbank', 'Quick Loans SA', 950, 'Loan fee', 'Promised a R20 000 loan if I paid an admin fee first.', 9, 'approved', 'u5'],
    ['0004455667', 'Nedbank', 'Quick Loans SA', 1200, 'Loan fee', 'Same "Quick Loans". Wanted another fee after the first.', 17, 'approved', 'u1'],
    ['0007788990', 'Absa', 'Vusi Properties', 8000, 'Fake rental deposit', 'Flat in Sandton on a Property24 lookalike site. Deposit paid, address was someone else’s home.', 5, 'approved', 'u2'],
    ['00067891234', 'Discovery Bank', undefined, 15000, 'Investment / crypto', 'WhatsApp "trading group" promised 30% a week. Could never withdraw.', 8, 'approved', 'u3'],
    ['0007766554', 'Investec', 'Alpha Capital', 50000, 'Investment / crypto', 'Fake forex company with a slick website.', 26, 'approved', 'u1'],
    ['0005566778', 'Standard Bank', 'Mike', 4000, '"Hi Mum, new number"', 'My "son" messaged from a new number asking for money for rent.', 13, 'approved', 'u7'],
    ['0001122334', 'Capitec', 'Grace M', 6000, 'Romance', 'Met online, asked for money for a flight to come visit.', 24, 'approved', 'u4'],
    ['0003344556', 'FNB', 'L Naidoo', 2300, 'Online shopping', 'Bought a fridge on Marketplace. Sent fake courier tracking, then blocked me.', 7, 'approved', 'u5'],
    // Hidden while a dispute is looked at
    ['0002233445', 'Capitec', 'N Dlamini', 500, 'Job offer fee', 'Paid for a "uniform and training" for a security job that didn’t exist.', 10, 'hidden', 'u4', { hiddenFor: 'd1' }],
    ['0002233445', 'Capitec', 'N Dlamini', 450, 'Job offer fee', 'Same job scam, posted in a Facebook jobs group.', 28, 'hidden', 'u7', { hiddenFor: 'd1' }],
    // Turned down
    ['0008877665', 'African Bank', 'R Botha', 700, 'Other', 'My landlord kept my deposit. He is a crook!!', 11, 'rejected', 'u8', { rejectReason: 'Not a scam (civil dispute)' }],
    ['0008877666', 'African Bank', 'R Botha', 700, 'Other', 'Landlord is a criminal, do not rent from him.', 10, 'rejected', 'u8', { rejectReason: 'Not a scam (civil dispute)' }],
    ['0005544332', 'Bank Zero', undefined, 250, 'Other', 'test test', 20, 'rejected', 'u10', { rejectReason: 'Spam or test' }],
  ];
  const reports: Report[] = rows.map(([accountNumber, bank, accountName, amount, category, description, days, status, submittedBy, extra], i) => {
    const createdAt = now - days * DAY - i * 60_000;
    const reviewed = status !== 'pending';
    return {
      id: `r${i + 1}`,
      accountNumber,
      bank,
      accountName,
      amount,
      category,
      description,
      screenshots: [],
      createdAt,
      status,
      submittedBy,
      ...(reviewed ? { reviewedBy: status === 'approved' && ['u1', 'u2'].includes(submittedBy) ? 'System' : 'Admin', reviewedAt: createdAt + 2 * HOUR } : {}),
      ...extra,
    };
  });

  const disputes: Dispute[] = [
    {
      id: 'd1',
      accountNumber: '0002233445',
      bank: 'Capitec',
      name: 'Nokuthula Dlamini',
      email: 'nokuthula.d@example.com',
      phone: '071 000 0000',
      reason: 'This is my personal account. My phone was stolen in March and someone has been using my banking app. I have a SAPS case number and a letter from Capitec.',
      createdAt: now - 2 * DAY,
      status: 'investigating',
    },
    {
      id: 'd2',
      accountNumber: '0007788990',
      bank: 'Absa',
      name: 'Vusi Mthembu',
      email: 'vusi.properties@example.com',
      reason: 'We are a real letting agency. The flat was let to someone else and the client was refunded.',
      createdAt: now - 0.5 * DAY,
      status: 'open',
    },
    {
      id: 'd3',
      accountNumber: '0004455667',
      bank: 'Nedbank',
      name: 'Quick Loans SA',
      email: 'info@quickloans.example',
      reason: 'We are a registered credit provider and these reports are lies from competitors.',
      createdAt: now - 14 * DAY,
      status: 'rejected',
      resolution: 'Not on the NCR register. Two separate people paid upfront fees and got no loan, which registered lenders may not charge.',
      resolvedBy: 'Admin',
      resolvedAt: now - 12 * DAY,
    },
  ];

  const accounts: Record<string, AccountRecord> = {
    '0001234567': { status: 'confirmed', note: 'Three separate victims, same name and story.', updatedAt: now - 3 * DAY, updatedBy: 'Admin' },
    '00062145890': { status: 'confirmed', note: 'Business email compromise. Real BuildRite confirmed these aren’t their details.', updatedAt: now - 2 * DAY, updatedBy: 'Admin' },
    '0004455667': { status: 'confirmed', note: 'Dispute rejected: not NCR registered.', updatedAt: now - 12 * DAY, updatedBy: 'Admin' },
  };

  const audit: AuditEntry[] = [
    { at: now - 12 * DAY, actor: 'Admin', action: 'Rejected dispute', target: 'Dispute d3 · Nedbank 0004455667', detail: disputes[2].resolution },
    { at: now - 12 * DAY + 60_000, actor: 'Admin', action: 'Set account status', target: 'Nedbank 0004455667', detail: 'Confirmed scam' },
    { at: now - 10 * DAY, actor: 'Admin', action: 'Rejected report', target: 'Report r27', detail: 'Not a scam (civil dispute)' },
    { at: now - 9 * DAY, actor: 'Admin', action: 'Changed trust', target: 'Kyle Adams', detail: 'Banned · Sent 6 false reports about a former landlord.' },
    { at: now - 3 * DAY, actor: 'Admin', action: 'Set account status', target: 'Capitec 0001234567', detail: 'Confirmed scam' },
    { at: now - 2 * DAY + HOUR, actor: 'Moderator', action: 'Started investigation', target: 'Dispute d1 · Capitec 0002233445', detail: '2 reports hidden' },
  ].map((e, i) => ({ ...e, id: `a${i + 1}` }));

  // Checks per day: a weekday rhythm around a slowly rising line.
  const checksPerDay = Array.from({ length: 30 }, (_, i) => {
    const d = new Date(now - (29 - i) * DAY).getDay();
    const weekend = d === 0 || d === 6 ? 0.7 : 1;
    return Math.round((180 + i * 4 + ((i * 37) % 23)) * weekend);
  });

  return { reports, disputes, accounts, users, audit: audit.reverse(), checksPerDay, seededAt: now };
}

// ---------- Store ----------

function load(): AdminState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as AdminState;
  } catch {
    /* use the demo data */
  }
  return seed();
}

let state = load();
const listeners = new Set<() => void>();

function commit(next: AdminState) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* storage full: keep it in memory for this session */
  }
  listeners.forEach((l) => l());
}

export function useAdmin() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
  );
}

const uid = (p: string) => p + Math.random().toString(36).slice(2, 8);

function log(s: AdminState, action: string, target: string, detail?: string, actor = currentActor()): AdminState {
  return { ...s, audit: [{ id: uid('a'), at: Date.now(), actor, action, target, detail }, ...s.audit].slice(0, 1000) };
}

const label = (r: Pick<Report, 'bank' | 'accountNumber'>) => `${r.bank} ${normaliseAccount(r.accountNumber)}`;

function patchReports(s: AdminState, ids: string[], patch: (r: Report) => Partial<Report>): AdminState {
  const set = new Set(ids);
  return { ...s, reports: s.reports.map((r) => (set.has(r.id) ? { ...r, ...patch(r) } : r)) };
}

// ---------- Reports ----------

export function approveReports(ids: string[]) {
  const at = Date.now();
  let s = patchReports(state, ids, () => ({ status: 'approved', reviewedBy: currentActor(), reviewedAt: at, rejectReason: undefined }));
  for (const id of ids) s = log(s, 'Approved report', `Report ${id}`, label(s.reports.find((r) => r.id === id)!));
  commit(s);
}

export const REJECT_REASONS = [
  'Not a scam (civil dispute)',
  'Not enough detail',
  'Duplicate',
  'Spam or test',
  'Abusive or defamatory',
  'Personal information that can’t be removed',
];

export function rejectReports(ids: string[], reason: string) {
  const at = Date.now();
  let s = patchReports(state, ids, () => ({ status: 'rejected', reviewedBy: currentActor(), reviewedAt: at, rejectReason: reason }));
  for (const id of ids) s = log(s, 'Rejected report', `Report ${id}`, reason);
  commit(s);
}

/** Back to the queue, e.g. after a mistaken approve or reject. */
export function reopenReport(id: string) {
  let s = patchReports(state, [id], () => ({ status: 'pending', rejectReason: undefined, mergedInto: undefined, hiddenFor: undefined }));
  s = log(s, 'Reopened report', `Report ${id}`);
  commit(s);
}

export function hideReport(id: string) {
  let s = patchReports(state, [id], () => ({ status: 'hidden' }));
  s = log(s, 'Hid report', `Report ${id}`);
  commit(s);
}

export type ReportEdit = Pick<Report, 'description' | 'category'> & { accountName?: string; amount?: number };

export function editReport(id: string, edit: ReportEdit) {
  const before = state.reports.find((r) => r.id === id)!;
  const changed = (Object.keys(edit) as (keyof ReportEdit)[]).filter((k) => (edit[k] ?? '') !== (before[k] ?? ''));
  if (!changed.length) return;
  let s = patchReports(state, [id], () => edit);
  s = log(s, 'Edited report', `Report ${id}`, `Changed ${changed.join(', ')}`);
  commit(s);
}

/** Folds a duplicate into another report: it stops counting and stops showing. */
export function mergeReport(id: string, into: string) {
  let s = patchReports(state, [id], () => ({ status: 'merged', mergedInto: into, reviewedBy: currentActor(), reviewedAt: Date.now() }));
  s = log(s, 'Merged report', `Report ${id}`, `Into report ${into}`);
  commit(s);
}

// ---------- Accounts ----------

export const ACCOUNT_STATUS_LABEL: Record<AccountStatus, string> = {
  unverified: 'Unverified',
  confirmed: 'Confirmed scam',
  cleared: 'Cleared',
};

export function setAccountStatus(accountNumber: string, bank: string, status: AccountStatus, note: string) {
  const key = normaliseAccount(accountNumber);
  let s: AdminState = { ...state, accounts: { ...state.accounts, [key]: { status, note: note.trim() || undefined, updatedAt: Date.now(), updatedBy: currentActor() } } };
  s = log(s, 'Set account status', `${bank} ${key}`, [ACCOUNT_STATUS_LABEL[status], note.trim()].filter(Boolean).join(' · '));
  commit(s);
}

// ---------- Disputes ----------

const disputeLabel = (d: Dispute) => `Dispute ${d.id} · ${d.bank} ${normaliseAccount(d.accountNumber)}`;

/** Hides the account's live reports while you look into it. */
export function startInvestigation(id: string) {
  const d = state.disputes.find((x) => x.id === id)!;
  const live = state.reports.filter((r) => normaliseAccount(r.accountNumber) === normaliseAccount(d.accountNumber) && r.status === 'approved').map((r) => r.id);
  let s = patchReports(state, live, () => ({ status: 'hidden', hiddenFor: id }));
  s = { ...s, disputes: s.disputes.map((x) => (x.id === id ? { ...x, status: 'investigating' } : x)) };
  s = log(s, 'Started investigation', disputeLabel(d), `${live.length} report${live.length === 1 ? '' : 's'} hidden`);
  commit(s);
}

/** The account holder is right: clear the account and take its reports down for good. */
export function upholdDispute(id: string, note: string) {
  const d = state.disputes.find((x) => x.id === id)!;
  const key = normaliseAccount(d.accountNumber);
  const affected = state.reports
    .filter((r) => normaliseAccount(r.accountNumber) === key && (r.hiddenFor === id || r.status === 'approved' || r.status === 'pending'))
    .map((r) => r.id);
  let s = patchReports(state, affected, () => ({ status: 'rejected', rejectReason: 'Dispute upheld', hiddenFor: undefined, reviewedBy: currentActor(), reviewedAt: Date.now() }));
  s = {
    ...s,
    disputes: s.disputes.map((x) => (x.id === id ? { ...x, status: 'upheld', resolution: note, resolvedBy: currentActor(), resolvedAt: Date.now() } : x)),
    accounts: { ...s.accounts, [key]: { status: 'cleared', note: `Dispute upheld: ${note}`, updatedAt: Date.now(), updatedBy: currentActor() } },
  };
  s = log(s, 'Upheld dispute', disputeLabel(d), `${note} · ${affected.length} report${affected.length === 1 ? '' : 's'} removed, account cleared`);
  commit(s);
}

/** The reports stand: put back anything hidden for this dispute. */
export function rejectDispute(id: string, note: string) {
  const d = state.disputes.find((x) => x.id === id)!;
  const hidden = state.reports.filter((r) => r.hiddenFor === id).map((r) => r.id);
  let s = patchReports(state, hidden, () => ({ status: 'approved', hiddenFor: undefined }));
  s = { ...s, disputes: s.disputes.map((x) => (x.id === id ? { ...x, status: 'rejected', resolution: note, resolvedBy: currentActor(), resolvedAt: Date.now() } : x)) };
  s = log(s, 'Rejected dispute', disputeLabel(d), `${note}${hidden.length ? ` · ${hidden.length} report${hidden.length === 1 ? '' : 's'} restored` : ''}`);
  commit(s);
}

// ---------- Users ----------

export const TRUST_LABEL: Record<Trust, string> = { new: 'New', trusted: 'Trusted', limited: 'Limited', banned: 'Banned' };
export const TRUST_HELP: Record<Trust, string> = {
  new: 'Reports wait for review.',
  trusted: 'Reports go live straight away.',
  limited: 'Reports always wait, even if this changes later.',
  banned: 'Can’t send reports.',
};

export function setTrust(userId: string, trust: Trust, note: string) {
  const u = state.users.find((x) => x.id === userId)!;
  let s: AdminState = { ...state, users: state.users.map((x) => (x.id === userId ? { ...x, trust, note: note.trim() || x.note } : x)) };
  s = log(s, 'Changed trust', u.name, [TRUST_LABEL[trust], note.trim()].filter(Boolean).join(' · '));
  commit(s);
}

// ---------- Demo helpers ----------

/** Pretends a user just sent a report from the public app. Trusted users' reports go live straight away. */
export function simulateIncomingReport() {
  const senders = state.users.filter((u) => u.trust !== 'banned');
  const u = senders[Math.floor(Math.random() * senders.length)];
  const banks = ['Capitec', 'FNB', 'Absa', 'Standard Bank', 'Nedbank', 'TymeBank'];
  const category = CATEGORIES[Math.floor(Math.random() * (CATEGORIES.length - 1))];
  const auto = u.trust === 'trusted';
  const r: Report = {
    id: uid('r'),
    accountNumber: `000${Math.floor(1_000_000 + Math.random() * 8_999_999)}`,
    bank: banks[Math.floor(Math.random() * banks.length)],
    amount: Math.round((200 + Math.random() * 9000) / 50) * 50,
    category,
    description: `New report from the public app (${category.toLowerCase()}). Demo text.`,
    screenshots: [],
    createdAt: Date.now(),
    status: auto ? 'approved' : 'pending',
    submittedBy: u.id,
    ...(auto ? { reviewedBy: 'System', reviewedAt: Date.now() } : {}),
  };
  let s: AdminState = { ...state, reports: [r, ...state.reports] };
  if (auto) s = log(s, 'Auto-approved report', `Report ${r.id}`, `${u.name} is trusted`, 'System');
  commit(s);
  return r;
}

export function resetDemoData() {
  commit(seed());
}

// ---------- Derived ----------

export interface AccountSummary {
  key: string;
  accountNumber: string;
  bank: string;
  names: string[];
  /** Reports that count: live, waiting or hidden. */
  reports: Report[];
  live: number;
  pending: number;
  totalLost: number;
  firstSeen: number;
  lastSeen: number;
  record?: AccountRecord;
  openDisputes: number;
}

export function accountSummaries(s: AdminState): AccountSummary[] {
  const map = new Map<string, AccountSummary>();
  for (const r of s.reports) {
    if (r.status === 'merged') continue;
    const key = normaliseAccount(r.accountNumber);
    let a = map.get(key);
    if (!a) {
      a = { key, accountNumber: r.accountNumber, bank: r.bank, names: [], reports: [], live: 0, pending: 0, totalLost: 0, firstSeen: r.createdAt, lastSeen: r.createdAt, record: s.accounts[key], openDisputes: 0 };
      map.set(key, a);
    }
    a.reports.push(r);
    if (r.accountName && !a.names.includes(r.accountName)) a.names.push(r.accountName);
    if (r.status === 'approved') a.live++;
    if (r.status === 'pending') a.pending++;
    if (r.status !== 'rejected') a.totalLost += r.amount ?? 0;
    a.firstSeen = Math.min(a.firstSeen, r.createdAt);
    a.lastSeen = Math.max(a.lastSeen, r.createdAt);
  }
  for (const d of s.disputes) {
    const a = map.get(normaliseAccount(d.accountNumber));
    if (a && (d.status === 'open' || d.status === 'investigating')) a.openDisputes++;
  }
  return [...map.values()].sort((a, b) => b.lastSeen - a.lastSeen);
}

/** Other reports that look like the same incident: same account, and the same sender or the same amount within a day. */
export function possibleDuplicates(r: Report, all: Report[]) {
  const key = normaliseAccount(r.accountNumber);
  return all.filter(
    (o) =>
      o.id !== r.id &&
      o.status !== 'merged' &&
      o.status !== 'rejected' &&
      normaliseAccount(o.accountNumber) === key &&
      (o.submittedBy === r.submittedBy || (o.amount === r.amount && Math.abs(o.createdAt - r.createdAt) < DAY)),
  );
}

/** Personal information people paste by mistake. Moderators should remove it before approving. */
const PII: { label: string; re: RegExp }[] = [
  { label: 'ID number', re: /\b\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])\d{7}\b/g },
  { label: 'Phone number', re: /(?:\+27|\b0)[\s-]?[6-8]\d[\s-]?\d{3}[\s-]?\d{4}\b/g },
  { label: 'Email address', re: /[^\s@]+@[^\s@]+\.[^\s@.,;]+/g },
];

export function findPersonalInfo(text: string) {
  return PII.flatMap(({ label, re }) => [...text.matchAll(re)].map((m) => ({ label, match: m[0] })));
}

export function removePersonalInfo(text: string) {
  return PII.reduce((t, { re }) => t.replace(re, '[removed]'), text);
}
