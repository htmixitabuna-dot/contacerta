/**
 * Payload-First Security TDD specification runner for Lar em Dia.
 * Documents the 12 adversarial payloads expected to return PERMISSION_DENIED
 * against firestore.rules when run inside the Firebase Rules Emulator.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  operation: 'create' | 'update' | 'delete' | 'get' | 'list';
  path: string;
  auth: { uid: string; email?: string; email_verified?: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Identity Spoofing on Bill Create',
    operation: 'create',
    path: '/households/user-1/bills/bill-spoof',
    auth: { uid: 'user-1', email: 'inho@example.com', email_verified: true },
    payload: {
      householdId: 'user-1',
      ownerId: 'other-uid',
      name: 'Luz',
      amount: 150,
      dueDate: '2026-12-28',
      monthKey: '2026-12',
      category: 'Casa',
      payer: 'Eu',
      paid: false,
      paidAt: '',
      recurring: true,
      notes: '',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Shadow Field Injection on Household Create',
    operation: 'create',
    path: '/households/user-1',
    auth: { uid: 'user-1', email: 'inho@example.com', email_verified: true },
    payload: {
      ownerId: 'user-1',
      name: 'Casa do Inho',
      greetingName: 'Inho',
      memberLabelSelf: 'Eu',
      memberLabelPartner: 'Esposa',
      savingsGoal: 1000,
      isAdmin: true,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Negative Amount Bill',
    operation: 'create',
    path: '/households/user-1/bills/bill-neg',
    auth: { uid: 'user-1', email: 'inho@example.com', email_verified: true },
    payload: {
      householdId: 'user-1',
      ownerId: 'user-1',
      name: 'Fake',
      amount: -50,
      dueDate: '2026-12-28',
      monthKey: '2026-12',
      category: 'Casa',
      payer: 'Eu',
      paid: false,
      paidAt: '',
      recurring: false,
      notes: '',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'ID Poisoning on Bill Path',
    operation: 'create',
    path: `/households/user-1/bills/${'a'.repeat(200)}`,
    auth: { uid: 'user-1', email: 'inho@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Cross-Household List Scraping',
    operation: 'list',
    path: '/households/user-1/bills',
    auth: { uid: 'user-2', email: 'intruder@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Unverified Email Spoof on Invite Accept',
    operation: 'update',
    path: '/householdInvites/inv-1',
    auth: { uid: 'user-2', email: 'esposa@example.com', email_verified: false },
    payload: { status: 'accepted' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Terminal State Reopen on Invite',
    operation: 'update',
    path: '/householdInvites/inv-accepted',
    auth: { uid: 'user-1', email: 'inho@example.com', email_verified: true },
    payload: { status: 'pending' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Unauthorized Partner Join Without Invite',
    operation: 'create',
    path: '/households/user-1/members/user-intruder',
    auth: { uid: 'user-intruder', email: 'intruder@example.com', email_verified: true },
    payload: {
      householdId: 'user-1',
      uid: 'user-intruder',
      role: 'partner',
      displayName: 'Intruder',
      inviteId: '',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Client Timestamp Forgery on Bill Create',
    operation: 'create',
    path: '/households/user-1/bills/bill-ts',
    auth: { uid: 'user-1', email: 'inho@example.com', email_verified: true },
    payload: {
      householdId: 'user-1',
      ownerId: 'user-1',
      name: 'Internet',
      amount: 120,
      dueDate: '2026-12-20',
      monthKey: '2026-12',
      category: 'Casa',
      payer: 'Eu',
      paid: false,
      paidAt: '',
      recurring: true,
      notes: '',
      createdAt: '2020-01-01T00:00:00Z',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Value Poisoning on Bill Update',
    operation: 'update',
    path: '/households/user-1/bills/bill-1',
    auth: { uid: 'user-1', email: 'inho@example.com', email_verified: true },
    payload: { amount: '100', category: 'Cripto' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Partner Privilege Escalation to Owner',
    operation: 'update',
    path: '/households/user-1/members/user-2',
    auth: { uid: 'user-2', email: 'esposa@example.com', email_verified: true },
    payload: { role: 'owner' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Blanket Invite List Scraping',
    operation: 'list',
    path: '/householdInvites',
    auth: { uid: 'user-3', email: 'stranger@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
];
