import { ChangeEvent, FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpCircle,
  ChevronRight,
  Download,
  Lock,
  LogOut,
  ShieldCheck,
  Trash2,
  Upload,
  WifiOff,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Bill,
  Household,
  Income,
  LocalFinanceData,
  formatMonthShort,
  shiftMonthKey,
} from '../types/finance';
import {
  LIMITS,
  exportMonthToCSV,
  formatBRL,
  parseCurrencyInput,
} from '../lib/validation';
import { exportBackupJSON, parseBackupJSON } from '../lib/localVault';
import { PWAInstallButton } from './PWAInstallButton';

interface FamilyViewProps {
  username: string;
  household: Household;
  monthKey: string;
  allBills: Bill[];
  allIncomes: Income[];
  onSaveSettings: (settings: Household) => Promise<void>;
  onImportBackup: (data: LocalFinanceData) => Promise<void>;
  onSignOut: () => void;
  onResetAllData: () => void;
  onGoToIncomes: () => void;
}

export function FamilyView({
  username,
  household,
  monthKey,
  allBills,
  allIncomes,
  onSaveSettings,
  onImportBackup,
  onSignOut,
  onResetAllData,
  onGoToIncomes,
}: FamilyViewProps) {
  const [name, setName] = useState(household.name);
  const [greetingName, setGreetingName] = useState(household.greetingName);
  const [memberLabelSelf, setMemberLabelSelf] = useState(household.memberLabelSelf);
  const [memberLabelPartner, setMemberLabelPartner] = useState(household.memberLabelPartner);
  const [savingsGoalText, setSavingsGoalText] = useState(
    household.savingsGoal.toFixed(2).replace('.', ','),
  );
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsMsg, setSettingsMsg] = useState<string | null>(null);
  const [backupMsg, setBackupMsg] = useState<string | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setName(household.name);
    setGreetingName(household.greetingName);
    setMemberLabelSelf(household.memberLabelSelf);
    setMemberLabelPartner(household.memberLabelPartner);
    setSavingsGoalText(household.savingsGoal.toFixed(2).replace('.', ','));
  }, [household]);

  const monthlyHistory = useMemo(() => {
    const months = [-4, -3, -2, -1, 0].map((d) => shiftMonthKey(monthKey, d));
    return months.map((mk) => ({
      month: formatMonthShort(mk),
      Entradas:
        Math.round(
          allIncomes.filter((i) => i.monthKey === mk).reduce((acc, i) => acc + i.amount, 0) * 100,
        ) / 100,
      Contas:
        Math.round(
          allBills.filter((b) => b.monthKey === mk).reduce((acc, b) => acc + b.amount, 0) * 100,
        ) / 100,
    }));
  }, [allBills, allIncomes, monthKey]);

  const currentMonthBills = useMemo(
    () => allBills.filter((b) => b.monthKey === monthKey),
    [allBills, monthKey],
  );
  const currentMonthIncomes = useMemo(
    () => allIncomes.filter((i) => i.monthKey === monthKey),
    [allIncomes, monthKey],
  );

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    const goal = parseCurrencyInput(savingsGoalText);
    if (!Number.isFinite(goal) || goal < 0) {
      setSettingsMsg('Informe uma meta de economia válida.');
      return;
    }
    if (!name.trim() || !greetingName.trim()) {
      setSettingsMsg('Preencha o nome da casa e o nome da saudação.');
      return;
    }
    setSavingSettings(true);
    setSettingsMsg(null);
    try {
      await onSaveSettings({
        name: name.trim(),
        greetingName: greetingName.trim(),
        memberLabelSelf: memberLabelSelf.trim() || 'Eu',
        memberLabelPartner: memberLabelPartner.trim() || 'Esposa',
        savingsGoal: goal,
      });
      setSettingsMsg('Preferências salvas no celular.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleExportJSON = () => {
    exportBackupJSON({
      household,
      bills: allBills,
      incomes: allIncomes,
      updatedAt: new Date().toISOString(),
    });
    setBackupMsg('Backup salvo no aparelho.');
  };

  const handleImportFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBackupMsg(null);
    try {
      const text = await file.text();
      const imported = parseBackupJSON(text, username);
      await onImportBackup(imported);
      setBackupMsg('Backup restaurado com sucesso!');
    } catch {
      setBackupMsg('Arquivo inválido. Escolha um backup JSON do Conta Certa.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-5 pb-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0B3D2E] tracking-tight">
            Mais e Ajustes
          </h1>
          <p className="text-sm text-[#5C6E67] mt-1 inline-flex items-center gap-2 flex-wrap">
            <span>Usuário local: <strong className="text-[#0B3D2E]">{username}</strong></span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 text-[#12794C] font-medium">
              <WifiOff className="w-3.5 h-3.5" />
              100% offline
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={onSignOut}
          className="min-h-[44px] px-5 rounded-2xl bg-[#0B3D2E] text-white text-sm font-bold inline-flex items-center justify-center gap-2 hover:bg-[#11573E] transition-colors cursor-pointer self-start sm:self-auto whitespace-nowrap"
        >
          <LogOut className="w-4 h-4 text-[#A3F318]" />
          Sair e bloquear
        </button>
      </div>

      {/* Atalho para Contas a Receber */}
      <button
        type="button"
        onClick={onGoToIncomes}
        className="w-full bg-white rounded-3xl p-5 card-soft flex items-center justify-between gap-3 hover:bg-[#FCFDFC] transition-colors cursor-pointer text-left"
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-[#E3F7EC] text-[#0B3D2E] flex items-center justify-center shrink-0">
            <ArrowUpCircle className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="font-display text-base font-bold text-[#0B3D2E]">
              Contas a Receber / Salários
            </p>
            <p className="text-xs text-[#5C6E67] truncate">
              Gerenciar entradas, status de recebimento e itens fixos
            </p>
          </div>
        </div>
        <ChevronRight className="w-5 h-5 text-[#8A9B94] shrink-0" />
      </button>

      {/* Instalar no celular (PWA) */}
      <PWAInstallButton />

      {/* Comparativo dos últimos meses */}
      <section className="bg-white rounded-3xl p-6 card-soft">
        <h2 className="font-display text-lg font-bold text-[#0B3D2E]">
          Evolução dos últimos 5 meses
        </h2>
        <p className="text-xs text-[#5C6E67] mt-0.5 mb-5">
          Compare suas entradas com o total de contas mês a mês
        </p>

        <div className="h-[220px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthlyHistory} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E9EFEC" vertical={false} />
              <XAxis dataKey="month" tick={{ fill: '#5C6E67', fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#5C6E67', fontSize: 12 }} axisLine={false} tickLine={false} />
              <Tooltip
                formatter={(val: unknown) => formatBRL(Number(val))}
                contentStyle={{
                  borderRadius: '12px',
                  border: '1px solid #E2ECE6',
                  fontSize: '13px',
                }}
              />
              <Bar dataKey="Entradas" fill="#0B3D2E" radius={[6, 6, 0, 0]} maxBarSize={32} />
              <Bar dataKey="Contas" fill="#92F014" radius={[6, 6, 0, 0]} maxBarSize={32} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Personalizar */}
        <section className="bg-white rounded-3xl p-6 card-soft">
          <h2 className="font-display text-lg font-bold text-[#0B3D2E] mb-4">
            Personalizar a casa
          </h2>
          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label htmlFor="hh-name" className="block text-sm font-semibold text-[#0F231C] mb-1.5">
                Nome da casa
              </label>
              <input
                id="hh-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={LIMITS.HOUSEHOLD_NAME_MAX}
                className="w-full min-h-[46px] px-4 rounded-xl bg-[#F5F8F6] border border-[#DCE3DF] text-sm text-[#0F231C] focus:outline-none focus:ring-2 focus:ring-[#0B3D2E] focus:bg-white"
              />
            </div>

            <div>
              <label htmlFor="hh-greeting" className="block text-sm font-semibold text-[#0F231C] mb-1.5">
                Nome na saudação
              </label>
              <input
                id="hh-greeting"
                type="text"
                value={greetingName}
                onChange={(e) => setGreetingName(e.target.value)}
                maxLength={LIMITS.GREETING_NAME_MAX}
                className="w-full min-h-[46px] px-4 rounded-xl bg-[#F5F8F6] border border-[#DCE3DF] text-sm text-[#0F231C] focus:outline-none focus:ring-2 focus:ring-[#0B3D2E] focus:bg-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="hh-self" className="block text-sm font-semibold text-[#0F231C] mb-1.5">
                  Rótulo “Eu”
                </label>
                <input
                  id="hh-self"
                  type="text"
                  value={memberLabelSelf}
                  onChange={(e) => setMemberLabelSelf(e.target.value)}
                  maxLength={LIMITS.MEMBER_LABEL_MAX}
                  className="w-full min-h-[46px] px-4 rounded-xl bg-[#F5F8F6] border border-[#DCE3DF] text-sm text-[#0F231C] focus:outline-none focus:ring-2 focus:ring-[#0B3D2E] focus:bg-white"
                />
              </div>

              <div>
                <label htmlFor="hh-partner" className="block text-sm font-semibold text-[#0F231C] mb-1.5">
                  Rótulo “Esposa”
                </label>
                <input
                  id="hh-partner"
                  type="text"
                  value={memberLabelPartner}
                  onChange={(e) => setMemberLabelPartner(e.target.value)}
                  maxLength={LIMITS.MEMBER_LABEL_MAX}
                  className="w-full min-h-[46px] px-4 rounded-xl bg-[#F5F8F6] border border-[#DCE3DF] text-sm text-[#0F231C] focus:outline-none focus:ring-2 focus:ring-[#0B3D2E] focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label htmlFor="hh-goal" className="block text-sm font-semibold text-[#0F231C] mb-1.5">
                Meta mensal de economia (R$)
              </label>
              <input
                id="hh-goal"
                type="text"
                inputMode="decimal"
                value={savingsGoalText}
                onChange={(e) => setSavingsGoalText(e.target.value)}
                className="w-full min-h-[46px] px-4 rounded-xl bg-[#F5F8F6] border border-[#DCE3DF] text-sm font-semibold tabular-nums text-[#0F231C] focus:outline-none focus:ring-2 focus:ring-[#0B3D2E] focus:bg-white"
              />
            </div>

            {settingsMsg && (
              <p className="text-sm text-[#12794C] font-medium">{settingsMsg}</p>
            )}

            <button
              type="submit"
              disabled={savingSettings}
              className="w-full min-h-[48px] rounded-2xl bg-[#0B3D2E] text-white font-display font-bold text-sm hover:bg-[#11573E] transition-colors cursor-pointer disabled:opacity-60"
            >
              {savingSettings ? 'Salvando...' : 'Salvar ajustes'}
            </button>
          </form>
        </section>

        {/* Segurança local & Backup */}
        <section className="bg-white rounded-3xl p-6 card-soft flex flex-col justify-between gap-5">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <ShieldCheck className="w-5 h-5 text-[#12794C]" />
              <h2 className="font-display text-lg font-bold text-[#0B3D2E]">
                Segurança e backup no celular
              </h2>
            </div>
            <p className="text-sm text-[#5C6E67] leading-relaxed">
              Todos os seus dados e sua senha ficam guardados apenas neste aparelho, criptografados localmente. Nenhum dado vai para a internet ou para servidores.
            </p>

            <div className="mt-4 space-y-2.5">
              <button
                type="button"
                onClick={handleExportJSON}
                className="w-full min-h-[46px] px-4 rounded-2xl bg-[#E3F7EC] text-[#0B3D2E] font-semibold text-sm flex items-center justify-center gap-2 hover:bg-[#d2f2e0] transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Salvar cópia de segurança (JSON)
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full min-h-[46px] px-4 rounded-2xl bg-[#F5F8F6] text-[#0B3D2E] font-semibold text-sm flex items-center justify-center gap-2 hover:bg-[#E7ECEA] transition-colors cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                Restaurar cópia (JSON)
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json"
                onChange={handleImportFile}
                className="hidden"
              />

              <button
                type="button"
                onClick={() =>
                  exportMonthToCSV(monthKey, household, currentMonthIncomes, currentMonthBills)
                }
                className="w-full min-h-[46px] px-4 rounded-2xl bg-[#F5F8F6] text-[#0B3D2E] font-semibold text-sm flex items-center justify-center gap-2 hover:bg-[#E7ECEA] transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Exportar mês em CSV
              </button>

              {backupMsg && (
                <p className="text-xs text-[#12794C] font-semibold pt-1">{backupMsg}</p>
              )}
            </div>
          </div>

          <div className="pt-4 border-t border-[#EDF2EF] space-y-2.5">
            <button
              type="button"
              onClick={onSignOut}
              className="w-full min-h-[46px] px-4 rounded-2xl border border-[#DCE3DF] text-[#0B3D2E] font-semibold text-sm flex items-center justify-center gap-2 hover:bg-[#F5F8F6] transition-colors cursor-pointer"
            >
              <Lock className="w-4 h-4" />
              Sair (exigir senha novamente)
            </button>

            <button
              type="button"
              onClick={() => setConfirmResetOpen(true)}
              className="w-full min-h-[46px] px-4 rounded-2xl bg-[#FFF0EA] text-[#B43D12] font-semibold text-sm flex items-center justify-center gap-2 hover:bg-[#ffe3d7] transition-colors cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              Esqueci minha senha / Apagar tudo
            </button>
          </div>
        </section>
      </div>

      {/* Modal de confirmação para resetar senha e apagar dados locais */}
      {confirmResetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-5"
          role="dialog"
          aria-modal="true"
          onClick={() => setConfirmResetOpen(false)}
        >
          <div
            className="w-full max-w-sm bg-white rounded-3xl p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-12 h-12 rounded-2xl bg-[#FFF0EA] text-[#EF5A29] flex items-center justify-center mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h2 className="font-display text-xl font-extrabold text-[#0B3D2E]">
              Apagar dados e criar nova senha?
            </h2>
            <p className="text-sm text-[#5C6E67] leading-relaxed mt-2">
              Esta ação apaga <strong className="text-[#B43D12]">todas as contas, entradas e ajustes salvos neste celular</strong> e volta para a tela de criar um novo usuário e senha.
            </p>
            <div className="mt-6 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setConfirmResetOpen(false)}
                className="flex-1 min-h-[48px] rounded-2xl bg-[#F4F6F5] text-[#0B3D2E] font-semibold text-sm cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmResetOpen(false);
                  onResetAllData();
                }}
                className="flex-[1.3] min-h-[48px] rounded-2xl bg-[#B93125] text-white font-display font-bold text-sm hover:bg-[#a62b20] cursor-pointer"
              >
                Apagar e recriar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
