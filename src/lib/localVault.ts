import {
  Bill,
  Household,
  Income,
  LocalFinanceData,
  getTodayISO,
} from '../types/finance';

const AUTH_STORAGE_KEY = 'conta_certa_auth_v1';
const DATA_STORAGE_KEY = 'conta_certa_data_v1';
const LEGACY_KEYS = ['conta_certa_session', 'lar_em_dia_data'];
const PBKDF2_ITERATIONS = 100_000;

interface AuthRecord {
  version: 1;
  username: string;
  usernameKey: string;
  saltB64: string;
  encSaltB64: string;
  hashB64: string;
  iterations: number;
  algo: 'pbkdf2-sha256' | 'local-fallback-v1';
  createdAt: string;
}

interface EncryptedDataEnvelope {
  encrypted: true;
  ivB64: string;
  cipherB64: string;
}

export interface VaultSession {
  username: string;
  encKey: CryptoKey | null;
}

function hasSubtleCrypto(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.crypto !== 'undefined' &&
    typeof window.crypto.subtle !== 'undefined'
  );
}

function bytesToB64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function b64ToBytes(b64: string): Uint8Array<ArrayBuffer> {
  const binary = atob(b64);
  const buffer = new ArrayBuffer(binary.length);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function randomBytes(length: number): Uint8Array<ArrayBuffer> {
  const buffer = new ArrayBuffer(length);
  const bytes = new Uint8Array(buffer);
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    window.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return bytes;
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

/**
 * Fallback leve caso o navegador esteja em um contexto HTTP sem Web Crypto subtle.
 * Mantém salt aleatório e múltiplas rodadas para nunca salvar senha em texto puro.
 */
function fallbackHash(secret: string, saltB64: string, rounds = 5000): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  const seed = `${saltB64}:${secret}:conta-certa`;
  for (let r = 0; r < rounds; r += 1) {
    const step = `${r}:${seed}:${h1}:${h2}`;
    for (let i = 0; i < step.length; i += 1) {
      const ch = step.charCodeAt(i);
      h1 ^= ch;
      h1 = Math.imul(h1, 0x01000193);
      h2 ^= ch + ((h1 >>> 16) & 0xff);
      h2 = Math.imul(h2, 0x85ebca6b);
    }
  }
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

async function deriveAuthHashB64(
  password: string,
  salt: Uint8Array<ArrayBuffer>,
  iterations: number,
): Promise<string> {
  const enc = new TextEncoder();
  const baseKey = await window.crypto.subtle.importKey(
    'raw',
    enc.encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const bits = await window.crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
    baseKey,
    256,
  );
  return bytesToB64(new Uint8Array(bits));
}

async function deriveEncryptionKey(
  password: string,
  salt: Uint8Array<ArrayBuffer>,
  iterations: number,
): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const baseKey = await window.crypto.subtle.importKey(
    'raw',
    enc.encode(password),
    'PBKDF2',
    false,
    ['deriveKey'],
  );
  return window.crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

function readAuthRecord(): AuthRecord | null {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthRecord;
    if (!parsed || !parsed.usernameKey || !parsed.hashB64 || !parsed.saltB64) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function hasLocalAccount(): boolean {
  return readAuthRecord() !== null;
}

export function getStoredUsernameHint(): string {
  return readAuthRecord()?.username || '';
}

export function defaultFinanceData(username: string): LocalFinanceData {
  const firstName = username.trim().split(/\s+/)[0] || 'Usuário';
  return {
    household: {
      name: `Casa de ${firstName}`,
      greetingName: firstName.slice(0, 40),
      memberLabelSelf: 'Eu',
      memberLabelPartner: 'Esposa',
      savingsGoal: 1000,
    },
    bills: [],
    incomes: [],
    updatedAt: new Date().toISOString(),
  };
}

export async function createLocalAccount(
  usernameRaw: string,
  password: string,
): Promise<{ session: VaultSession; data: LocalFinanceData }> {
  const username = usernameRaw.trim();
  const usernameKey = username.toLowerCase();
  const salt = randomBytes(16);
  const encSalt = randomBytes(16);
  const saltB64 = bytesToB64(salt);
  const encSaltB64 = bytesToB64(encSalt);

  let record: AuthRecord;
  let encKey: CryptoKey | null = null;

  if (hasSubtleCrypto()) {
    const hashB64 = await deriveAuthHashB64(password, salt, PBKDF2_ITERATIONS);
    encKey = await deriveEncryptionKey(password, encSalt, PBKDF2_ITERATIONS);
    record = {
      version: 1,
      username,
      usernameKey,
      saltB64,
      encSaltB64,
      hashB64,
      iterations: PBKDF2_ITERATIONS,
      algo: 'pbkdf2-sha256',
      createdAt: new Date().toISOString(),
    };
  } else {
    const hashB64 = fallbackHash(password, saltB64);
    record = {
      version: 1,
      username,
      usernameKey,
      saltB64,
      encSaltB64,
      hashB64,
      iterations: 5000,
      algo: 'local-fallback-v1',
      createdAt: new Date().toISOString(),
    };
  }

  localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(record));
  const initialData = defaultFinanceData(username);
  const session: VaultSession = { username, encKey };
  await saveVaultData(session, initialData);
  return { session, data: initialData };
}

export async function unlockLocalAccount(
  usernameRaw: string,
  password: string,
): Promise<{ ok: true; session: VaultSession; data: LocalFinanceData } | { ok: false; error: string }> {
  const record = readAuthRecord();
  if (!record) {
    return { ok: false, error: 'Nenhuma conta criada neste aparelho ainda.' };
  }

  const candidateUser = usernameRaw.trim().toLowerCase();
  if (candidateUser !== record.usernameKey) {
    return { ok: false, error: 'Usuário ou senha incorretos.' };
  }

  let encKey: CryptoKey | null = null;
  if (record.algo === 'pbkdf2-sha256') {
    if (!hasSubtleCrypto()) {
      return {
        ok: false,
        error: 'Este navegador não suportou a descriptografia local. Abra pelo HTTPS ou app instalado.',
      };
    }
    const salt = b64ToBytes(record.saltB64);
    const computed = await deriveAuthHashB64(password, salt, record.iterations || PBKDF2_ITERATIONS);
    if (!constantTimeEqual(computed, record.hashB64)) {
      return { ok: false, error: 'Usuário ou senha incorretos.' };
    }
    encKey = await deriveEncryptionKey(
      password,
      b64ToBytes(record.encSaltB64),
      record.iterations || PBKDF2_ITERATIONS,
    );
  } else {
    const computed = fallbackHash(password, record.saltB64, record.iterations || 5000);
    if (!constantTimeEqual(computed, record.hashB64)) {
      return { ok: false, error: 'Usuário ou senha incorretos.' };
    }
  }

  const session: VaultSession = { username: record.username, encKey };
  const data = await loadVaultData(session);
  return { ok: true, session, data };
}

export async function saveVaultData(
  session: VaultSession,
  data: LocalFinanceData,
): Promise<void> {
  const payload = JSON.stringify({
    ...data,
    updatedAt: new Date().toISOString(),
  });

  if (session.encKey && hasSubtleCrypto()) {
    const iv = randomBytes(12);
    const enc = new TextEncoder();
    const cipherBuf = await window.crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      session.encKey,
      enc.encode(payload),
    );
    const envelope: EncryptedDataEnvelope = {
      encrypted: true,
      ivB64: bytesToB64(iv),
      cipherB64: bytesToB64(new Uint8Array(cipherBuf)),
    };
    localStorage.setItem(DATA_STORAGE_KEY, JSON.stringify(envelope));
    return;
  }

  localStorage.setItem(DATA_STORAGE_KEY, payload);
}

function normalizeFinanceData(raw: unknown, fallbackUsername: string): LocalFinanceData {
  const def = defaultFinanceData(fallbackUsername);
  if (!raw || typeof raw !== 'object') return def;
  const obj = raw as Partial<LocalFinanceData>;
  const hh: Partial<Household> = obj.household && typeof obj.household === 'object' ? obj.household : {};
  const bills: Bill[] = Array.isArray(obj.bills)
    ? obj.bills.filter((b): b is Bill => Boolean(b && b.id && b.name && typeof b.amount === 'number'))
    : [];
  const incomes: Income[] = Array.isArray(obj.incomes)
    ? obj.incomes
        .filter((i): i is Income => Boolean(i && i.id && i.name && typeof i.amount === 'number'))
        .map((i) => ({
          ...i,
          received: typeof i.received === 'boolean' ? i.received : true,
          receivedAt: typeof i.receivedAt === 'string' ? i.receivedAt : (i.received !== false ? getTodayISO() : ''),
          notes: typeof i.notes === 'string' ? i.notes : '',
        }))
    : [];

  return {
    household: {
      name: typeof hh.name === 'string' && hh.name.trim() ? hh.name.trim() : def.household.name,
      greetingName:
        typeof hh.greetingName === 'string' && hh.greetingName.trim()
          ? hh.greetingName.trim()
          : def.household.greetingName,
      memberLabelSelf:
        typeof hh.memberLabelSelf === 'string' && hh.memberLabelSelf.trim()
          ? hh.memberLabelSelf.trim()
          : 'Eu',
      memberLabelPartner:
        typeof hh.memberLabelPartner === 'string' && hh.memberLabelPartner.trim()
          ? hh.memberLabelPartner.trim()
          : 'Esposa',
      savingsGoal:
        typeof hh.savingsGoal === 'number' && Number.isFinite(hh.savingsGoal) && hh.savingsGoal >= 0
          ? hh.savingsGoal
          : 1000,
    },
    bills,
    incomes,
    updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : new Date().toISOString(),
  };
}

export async function loadVaultData(session: VaultSession): Promise<LocalFinanceData> {
  try {
    const raw = localStorage.getItem(DATA_STORAGE_KEY);
    if (!raw) return defaultFinanceData(session.username);

    const parsed = JSON.parse(raw) as unknown;
    if (
      parsed &&
      typeof parsed === 'object' &&
      (parsed as EncryptedDataEnvelope).encrypted === true &&
      session.encKey &&
      hasSubtleCrypto()
    ) {
      const env = parsed as EncryptedDataEnvelope;
      const plainBuf = await window.crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: b64ToBytes(env.ivB64) },
        session.encKey,
        b64ToBytes(env.cipherB64),
      );
      const plainText = new TextDecoder().decode(plainBuf);
      return normalizeFinanceData(JSON.parse(plainText), session.username);
    }

    return normalizeFinanceData(parsed, session.username);
  } catch {
    return defaultFinanceData(session.username);
  }
}

/**
 * Apaga 100% dos dados locais do Conta Certa (usado em "Esqueci minha senha").
 */
export function wipeLocalVault(): void {
  localStorage.removeItem(AUTH_STORAGE_KEY);
  localStorage.removeItem(DATA_STORAGE_KEY);
  for (const key of LEGACY_KEYS) {
    localStorage.removeItem(key);
  }
}

export function exportBackupJSON(data: LocalFinanceData): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: 'application/json;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `conta-certa-backup-${getTodayISO()}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function parseBackupJSON(rawText: string, fallbackUsername: string): LocalFinanceData {
  const parsed = JSON.parse(rawText) as unknown;
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Arquivo de backup inválido.');
  }
  return normalizeFinanceData(parsed, fallbackUsername);
}

export function buildSampleMonthData(monthKey: string): { bills: Bill[]; incomes: Income[] } {
  const todayDay = new Date().getDate();
  const soon = (offset: number) => {
    const [y, m] = monthKey.split('-').map(Number);
    const maxDay = new Date(y, m, 0).getDate();
    const d = Math.max(1, Math.min(maxDay, todayDay + offset));
    return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  };
  const uid = (p: string) =>
    `${p}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;

  const incomes: Income[] = [
    {
      id: uid('inc'),
      name: 'Salário mensal',
      amount: 4500,
      receiveDate: `${monthKey}-05`,
      monthKey,
      recipient: 'Eu',
      received: true,
      receivedAt: `${monthKey}-05`,
      recurring: true,
      notes: '',
    },
    {
      id: uid('inc'),
      name: 'Salário esposa',
      amount: 2000,
      receiveDate: `${monthKey}-05`,
      monthKey,
      recipient: 'Esposa',
      received: true,
      receivedAt: `${monthKey}-05`,
      recurring: true,
      notes: '',
    },
  ];

  const bills: Bill[] = [
    {
      id: uid('bill'),
      name: 'Aluguel',
      amount: 1200,
      dueDate: soon(4),
      monthKey,
      category: 'Casa',
      payer: 'Ambos',
      paid: false,
      paidAt: '',
      recurring: true,
      notes: '',
    },
    {
      id: uid('bill'),
      name: 'Conta de Luz',
      amount: 187.4,
      dueDate: soon(1),
      monthKey,
      category: 'Casa',
      payer: 'Eu',
      paid: false,
      paidAt: '',
      recurring: true,
      notes: '',
    },
    {
      id: uid('bill'),
      name: 'Internet Fibra',
      amount: 119.9,
      dueDate: soon(2),
      monthKey,
      category: 'Casa',
      payer: 'Eu',
      paid: false,
      paidAt: '',
      recurring: true,
      notes: '',
    },
    {
      id: uid('bill'),
      name: 'Supermercado do mês',
      amount: 680,
      dueDate: soon(5),
      monthKey,
      category: 'Alimentação',
      payer: 'Ambos',
      paid: false,
      paidAt: '',
      recurring: true,
      notes: '',
    },
    {
      id: uid('bill'),
      name: 'Fatura do cartão',
      amount: 410,
      dueDate: `${monthKey}-15`,
      monthKey,
      category: 'Cartão',
      payer: 'Esposa',
      paid: true,
      paidAt: getTodayISO(),
      recurring: false,
      notes: '',
    },
    {
      id: uid('bill'),
      name: 'Lazer em família',
      amount: 250,
      dueDate: soon(6),
      monthKey,
      category: 'Lazer',
      payer: 'Ambos',
      paid: false,
      paidAt: '',
      recurring: false,
      notes: '',
    },
  ];

  return { bills, incomes };
}
