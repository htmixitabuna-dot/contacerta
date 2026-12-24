import { useMemo, useState } from 'react';
import {
  ArrowUpRight,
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
  onDeleteIncome,
  onCopyRecurring,
}: IncomesViewProps) {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [copying, setCopying] = useState(false);

  const totalIncome = useMemo(
    () => incomes.reduce((acc, i) => acc + i.amount, 0),
    [incomes],
  );

  const sorted = useMemo(
    () => [...incomes].sort((a, b) => a.receiveDate.localeCompare(b.receiveDate)),
    [incomes],
  );

  const byPerson = useMemo(() => {
    const totals = { Eu: 0, Esposa: 0, Ambos: 0 };
    for (const inc of incomes) {
      totals[inc.recipient] += inc.amount;
    }
    return totals;
  }, [incomes]);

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
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0B3D2E] tracking-tight">
            Salários e entradas
          </h1>
          <p className="text-sm text-[#52635D] mt-1">
            Tudo o que entra no orçamento da família em {formatMonthLabel(monthKey)}
          </p>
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
            onClick={onOpenNewIncome}
            className="min-h-[48px] px-5 py-2.5 rounded-2xl bg-[#0B3D2E] text-white font-display font-bold text-sm flex items-center gap-2 hover:bg-[#135440] active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-5 h-5 text-[#00FF88]" />
            Nova Entrada
          </button>
        </div>
      </div>

      {/* Card principal de entradas */}
      <div className="bg-[#0B3D2E] text-white rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <p className="text-sm text-white/80">Total de entradas do mês</p>
          <p className="font-display text-4xl font-extrabold tracking-tight mt-2 tabular-nums">
            {formatBRL(totalIncome)}
          </p>
        </div>

        <div className="grid grid-cols-3 gap-4 sm:gap-8 text-sm">
          <div>
            <p className="text-white/70 text-xs">{getRoleLabel('Eu', household)}</p>
            <p className="font-display font-bold text-base sm:text-lg tabular-nums mt-0.5">
              {formatBRL(byPerson.Eu)}
            </p>
          </div>
          <div>
            <p className="text-white/70 text-xs">{getRoleLabel('Esposa', household)}</p>
            <p className="font-display font-bold text-base sm:text-lg tabular-nums mt-0.5">
              {formatBRL(byPerson.Esposa)}
            </p>
          </div>
          <div>
            <p className="text-white/70 text-xs">Ambos</p>
            <p className="font-display font-bold text-base sm:text-lg tabular-nums mt-0.5">
              {formatBRL(byPerson.Ambos)}
            </p>
          </div>
        </div>
      </div>

      {prevMonthRecurringCount > 0 && (
        <div className="bg-[#E5FFF2] border border-[#B5F0D2] rounded-2xl px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-sm text-[#0B3D2E]">
            Existem <strong>{prevMonthRecurringCount}</strong>{' '}
            {prevMonthRecurringCount === 1 ? 'renda fixa' : 'rendas fixas'} do mês anterior ainda não lançadas neste mês.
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

      {/* Lista de entradas */}
      <div className="bg-white rounded-3xl border border-[#E1E7E4] overflow-hidden">
        {sorted.length === 0 ? (
          <div className="p-10 text-center">
            <h2 className="font-display text-lg font-bold text-[#0B3D2E]">
              Nenhuma entrada lançada neste mês
            </h2>
            <p className="text-sm text-[#52635D] mt-2 mb-6 max-w-md mx-auto">
              Informe o salário da família ou rendas extras para calcular automaticamente quanto vai sobrar.
            </p>
            <button
              type="button"
              onClick={onOpenNewIncome}
              className="min-h-[48px] px-6 py-3 rounded-2xl bg-[#0B3D2E] text-white font-display font-bold text-sm hover:bg-[#135440] transition-colors cursor-pointer"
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
                  className="px-4 sm:px-6 py-4 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3.5 min-w-0 flex-1">
                    <div className="w-11 h-11 rounded-xl bg-[#E5FFF2] text-[#0B3D2E] flex items-center justify-center shrink-0">
                      <ArrowUpRight className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-[#0F1F1A] truncate">{inc.name}</p>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#52635D] mt-0.5">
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
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <p className="font-display text-lg font-bold text-[#0B3D2E] tabular-nums mr-1">
                      {formatBRL(inc.amount)}
                    </p>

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
                          className="min-h-[38px] px-3 rounded-xl bg-[#F4F6F5] text-[#0F1F1A] text-xs font-semibold cursor-pointer"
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
                          className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[#52635D] hover:bg-[#F4F6F5] hover:text-[#0B3D2E] transition-colors cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(inc.id)}
                          aria-label={`Excluir ${inc.name}`}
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
