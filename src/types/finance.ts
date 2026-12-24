export const BILL_CATEGORIES = [
  'Casa',
  'Alimentação',
  'Cartão',
  'Transporte',
  'Lazer',
  'Saúde',
  'Outros',
] as const;

export type BillCategory = (typeof BILL_CATEGORIES)[number];

export const PERSON_ROLES = ['Eu', 'Esposa', 'Ambos'] as const;

export type PersonRole = (typeof PERSON_ROLES)[number];

export type TabId = 'inicio' | 'contas' | 'gastos' | 'entradas' | 'familia';

export interface UserPointer {
  uid: string;
  activeHouseholdId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Household {
  id: string;
  ownerId: string;
  name: string;
  greetingName: string;
  memberLabelSelf: string;
  memberLabelPartner: string;
  savingsGoal: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface HouseholdMember {
  householdId: string;
  uid: string;
  role: 'owner' | 'partner';
  displayName: string;
  inviteId: string;
  createdAt?: unknown;
}

export interface Bill {
  id: string;
  householdId: string;
  ownerId: string;
  name: string;
  amount: number;
  dueDate: string; // YYYY-MM-DD
  monthKey: string; // YYYY-MM
  category: BillCategory;
  payer: PersonRole;
  paid: boolean;
  paidAt: string; // "" or YYYY-MM-DD
  recurring: boolean;
  notes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Income {
  id: string;
  householdId: string;
  ownerId: string;
  name: string;
  amount: number;
  receiveDate: string; // YYYY-MM-DD
  monthKey: string; // YYYY-MM
  recipient: PersonRole;
  recurring: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface HouseholdInvite {
  id: string;
  householdId: string;
  householdName: string;
  invitedByUid: string;
  invitedEmail: string;
  status: 'pending' | 'accepted' | 'revoked';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export const CATEGORY_COLORS: Record<BillCategory, string> = {
  Casa: '#0B3D2E',
  Alimentação: '#92F014',
  Cartão: '#2AA84A',
  Transporte: '#197047',
  Lazer: '#BBE8CB',
  Saúde: '#65D18E',
  Outros: '#DCE3E0',
};

export const MONTH_NAMES_PT = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
] as const;

export const MONTH_SHORT_PT = [
  'Jan',
  'Fev',
  'Mar',
  'Abr',
  'Mai',
  'Jun',
  'Jul',
  'Ago',
  'Set',
  'Out',
  'Nov',
  'Dez',
] as const;

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getCurrentMonthKey(): string {
  return getTodayISO().slice(0, 7);
}

export function shiftMonthKey(monthKey: string, delta: number): string {
  const [yStr, mStr] = monthKey.split('-');
  const date = new Date(Number(yStr), Number(mStr) - 1 + delta, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function formatMonthName(monthKey: string): string {
  const [, mStr] = monthKey.split('-');
  const idx = Math.max(0, Math.min(11, Number(mStr) - 1));
  return MONTH_NAMES_PT[idx];
}

export function formatMonthLabel(monthKey: string): string {
  const [yStr, mStr] = monthKey.split('-');
  const idx = Math.max(0, Math.min(11, Number(mStr) - 1));
  return `${MONTH_NAMES_PT[idx]} ${yStr}`;
}

export function formatMonthShort(monthKey: string): string {
  const [, mStr] = monthKey.split('-');
  const idx = Math.max(0, Math.min(11, Number(mStr) - 1));
  return MONTH_SHORT_PT[idx];
}

export function formatDayMonth(dateISO: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateISO)) return dateISO;
  const [, mStr, dStr] = dateISO.split('-');
  const idx = Math.max(0, Math.min(11, Number(mStr) - 1));
  return `${dStr} ${MONTH_SHORT_PT[idx].toLowerCase()}`;
}

export function daysUntil(dateISO: string, fromISO: string = getTodayISO()): number {
  const [y1, m1, d1] = fromISO.split('-').map(Number);
  const [y2, m2, d2] = dateISO.split('-').map(Number);
  const t1 = Date.UTC(y1, m1 - 1, d1);
  const t2 = Date.UTC(y2, m2 - 1, d2);
  return Math.round((t2 - t1) / 86400000);
}

export function getRoleLabel(role: PersonRole, household: Household | null): string {
  if (!household) return role;
  if (role === 'Eu') return household.memberLabelSelf || 'Eu';
  if (role === 'Esposa') return household.memberLabelPartner || 'Esposa';
  return 'Ambos';
}

export function buildDateInMonth(monthKey: string, originalDateISO: string): string {
  const [yStr, mStr] = monthKey.split('-');
  const year = Number(yStr);
  const month = Number(mStr);
  const originalDay = Number(originalDateISO.split('-')[2] || '10');
  const maxDay = new Date(year, month, 0).getDate();
  const safeDay = Math.min(Math.max(1, originalDay), maxDay);
  return `${year}-${String(month).padStart(2, '0')}-${String(safeDay).padStart(2, '0')}`;
}
