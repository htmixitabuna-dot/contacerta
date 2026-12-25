import { useEffect, useMemo, useState } from 'react';
import {
  Home,
  LogOut,
  MoreHorizontal,
  PieChart as PieChartIcon,
  Plus,
  ReceiptText,
} from 'lucide-react';
import {
  Bill,
  Household,
  Income,
  LocalFinanceData,
  TabId,
  buildDateInMonth,
  createLocalId,
  getCurrentMonthKey,
  getTodayISO,
  shiftMonthKey,
} from './types/finance';
import {
  buildSampleMonthData,
  createLocalAccount,
  getStoredUsernameHint,
  hasLocalAccount,
  saveVaultData,
  unlockLocalAccount,
  VaultSession,
  wipeLocalVault,
} from './lib/localVault';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LocalAuthScreen } from './components/LocalAuthScreen';
import { DashboardView } from './components/DashboardView';
import { BillsView } from './components/BillsView';
import { IncomesView } from './components/IncomesView';
import { ExpensesView } from './components/ExpensesView';
import { FamilyView } from './components/FamilyView';
import { BillFormPayload, BillFormSheet } from './components/BillFormSheet';
import { IncomeFormPayload, IncomeFormSheet } from './components/IncomeFormSheet';
import { ContaCertaLogo } from './components/BrandMark';

const DESKTOP_NAV: { id: TabId; label: string }[] = [
  { id: 'inicio', label: 'Início' },
  { id: 'contas', label: 'Contas' },
  { id: 'gastos', label: 'Gastos' },
  { id: 'entradas', label: 'Receber' },
  { id: 'mais', label: 'Mais' },
];

function ContaCertaApp() {
  // Sessão fica APENAS em memória: toda vez que abrir o app, exige login e senha
  const [accountExists, setAccountExists] = useState<boolean>(() => hasLocalAccount());
  const [usernameHint, setUsernameHint] = useState<string>(() => getStoredUsernameHint());
  const [session, setSession] = useState<VaultSession | null>(null);
  const [data, setData] = useState<LocalFinanceData | null>(null);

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
    const t = window.setTimeout(() => setToast(null), 3000);
    return () => window.clearTimeout(t);
  }, [toast]);

  const persistUpdate = async (updater: (prev: LocalFinanceData) => LocalFinanceData) => {
    if (!session || !data) return;
    const next = updater(data);
    next.updatedAt = new Date().toISOString();
    setData(next);
    await saveVaultData(session, next);
  };

  const handleCreateAccount = async (username: string, password: string) => {
    const created = await createLocalAccount(username, password);
    setAccountExists(true);
    setUsernameHint(username);
    setSession(created.session);
    setData(created.data);
    setActiveTab('inicio');
    showToast('Conta local criada com sucesso!');
  };

  const handleLogin = async (username: string, password: string): Promise<string | null> => {
    const result = await unlockLocalAccount(username, password);
    if (!result.ok) {
      return result.error;
    }
    setSession(result.session);
    setData(result.data);
    setUsernameHint(result.session.username);
    setActiveTab('inicio');
    return null;
  };

  const handleSignOut = () => {
    setSession(null);
    setData(null);
    setBillSheetOpen(false);
    setIncomeSheetOpen(false);
    setEditingBill(null);
    setEditingIncome(null);
    setActiveTab('inicio');
    setAccountExists(hasLocalAccount());
    setUsernameHint(getStoredUsernameHint());
  };

  const handleForgotPasswordReset = () => {
    wipeLocalVault();
    setSession(null);
    setData(null);
    setBillSheetOpen(false);
    setIncomeSheetOpen(false);
    setEditingBill(null);
    setEditingIncome(null);
    setAccountExists(false);
    setUsernameHint('');
    setActiveTab('inicio');
    showToast('Dados locais apagados. Crie um novo usuário e senha.');
  };

  const bills = data?.bills ?? [];
  const incomes = data?.incomes ?? [];
  const household = data?.household ?? null;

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

  const handleChangeMonth = (delta: number) => {
    setMonthKey((prev) => shiftMonthKey(prev, delta));
  };

  const handleSubmitBill = async (payload: BillFormPayload, editing: Bill | null) => {
    const nextMonth = payload.dueDate.slice(0, 7);
    if (editing) {
      await persistUpdate((prev) => ({
        ...prev,
        bills: prev.bills.map((b) =>
          b.id === editing.id
            ? {
                ...b,
                name: payload.name,
                amount: payload.amount,
                dueDate: payload.dueDate,
                monthKey: nextMonth,
                category: payload.category,
                payer: payload.payer,
                paid: payload.paid,
                paidAt: payload.paid ? b.paidAt || getTodayISO() : '',
                recurring: payload.recurring,
                notes: payload.notes,
              }
            : b,
        ),
      }));
      showToast('Conta atualizada.');
    } else {
      const newBill: Bill = {
        id: createLocalId('bill'),
        name: payload.name,
        amount: payload.amount,
        dueDate: payload.dueDate,
        monthKey: nextMonth,
        category: payload.category,
        payer: payload.payer,
        paid: payload.paid,
        paidAt: payload.paid ? getTodayISO() : '',
        recurring: payload.recurring,
        notes: payload.notes,
      };
      await persistUpdate((prev) => ({
        ...prev,
        bills: [...prev.bills, newBill],
      }));
      setMonthKey(nextMonth);
      showToast('Conta adicionada.');
    }
  };

  const handleToggleBillPaid = async (bill: Bill) => {
    const nextPaid = !bill.paid;
    await persistUpdate((prev) => ({
      ...prev,
      bills: prev.bills.map((b) =>
        b.id === bill.id
          ? { ...b, paid: nextPaid, paidAt: nextPaid ? getTodayISO() : '' }
          : b,
      ),
    }));
    showToast(nextPaid ? 'Conta marcada como paga.' : 'Conta reaberta como não paga.');
  };

  const handleDeleteBill = async (billId: string) => {
    await persistUpdate((prev) => ({
      ...prev,
      bills: prev.bills.filter((b) => b.id !== billId),
    }));
    showToast('Conta excluída.');
  };

  const handleSubmitIncome = async (payload: IncomeFormPayload, editing: Income | null) => {
    const nextMonth = payload.receiveDate.slice(0, 7);
    if (editing) {
      await persistUpdate((prev) => ({
        ...prev,
        incomes: prev.incomes.map((i) =>
          i.id === editing.id
            ? {
                ...i,
                name: payload.name,
                amount: payload.amount,
                receiveDate: payload.receiveDate,
                monthKey: nextMonth,
                recipient: payload.recipient,
                received: payload.received,
                receivedAt: payload.received ? i.receivedAt || getTodayISO() : '',
                recurring: payload.recurring,
                notes: payload.notes,
              }
            : i,
        ),
      }));
      showToast('Entrada atualizada.');
    } else {
      const newInc: Income = {
        id: createLocalId('inc'),
        name: payload.name,
        amount: payload.amount,
        receiveDate: payload.receiveDate,
        monthKey: nextMonth,
        recipient: payload.recipient,
        received: payload.received,
        receivedAt: payload.received ? getTodayISO() : '',
        recurring: payload.recurring,
        notes: payload.notes,
      };
      await persistUpdate((prev) => ({
        ...prev,
        incomes: [...prev.incomes, newInc],
      }));
      setMonthKey(nextMonth);
      showToast('Entrada adicionada.');
    }
  };

  const handleToggleIncomeReceived = async (inc: Income) => {
    const nextReceived = !inc.received;
    await persistUpdate((prev) => ({
      ...prev,
      incomes: prev.incomes.map((i) =>
        i.id === inc.id
          ? { ...i, received: nextReceived, receivedAt: nextReceived ? getTodayISO() : '' }
          : i,
      ),
    }));
    showToast(nextReceived ? 'Marcado como recebido.' : 'Reaberto como pendente.');
  };

  const handleDeleteIncome = async (incomeId: string) => {
    await persistUpdate((prev) => ({
      ...prev,
      incomes: prev.incomes.filter((i) => i.id !== incomeId),
    }));
    showToast('Entrada excluída.');
  };

  const handleCopyBills = async () => {
    const prevKey = shiftMonthKey(monthKey, -1);
    const existingNames = new Set(monthBills.map((b) => b.name.toLowerCase()));
    const cloned = bills
      .filter((b) => b.monthKey === prevKey && b.recurring)
      .filter((b) => !existingNames.has(b.name.toLowerCase()))
      .map<Bill>((b) => ({
        ...b,
        id: createLocalId('bill'),
        dueDate: buildDateInMonth(monthKey, b.dueDate),
        monthKey,
        paid: false,
        paidAt: '',
      }));

    if (cloned.length === 0) {
      showToast('Nenhuma conta fixa nova para copiar.');
      return;
    }
    await persistUpdate((prev) => ({ ...prev, bills: [...prev.bills, ...cloned] }));
    showToast(`${cloned.length} contas fixas copiadas.`);
  };

  const handleCopyIncomes = async () => {
    const prevKey = shiftMonthKey(monthKey, -1);
    const existingNames = new Set(monthIncomes.map((i) => i.name.toLowerCase()));
    const cloned = incomes
      .filter((i) => i.monthKey === prevKey && i.recurring)
      .filter((i) => !existingNames.has(i.name.toLowerCase()))
      .map<Income>((i) => ({
        ...i,
        id: createLocalId('inc'),
        receiveDate: buildDateInMonth(monthKey, i.receiveDate),
        monthKey,
        received: false,
        receivedAt: '',
      }));

    if (cloned.length === 0) {
      showToast('Nenhuma renda fixa nova para copiar.');
      return;
    }
    await persistUpdate((prev) => ({ ...prev, incomes: [...prev.incomes, ...cloned] }));
    showToast(`${cloned.length} entradas fixas copiadas.`);
  };

  const handleSeedSample = async () => {
    setSeeding(true);
    try {
      const sample = buildSampleMonthData(monthKey);
      await persistUpdate((prev) => ({
        ...prev,
        bills: [...prev.bills, ...sample.bills],
        incomes: [...prev.incomes, ...sample.incomes],
      }));
      showToast('Exemplo carregado! Fique à vontade para editar.');
    } finally {
      setSeeding(false);
    }
  };

  const handleSaveSettings = async (settings: Household) => {
    await persistUpdate((prev) => ({
      ...prev,
      household: settings,
    }));
    showToast('Ajustes salvos no aparelho.');
  };

  const handleImportBackup = async (imported: LocalFinanceData) => {
    await persistUpdate(() => imported);
    showToast('Cópia restaurada com sucesso.');
  };

  // Enquanto não desbloqueado, sempre mostra criação (1ª vez) ou login local
  if (!session || !data || !household) {
    return (
      <>
        <LocalAuthScreen
          mode={accountExists ? 'login' : 'setup'}
          usernameHint={usernameHint}
          onCreateAccount={handleCreateAccount}
          onLogin={handleLogin}
          onForgotPasswordReset={handleForgotPasswordReset}
        />
        {toast && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-2xl bg-[#0B3D2E] text-white text-sm font-medium shadow-lg whitespace-nowrap max-w-[92vw] truncate"
          >
            {toast}
          </div>
        )}
      </>
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F8F6] flex flex-col">
      {/* Top Bar no desktop */}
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

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleSignOut}
              aria-label="Sair"
              title="Sair e bloquear"
              className="min-h-[42px] px-3.5 rounded-xl bg-[#F5F8F6] text-[#0B3D2E] text-sm font-semibold flex items-center gap-1.5 hover:bg-[#E7ECEA] transition-colors cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-4 h-4" />
              Sair
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingBill(null);
                setBillSheetOpen(true);
              }}
              className="min-h-[42px] px-4 rounded-xl bg-[#0B3D2E] text-white text-sm font-semibold flex items-center gap-1.5 hover:bg-[#11573E] transition-colors whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4 text-[#A3F318]" />
              Nova Conta
            </button>
          </div>
        </div>
      </header>

      {/* Conteúdo principal */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6 pb-28 md:pb-12">
        {activeTab === 'inicio' && (
          <DashboardView
            household={household}
            monthKey={monthKey}
            onChangeMonth={handleChangeMonth}
            bills={monthBills}
            incomes={monthIncomes}
            onTogglePaid={handleToggleBillPaid}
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
            onSignOut={handleSignOut}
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
            onTogglePaid={handleToggleBillPaid}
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
            onToggleReceived={handleToggleIncomeReceived}
            onDeleteIncome={handleDeleteIncome}
            onCopyRecurring={handleCopyIncomes}
          />
        )}

        {activeTab === 'mais' && (
          <FamilyView
            username={session.username}
            household={household}
            monthKey={monthKey}
            allBills={bills}
            allIncomes={incomes}
            onSaveSettings={handleSaveSettings}
            onImportBackup={handleImportBackup}
            onSignOut={handleSignOut}
            onResetAllData={handleForgotPasswordReset}
            onGoToIncomes={() => setActiveTab('entradas')}
          />
        )}
      </main>

      {/* Navegação inferior fixa no celular (5 posições com botão + central em verde neon/limão) */}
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
            <span
              className={`text-[11px] leading-tight ${
                activeTab === 'inicio' ? 'font-bold text-[#0B3D2E]' : 'font-medium text-[#5C6E67]'
              }`}
            >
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
            <span
              className={`text-[11px] leading-tight ${
                activeTab === 'contas' ? 'font-bold text-[#0B3D2E]' : 'font-medium text-[#5C6E67]'
              }`}
            >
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
            <span
              className={`text-[11px] leading-tight ${
                activeTab === 'gastos' ? 'font-bold text-[#0B3D2E]' : 'font-medium text-[#5C6E67]'
              }`}
            >
              Gastos
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('mais')}
            className="flex flex-col items-center justify-center gap-0.5 cursor-pointer"
          >
            <span
              className={`px-3.5 py-1 rounded-full transition-colors ${
                activeTab === 'mais' || activeTab === 'entradas'
                  ? 'bg-[#E5F9B8] text-[#0B3D2E]'
                  : 'text-[#5C6E67]'
              }`}
            >
              <MoreHorizontal
                className="w-5 h-5"
                strokeWidth={activeTab === 'mais' || activeTab === 'entradas' ? 2.4 : 1.9}
              />
            </span>
            <span
              className={`text-[11px] leading-tight ${
                activeTab === 'mais' || activeTab === 'entradas'
                  ? 'font-bold text-[#0B3D2E]'
                  : 'font-medium text-[#5C6E67]'
              }`}
            >
              Mais
            </span>
          </button>
        </div>
      </nav>

      {/* Toast */}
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
