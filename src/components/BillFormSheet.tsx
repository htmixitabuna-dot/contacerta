import { FormEvent, useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  BILL_CATEGORIES,
  Bill,
  BillCategory,
  Household,
  PERSON_ROLES,
  PersonRole,
  getRoleLabel,
  getTodayISO,
} from '../types/finance';
import { LIMITS, parseCurrencyInput, validateBillInput } from '../lib/validation';

export interface BillFormPayload {
  name: string;
  amount: number;
  dueDate: string;
  category: BillCategory;
  payer: PersonRole;
  paid: boolean;
  recurring: boolean;
  notes: string;
}

interface BillFormSheetProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (payload: BillFormPayload, editingBill: Bill | null) => Promise<void>;
  editingBill: Bill | null;
  defaultMonthKey: string;
  household: Household | null;
}

export function BillFormSheet({
  open,
  onClose,
  onSubmit,
  editingBill,
  defaultMonthKey,
  household,
}: BillFormSheetProps) {
  const [name, setName] = useState('');
  const [amountText, setAmountText] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [category, setCategory] = useState<BillCategory>('Casa');
  const [payer, setPayer] = useState<PersonRole>('Eu');
  const [paid, setPaid] = useState(false);
  const [recurring, setRecurring] = useState(true);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editingBill) {
      setName(editingBill.name);
      setAmountText(editingBill.amount.toFixed(2).replace('.', ','));
      setDueDate(editingBill.dueDate);
      setCategory(editingBill.category);
      setPayer(editingBill.payer);
      setPaid(editingBill.paid);
      setRecurring(editingBill.recurring);
      setNotes(editingBill.notes);
    } else {
      const today = getTodayISO();
      const defaultDate = today.startsWith(defaultMonthKey)
        ? today
        : `${defaultMonthKey}-10`;
      setName('');
      setAmountText('');
      setDueDate(defaultDate);
      setCategory('Casa');
      setPayer('Eu');
      setPaid(false);
      setRecurring(true);
      setNotes('');
    }
  }, [open, editingBill, defaultMonthKey]);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const amount = parseCurrencyInput(amountText);
    const validationErr = validateBillInput({
      name,
      amount,
      dueDate,
      category,
      payer,
      notes,
    });
    if (validationErr) {
      setError(validationErr);
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await onSubmit(
        {
          name: name.trim(),
          amount,
          dueDate,
          category,
          payer,
          paid,
          recurring,
          notes: notes.trim(),
        },
        editingBill,
      );
      onClose();
    } catch {
      setError('Não foi possível salvar a conta neste aparelho.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bill-sheet-title"
      onClick={onClose}
    >
      <div
        className="sheet-enter w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-3xl max-h-[92vh] flex flex-col shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1.5 bg-[#D4DDD9] rounded-full mx-auto mt-3 sm:hidden" />

        <div className="flex items-center justify-between px-6 pt-4 pb-3 border-b border-[#E7ECEA]">
          <h2 id="bill-sheet-title" className="font-display text-xl font-bold text-[#0B3D2E]">
            {editingBill ? 'Editar conta a pagar' : 'Nova conta a pagar'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#5C6E67] hover:bg-[#F5F8F6] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {error && (
            <div className="px-4 py-3 rounded-xl bg-[#FFF0EA] text-[#B43D12] text-sm border border-[#F8CBB8]">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="bill-name" className="block text-sm font-semibold text-[#0F231C] mb-1.5">
              Nome da conta
            </label>
            <input
              id="bill-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={LIMITS.ITEM_NAME_MAX}
              placeholder="Ex: Luz, Internet, Aluguel"
              autoFocus
              className="w-full min-h-[48px] px-4 rounded-xl bg-[#F5F8F6] border border-[#DCE3DF] text-[#0F231C] placeholder:text-[#7E8F89] text-base focus:outline-none focus:ring-2 focus:ring-[#0B3D2E] focus:bg-white transition-colors"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="bill-amount" className="block text-sm font-semibold text-[#0F231C] mb-1.5">
                Valor (R$)
              </label>
              <input
                id="bill-amount"
                type="text"
                inputMode="decimal"
                value={amountText}
                onChange={(e) => setAmountText(e.target.value)}
                placeholder="0,00"
                className="w-full min-h-[48px] px-4 rounded-xl bg-[#F5F8F6] border border-[#DCE3DF] text-[#0F231C] placeholder:text-[#7E8F89] text-base font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0B3D2E] focus:bg-white transition-colors"
              />
            </div>

            <div>
              <label htmlFor="bill-date" className="block text-sm font-semibold text-[#0F231C] mb-1.5">
                Vencimento
              </label>
              <input
                id="bill-date"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full min-h-[48px] px-4 rounded-xl bg-[#F5F8F6] border border-[#DCE3DF] text-[#0F231C] text-base tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0B3D2E] focus:bg-white transition-colors"
              />
            </div>
          </div>

          <div>
            <span className="block text-sm font-semibold text-[#0F231C] mb-2">Categoria</span>
            <div className="flex flex-wrap gap-2">
              {BILL_CATEGORIES.map((cat) => {
                const active = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`min-h-[40px] px-3.5 py-2 rounded-xl text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[#0B3D2E] text-white'
                        : 'bg-[#F5F8F6] text-[#0F231C] hover:bg-[#E7ECEA]'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <span className="block text-sm font-semibold text-[#0F231C] mb-2">Quem paga</span>
            <div className="grid grid-cols-3 gap-2 p-1 bg-[#F5F8F6] rounded-2xl">
              {PERSON_ROLES.map((role) => {
                const active = payer === role;
                return (
                  <button
                    key={role}
                    type="button"
                    onClick={() => setPayer(role)}
                    className={`min-h-[44px] px-3 py-2 rounded-xl text-sm font-semibold transition-all cursor-pointer truncate ${
                      active
                        ? 'bg-[#0B3D2E] text-white shadow-xs'
                        : 'text-[#5C6E67] hover:text-[#0F231C]'
                    }`}
                  >
                    {getRoleLabel(role, household)}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <label className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#F5F8F6] cursor-pointer min-h-[52px]">
              <span className="text-sm font-medium text-[#0F231C]">Conta fixa mensal</span>
              <input
                type="checkbox"
                checked={recurring}
                onChange={(e) => setRecurring(e.target.checked)}
                className="w-5 h-5 accent-[#0B3D2E] rounded cursor-pointer"
              />
            </label>

            <label className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#F5F8F6] cursor-pointer min-h-[52px]">
              <span className="text-sm font-medium text-[#0F231C]">Já está paga</span>
              <input
                type="checkbox"
                checked={paid}
                onChange={(e) => setPaid(e.target.checked)}
                className="w-5 h-5 accent-[#0B3D2E] rounded cursor-pointer"
              />
            </label>
          </div>

          <div>
            <label htmlFor="bill-notes" className="block text-sm font-semibold text-[#0F231C] mb-1.5">
              Observações (opcional)
            </label>
            <input
              id="bill-notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              maxLength={LIMITS.NOTES_MAX}
              placeholder="Ex: Código do débito, banco ou parcela"
              className="w-full min-h-[46px] px-4 rounded-xl bg-[#F5F8F6] border border-[#DCE3DF] text-[#0F231C] placeholder:text-[#7E8F89] text-sm focus:outline-none focus:ring-2 focus:ring-[#0B3D2E] focus:bg-white transition-colors"
            />
          </div>

          <div className="flex items-center gap-3 pt-2 pb-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 min-h-[50px] px-4 rounded-2xl bg-[#F5F8F6] text-[#0F231C] font-semibold text-sm hover:bg-[#E7ECEA] transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-[1.6] min-h-[50px] px-5 rounded-2xl bg-[#00FF88] text-[#0B3D2E] font-display font-bold text-base hover:bg-[#00e87b] active:scale-[0.98] transition-all disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Salvando...' : editingBill ? 'Salvar alterações' : 'Adicionar conta'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
