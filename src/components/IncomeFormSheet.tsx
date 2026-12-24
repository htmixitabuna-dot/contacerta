import { FormEvent, useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  Household,
  Income,
  PERSON_ROLES,
  PersonRole,
  getRoleLabel,
  getTodayISO,
} from '../types/finance';
import { LIMITS, parseCurrencyInput, validateIncomeInput } from '../lib/validation';
import type { IncomePayload } from '../lib/firestoreService';

interface IncomeFormSheetProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (payload: IncomePayload, editingIncome: Income | null) => Promise<void>;
  editingIncome: Income | null;
  defaultMonthKey: string;
  household: Household | null;
}

export function IncomeFormSheet({
  open,
  onClose,
  onSubmit,
  editingIncome,
  defaultMonthKey,
  household,
}: IncomeFormSheetProps) {
  const [name, setName] = useState('');
  const [amountText, setAmountText] = useState('');
  const [receiveDate, setReceiveDate] = useState('');
  const [recipient, setRecipient] = useState<PersonRole>('Eu');
  const [recurring, setRecurring] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editingIncome) {
      setName(editingIncome.name);
      setAmountText(editingIncome.amount.toFixed(2).replace('.', ','));
      setReceiveDate(editingIncome.receiveDate);
      setRecipient(editingIncome.recipient);
      setRecurring(editingIncome.recurring);
    } else {
      const today = getTodayISO();
      const defaultDate = today.startsWith(defaultMonthKey)
        ? `${defaultMonthKey}-05`
        : `${defaultMonthKey}-05`;
      setName('');
      setAmountText('');
      setReceiveDate(defaultDate);
      setRecipient('Eu');
      setRecurring(true);
    }
  }, [open, editingIncome, defaultMonthKey]);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const amount = parseCurrencyInput(amountText);
    const validationErr = validateIncomeInput({
      name,
      amount,
      receiveDate,
      recipient,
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
          receiveDate,
          recipient,
          recurring,
        },
        editingIncome,
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar a entrada.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="income-sheet-title"
      onClick={onClose}
    >
      <div
        className="sheet-enter w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-3xl max-h-[92vh] flex flex-col shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1.5 bg-[#D4DDD9] rounded-full mx-auto mt-3 sm:hidden" />

        <div className="flex items-center justify-between px-6 pt-4 pb-3 border-b border-[#E7ECEA]">
          <h2 id="income-sheet-title" className="font-display text-xl font-bold text-[#0B3D2E]">
            {editingIncome ? 'Editar entrada' : 'Nova entrada / salário'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#52635D] hover:bg-[#F4F6F5] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {error && (
            <div className="px-4 py-3 rounded-xl bg-[#FDECEA] text-[#912018] text-sm border border-[#F5C6C2]">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="income-name" className="block text-sm font-semibold text-[#0F1F1A] mb-1.5">
              Descrição
            </label>
            <input
              id="income-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={LIMITS.ITEM_NAME_MAX}
              placeholder="Ex: Salário mensal, 13º, Freelance"
              autoFocus
              className="w-full min-h-[48px] px-4 rounded-xl bg-[#F4F6F5] border border-[#DCE3DF] text-[#0F1F1A] placeholder:text-[#7E8F89] text-base focus:outline-none focus:ring-2 focus:ring-[#0B3D2E] focus:bg-white transition-colors"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="income-amount" className="block text-sm font-semibold text-[#0F1F1A] mb-1.5">
                Valor (R$)
              </label>
              <input
                id="income-amount"
                type="text"
                inputMode="decimal"
                value={amountText}
                onChange={(e) => setAmountText(e.target.value)}
                placeholder="0,00"
                className="w-full min-h-[48px] px-4 rounded-xl bg-[#F4F6F5] border border-[#DCE3DF] text-[#0F1F1A] placeholder:text-[#7E8F89] text-base font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0B3D2E] focus:bg-white transition-colors"
              />
            </div>

            <div>
              <label htmlFor="income-date" className="block text-sm font-semibold text-[#0F1F1A] mb-1.5">
                Data de recebimento
              </label>
              <input
                id="income-date"
                type="date"
                value={receiveDate}
                onChange={(e) => setReceiveDate(e.target.value)}
                className="w-full min-h-[48px] px-4 rounded-xl bg-[#F4F6F5] border border-[#DCE3DF] text-[#0F1F1A] text-base tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0B3D2E] focus:bg-white transition-colors"
              />
            </div>
          </div>

          <div>
            <span className="block text-sm font-semibold text-[#0F1F1A] mb-2">Quem recebe</span>
            <div className="grid grid-cols-3 gap-2 p-1 bg-[#F4F6F5] rounded-2xl">
              {PERSON_ROLES.map((role) => {
                const active = recipient === role;
                return (
                  <button
                    key={role}
                    type="button"
                    onClick={() => setRecipient(role)}
                    className={`min-h-[44px] px-3 py-2 rounded-xl text-sm font-semibold transition-all cursor-pointer truncate ${
                      active
                        ? 'bg-[#0B3D2E] text-white shadow-xs'
                        : 'text-[#52635D] hover:text-[#0F1F1A]'
                    }`}
                  >
                    {getRoleLabel(role, household)}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#F4F6F5] cursor-pointer min-h-[52px]">
            <div>
              <span className="block text-sm font-medium text-[#0F1F1A]">Renda fixa mensal</span>
              <span className="block text-xs text-[#52635D]">Facilita copiar para o próximo mês</span>
            </div>
            <input
              type="checkbox"
              checked={recurring}
              onChange={(e) => setRecurring(e.target.checked)}
              className="w-5 h-5 accent-[#0B3D2E] rounded cursor-pointer"
            />
          </label>

          <div className="flex items-center gap-3 pt-2 pb-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 min-h-[50px] px-4 rounded-2xl bg-[#F4F6F5] text-[#0F1F1A] font-semibold text-sm hover:bg-[#E7ECEA] transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-[1.6] min-h-[50px] px-5 rounded-2xl bg-[#0B3D2E] text-white font-display font-bold text-base hover:bg-[#135440] active:scale-[0.98] transition-all disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Salvando...' : editingIncome ? 'Salvar alterações' : 'Adicionar entrada'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
