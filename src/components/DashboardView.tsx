import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowUp,
  Bell,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  LogOut,
  PlusCircle,
  Receipt,
  Sparkles,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import {
  BILL_CATEGORIES,
  Bill,
  CATEGORY_COLORS,
  Household,
  Income,
  daysUntil,
  formatDayMonth,
  formatMonthLabel,
  formatMonthName,
} from '../types/finance';
import { formatBRL, formatBRLCompact } from '../lib/validation';
import {
  CoinsSproutArt,
  ContaCertaLogo,
  getBillVisual,
  GlassWalletArt,
} from './BrandMark';

interface DashboardViewProps {
  household: Household | null;
  monthKey: string;
  onChangeMonth: (delta: number) => void;
  bills: Bill[];
  incomes: Income[];
  onTogglePaid: (bill: Bill) => Promise<void>;
  onOpenNewBill: () => void;
  onOpenNewIncome: () => void;
  onGoToBills: () => void;
  onGoToExpenses: () => void;
  onSignOut: () => void;
  onSeedSample: () => Promise<void>;
  seeding: boolean;
  isCurrentMonthEmpty: boolean;
}

export function DashboardView({
  household,
  monthKey,
  onChangeMonth,
  bills,
  incomes,
  onTogglePaid,
  onOpenNewBill,
  onOpenNewIncome,
  onGoToBills,
  onGoToExpenses,
  onSignOut,
  onSeedSample,
  seeding,
  isCurrentMonthEmpty,
}: DashboardViewProps) {
  const [hideValues, setHideValues] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);

  const greetingName = household?.greetingName || 'Inho';
  const monthName = formatMonthName(monthKey);
  const initial = greetingName.trim().charAt(0).toUpperCase() || 'C';

  const summary = useMemo(() => {
    const totalIncome = incomes.reduce((acc, i) => acc + i.amount, 0);
    const totalBills = bills.reduce((acc, b) => acc + b.amount, 0);
    const pendingList = bills.filter((b) => !b.paid);
    const paidBills = bills.filter((b) => b.paid).reduce((acc, b) => acc + b.amount, 0);
    const remaining = totalIncome - totalBills;
    const committedPct =
      totalIncome > 0 ? Math.min(999, Math.round((totalBills / totalIncome) * 100)) : 0;
    const freePct = totalIncome > 0 ? Math.round((remaining / totalIncome) * 100) : 0;
    const firstIncomeDate = incomes.length > 0
      ? [...incomes].sort((a, b) => a.receiveDate.localeCompare(b.receiveDate))[0].receiveDate
      : null;

    return {
      totalIncome,
      totalBills,
      pendingCount: pendingList.length,
      paidBills,
      remaining,
      committedPct,
      freePct,
      firstIncomeDate,
    };
  }, [bills, incomes]);

  const categoryData = useMemo(() => {
    const totals = new Map<string, number>();
    for (const bill of bills) {
      totals.set(bill.category, (totals.get(bill.category) || 0) + bill.amount);
    }
    return BILL_CATEGORIES.map((cat) => ({
      name: cat,
      value: Math.round((totals.get(cat) || 0) * 100) / 100,
      color: CATEGORY_COLORS[cat],
    }))
      .filter((item) => item.value > 0)
      .sort((a, b) => b.value - a.value);
  }, [bills]);

  const dueThisWeek = useMemo(() => {
    return bills
      .filter((b) => !b.paid)
      .map((b) => ({ bill: b, diff: daysUntil(b.dueDate) }))
      .filter((item) => item.diff <= 7)
      .sort((a, b) => a.bill.dueDate.localeCompare(b.bill.dueDate));
  }, [bills]);

  const mask = (val: string) => (hideValues ? 'R$ •••••' : val);
  const progressWidth = Math.min(100, Math.max(0, summary.committedPct));
  const isOverBudget = summary.remaining < 0;

  return (
    <div className="space-y-4 sm:space-y-5 pb-6">
      {/* Linha 1: Saudação com avatar local + sino de vencimentos + sair */}
      <div className="flex items-center justify-between gap-3 pt-1">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-full bg-[#0B3D2E] text-[#A3F318] font-display font-extrabold text-base flex items-center justify-center shrink-0 border-2 border-white shadow-xs">
            {initial}
          </div>
          <div className="min-w-0">
            <h1 className="font-display text-lg sm:text-xl font-extrabold text-[#0B3D2E] leading-tight truncate">
              Olá, {greetingName}
            </h1>
            <p className="text-xs sm:text-sm text-[#5C6E67] truncate">
              Vamos deixar as contas em dia?
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onSignOut}
            aria-label="Sair e bloquear"
            title="Sair"
            className="md:hidden w-10 h-10 rounded-full bg-white card-soft flex items-center justify-center text-[#5C6E67] hover:text-[#0B3D2E] hover:bg-[#EBFBF1] transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setBellOpen((prev) => !prev)}
              aria-label="Alertas de vencimento"
              className="w-11 h-11 rounded-full bg-white card-soft flex items-center justify-center text-[#0B3D2E] hover:bg-[#EBFBF1] transition-colors cursor-pointer relative"
            >
              <Bell className="w-5 h-5" />
              {dueThisWeek.length > 0 && (
                <span className="absolute top-2.5 right-2.5 w-2 h-2 rounded-full bg-[#8BEA12] ring-2 ring-white" />
              )}
            </button>

          {bellOpen && (
            <div className="absolute right-0 mt-2 w-72 bg-white rounded-2xl card-soft border border-[#E2ECE6] p-4 z-30">
              <div className="flex items-center justify-between mb-2">
                <p className="font-display text-sm font-bold text-[#0B3D2E]">
                  Próximos vencimentos
                </p>
                <button
                  type="button"
                  onClick={() => setBellOpen(false)}
                  className="text-xs font-semibold text-[#5C6E67] hover:text-[#0B3D2E] cursor-pointer"
                >
                  Fechar
                </button>
              </div>
              {dueThisWeek.length === 0 ? (
                <p className="text-xs text-[#5C6E67] py-2">
                  Tudo em dia! Nenhuma conta pendente para os próximos 7 dias.
                </p>
              ) : (
                <div className="divide-y divide-[#EEF3F0] max-h-56 overflow-y-auto">
                  {dueThisWeek.map(({ bill, diff }) => (
                    <div key={bill.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <p className="font-semibold text-[#0F231C] truncate">{bill.name}</p>
                        <p className={diff <= 0 ? 'text-[#EF5A29] font-medium' : 'text-[#5C6E67]'}>
                          {diff < 0
                            ? `Atrasada (${formatDayMonth(bill.dueDate)})`
                            : diff === 0
                              ? 'Vence hoje'
                              : `Vence ${formatDayMonth(bill.dueDate)}`}
                        </p>
                      </div>
                      <span className="font-bold text-[#0B3D2E] tabular-nums shrink-0">
                        {mask(formatBRL(bill.amount))}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
          </div>
        </div>
      </div>

      {/* Linha 2: Marca Conta Certa + Seletor de mês */}
      <div className="flex items-center justify-between gap-3 pt-1">
        <div className="md:hidden">
          <ContaCertaLogo />
        </div>
        <div className="hidden md:block">
          <p className="text-sm font-medium text-[#5C6E67]">
            Sua casa em <strong className="text-[#0B3D2E]">{monthName}</strong> · {household?.name || 'Minha Casa'}
          </p>
        </div>

        <div className="inline-flex items-center bg-[#E4F0EA] rounded-2xl p-1 shrink-0">
          <button
            type="button"
            onClick={() => onChangeMonth(-1)}
            aria-label="Mês anterior"
            className="w-8 h-8 flex items-center justify-center rounded-xl text-[#0B3D2E] hover:bg-white/70 transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="px-1.5 inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#0B3D2E] whitespace-nowrap">
            <Calendar className="w-3.5 h-3.5 text-[#145C40] hidden sm:inline" />
            {formatMonthLabel(monthKey)}
          </span>
          <button
            type="button"
            onClick={() => onChangeMonth(1)}
            aria-label="Próximo mês"
            className="w-8 h-8 flex items-center justify-center rounded-xl text-[#0B3D2E] hover:bg-white/70 transition-colors cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Atalho para exemplo quando o mês estiver vazio */}
      {isCurrentMonthEmpty && (
        <div className="bg-white rounded-3xl p-5 card-soft border border-[#E2ECE6] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-bold text-[#0B3D2E]">
              Comece seu controle em {monthName}
            </h2>
            <p className="text-xs sm:text-sm text-[#5C6E67] mt-0.5">
              Adicione seu salário e contas ou carregue um exemplo pronto para visualizar tudo.
            </p>
          </div>
          <button
            type="button"
            onClick={onSeedSample}
            disabled={seeding}
            className="min-h-[42px] px-4 rounded-xl bg-[#E5F9B8] text-[#0B3D2E] text-sm font-bold inline-flex items-center justify-center gap-2 hover:bg-[#d8f39b] transition-colors cursor-pointer shrink-0 disabled:opacity-60 whitespace-nowrap"
          >
            <Sparkles className="w-4 h-4" />
            {seeding ? 'Carregando...' : 'Carregar exemplo'}
          </button>
        </div>
      )}

      {/* 3 Cards Principais (empilhados no mobile como no mockup, lado a lado no desktop) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5 sm:gap-4">
        {/* Card 1: Salário do Mês */}
        <div className="hero-salary-bg rounded-3xl p-5 sm:p-6 text-white relative overflow-hidden card-soft flex flex-col justify-between min-h-[162px]">
          <div className="flex items-start justify-between gap-2 relative z-10">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center backdrop-blur-xs">
                <Wallet className="w-5 h-5 text-white" />
              </div>
              <span className="text-sm sm:text-base font-medium text-white/95">
                Salário do Mês
              </span>
            </div>
            <button
              type="button"
              onClick={() => setHideValues((prev) => !prev)}
              aria-label={hideValues ? 'Mostrar valores' : 'Ocultar valores'}
              className="w-10 h-10 rounded-xl flex items-center justify-center text-white/80 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
            >
              {hideValues ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
            </button>
          </div>

          <div className="mt-4 relative z-10">
            <button
              type="button"
              onClick={onOpenNewIncome}
              className="text-left group cursor-pointer"
              title="Adicionar ou editar entradas"
            >
              <p className="font-display text-[1.95rem] sm:text-[2.15rem] font-extrabold tracking-tight leading-none tabular-nums">
                {mask(formatBRL(summary.totalIncome))}
              </p>
            </button>
            <p className="text-xs text-white/85 mt-3 inline-flex items-center gap-1.5">
              {summary.firstIncomeDate ? (
                <>
                  <span>Recebido em {formatDayMonth(summary.firstIncomeDate)}</span>
                  <CheckCircle2 className="w-4 h-4 text-[#9AF51E] shrink-0" />
                </>
              ) : (
                <button
                  type="button"
                  onClick={onOpenNewIncome}
                  className="underline hover:text-[#A3F318] transition-colors cursor-pointer"
                >
                  Toque para cadastrar salário
                </button>
              )}
            </p>
          </div>

          <div className="absolute right-0 bottom-0 opacity-80 pointer-events-none">
            <GlassWalletArt />
          </div>
        </div>

        {/* Card 2: Contas a Pagar */}
        <button
          type="button"
          onClick={onGoToBills}
          className="text-left bg-white rounded-3xl p-5 card-soft flex flex-col justify-between min-h-[124px] hover:bg-[#FCFDFC] transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between gap-3 w-full">
            <div className="flex items-center gap-3.5 min-w-0 flex-1">
              <div className="w-12 h-12 rounded-2xl bg-[#E3F8A2] flex items-center justify-center shrink-0">
                <Receipt className="w-6 h-6 text-[#EF5A29]" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs sm:text-sm font-medium text-[#5C6E67]">
                  Contas a Pagar
                </p>
                <p className="font-display text-2xl font-extrabold text-[#0B3D2E] tracking-tight tabular-nums mt-0.5 truncate">
                  {mask(formatBRL(summary.totalBills))}
                </p>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-[#8A9B94] shrink-0 lg:hidden" />
          </div>

          <div className="flex items-center justify-between gap-3 mt-3 pt-1">
            <span className="text-xs font-semibold text-[#C2410C] bg-[#FFF0EA] px-2.5 py-1 rounded-lg whitespace-nowrap">
              {summary.pendingCount}{' '}
              {summary.pendingCount === 1 ? 'conta pendente' : 'contas pendentes'}
            </span>

            <div className="flex-1 max-w-[124px]">
              <div
                className="w-full h-2 rounded-full bg-[#E8EFEA] overflow-hidden"
                role="progressbar"
                aria-valuenow={progressWidth}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${progressWidth}%`,
                    background:
                      summary.committedPct > 100
                        ? '#DC2626'
                        : 'linear-gradient(90deg, #EF5A29 0%, #F59E0B 100%)',
                  }}
                />
              </div>
              <p className="text-[11px] font-medium text-[#5C6E67] text-right mt-1 tabular-nums whitespace-nowrap">
                {summary.totalIncome > 0 ? `${summary.committedPct}% do salário` : 'Sem renda'}
              </p>
            </div>
          </div>
        </button>

        {/* Card 3: Quanto Vai Sobrar */}
        <div
          className={`rounded-3xl p-5 card-soft flex items-center justify-between gap-2 overflow-hidden min-h-[124px] ${
            isOverBudget ? 'savings-card-danger-bg' : 'savings-card-bg'
          }`}
        >
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2.5">
              <div
                className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                  isOverBudget ? 'bg-[#C0392B]' : 'bg-[#0E6440]'
                }`}
              >
                {isOverBudget ? (
                  <AlertCircle className="w-5 h-5 text-white" />
                ) : (
                  <TrendingUp className="w-5 h-5 text-white" />
                )}
              </div>
              <span
                className={`text-xs sm:text-sm font-semibold ${
                  isOverBudget ? 'text-[#912018]' : 'text-[#0B3D2E]'
                }`}
              >
                {isOverBudget ? 'Vai faltar no mês' : 'Quanto Vai Sobrar'}
              </span>
            </div>

            <p
              className={`font-display text-2xl sm:text-[1.7rem] font-extrabold tracking-tight tabular-nums mt-2.5 ${
                isOverBudget ? 'text-[#912018]' : 'text-[#0B3D2E]'
              }`}
            >
              {mask(formatBRL(summary.remaining))}
            </p>

            <div className="mt-2">
              <span
                className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-lg ${
                  isOverBudget
                    ? 'bg-[#C0392B] text-white'
                    : 'bg-[#12794C] text-white'
                }`}
              >
                {!isOverBudget && <ArrowUp className="w-3 h-3" />}
                {summary.totalIncome > 0
                  ? isOverBudget
                    ? `${Math.abs(summary.freePct)}% acima do salário`
                    : `${summary.freePct}% do salário livre`
                  : 'Informe seu salário'}
              </span>
            </div>
          </div>

          <div className="-mr-2 -mb-2 shrink-0">
            <CoinsSproutArt />
          </div>
        </div>
      </div>

      {/* Grid Inferior: Meus Gastos + Vence essa semana */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Card Meus Gastos (Donut) */}
        <section className="lg:col-span-5 bg-white rounded-3xl p-5 sm:p-6 card-soft">
          <div className="flex items-start justify-between gap-2 mb-3">
            <div>
              <h2 className="font-display text-lg font-extrabold text-[#0B3D2E]">
                Meus Gastos
              </h2>
              <p className="text-xs text-[#5C6E67] mt-0.5">
                {formatMonthLabel(monthKey)}
              </p>
            </div>
            <button
              type="button"
              onClick={onGoToExpenses}
              className="text-xs sm:text-sm font-semibold text-[#136B46] inline-flex items-center gap-0.5 hover:underline cursor-pointer whitespace-nowrap"
            >
              Ver detalhes
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {categoryData.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-sm text-[#5C6E67] mb-3">
                Cadastre suas contas para ver o gráfico de gastos.
              </p>
              <button
                type="button"
                onClick={onOpenNewBill}
                className="min-h-[42px] px-4 rounded-xl bg-[#0B3D2E] text-white text-sm font-semibold cursor-pointer"
              >
                + Nova Conta
              </button>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row items-center gap-4">
              <div className="relative w-[176px] h-[176px] shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={54}
                      outerRadius={80}
                      paddingAngle={2}
                      stroke="none"
                    >
                      {categoryData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val: unknown) => mask(formatBRL(Number(val)))}
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid #E2ECE6',
                        fontSize: '12px',
                        color: '#0B3D2E',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="font-display text-lg font-extrabold text-[#0B3D2E] tabular-nums leading-tight">
                    {hideValues ? '••••' : formatBRLCompact(summary.totalBills)}
                  </span>
                  <span className="text-[11px] font-medium text-[#5C6E67]">
                    em gastos
                  </span>
                </div>
              </div>

              <div className="w-full flex-1 space-y-2.5">
                {categoryData.slice(0, 6).map((item) => (
                  <div
                    key={item.name}
                    className="flex items-center justify-between gap-2 text-sm"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: item.color }}
                        aria-hidden="true"
                      />
                      <span className="text-[#2D3E37] font-medium truncate">
                        {item.name}
                      </span>
                    </div>
                    <span className="font-display font-bold text-[#0B3D2E] tabular-nums shrink-0">
                      {mask(formatBRLCompact(item.value))}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Lista Vence essa semana */}
        <section className="lg:col-span-7 bg-white rounded-3xl p-5 sm:p-6 card-soft">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="font-display text-lg font-extrabold text-[#0B3D2E]">
              Vence essa semana
            </h2>
            <button
              type="button"
              onClick={onGoToBills}
              className="text-xs sm:text-sm font-semibold text-[#136B46] inline-flex items-center gap-0.5 hover:underline cursor-pointer whitespace-nowrap"
            >
              Ver todas
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {dueThisWeek.length === 0 ? (
            <div className="py-8 text-center">
              <p className="font-display text-base font-bold text-[#0B3D2E]">
                Tudo em dia por aqui
              </p>
              <p className="text-xs sm:text-sm text-[#5C6E67] mt-1">
                Nenhuma conta pendente com vencimento nos próximos 7 dias.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {dueThisWeek.slice(0, 6).map(({ bill, diff }) => {
                const { Icon, bg, color } = getBillVisual(bill.name, bill.category);
                const whenText =
                  diff < 0
                    ? `Atrasada · ${formatDayMonth(bill.dueDate)}`
                    : diff === 0
                      ? `Vence hoje · ${formatDayMonth(bill.dueDate)}`
                      : diff === 1
                        ? `Vence amanhã · ${formatDayMonth(bill.dueDate)}`
                        : `Vence ${formatDayMonth(bill.dueDate)}`;

                return (
                  <div
                    key={bill.id}
                    className="flex items-center gap-3 p-3 rounded-2xl bg-[#F8FAF9] hover:bg-[#F1F6F3] transition-colors"
                  >
                    <div
                      className={`w-11 h-11 rounded-2xl ${bg} ${color} flex items-center justify-center shrink-0`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm sm:text-[15px] text-[#0B3D2E] truncate">
                        {bill.name}
                      </p>
                      <p
                        className={`text-xs truncate mt-0.5 ${
                          diff < 0 ? 'text-[#EF5A29] font-semibold' : 'text-[#5C6E67]'
                        }`}
                      >
                        {whenText}
                      </p>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <span className="font-display font-bold text-sm sm:text-base text-[#0B3D2E] tabular-nums">
                        {mask(formatBRL(bill.amount))}
                      </span>
                      <button
                        type="button"
                        onClick={() => onTogglePaid(bill)}
                        className="min-h-[38px] px-3.5 rounded-xl bg-[#DDF99B] text-[#0B3D2E] font-bold text-xs hover:bg-[#cef479] active:scale-[0.97] transition-all cursor-pointer whitespace-nowrap"
                      >
                        Pagar
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Dois botões principais lado a lado (como no mockup) */}
      <div className="grid grid-cols-2 gap-3 pt-1">
        <button
          type="button"
          onClick={onOpenNewIncome}
          className="min-h-[50px] px-4 rounded-2xl bg-[#0B3D2E] text-white font-display font-bold text-sm inline-flex items-center justify-center gap-2 hover:bg-[#11573E] active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
        >
          <PlusCircle className="w-5 h-5 text-[#A3F318]" />
          Nova Entrada
        </button>
        <button
          type="button"
          onClick={onOpenNewBill}
          className="min-h-[50px] px-4 rounded-2xl bg-white border-2 border-[#136B46] text-[#0B3D2E] font-display font-bold text-sm inline-flex items-center justify-center gap-2 hover:bg-[#EBFBF1] active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
        >
          <PlusCircle className="w-5 h-5 text-[#136B46]" />
          Nova Conta
        </button>
      </div>
    </div>
  );
}
