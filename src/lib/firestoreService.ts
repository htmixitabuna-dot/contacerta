import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import {
  Bill,
  BillCategory,
  Household,
  HouseholdInvite,
  Income,
  PersonRole,
  buildDateInMonth,
  getTodayISO,
  shiftMonthKey,
} from '../types/finance';
import { db, handleFirestoreError, OperationType } from './firebase';
import { LIMITS, sanitizeText } from './validation';

function extractFirstName(user: User): string {
  const display = user.displayName?.trim();
  if (display) {
    const first = display.split(/\s+/)[0];
    if (first) return first.slice(0, LIMITS.GREETING_NAME_MAX);
  }
  return 'Inho';
}

export async function ensureUserHousehold(user: User): Promise<string> {
  const userPath = `users/${user.uid}`;
  try {
    const userRef = doc(db, 'users', user.uid);
    const userSnap = await getDoc(userRef);

    if (userSnap.exists()) {
      const activeId = String(userSnap.data().activeHouseholdId || user.uid);
      const hhSnap = await getDoc(doc(db, 'households', activeId));
      if (hhSnap.exists()) {
        return activeId;
      }
    }

    // Cria casa inicial, membro dono e ponteiro de usuário de forma atômica
    const householdId = user.uid;
    const greetingName = extractFirstName(user);
    const batch = writeBatch(db);

    batch.set(doc(db, 'households', householdId), {
      ownerId: user.uid,
      name: sanitizeText(`Casa de ${greetingName}`, LIMITS.HOUSEHOLD_NAME_MAX),
      greetingName: sanitizeText(greetingName, LIMITS.GREETING_NAME_MAX),
      memberLabelSelf: 'Eu',
      memberLabelPartner: 'Esposa',
      savingsGoal: 1000,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'households', householdId, 'members', user.uid), {
      householdId,
      uid: user.uid,
      role: 'owner',
      displayName: sanitizeText(user.displayName || greetingName, LIMITS.DISPLAY_NAME_MAX),
      inviteId: '',
      createdAt: serverTimestamp(),
    });

    batch.set(userRef, {
      uid: user.uid,
      activeHouseholdId: householdId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
    return householdId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export interface BillPayload {
  name: string;
  amount: number;
  dueDate: string;
  category: BillCategory;
  payer: PersonRole;
  paid: boolean;
  recurring: boolean;
  notes: string;
}

export async function createBill(
  householdId: string,
  userId: string,
  payload: BillPayload,
): Promise<string> {
  const newRef = doc(collection(db, 'households', householdId, 'bills'));
  const path = `households/${householdId}/bills/${newRef.id}`;
  try {
    const monthKey = payload.dueDate.slice(0, 7);
    await setDoc(newRef, {
      householdId,
      ownerId: userId,
      name: sanitizeText(payload.name, LIMITS.ITEM_NAME_MAX),
      amount: Math.round(payload.amount * 100) / 100,
      dueDate: payload.dueDate,
      monthKey,
      category: payload.category,
      payer: payload.payer,
      paid: payload.paid,
      paidAt: payload.paid ? getTodayISO() : '',
      recurring: payload.recurring,
      notes: sanitizeText(payload.notes, LIMITS.NOTES_MAX),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return newRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateBill(
  householdId: string,
  billId: string,
  payload: BillPayload,
  existingPaidAt: string,
): Promise<void> {
  const path = `households/${householdId}/bills/${billId}`;
  try {
    const monthKey = payload.dueDate.slice(0, 7);
    const paidAt = payload.paid ? existingPaidAt || getTodayISO() : '';
    await updateDoc(doc(db, 'households', householdId, 'bills', billId), {
      name: sanitizeText(payload.name, LIMITS.ITEM_NAME_MAX),
      amount: Math.round(payload.amount * 100) / 100,
      dueDate: payload.dueDate,
      monthKey,
      category: payload.category,
      payer: payload.payer,
      paid: payload.paid,
      paidAt,
      recurring: payload.recurring,
      notes: sanitizeText(payload.notes, LIMITS.NOTES_MAX),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleBillPaid(
  householdId: string,
  bill: Bill,
): Promise<void> {
  const path = `households/${householdId}/bills/${bill.id}`;
  const nextPaid = !bill.paid;
  try {
    await updateDoc(doc(db, 'households', householdId, 'bills', bill.id), {
      paid: nextPaid,
      paidAt: nextPaid ? getTodayISO() : '',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteBill(
  householdId: string,
  billId: string,
): Promise<void> {
  const path = `households/${householdId}/bills/${billId}`;
  try {
    await deleteDoc(doc(db, 'households', householdId, 'bills', billId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export interface IncomePayload {
  name: string;
  amount: number;
  receiveDate: string;
  recipient: PersonRole;
  recurring: boolean;
}

export async function createIncome(
  householdId: string,
  userId: string,
  payload: IncomePayload,
): Promise<string> {
  const newRef = doc(collection(db, 'households', householdId, 'incomes'));
  const path = `households/${householdId}/incomes/${newRef.id}`;
  try {
    await setDoc(newRef, {
      householdId,
      ownerId: userId,
      name: sanitizeText(payload.name, LIMITS.ITEM_NAME_MAX),
      amount: Math.round(payload.amount * 100) / 100,
      receiveDate: payload.receiveDate,
      monthKey: payload.receiveDate.slice(0, 7),
      recipient: payload.recipient,
      recurring: payload.recurring,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return newRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateIncome(
  householdId: string,
  incomeId: string,
  payload: IncomePayload,
): Promise<void> {
  const path = `households/${householdId}/incomes/${incomeId}`;
  try {
    await updateDoc(doc(db, 'households', householdId, 'incomes', incomeId), {
      name: sanitizeText(payload.name, LIMITS.ITEM_NAME_MAX),
      amount: Math.round(payload.amount * 100) / 100,
      receiveDate: payload.receiveDate,
      monthKey: payload.receiveDate.slice(0, 7),
      recipient: payload.recipient,
      recurring: payload.recurring,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteIncome(
  householdId: string,
  incomeId: string,
): Promise<void> {
  const path = `households/${householdId}/incomes/${incomeId}`;
  try {
    await deleteDoc(doc(db, 'households', householdId, 'incomes', incomeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function updateHouseholdSettings(
  householdId: string,
  settings: Pick<
    Household,
    'name' | 'greetingName' | 'memberLabelSelf' | 'memberLabelPartner' | 'savingsGoal'
  >,
): Promise<void> {
  const path = `households/${householdId}`;
  try {
    await updateDoc(doc(db, 'households', householdId), {
      name: sanitizeText(settings.name, LIMITS.HOUSEHOLD_NAME_MAX),
      greetingName: sanitizeText(settings.greetingName, LIMITS.GREETING_NAME_MAX),
      memberLabelSelf: sanitizeText(settings.memberLabelSelf, LIMITS.MEMBER_LABEL_MAX),
      memberLabelPartner: sanitizeText(settings.memberLabelPartner, LIMITS.MEMBER_LABEL_MAX),
      savingsGoal: Math.max(0, Math.min(LIMITS.AMOUNT_MAX, Math.round(settings.savingsGoal * 100) / 100)),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function copyRecurringBillsFromPreviousMonth(
  householdId: string,
  userId: string,
  targetMonthKey: string,
  allBills: Bill[],
): Promise<number> {
  const prevMonthKey = shiftMonthKey(targetMonthKey, -1);
  const existingNames = new Set(
    allBills
      .filter((b) => b.monthKey === targetMonthKey)
      .map((b) => b.name.toLowerCase()),
  );
  const candidates = allBills
    .filter((b) => b.monthKey === prevMonthKey && b.recurring)
    .filter((b) => !existingNames.has(b.name.toLowerCase()))
    .slice(0, 30);

  if (candidates.length === 0) return 0;

  const path = `households/${householdId}/bills`;
  try {
    const batch = writeBatch(db);
    for (const bill of candidates) {
      const ref = doc(collection(db, 'households', householdId, 'bills'));
      batch.set(ref, {
        householdId,
        ownerId: userId,
        name: sanitizeText(bill.name, LIMITS.ITEM_NAME_MAX),
        amount: bill.amount,
        dueDate: buildDateInMonth(targetMonthKey, bill.dueDate),
        monthKey: targetMonthKey,
        category: bill.category,
        payer: bill.payer,
        paid: false,
        paidAt: '',
        recurring: true,
        notes: sanitizeText(bill.notes, LIMITS.NOTES_MAX),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
    return candidates.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function copyRecurringIncomesFromPreviousMonth(
  householdId: string,
  userId: string,
  targetMonthKey: string,
  allIncomes: Income[],
): Promise<number> {
  const prevMonthKey = shiftMonthKey(targetMonthKey, -1);
  const existingNames = new Set(
    allIncomes
      .filter((i) => i.monthKey === targetMonthKey)
      .map((i) => i.name.toLowerCase()),
  );
  const candidates = allIncomes
    .filter((i) => i.monthKey === prevMonthKey && i.recurring)
    .filter((i) => !existingNames.has(i.name.toLowerCase()))
    .slice(0, 15);

  if (candidates.length === 0) return 0;

  const path = `households/${householdId}/incomes`;
  try {
    const batch = writeBatch(db);
    for (const inc of candidates) {
      const ref = doc(collection(db, 'households', householdId, 'incomes'));
      batch.set(ref, {
        householdId,
        ownerId: userId,
        name: sanitizeText(inc.name, LIMITS.ITEM_NAME_MAX),
        amount: inc.amount,
        receiveDate: buildDateInMonth(targetMonthKey, inc.receiveDate),
        monthKey: targetMonthKey,
        recipient: inc.recipient,
        recurring: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
    return candidates.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

/**
 * Carrega um exemplo inicial compacto (9 documentos no total: 2 entradas + 7 contas)
 * exclusivamente quando o usuário clica no botão "Carregar exemplo".
 */
export async function seedSampleMonth(
  householdId: string,
  userId: string,
  monthKey: string,
): Promise<void> {
  const path = `households/${householdId}`;
  const todayDay = new Date().getDate();
  const soon = (offset: number) => {
    const [y, m] = monthKey.split('-').map(Number);
    const maxDay = new Date(y, m, 0).getDate();
    const d = Math.max(1, Math.min(maxDay, todayDay + offset));
    return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  };

  try {
    const batch = writeBatch(db);

    const sampleIncomes: IncomePayload[] = [
      { name: 'Salário mensal', amount: 4800, receiveDate: `${monthKey}-05`, recipient: 'Eu', recurring: true },
      { name: 'Salário esposa', amount: 3200, receiveDate: `${monthKey}-05`, recipient: 'Esposa', recurring: true },
    ];

    for (const inc of sampleIncomes) {
      const ref = doc(collection(db, 'households', householdId, 'incomes'));
      batch.set(ref, {
        householdId,
        ownerId: userId,
        name: inc.name,
        amount: inc.amount,
        receiveDate: inc.receiveDate,
        monthKey,
        recipient: inc.recipient,
        recurring: inc.recurring,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    const sampleBills: BillPayload[] = [
      { name: 'Aluguel', amount: 1800, dueDate: `${monthKey}-10`, category: 'Casa', payer: 'Ambos', paid: true, recurring: true, notes: '' },
      { name: 'Energia elétrica (Luz)', amount: 245.8, dueDate: soon(2), category: 'Casa', payer: 'Eu', paid: false, recurring: true, notes: 'Débito automático' },
      { name: 'Internet fibra', amount: 119.9, dueDate: soon(4), category: 'Casa', payer: 'Eu', paid: false, recurring: true, notes: '' },
      { name: 'Supermercado do mês', amount: 1280, dueDate: soon(5), category: 'Alimentação', payer: 'Ambos', paid: false, recurring: true, notes: 'Compra principal' },
      { name: 'Fatura do cartão', amount: 960, dueDate: soon(3), category: 'Cartão', payer: 'Esposa', paid: false, recurring: false, notes: 'Fechamento dia 20' },
      { name: 'Combustível', amount: 420, dueDate: `${monthKey}-18`, category: 'Transporte', payer: 'Eu', paid: true, recurring: true, notes: '' },
      { name: 'Cinema e jantar em família', amount: 260, dueDate: soon(6), category: 'Lazer', payer: 'Ambos', paid: false, recurring: false, notes: 'Fim de semana' },
    ];

    for (const bill of sampleBills) {
      const ref = doc(collection(db, 'households', householdId, 'bills'));
      batch.set(ref, {
        householdId,
        ownerId: userId,
        name: bill.name,
        amount: bill.amount,
        dueDate: bill.dueDate,
        monthKey,
        category: bill.category,
        payer: bill.payer,
        paid: bill.paid,
        paidAt: bill.paid ? getTodayISO() : '',
        recurring: bill.recurring,
        notes: bill.notes,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function createPartnerInvite(
  household: Household,
  userId: string,
  invitedEmail: string,
): Promise<string> {
  const newRef = doc(collection(db, 'householdInvites'));
  const path = `householdInvites/${newRef.id}`;
  try {
    await setDoc(newRef, {
      householdId: household.id,
      householdName: sanitizeText(household.name, LIMITS.HOUSEHOLD_NAME_MAX),
      invitedByUid: userId,
      invitedEmail: invitedEmail.trim().toLowerCase().slice(0, LIMITS.EMAIL_MAX),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return newRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function acceptPartnerInvite(
  invite: HouseholdInvite,
  user: User,
): Promise<string> {
  const path = `householdInvites/${invite.id}`;
  try {
    const batch = writeBatch(db);

    batch.set(doc(db, 'households', invite.householdId, 'members', user.uid), {
      householdId: invite.householdId,
      uid: user.uid,
      role: 'partner',
      displayName: sanitizeText(user.displayName || 'Parceiro(a)', LIMITS.DISPLAY_NAME_MAX),
      inviteId: invite.id,
      createdAt: serverTimestamp(),
    });

    batch.update(doc(db, 'householdInvites', invite.id), {
      status: 'accepted',
      updatedAt: serverTimestamp(),
    });

    batch.update(doc(db, 'users', user.uid), {
      activeHouseholdId: invite.householdId,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
    return invite.householdId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function revokePartnerInvite(inviteId: string): Promise<void> {
  const path = `householdInvites/${inviteId}`;
  try {
    await updateDoc(doc(db, 'householdInvites', inviteId), {
      status: 'revoked',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function leaveSharedHousehold(
  sharedHouseholdId: string,
  user: User,
): Promise<string> {
  const path = `users/${user.uid}`;
  try {
    const ownRef = doc(db, 'households', user.uid);
    const ownSnap = await getDoc(ownRef);
    const batch = writeBatch(db);

    if (!ownSnap.exists()) {
      const greetingName = extractFirstName(user);
      batch.set(ownRef, {
        ownerId: user.uid,
        name: sanitizeText(`Casa de ${greetingName}`, LIMITS.HOUSEHOLD_NAME_MAX),
        greetingName: sanitizeText(greetingName, LIMITS.GREETING_NAME_MAX),
        memberLabelSelf: 'Eu',
        memberLabelPartner: 'Esposa',
        savingsGoal: 1000,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'households', user.uid, 'members', user.uid), {
        householdId: user.uid,
        uid: user.uid,
        role: 'owner',
        displayName: sanitizeText(user.displayName || greetingName, LIMITS.DISPLAY_NAME_MAX),
        inviteId: '',
        createdAt: serverTimestamp(),
      });
    }

    batch.update(doc(db, 'users', user.uid), {
      activeHouseholdId: user.uid,
      updatedAt: serverTimestamp(),
    });

    batch.delete(doc(db, 'households', sharedHouseholdId, 'members', user.uid));

    await batch.commit();
    return user.uid;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
