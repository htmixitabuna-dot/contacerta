import { BILL_CATEGORIES, Bill, Income, PERSON_ROLES, getRoleLabel, Household } from '../types/finance';

// Espelhado diretamente de firebase-blueprint.json
export const LIMITS = {
  ID_MAX: 128,
  HOUSEHOLD_NAME_MAX: 60,
  GREETING_NAME_MAX: 40,
  MEMBER_LABEL_MAX: 30,
  DISPLAY_NAME_MAX: 60,
  ITEM_NAME_MAX: 80,
  NOTES_MAX: 240,
  EMAIL_MAX: 120,
  AMOUNT_MAX: 10000000,
} as const;

export const PATTERNS = {
  ID: /^[a-zA-Z0-9_\-]+$/,
  DATE: /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/,
  MONTH: /^[0-9]{4}-[0-9]{2}$/,
  EMAIL: /^[^@\s]+@[^@\s]+\.[^@\s]+$/,
} as const;

const brlFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const brlCompactFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

export function formatBRL(value: number): string {
  return brlFormatter.format(Number.isFinite(value) ? value : 0);
}

export function formatBRLCompact(value: number): string {
  return brlCompactFormatter.format(Number.isFinite(value) ? value : 0);
}

export function parseCurrencyInput(raw: string): number {
  const cleaned = raw.trim().replace(/\s/g, '').replace('R$', '');
  if (!cleaned) return 0;
  // Suporta formatos brasileiros (1.234,56) e ponto decimal (1234.56)
  const hasComma = cleaned.includes(',');
  const normalized = hasComma
    ? cleaned.replace(/\./g, '').replace(',', '.')
    : cleaned;
  const num = Number(normalized);
  if (!Number.isFinite(num)) return NaN;
  return Math.round(num * 100) / 100;
}

export function sanitizeText(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

export function validateBillInput(input: {
  name: string;
  amount: number;
  dueDate: string;
  category: string;
  payer: string;
  notes: string;
}): string | null {
  const name = input.name.trim();
  if (!name || name.length > LIMITS.ITEM_NAME_MAX) {
    return `Informe um nome de conta entre 1 e ${LIMITS.ITEM_NAME_MAX} caracteres.`;
  }
  if (!Number.isFinite(input.amount) || input.amount <= 0 || input.amount > LIMITS.AMOUNT_MAX) {
    return 'Informe um valor maior que R$ 0,00.';
  }
  if (!PATTERNS.DATE.test(input.dueDate)) {
    return 'Escolha uma data de vencimento válida.';
  }
  if (!BILL_CATEGORIES.includes(input.category as (typeof BILL_CATEGORIES)[number])) {
    return 'Escolha uma categoria válida.';
  }
  if (!PERSON_ROLES.includes(input.payer as (typeof PERSON_ROLES)[number])) {
    return 'Escolha quem paga essa conta.';
  }
  if (input.notes.trim().length > LIMITS.NOTES_MAX) {
    return `As observações devem ter no máximo ${LIMITS.NOTES_MAX} caracteres.`;
  }
  return null;
}

export function validateIncomeInput(input: {
  name: string;
  amount: number;
  receiveDate: string;
  recipient: string;
}): string | null {
  const name = input.name.trim();
  if (!name || name.length > LIMITS.ITEM_NAME_MAX) {
    return `Informe uma descrição entre 1 e ${LIMITS.ITEM_NAME_MAX} caracteres.`;
  }
  if (!Number.isFinite(input.amount) || input.amount <= 0 || input.amount > LIMITS.AMOUNT_MAX) {
    return 'Informe um valor maior que R$ 0,00.';
  }
  if (!PATTERNS.DATE.test(input.receiveDate)) {
    return 'Escolha uma data válida.';
  }
  if (!PERSON_ROLES.includes(input.recipient as (typeof PERSON_ROLES)[number])) {
    return 'Escolha quem recebe essa entrada.';
  }
  return null;
}

export function validateEmail(raw: string): string | null {
  const email = raw.trim().toLowerCase();
  if (!email || email.length > LIMITS.EMAIL_MAX || !PATTERNS.EMAIL.test(email)) {
    return 'Digite um e-mail Google válido.';
  }
  return null;
}

export function exportMonthToCSV(
  monthKey: string,
  household: Household | null,
  incomes: Income[],
  bills: Bill[],
): void {
  const escape = (val: string) => `"${val.replace(/"/g, '""')}"`;
  const lines: string[] = [
    ['Tipo', 'Descrição', 'Categoria', 'Responsável', 'Data', 'Valor (BRL)', 'Status', 'Fixa'].join(';'),
  ];

  for (const inc of incomes) {
    lines.push(
      [
        'Entrada',
        escape(inc.name),
        'Renda',
        escape(getRoleLabel(inc.recipient, household)),
        inc.receiveDate,
        inc.amount.toFixed(2).replace('.', ','),
        'Prevista/Recebida',
        inc.recurring ? 'Sim' : 'Não',
      ].join(';'),
    );
  }

  for (const bill of bills) {
    lines.push(
      [
        'Conta',
        escape(bill.name),
        escape(bill.category),
        escape(getRoleLabel(bill.payer, household)),
        bill.dueDate,
        (-bill.amount).toFixed(2).replace('.', ','),
        bill.paid ? 'Paga' : 'Pendente',
        bill.recurring ? 'Sim' : 'Não',
      ].join(';'),
    );
  }

  const csvContent = '\uFEFF' + lines.join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `conta-certa-${monthKey}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
