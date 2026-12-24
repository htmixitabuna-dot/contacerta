import { useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  Bill,
  Household,
  PERSON_ROLES,
  PersonRole,
  daysUntil,
  formatDayMonth,
  formatMonthLabel,
  getRoleLabel,
} from '../types/finance';
import { formatBRL } from '../lib/validation';
import { getBillVisual } from './BrandMark';

interface BillsViewProps {
  household: Household | null;
  monthKey: string;
  onChangeMonth: (delta: number) => void;
  bills: Bill[];
  prevMonthRecurringCount: number;
  onOpenNewBill: () => void;
  onEditBill: (bill: Bill) => void;
  onTogglePaid: (bill: Bill) => Promise<void>;
  onDeleteBill: (billId: string) => Promise<void>;
  onCopyRecurring: () => Promise<void>;
  onSeedSample: () => Promise<void>;
  seeding: boolean;
}

type StatusFilter = 'todas' | 'pendentes' | 'atrasadas' | 'pagas';

export function BillsView({
  household,
  monthKey,
  onChangeMonth,
  bills,
  prevMonthRecurringCount,
  onOpenNewBill,
  onEditBill,
  onTogglePaid,
  onDeleteBill,
  onCopyRecurring,
  onSeedSample,
  seeding,
}: BillsViewProps) {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('todas');
  const [payerFilter, setPayerFilter] = useState<'todos' | PersonRole>('todos');
  const [search, setSearch] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [copying, setCopying] = useState(false);

  const stats = useMemo(() => {
    const total = bills.reduce((acc, b) => acc + b.amount, 0);
    const paid = bills.filter((b) => b.paid).reduce((acc, b) => acc + b.amount, 0);
    const overdueCount = bills.filter((b) => !b.paid && daysUntil(b.dueDate) < 0).length;
    return { total, paid, pending: total - paid, overdueCount };
  }, [bills]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bills
      .filter((b) => {
        if (statusFilter === 'pendentes' && b.paid) return false;
        if (statusFilter === 'pagas' && !b.paid) return false;
        if (statusFilter === 'atrasadas' && (b.paid || daysUntil(b.dueDate) >= 0)) return false;
        if (payerFilter !== 'todos' && b.payer !== payerFilter) return false;
        if (q && !b.name.toLowerCase().includes(q) && !b.category.toLowerCase().includes(q)) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.paid !== b.paid) return a.paid ? 1 : -1;
        return a.dueDate.localeCompare(b.dueDate);
      });
  }, [bills, statusFilter, payerFilter, search]);

  const handleCopy = async () => {
    setCopying(true);
    try {
      await onCopyRecurring();
    } finally {
      setCopying(false);
    }
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0B3D2E] tracking-tight">
            Contas a pagar
          </h1>
          <div className="flex items-center gap-2 text-sm text-[#52635D] mt-1 tabular-nums">
            <span>Total: {formatBRL(stats.total)}</span>
            <span aria-hidden="true">·</span>
            <span>Falta: {formatBRL(stats.pending)}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center bg-white border border-[#E1E7E4] rounded-2xl p-1">
            <button
              type="button"
              onClick={() => onChangeMonth(-1)}
              aria-label="Mês anterior"
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[#0B3D2E] hover:bg-[#F4F6F5] transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <span className="px-2.5 text-sm font-semibold text-[#0B3D2E] whitespace-nowrap min-w-[124px] text-center">
              {formatMonthLabel(monthKey)}
            </span>
            <button
              type="button"
              onClick={() => onChangeMonth(1)}
              aria-label="Próximo mês"
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[#0B3D2E] hover:bg-[#F4F6F5] transition-colors cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenNewBill}
            className="min-h-[48px] px-5 py-2.5 rounded-2xl bg-[#00FF88] text-[#0B3D2E] font-display font-bold text-sm flex items-center gap-2 hover:bg-[#00e87b] active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-5 h-5" />
            Nova Conta
          </button>
        </div>
      </div>

      {/* Resumo compacto em 3 colunas */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-white rounded-2xl p-4 border border-[#E1E7E4]">
          <p className="text-xs text-[#52635D]">Total do mês</p>
          <p className="font-display text-lg sm:text-xl font-extrabold text-[#0B3D2E] mt-1 tabular-nums truncate">
            {formatBRL(stats.total)}
          </p>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-[#E1E7E4]">
          <p className="text-xs text-[#52635D]">Já pago</p>
          <p className="font-display text-lg sm:text-xl font-extrabold text-[#135440] mt-1 tabular-nums truncate">
            {formatBRL(stats.paid)}
          </p>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-[#E1E7E4]">
          <p className="text-xs text-[#52635D]">Falta pagar</p>
          <p className="font-display text-lg sm:text-xl font-extrabold text-[#B93125] mt-1 tabular-nums truncate">
            {formatBRL(stats.pending)}
          </p>
        </div>
      </div>

      {/* Filtros e busca */}
      {bills.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex items-center gap-1 p-1 bg-[#E9EFEC] rounded-2xl overflow-x-auto">
              {(
                [
                  { id: 'todas', label: 'Todas' },
                  { id: 'pendentes', label: 'Pendentes' },
                  { id: 'atrasadas', label: `Atrasadas (${stats.overdueCount})` },
                  { id: 'pagas', label: 'Pagas' },
                ] as { id: StatusFilter; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`min-h-[40px] px-3.5 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    statusFilter === tab.id
                      ? 'bg-white text-[#0B3D2E] shadow-xs'
                      : 'text-[#52635D] hover:text-[#0B3D2E]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-[#7E8F89] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar conta ou categoria"
                aria-label="Buscar conta ou categoria"
                className="w-full min-h-[48px] pl-10 pr-4 rounded-2xl bg-white border border-[#E1E7E4] text-sm text-[#0F1F1A] placeholder:text-[#7E8F89] focus:outline-none focus:ring-2 focus:ring-[#0B3D2E]"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <span className="text-xs font-medium text-[#52635D] whitespace-nowrap shrink-0">
              Quem paga:
            </span>
            <button
              type="button"
              onClick={() => setPayerFilter('todos')}
              className={`min-h-[36px] px-3 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                payerFilter === 'todos'
                  ? 'bg-[#0B3D2E] text-white'
                  : 'bg-white text-[#52635D] border border-[#E1E7E4] hover:text-[#0B3D2E]'
              }`}
            >
              Todos
            </button>
            {PERSON_ROLES.map((role) => (
              <button
                key={role}
                type="button"
                onClick={() => setPayerFilter(role)}
                className={`min-h-[36px] px-3 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  payerFilter === role
                    ? 'bg-[#0B3D2E] text-white'
                    : 'bg-white text-[#52635D] border border-[#E1E7E4] hover:text-[#0B3D2E]'
                }`}
              >
                {getRoleLabel(role, household)}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Ação rápida: copiar contas fixas do mês anterior */}
      {prevMonthRecurringCount > 0 && (
        <div className="bg-[#E5FFF2] border border-[#B5F0D2] rounded-2xl px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-sm text-[#0B3D2E]">
            Existem <strong>{prevMonthRecurringCount}</strong>{' '}
            {prevMonthRecurringCount === 1 ? 'conta fixa' : 'contas fixas'} do mês anterior ainda não lançadas neste mês.
          </p>
          <button
            type="button"
            onClick={handleCopy}
            disabled={copying}
            className="min-h-[42px] px-4 rounded-xl bg-[#0B3D2E] text-white text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#135440] transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
          >
            <Copy className="w-4 h-4" />
            {copying ? 'Copiando...' : 'Copiar fixas'}
          </button>
        </div>
      )}

      {/* Lista de contas */}
      <div className="bg-white rounded-3xl border border-[#E1E7E4] overflow-hidden">
        {bills.length === 0 ? (
          <div className="p-8 sm:p-12 text-center">
            <h2 className="font-display text-xl font-bold text-[#0B3D2E]">
              Nenhuma conta neste mês
            </h2>
            <p className="text-sm text-[#52635D] mt-2 max-w-md mx-auto mb-6">
              Adicione contas como Luz, Internet, Aluguel ou Cartão para ver exatamente quanto vai sobrar no fim do mês.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={onOpenNewBill}
                className="min-h-[48px] px-6 py-3 rounded-2xl bg-[#00FF88] text-[#0B3D2E] font-display font-bold text-sm hover:bg-[#00e87b] transition-colors cursor-pointer"
              >
                + Nova Conta
              </button>
              <button
                type="button"
                onClick={onSeedSample}
                disabled={seeding}
                className="min-h-[48px] px-5 py-3 rounded-2xl bg-[#F4F6F5] text-[#0B3D2E] font-semibold text-sm flex items-center gap-2 hover:bg-[#E7ECEA] transition-colors cursor-pointer disabled:opacity-60"
              >
                <Sparkles className="w-4 h-4" />
                {seeding ? 'Carregando...' : 'Carregar exemplo'}
              </button>
            </div>
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm text-[#52635D]">
              Nenhuma conta encontrada com esse filtro.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#EEF2F0]">
            {filtered.map((bill) => {
              const diff = daysUntil(bill.dueDate);
              const isOverdue = !bill.paid && diff < 0;
              const isConfirming = confirmDeleteId === bill.id;
              const { Icon, bg, color } = getBillVisual(bill.name, bill.category);
              return (
                <div
                  key={bill.id}
                  className="px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center gap-3 hover:bg-[#FAFDFB] transition-colors"
                >
                  <div className="flex items-start sm:items-center gap-3.5 flex-1 min-w-0">
                    <div
                      className={`w-11 h-11 rounded-2xl ${bill.paid ? 'bg-[#E3F7EC] text-[#12794C]' : `${bg} ${color}`} flex items-center justify-center shrink-0`}
                    >
                      {bill.paid ? <Check className="w-5 h-5" /> : <Icon className="w-5 h-5" />}
                    </div>

                    <div className="flex-1 min-w-0">
                      <p
                        className={`font-semibold truncate ${
                          bill.paid ? 'line-through text-[#7E8F89]' : 'text-[#0B3D2E]'
                        }`}
                      >
                        {bill.name}
                      </p>

                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#5C6E67] mt-0.5">
                        <span>{bill.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className={isOverdue ? 'font-semibold text-[#EF5A29]' : ''}>
                          {bill.paid
                            ? 'Paga'
                            : isOverdue
                              ? `Atrasada (${formatDayMonth(bill.dueDate)})`
                              : `Vence ${formatDayMonth(bill.dueDate)}`}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{getRoleLabel(bill.payer, household)}</span>
                        {bill.recurring && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>Fixa</span>
                          </>
                        )}
                      </div>

                      {bill.notes && (
                        <p className="text-xs text-[#6B7C76] mt-1 truncate">{bill.notes}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-2 pl-[58px] sm:pl-0 shrink-0">
                    <p
                      className={`font-display text-base sm:text-lg font-bold tabular-nums mr-1 ${
                        bill.paid ? 'text-[#7E8F89]' : 'text-[#0B3D2E]'
                      }`}
                    >
                      {formatBRL(bill.amount)}
                    </p>

                    {!isConfirming && (
                      <button
                        type="button"
                        onClick={() => onTogglePaid(bill)}
                        className={`min-h-[36px] px-3 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                          bill.paid
                            ? 'bg-[#EEF3F0] text-[#5C6E67] hover:bg-[#E1E9E5]'
                            : 'bg-[#DDF99B] text-[#0B3D2E] hover:bg-[#cef479]'
                        }`}
                      >
                        {bill.paid ? 'Reabrir' : 'Pagar'}
                      </button>
                    )}

                    {isConfirming ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={async () => {
                            await onDeleteBill(bill.id);
                            setConfirmDeleteId(null);
                          }}
                          className="min-h-[38px] px-3 rounded-xl bg-[#B93125] text-white text-xs font-semibold cursor-pointer"
                        >
                          Excluir
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="min-h-[38px] px-3 rounded-xl bg-[#F4F6F5] text-[#0F1F1A] text-xs font-semibold cursor-pointer"
                        >
                          Não
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onEditBill(bill)}
                          aria-label={`Editar ${bill.name}`}
                          className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[#52635D] hover:bg-[#F4F6F5] hover:text-[#0B3D2E] transition-colors cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(bill.id)}
                          aria-label={`Excluir ${bill.name}`}
                          className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[#52635D] hover:bg-[#FDECEA] hover:text-[#B93125] transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
