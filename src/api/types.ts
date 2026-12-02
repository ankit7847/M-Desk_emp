// Loose shapes of what the API returns. Only the fields the app reads are listed.
// Confirm against the endpoint captions in the design PDF when a screen is wired.

export type SessionInfo = { user?: { id: string; name?: string; email?: string; role?: string }; mustChangePassword?: boolean };

export type LeaveRow = { type?: string; leaveType?: string; label?: string; allowance: number; used: number; pending: number; remaining: number; halfDay?: boolean };
export type LeaveRequest = { id: string; leaveType: string; startDate: string; endDate: string; days: number; halfDay?: boolean; status: string; reason?: string };
export type Holiday = { id?: string; date: string; name: string; category?: string };

export type Me = {
  employee: null | {
    id: string;
    code?: string | null;
    name: string;
    email?: string;
    stage?: string;
    position?: { title: string } | null;
    department?: { name: string } | null;
    manager?: { name: string } | null;
    // Employer/organisation name — field name varies by backend, so it's read tolerantly.
    company?: { name?: string } | string | null;
    organization?: { name?: string } | string | null;
    employer?: { name?: string } | string | null;
    leaveRequests?: LeaveRequest[];
    policyAssignments?: { id: string; acknowledgedAt: string | null; policy: { title: string; version: string } }[];
  };
  leaveBalance?: { rows: LeaveRow[] };
  holidays?: Holiday[];
  canApply?: boolean;
};

export type Punch = { id?: string; at?: string; punchedAt?: string; action?: string; type?: string; status?: string; verdict?: string; place?: string; address?: string; remarks?: string; remark?: string; note?: string };
export type ClockState = { punches?: Punch[]; today?: { in?: string | null; out?: string | null }; shift?: { name?: string; start?: string; end?: string }; [k: string]: unknown };
export type VerifyStart = {
  token?: string;
  expiresInSec?: number;
  requirements?: { photo?: boolean; gps?: boolean; maxAccuracyM?: number; geofence?: boolean; allowExceptions?: boolean };
  shift?: unknown;
  [k: string]: unknown;
};

export type AttendanceRecord = { date: string; status: string };
export type Correction = { id: string; date: string; status: string; reason?: string; decisionNote?: string | null; requestedStatus?: string };
export type Payslip = { id: string; month?: string; periodStart?: string; periodEnd?: string; gross?: number; net?: number; tds?: number; deductions?: number; status?: string; earnings?: { label: string; amount: number }[]; adjustments?: { label: string; amount: number }[]; paidDays?: number; daysInMonth?: number; fy?: string };
export type Notification = { id: string; title: string; body?: string; link?: string; readAt?: string | null; createdAt: string };
