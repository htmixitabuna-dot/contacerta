import { useEffect, useMemo, useState } from 'react';
import {
  Home,
  MoreHorizontal,
  PieChart as PieChartIcon,
  Plus,
  ReceiptText,
} from 'lucide-react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import {
  Bill,
  Household,
  HouseholdInvite,
  Income,
  TabId,
  getCurrentMonthKey,
  shiftMonthKey,
} from './types/finance';
import {
  auth,
  db,
  getFriendlyErrorMessage,
  googleProvider,
  handleFirestoreError,
  OperationType,
  testConnection,
} from './lib/firebase';
import {
  acceptPartnerInvite,
  BillPayload,
  copyRecurringBillsFromPreviousMonth,
  copyRecurringIncomesFromPreviousMonth,
  createBill,
  createIncome,
  createPartnerInvite,
  deleteBill,
  deleteIncome,
  ensureUserHousehold,
  IncomePayload,
  leaveSharedHousehold,
  revokePartnerInvite,
  seedSampleMonth,
  toggleBillPaid,
  updateBill,
  updateHouseholdSettings,
  updateIncome,
} from './lib/firestoreService';
import { ErrorBoundary } from './components/ErrorBoundary';
import { WelcomeScreen } from './components/WelcomeScreen';
import { DashboardView } from './components/DashboardView';
import { BillsView } from './components/BillsView';
import { IncomesView } from './components/IncomesView';
import { FamilyView } from './components/FamilyView';
import { ExpensesView } from './components/ExpensesView';
import { BillFormSheet } from './components/BillFormSheet';
import { IncomeFormSheet } from './components/IncomeFormSheet';
import { ContaCertaLogo } from './components/BrandMark';

const DESKTOP_NAV: { id: TabId; label: string }[] = [
  { id: 'inicio', label: 'Início' },
  { id: 'contas', label: 'Contas' },
  { id: 'gastos', label: 'Gastos' },
  { id: 'entradas', label: 'Entradas' },
  { id: 'familia', label: 'Mais' },
];

function ContaCertaApp() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [householdId, setHouseholdId] = useState<string | null>(null);
  const [household, setHousehold] = useState<Household | null>(null);
  const [bills, setBills] = useState<Bill[]>([]);
  const [incomes, setIncomes] = useState<Income[]>([]);
  const [sentInvites, setSentInvites] = useState<HouseholdInvite[]>([]);
  const [receivedInvites, setReceivedInvites] = useState<HouseholdInvite[]>([]);
  const [dataLoading, setDataLoading] = useState(false);

  const [activeTab, setActiveTab] = useState<TabId>('inicio');
  const [monthKey, setMonthKey] = useState<string>(getCurrentMonthKey());

  const [billSheetOpen, setBillSheetOpen] = useState(false);
  const [editingBill, setEditingBill] = useState<Bill | null>(null);
  const [incomeSheetOpen, setIncomeSheetOpen] = useState(false);
  const [editingIncome, setEditingIncome] = useState<Income | null>(null);
  const [seeding, setSeeding] = useState(false);

  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
  };

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Teste de conexão inicial
  useEffect(() => {
    void testConnection();
  }, []);

  // Gate de autenticação
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setHouseholdId(null);
        setHousehold(null);
        setBills([]);
        setIncomes([]);
        setSentInvites([]);
        setReceivedInvites([]);
        return;
      }

      setDataLoading(true);
      try {
        const hid = await ensureUserHousehold(nextUser);
        setHouseholdId(hid);
      } catch (err) {
        showToast(getFriendlyErrorMessage(err));
      } finally {
        setDataLoading(false);
      }
    });
    return unsub;
  }, []);

  // Listeners Firestore da casa ativa (somente após auth pronto)
  const uid = user?.uid ?? null;
  const userEmailLower = user?.email?.toLowerCase() ?? null;

  useEffect(() => {
    if (!authReady || !uid || !householdId) return;

    const hhPath = `households/${householdId}`;
    const unsubHH = onSnapshot(
      doc(db, 'households', householdId),
      (snap) => {
        if (!snap.exists()) {
          setHousehold(null);
          return;
        }
        const d = snap.data();
        setHousehold({
          id: snap.id,
          ownerId: String(d.ownerId),
          name: String(d.name),
          greetingName: String(d.greetingName),
          memberLabelSelf: String(d.memberLabelSelf || 'Eu'),
          memberLabelPartner: String(d.memberLabelPartner || 'Esposa'),
          savingsGoal: Number(d.savingsGoal || 0),
          createdAt: d.createdAt,
          updatedAt: d.updatedAt,
        });
      },
      (error) => handleFirestoreError(error, OperationType.GET, hhPath),
    );

    const billsPath = `households/${householdId}/bills`;
    const billsQuery = query(
      collection(db, 'households', householdId, 'bills'),
      where('householdId', '==', householdId),
      limit(300),
    );
    const unsubBills = onSnapshot(
      billsQuery,
      (snap) => {
        const next: Bill[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            householdId: String(d.householdId),
            ownerId: String(d.ownerId),
            name: String(d.name),
            amount: Number(d.amount),
            dueDate: String(d.dueDate),
            monthKey: String(d.monthKey),
            category: d.category,
            payer: d.payer,
            paid: Boolean(d.paid),
            paidAt: String(d.paidAt || ''),
            recurring: Boolean(d.recurring),
            notes: String(d.notes || ''),
            createdAt: d.createdAt,
            updatedAt: d.updatedAt,
          };
        });
        setBills(next);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, billsPath),
    );

    const incomesPath = `households/${householdId}/incomes`;
    const incomesQuery = query(
      collection(db, 'households', householdId, 'incomes'),
      where('householdId', '==', householdId),
      limit(150),
    );
    const unsubIncomes = onSnapshot(
      incomesQuery,
      (snap) => {
        const next: Income[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            householdId: String(d.householdId),
            ownerId: String(d.ownerId),
            name: String(d.name),
            amount: Number(d.amount),
            receiveDate: String(d.receiveDate),
            monthKey: String(d.monthKey),
            recipient: d.recipient,
            recurring: Boolean(d.recurring),
            createdAt: d.createdAt,
            updatedAt: d.updatedAt,
          };
        });
        setIncomes(next);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, incomesPath),
    );

    return () => {
      unsubHH();
      unsubBills();
      unsubIncomes();
    };
  }, [authReady, uid, householdId]);

  // Listeners de convites (enviados e recebidos)
  useEffect(() => {
    if (!authReady || !uid || !userEmailLower) return;

    const sentQuery = query(
      collection(db, 'householdInvites'),
      where('invitedByUid', '==', uid),
      limit(20),
    );
    const unsubSent = onSnapshot(
      sentQuery,
      (snap) => {
        setSentInvites(
          snap.docs.map((d) => ({
            id: d.id,
            householdId: String(d.data().householdId),
            householdName: String(d.data().householdName),
            invitedByUid: String(d.data().invitedByUid),
            invitedEmail: String(d.data().invitedEmail),
            status: d.data().status,
          })),
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'householdInvites'),
    );

    const recQuery = query(
      collection(db, 'householdInvites'),
      where('invitedEmail', '==', userEmailLower),
      limit(20),
    );
    const unsubRec = onSnapshot(
      recQuery,
      (snap) => {
        setReceivedInvites(
          snap.docs.map((d) => ({
            id: d.id,
            householdId: String(d.data().householdId),
            householdName: String(d.data().householdName),
            invitedByUid: String(d.data().invitedByUid),
            invitedEmail: String(d.data().invitedEmail),
            status: d.data().status,
          })),
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'householdInvites'),
    );

    return () => {
      unsubSent();
      unsubRec();
    };
  }, [authReady, uid, userEmailLower]);

  const monthBills = useMemo(
    () => bills.filter((b) => b.monthKey === monthKey),
    [bills, monthKey],
  );

  const monthIncomes = useMemo(
    () => incomes.filter((i) => i.monthKey === monthKey),
    [incomes, monthKey],
  );

  const prevMonthRecurringBillsCount = useMemo(() => {
    const prevKey = shiftMonthKey(monthKey, -1);
    const currentNames = new Set(monthBills.map((b) => b.name.toLowerCase()));
    return bills.filter(
      (b) => b.monthKey === prevKey && b.recurring && !currentNames.has(b.name.toLowerCase()),
    ).length;
  }, [bills, monthBills, monthKey]);

  const prevMonthRecurringIncomesCount = useMemo(() => {
    const prevKey = shiftMonthKey(monthKey, -1);
    const currentNames = new Set(monthIncomes.map((i) => i.name.toLowerCase()));
    return incomes.filter(
      (i) => i.monthKey === prevKey && i.recurring && !currentNames.has(i.name.toLowerCase()),
    ).length;
  }, [incomes, monthIncomes, monthKey]);

  const handleSignIn = async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(getFriendlyErrorMessage(err));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      setActiveTab('inicio');
    } catch (err) {
      showToast(getFriendlyErrorMessage(err));
    }
  };

  const handleChangeMonth = (delta: number) => {
    setMonthKey((prev) => shiftMonthKey(prev, delta));
  };

  const handleSubmitBill = async (payload: BillPayload, editing: Bill | null) => {
    if (!householdId || !user) return;
    if (editing) {
      await updateBill(householdId, editing.id, payload, editing.paidAt);
      showToast('Conta atualizada.');
    } else {
      await createBill(householdId, user.uid, payload);
      showToast('Conta adicionada.');
      setMonthKey(payload.dueDate.slice(0, 7));
    }
  };

  const handleTogglePaid = async (bill: Bill) => {
    if (!householdId) return;
    try {
      await toggleBillPaid(householdId, bill);
      showToast(bill.paid ? 'Conta reaberta como pendente.' : 'Conta marcada como paga.');
    } catch (err) {
      showToast(getFriendlyErrorMessage(err));
    }
  };

  const handleDeleteBill = async (billId: string) => {
    if (!householdId) return;
    try {
      await deleteBill(householdId, billId);
      showToast('Conta excluída.');
    } catch (err) {
      showToast(getFriendlyErrorMessage(err));
    }
  };

  const handleSubmitIncome = async (payload: IncomePayload, editing: Income | null) => {
    if (!householdId || !user) return;
    if (editing) {
      await updateIncome(householdId, editing.id, payload);
      showToast('Entrada atualizada.');
    } else {
      await createIncome(householdId, user.uid, payload);
      showToast('Entrada adicionada.');
      setMonthKey(payload.receiveDate.slice(0, 7));
    }
  };

  const handleDeleteIncome = async (incomeId: string) => {
    if (!householdId) return;
    try {
      await deleteIncome(householdId, incomeId);
      showToast('Entrada excluída.');
    } catch (err) {
      showToast(getFriendlyErrorMessage(err));
    }
  };

  const handleCopyBills = async () => {
    if (!householdId || !user) return;
    try {
      const count = await copyRecurringBillsFromPreviousMonth(householdId, user.uid, monthKey, bills);
      showToast(count > 0 ? `${count} contas fixas copiadas.` : 'Nenhuma conta fixa nova para copiar.');
    } catch (err) {
      showToast(getFriendlyErrorMessage(err));
    }
  };

  const handleCopyIncomes = async () => {
    if (!householdId || !user) return;
    try {
      const count = await copyRecurringIncomesFromPreviousMonth(householdId, user.uid, monthKey, incomes);
      showToast(count > 0 ? `${count} entradas fixas copiadas.` : 'Nenhuma renda fixa nova para copiar.');
    } catch (err) {
      showToast(getFriendlyErrorMessage(err));
    }
  };

  const handleSeedSample = async () => {
    if (!householdId || !user) return;
    setSeeding(true);
    try {
      await seedSampleMonth(householdId, user.uid, monthKey);
      showToast('Exemplo carregado! Fique à vontade para editar.');
    } catch (err) {
      showToast(getFriendlyErrorMessage(err));
    } finally {
      setSeeding(false);
    }
  };

  const handleSaveSettings = async (settings: {
    name: string;
    greetingName: string;
    memberLabelSelf: string;
    memberLabelPartner: string;
    savingsGoal: number;
  }) => {
    if (!householdId) return;
    await updateHouseholdSettings(householdId, settings);
    showToast('Ajustes da casa salvos.');
  };

  const handleSendInvite = async (email: string) => {
    if (!household || !user) return;
    await createPartnerInvite(household, user.uid, email);
    showToast('Convite enviado com sucesso.');
  };

  const handleAcceptInvite = async (invite: HouseholdInvite) => {
    if (!user) return;
    try {
      const newHid = await acceptPartnerInvite(invite, user);
      setHouseholdId(newHid);
      showToast(`Você entrou na casa ${invite.householdName}.`);
    } catch (err) {
      showToast(getFriendlyErrorMessage(err));
    }
  };

  const handleRevokeInvite = async (inviteId: string) => {
    try {
      await revokePartnerInvite(inviteId);
      showToast('Convite cancelado.');
    } catch (err) {
      showToast(getFriendlyErrorMessage(err));
    }
  };

  const handleLeaveHousehold = async () => {
    if (!householdId || !user) return;
    try {
      const ownHid = await leaveSharedHousehold(householdId, user);
      setHouseholdId(ownHid);
      showToast('Você voltou para sua casa individual.');
    } catch (err) {
      showToast(getFriendlyErrorMessage(err));
    }
  };

  if (!authReady || (user && dataLoading && !household)) {
    return (
      <div className="min-h-screen bg-[#F4F6F5] flex items-center justify-center p-6">
        <div className="text-center">
          <p className="font-display text-2xl font-extrabold text-[#0B3D2E]">Conta Certa</p>
          <p className="text-sm text-[#52635D] mt-2">Carregando sua casa...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <WelcomeScreen
        onSignIn={handleSignIn}
        loading={authLoading}
        error={authError}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F8F6] flex flex-col">
      {/* Top Bar no desktop (no mobile a saudação e logo ficam direto no topo do início como no mockup) */}
      <header className="hidden md:block sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-md border-b border-[#E2ECE6]">
        <div className="w-full max-w-6xl mx-auto px-6 lg:px-8 h-full flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setActiveTab('inicio')}
            className="cursor-pointer shrink-0"
            aria-label="Ir para o início"
          >
            <ContaCertaLogo compact />
          </button>

          <nav className="flex items-center gap-7" aria-label="Navegação principal">
            {DESKTOP_NAV.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1.5 text-sm font-semibold whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                    active
                      ? 'text-[#0B3D2E] border-[#8BEA12]'
                      : 'text-[#5C6E67] border-transparent hover:text-[#0B3D2E]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={() => {
              setEditingBill(null);
              setBillSheetOpen(true);
            }}
            className="min-h-[42px] px-4 rounded-xl bg-[#0B3D2E] text-white text-sm font-semibold flex items-center gap-1.5 hover:bg-[#11573E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4 text-[#A3F318]" />
            Nova Conta
          </button>
        </div>
      </header>

      {/* Conteúdo principal */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6 pb-28 md:pb-12">
        {activeTab === 'inicio' && (
          <DashboardView
            household={household}
            userPhotoURL={user.photoURL}
            monthKey={monthKey}
            onChangeMonth={handleChangeMonth}
            bills={monthBills}
            incomes={monthIncomes}
            onTogglePaid={handleTogglePaid}
            onOpenNewBill={() => {
              setEditingBill(null);
              setBillSheetOpen(true);
            }}
            onOpenNewIncome={() => {
              setEditingIncome(null);
              setIncomeSheetOpen(true);
            }}
            onGoToBills={() => setActiveTab('contas')}
            onGoToExpenses={() => setActiveTab('gastos')}
            onSeedSample={handleSeedSample}
            seeding={seeding}
            isCurrentMonthEmpty={monthBills.length === 0 && monthIncomes.length === 0}
          />
        )}

        {activeTab === 'contas' && (
          <BillsView
            household={household}
            monthKey={monthKey}
            onChangeMonth={handleChangeMonth}
            bills={monthBills}
            prevMonthRecurringCount={prevMonthRecurringBillsCount}
            onOpenNewBill={() => {
              setEditingBill(null);
              setBillSheetOpen(true);
            }}
            onEditBill={(bill) => {
              setEditingBill(bill);
              setBillSheetOpen(true);
            }}
            onTogglePaid={handleTogglePaid}
            onDeleteBill={handleDeleteBill}
            onCopyRecurring={handleCopyBills}
            onSeedSample={handleSeedSample}
            seeding={seeding}
          />
        )}

        {activeTab === 'gastos' && (
          <ExpensesView
            household={household}
            monthKey={monthKey}
            onChangeMonth={handleChangeMonth}
            bills={monthBills}
            allBills={bills}
            allIncomes={incomes}
            onOpenNewBill={() => {
              setEditingBill(null);
              setBillSheetOpen(true);
            }}
          />
        )}

        {activeTab === 'entradas' && (
          <IncomesView
            household={household}
            monthKey={monthKey}
            onChangeMonth={handleChangeMonth}
            incomes={monthIncomes}
            prevMonthRecurringCount={prevMonthRecurringIncomesCount}
            onOpenNewIncome={() => {
              setEditingIncome(null);
              setIncomeSheetOpen(true);
            }}
            onEditIncome={(income) => {
              setEditingIncome(income);
              setIncomeSheetOpen(true);
            }}
            onDeleteIncome={handleDeleteIncome}
            onCopyRecurring={handleCopyIncomes}
          />
        )}

        {activeTab === 'familia' && household && (
          <FamilyView
            user={user}
            household={household}
            monthKey={monthKey}
            allBills={bills}
            allIncomes={incomes}
            sentInvites={sentInvites}
            receivedInvites={receivedInvites}
            onSaveSettings={handleSaveSettings}
            onSendInvite={handleSendInvite}
            onAcceptInvite={handleAcceptInvite}
            onRevokeInvite={handleRevokeInvite}
            onLeaveHousehold={handleLeaveHousehold}
            onSignOut={handleSignOut}
            onGoToIncomes={() => setActiveTab('entradas')}
          />
        )}
      </main>

      {/* Navegação inferior fixa no celular (5 posições com botão + central em verde limão como no mockup) */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#E4ECE7] pb-safe shadow-[0_-4px_20px_rgba(11,61,46,0.06)]"
        aria-label="Navegação inferior"
      >
        <div className="grid grid-cols-5 h-[68px] items-center px-1">
          <button
            type="button"
            onClick={() => setActiveTab('inicio')}
            className="flex flex-col items-center justify-center gap-0.5 cursor-pointer"
          >
            <span
              className={`px-3.5 py-1 rounded-full transition-colors ${
                activeTab === 'inicio' ? 'bg-[#E5F9B8] text-[#0B3D2E]' : 'text-[#5C6E67]'
              }`}
            >
              <Home className="w-5 h-5" strokeWidth={activeTab === 'inicio' ? 2.4 : 1.9} />
            </span>
            <span className={`text-[11px] leading-tight ${activeTab === 'inicio' ? 'font-bold text-[#0B3D2E]' : 'font-medium text-[#5C6E67]'}`}>
              Início
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('contas')}
            className="flex flex-col items-center justify-center gap-0.5 cursor-pointer"
          >
            <span
              className={`px-3.5 py-1 rounded-full transition-colors ${
                activeTab === 'contas' ? 'bg-[#E5F9B8] text-[#0B3D2E]' : 'text-[#5C6E67]'
              }`}
            >
              <ReceiptText className="w-5 h-5" strokeWidth={activeTab === 'contas' ? 2.4 : 1.9} />
            </span>
            <span className={`text-[11px] leading-tight ${activeTab === 'contas' ? 'font-bold text-[#0B3D2E]' : 'font-medium text-[#5C6E67]'}`}>
              Contas
            </span>
          </button>

          <div className="flex items-center justify-center">
            <button
              type="button"
              onClick={() => {
                setEditingBill(null);
                setBillSheetOpen(true);
              }}
              aria-label="Nova conta"
              className="w-14 h-14 -mt-5 rounded-full bg-gradient-to-br from-[#B5FF26] to-[#7BE010] text-[#0B3D2E] shadow-[0_6px_18px_rgba(123,224,16,0.45)] flex items-center justify-center active:scale-95 transition-transform cursor-pointer border-4 border-white"
            >
              <Plus className="w-7 h-7" strokeWidth={2.5} />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setActiveTab('gastos')}
            className="flex flex-col items-center justify-center gap-0.5 cursor-pointer"
          >
            <span
              className={`px-3.5 py-1 rounded-full transition-colors ${
                activeTab === 'gastos' ? 'bg-[#E5F9B8] text-[#0B3D2E]' : 'text-[#5C6E67]'
              }`}
            >
              <PieChartIcon className="w-5 h-5" strokeWidth={activeTab === 'gastos' ? 2.4 : 1.9} />
            </span>
            <span className={`text-[11px] leading-tight ${activeTab === 'gastos' ? 'font-bold text-[#0B3D2E]' : 'font-medium text-[#5C6E67]'}`}>
              Gastos
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('familia')}
            className="flex flex-col items-center justify-center gap-0.5 cursor-pointer"
          >
            <span
              className={`px-3.5 py-1 rounded-full transition-colors ${
                activeTab === 'familia' || activeTab === 'entradas'
                  ? 'bg-[#E5F9B8] text-[#0B3D2E]'
                  : 'text-[#5C6E67]'
              }`}
            >
              <MoreHorizontal className="w-5 h-5" strokeWidth={activeTab === 'familia' || activeTab === 'entradas' ? 2.4 : 1.9} />
            </span>
            <span className={`text-[11px] leading-tight ${activeTab === 'familia' || activeTab === 'entradas' ? 'font-bold text-[#0B3D2E]' : 'font-medium text-[#5C6E67]'}`}>
              Mais
            </span>
          </button>
        </div>
      </nav>

      {/* Toast simples de confirmação */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-2xl bg-[#0B3D2E] text-white text-sm font-medium shadow-lg whitespace-nowrap max-w-[92vw] truncate"
        >
          {toast}
        </div>
      )}

      {/* Formulários */}
      <BillFormSheet
        open={billSheetOpen}
        onClose={() => {
          setBillSheetOpen(false);
          setEditingBill(null);
        }}
        onSubmit={handleSubmitBill}
        editingBill={editingBill}
        defaultMonthKey={monthKey}
        household={household}
      />

      <IncomeFormSheet
        open={incomeSheetOpen}
        onClose={() => {
          setIncomeSheetOpen(false);
          setEditingIncome(null);
        }}
        onSubmit={handleSubmitIncome}
        editingIncome={editingIncome}
        defaultMonthKey={monthKey}
        household={household}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ContaCertaApp />
    </ErrorBoundary>
  );
}
