import { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  Household,
  Income,
  formatDayMonth,
  formatMonthLabel,
  getRoleLabel,
} from '../types/finance';
import { formatBRL } from '../lib/validation';

interface IncomesViewProps {
  household: Household | null;
  monthKey: string;
  onChangeMonth: (delta: number) => void;
  incomes: Income[];
  prevMonthRecurringCount: number;
  onOpenNewIncome: () => void;
  onEditIncome: (income: Income) => void;
  onToggleReceived: (income: Income) => Promise<void>;
  onDeleteIncome: (incomeId: string) => Promise<void>;
  onCopyRecurring: () => Promise<void>;
}

export function IncomesView({
  household,
  monthKey,
  onChangeMonth,
  incomes,
  prevMonthRecurringCount,
  onOpenNewIncome,
  onEditIncome,
  onToggleReceived,
  onDeleteIncome,
  onCopyRecurring,
}: IncomesViewProps) {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [copying, setCopying] = useState(false);

  const stats = useMemo(() => {
    const total = incomes.reduce((acc, i) => acc + i.amount, 0);
    const received = incomes.filter((i) => i.received).reduce((acc, i) => acc + i.amount, 0);
    return { total, received, pending: total - received };
  }, [incomes]);

  const sorted = useMemo(
    () =>
      [...incomes].sort((a, b) => {
        if (a.received !== b.received) return a.received ? 1 : -1;
        return a.receiveDate.localeCompare(b.receiveDate);
      }),
    [incomes],
  );

  const handleCopy = async () => {
    setCopying(true);
    try {
      await onCopyRecurring();
    } finally {
      setCopying(false);
    }
  };

  return (
    <div className="space-y-5 pb-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0B3D2E] tracking-tight">
            Contas a receber
          </h1>
          <p className="text-sm text-[#5C6E67] mt-1">
            Salários e entradas previstas para {formatMonthLabel(monthKey)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center bg-[#E4F0EA] rounded-2xl p-1">
            <button
              type="button"
              onClick={() => onChangeMonth(-1)}
              aria-label="Mês anterior"
              className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-xl text-[#0B3D2E] hover:bg-white/70 transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-2 text-sm font-semibold text-[#0B3D2E] whitespace-nowrap min-w-[122px] text-center">
              {formatMonthLabel(monthKey)}
            </span>
            <button
              type="button"
              onClick={() => onChangeMonth(1)}
              aria-label="Próximo mês"
              className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-xl text-[#0B3D2E] hover:bg-white/70 transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenNewIncome}
            className="min-h-[48px] px-5 py-2.5 rounded-2xl bg-[#0B3D2E] text-white font-display font-bold text-sm flex items-center gap-2 hover:bg-[#11573E] active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-5 h-5 text-[#A3F318]" />
            Nova Entrada
          </button>
        </div>
      </div>

      {/* Resumo principal */}
      <div className="hero-salary-bg text-white rounded-3xl p-6 sm:p-7 card-soft flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <p className="text-sm text-white/80">Total a receber no mês</p>
          <p className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight mt-2 tabular-nums">
            {formatBRL(stats.total)}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-6 text-sm">
          <div>
            <p className="text-white/70 text-xs">Já recebido</p>
            <p className="font-display font-bold text-lg text-[#A3F318] tabular-nums mt-0.5">
              {formatBRL(stats.received)}
            </p>
          </div>
          <div>
            <p className="text-white/70 text-xs">A receber ainda</p>
            <p className="font-display font-bold text-lg text-white tabular-nums mt-0.5">
              {formatBRL(stats.pending)}
            </p>
          </div>
        </div>
      </div>

      {prevMonthRecurringCount > 0 && (
        <div className="bg-[#E5F9B8]/60 border border-[#C3EB7A] rounded-2xl px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-sm text-[#0B3D2E]">
            Existem <strong>{prevMonthRecurringCount}</strong>{' '}
            {prevMonthRecurringCount === 1 ? 'renda fixa' : 'rendas fixas'} do mês anterior ainda não lançadas neste mês.
          </p>
          <button
            type="button"
            onClick={handleCopy}
            disabled={copying}
            className="min-h-[42px] px-4 rounded-xl bg-[#0B3D2E] text-white text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#11573E] transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
          >
            <Copy className="w-4 h-4" />
            {copying ? 'Copiando...' : 'Copiar fixas'}
          </button>
        </div>
      )}

      {/* Lista de entradas */}
      <div className="bg-white rounded-3xl card-soft overflow-hidden">
        {sorted.length === 0 ? (
          <div className="p-10 text-center">
            <h2 className="font-display text-lg font-bold text-[#0B3D2E]">
              Nenhuma entrada lançada neste mês
            </h2>
            <p className="text-sm text-[#5C6E67] mt-2 mb-6 max-w-md mx-auto">
              Cadastre salários, vendas ou recebimentos extras para calcular automaticamente seu saldo do mês.
            </p>
            <button
              type="button"
              onClick={onOpenNewIncome}
              className="min-h-[48px] px-6 py-3 rounded-2xl bg-[#0B3D2E] text-white font-display font-bold text-sm hover:bg-[#11573E] transition-colors cursor-pointer"
            >
              + Nova Entrada
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[#EEF2F0]">
            {sorted.map((inc) => {
              const isConfirming = confirmDeleteId === inc.id;
              return (
                <div
                  key={inc.id}
                  className="px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#FAFDFB] transition-colors"
                >
                  <div className="flex items-center gap-3.5 min-w-0 flex-1">
                    <div
                      className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                        inc.received
                          ? 'bg-[#E3F7EC] text-[#12794C]'
                          : 'bg-[#E5F9B8] text-[#0B3D2E]'
                      }`}
                    >
                      {inc.received ? <Check className="w-5 h-5" /> : <ArrowUpRight className="w-5 h-5" />}
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-[#0B3D2E] truncate">{inc.name}</p>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#5C6E67] mt-0.5">
                        <span>{inc.received ? 'Recebido' : 'Pendente'}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatDayMonth(inc.receiveDate)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{getRoleLabel(inc.recipient, household)}</span>
                        {inc.recurring && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>Fixa</span>
                          </>
                        )}
                      </div>
                      {inc.notes && (
                        <p className="text-xs text-[#6B7C76] mt-0.5 truncate">{inc.notes}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-2 pl-[58px] sm:pl-0 shrink-0">
                    <p className="font-display text-base sm:text-lg font-bold text-[#0B3D2E] tabular-nums mr-1">
                      {formatBRL(inc.amount)}
                    </p>

                    {!isConfirming && (
                      <button
                        type="button"
                        onClick={() => onToggleReceived(inc)}
                        className={`min-h-[36px] px-3 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                          inc.received
                            ? 'bg-[#EEF3F0] text-[#5C6E67] hover:bg-[#E1E9E5]'
                            : 'bg-[#DDF99B] text-[#0B3D2E] hover:bg-[#cef479]'
                        }`}
                      >
                        {inc.received ? 'Reabrir' : 'Receber'}
                      </button>
                    )}

                    {isConfirming ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={async () => {
                            await onDeleteIncome(inc.id);
                            setConfirmDeleteId(null);
                          }}
                          className="min-h-[38px] px-3 rounded-xl bg-[#B93125] text-white text-xs font-semibold cursor-pointer"
                        >
                          Excluir
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="min-h-[38px] px-3 rounded-xl bg-[#F4F6F5] text-[#0F231C] text-xs font-semibold cursor-pointer"
                        >
                          Não
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onEditIncome(inc)}
                          aria-label={`Editar ${inc.name}`}
                          className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[#5C6E67] hover:bg-[#F4F6F5] hover:text-[#0B3D2E] transition-colors cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(inc.id)}
                          aria-label={`Excluir ${inc.name}`}
                          className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[#5C6E67] hover:bg-[#FDECEA] hover:text-[#B93125] transition-colors cursor-pointer"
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
