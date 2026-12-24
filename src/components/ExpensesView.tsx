import { useMemo } from 'react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  BILL_CATEGORIES,
  Bill,
  CATEGORY_COLORS,
  Household,
  Income,
  PERSON_ROLES,
  formatMonthLabel,
  formatMonthShort,
  getRoleLabel,
  shiftMonthKey,
} from '../types/finance';
import { formatBRL, formatBRLCompact } from '../lib/validation';

interface ExpensesViewProps {
  household: Household | null;
  monthKey: string;
  onChangeMonth: (delta: number) => void;
  bills: Bill[];
  allBills: Bill[];
  allIncomes: Income[];
  onOpenNewBill: () => void;
}

export function ExpensesView({
  household,
  monthKey,
  onChangeMonth,
  bills,
  allBills,
  allIncomes,
  onOpenNewBill,
}: ExpensesViewProps) {
  const totalBills = useMemo(
    () => bills.reduce((acc, b) => acc + b.amount, 0),
    [bills],
  );

  const categoryBreakdown = useMemo(() => {
    const totals = new Map<string, { value: number; count: number }>();
    for (const bill of bills) {
      const prev = totals.get(bill.category) || { value: 0, count: 0 };
      totals.set(bill.category, { value: prev.value + bill.amount, count: prev.count + 1 });
    }
    return BILL_CATEGORIES.map((cat) => {
      const entry = totals.get(cat) || { value: 0, count: 0 };
      return {
        name: cat,
        value: Math.round(entry.value * 100) / 100,
        count: entry.count,
        color: CATEGORY_COLORS[cat],
      };
    })
      .filter((item) => item.value > 0)
      .sort((a, b) => b.value - a.value);
  }, [bills]);

  const byPayer = useMemo(() => {
    return PERSON_ROLES.map((role) => {
      const sum = bills
        .filter((b) => b.payer === role)
        .reduce((acc, b) => acc + b.amount, 0);
      return { role, label: getRoleLabel(role, household), amount: sum };
    });
  }, [bills, household]);

  const monthlyHistory = useMemo(() => {
    const months = [-4, -3, -2, -1, 0].map((d) => shiftMonthKey(monthKey, d));
    return months.map((mk) => ({
      month: formatMonthShort(mk),
      Entradas: Math.round(
        allIncomes.filter((i) => i.monthKey === mk).reduce((acc, i) => acc + i.amount, 0) * 100,
      ) / 100,
      Gastos: Math.round(
        allBills.filter((b) => b.monthKey === mk).reduce((acc, b) => acc + b.amount, 0) * 100,
      ) / 100,
    }));
  }, [allBills, allIncomes, monthKey]);

  return (
    <div className="space-y-5 pb-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0B3D2E] tracking-tight">
            Meus Gastos
          </h1>
          <p className="text-sm text-[#5C6E67] mt-1">
            Análise por categoria, por pessoa e evolução dos últimos meses
          </p>
        </div>

        <div className="inline-flex items-center bg-[#E4F0EA] rounded-2xl p-1 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => onChangeMonth(-1)}
            aria-label="Mês anterior"
            className="w-9 h-9 flex items-center justify-center rounded-xl text-[#0B3D2E] hover:bg-white/70 transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="px-2.5 text-sm font-semibold text-[#0B3D2E] whitespace-nowrap min-w-[122px] text-center">
            {formatMonthLabel(monthKey)}
          </span>
          <button
            type="button"
            onClick={() => onChangeMonth(1)}
            aria-label="Próximo mês"
            className="w-9 h-9 flex items-center justify-center rounded-xl text-[#0B3D2E] hover:bg-white/70 transition-colors cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Divisão por pessoa */}
      <div className="grid grid-cols-3 gap-3">
        {byPayer.map((item) => (
          <div key={item.role} className="bg-white rounded-2xl p-4 card-soft">
            <p className="text-xs text-[#5C6E67] truncate">{item.label}</p>
            <p className="font-display text-base sm:text-xl font-extrabold text-[#0B3D2E] mt-1 tabular-nums truncate">
              {formatBRL(item.amount)}
            </p>
          </div>
        ))}
      </div>

      {/* Donut + barras por categoria */}
      <section className="bg-white rounded-3xl p-6 card-soft">
        <h2 className="font-display text-lg font-extrabold text-[#0B3D2E] mb-4">
          Distribuição por categoria
        </h2>

        {categoryBreakdown.length === 0 ? (
          <div className="py-10 text-center">
            <p className="text-sm text-[#5C6E67] mb-4">
              Ainda não há gastos lançados em {formatMonthLabel(monthKey)}.
            </p>
            <button
              type="button"
              onClick={onOpenNewBill}
              className="min-h-[46px] px-5 rounded-2xl bg-[#0B3D2E] text-white font-semibold text-sm inline-flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4 text-[#A3F318]" />
              Nova Conta
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-5 flex justify-center">
              <div className="relative w-[220px] h-[220px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryBreakdown}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={66}
                      outerRadius={98}
                      paddingAngle={2}
                      stroke="none"
                    >
                      {categoryBreakdown.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val: unknown) => formatBRL(Number(val))}
                      contentStyle={{ borderRadius: '12px', border: '1px solid #E2ECE6', fontSize: '13px' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="font-display text-2xl font-extrabold text-[#0B3D2E] tabular-nums">
                    {formatBRLCompact(totalBills)}
                  </span>
                  <span className="text-xs text-[#5C6E67]">em gastos</span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 space-y-4">
              {categoryBreakdown.map((cat) => {
                const pct = totalBills > 0 ? Math.round((cat.value / totalBills) * 100) : 0;
                return (
                  <div key={cat.name}>
                    <div className="flex items-center justify-between gap-2 text-sm mb-1.5">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{ backgroundColor: cat.color }}
                        />
                        <span className="font-semibold text-[#0B3D2E] truncate">{cat.name}</span>
                        <span className="text-xs text-[#5C6E67]">
                          ({cat.count} {cat.count === 1 ? 'item' : 'itens'})
                        </span>
                      </div>
                      <div className="flex items-center gap-2 tabular-nums shrink-0">
                        <span className="text-xs font-medium text-[#5C6E67]">{pct}%</span>
                        <span className="font-display font-bold text-[#0B3D2E]">
                          {formatBRL(cat.value)}
                        </span>
                      </div>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-[#EDF2EF] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{ width: `${pct}%`, backgroundColor: cat.color }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Evolução dos últimos 5 meses */}
      <section className="bg-white rounded-3xl p-6 card-soft">
        <h2 className="font-display text-lg font-extrabold text-[#0B3D2E]">
          Entradas vs Gastos (últimos 5 meses)
        </h2>
        <p className="text-xs text-[#5C6E67] mt-0.5 mb-5">
          Acompanhe o equilíbrio da casa ao longo do tempo
        </p>

        <div className="h-[240px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthlyHistory} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E9EFEC" vertical={false} />
              <XAxis dataKey="month" tick={{ fill: '#5C6E67', fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#5C6E67', fontSize: 12 }} axisLine={false} tickLine={false} />
              <Tooltip
                formatter={(val: unknown) => formatBRL(Number(val))}
                contentStyle={{ borderRadius: '12px', border: '1px solid #E2ECE6', fontSize: '13px' }}
              />
              <Bar dataKey="Entradas" fill="#0B3D2E" radius={[6, 6, 0, 0]} maxBarSize={32} />
              <Bar dataKey="Gastos" fill="#92F014" radius={[6, 6, 0, 0]} maxBarSize={32} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  );
}
