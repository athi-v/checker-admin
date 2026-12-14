/** Waiting for a moderator, live on the public site, turned down, hidden during a dispute, or folded into another report. */
export type ReportStatus = 'pending' | 'approved' | 'rejected' | 'hidden' | 'merged';

export interface Report {
  id: string;
  accountNumber: string;
  bank: string;
  accountName?: string;
  amount?: number;
  category: string;
  description: string;
  screenshots: string[];
  createdAt: number;
  status: ReportStatus;
  /** User id of whoever sent it. */
  submittedBy: string;
  reviewedBy?: string;
  reviewedAt?: number;
  rejectReason?: string;
  /** Set when status is 'merged'. */
  mergedInto?: string;
  /** The dispute that hid it, so rejecting the dispute can put it back. */
  hiddenFor?: string;
}

export type DisputeStatus = 'open' | 'investigating' | 'upheld' | 'rejected';

/** Someone saying "that's my account and I'm not a scammer". */
export interface Dispute {
  id: string;
  accountNumber: string;
  bank: string;
  name: string;
  email: string;
  phone?: string;
  reason: string;
  createdAt: number;
  status: DisputeStatus;
  resolution?: string;
  resolvedBy?: string;
  resolvedAt?: number;
}

/** What the public Account check says about an account. */
export type AccountStatus = 'unverified' | 'confirmed' | 'cleared';

export interface AccountRecord {
  status: AccountStatus;
  note?: string;
  updatedAt: number;
  updatedBy?: string;
}

/** new: reports wait for review. trusted: reports go live straight away. limited: reports always wait. banned: can't report. */
export type Trust = 'new' | 'trusted' | 'limited' | 'banned';

export interface AppUser {
  id: string;
  name: string;
  email: string;
  joinedAt: number;
  trust: Trust;
  note?: string;
}

export interface AuditEntry {
  id: string;
  at: number;
  actor: string;
  action: string;
  /** What it was done to, e.g. "Report r12" or "Capitec 0001234567". */
  target: string;
  detail?: string;
}

export type Role = 'admin' | 'moderator';

export interface Staff {
  name: string;
  email: string;
  role: Role;
}
