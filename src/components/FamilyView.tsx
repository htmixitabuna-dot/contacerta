import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  ArrowUpCircle,
  Check,
  ChevronRight,
  Download,
  LogOut,
  UserPlus,
  Users,
  X,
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
import type { User } from 'firebase/auth';
import {
  Bill,
  Household,
  HouseholdInvite,
  Income,
  formatMonthShort,
  shiftMonthKey,
} from '../types/finance';
import {
  LIMITS,
  exportMonthToCSV,
  formatBRL,
  parseCurrencyInput,
  validateEmail,
} from '../lib/validation';

interface FamilyViewProps {
  user: User;
  household: Household;
  monthKey: string;
  allBills: Bill[];
  allIncomes: Income[];
  sentInvites: HouseholdInvite[];
  receivedInvites: HouseholdInvite[];
  onSaveSettings: (settings: {
    name: string;
    greetingName: string;
    memberLabelSelf: string;
    memberLabelPartner: string;
    savingsGoal: number;
  }) => Promise<void>;
  onSendInvite: (email: string) => Promise<void>;
  onAcceptInvite: (invite: HouseholdInvite) => Promise<void>;
  onRevokeInvite: (inviteId: string) => Promise<void>;
  onLeaveHousehold: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onGoToIncomes?: () => void;
}

export function FamilyView({
  user,
  household,
  monthKey,
  allBills,
  allIncomes,
  sentInvites,
  receivedInvites,
  onSaveSettings,
  onSendInvite,
  onAcceptInvite,
  onRevokeInvite,
  onLeaveHousehold,
  onSignOut,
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

  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [sendingInvite, setSendingInvite] = useState(false);

  const isOwner = household.ownerId === user.uid;

  useEffect(() => {
    setName(household.name);
    setGreetingName(household.greetingName);
    setMemberLabelSelf(household.memberLabelSelf);
    setMemberLabelPartner(household.memberLabelPartner);
    setSavingsGoalText(household.savingsGoal.toFixed(2).replace('.', ','));
  }, [household]);

  const monthlyHistory = useMemo(() => {
    const months = [-4, -3, -2, -1, 0].map((d) => shiftMonthKey(monthKey, d));
    return months.map((mk) => {
      const entradas = allIncomes
        .filter((i) => i.monthKey === mk)
        .reduce((acc, i) => acc + i.amount, 0);
      const contas = allBills
        .filter((b) => b.monthKey === mk)
        .reduce((acc, b) => acc + b.amount, 0);
      return {
        month: formatMonthShort(mk),
        Entradas: Math.round(entradas * 100) / 100,
        Contas: Math.round(contas * 100) / 100,
      };
    });
  }, [allBills, allIncomes, monthKey]);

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
      setSettingsMsg('Preferências salvas com sucesso.');
    } catch (err) {
      setSettingsMsg(err instanceof Error ? err.message : 'Erro ao salvar.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleInvite = async (e: FormEvent) => {
    e.preventDefault();
    const err = validateEmail(inviteEmail);
    if (err) {
      setInviteError(err);
      return;
    }
    if (user.email && inviteEmail.trim().toLowerCase() === user.email.toLowerCase()) {
      setInviteError('Digite o e-mail Google da outra pessoa da família.');
      return;
    }
    setSendingInvite(true);
    setInviteError(null);
    try {
      await onSendInvite(inviteEmail.trim().toLowerCase());
      setInviteEmail('');
    } catch (error) {
      setInviteError(error instanceof Error ? error.message : 'Erro ao enviar convite.');
    } finally {
      setSendingInvite(false);
    }
  };

  const currentMonthBills = useMemo(
    () => allBills.filter((b) => b.monthKey === monthKey),
    [allBills, monthKey],
  );
  const currentMonthIncomes = useMemo(
    () => allIncomes.filter((i) => i.monthKey === monthKey),
    [allIncomes, monthKey],
  );

  const pendingReceived = receivedInvites.filter((i) => i.status === 'pending');
  const pendingSent = sentInvites.filter((i) => i.status === 'pending');

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0B3D2E] tracking-tight">
            Família e ajustes
          </h1>
          <p className="text-sm text-[#52635D] mt-1">
            Conectado como {user.email || user.displayName}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => exportMonthToCSV(monthKey, household, currentMonthIncomes, currentMonthBills)}
            className="min-h-[44px] px-4 rounded-xl bg-white border border-[#E1E7E4] text-[#0B3D2E] text-sm font-semibold flex items-center gap-2 hover:bg-[#F4F6F5] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            Exportar CSV
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="min-h-[44px] px-4 rounded-xl bg-white border border-[#E1E7E4] text-[#B93125] text-sm font-semibold flex items-center gap-2 hover:bg-[#FDECEA] transition-colors cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-4 h-4" />
            Sair
          </button>
        </div>
      </div>

      {/* Atalho rápido para Salários e Entradas */}
      {onGoToIncomes && (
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
                Salários e Entradas
              </p>
              <p className="text-xs text-[#5C6E67] truncate">
                Gerenciar salário mensal, rendas extras e itens fixos
              </p>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-[#8A9B94] shrink-0" />
        </button>
      )}

      {/* Convites recebidos */}
      {pendingReceived.length > 0 && (
        <section className="bg-[#E5FFF2] border border-[#9AE6BF] rounded-3xl p-6 space-y-3">
          <h2 className="font-display text-lg font-bold text-[#0B3D2E]">
            Convites para casa compartilhada
          </h2>
          {pendingReceived.map((invite) => (
            <div
              key={invite.id}
              className="bg-white rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border border-[#D4EFE1]"
            >
              <div>
                <p className="font-semibold text-[#0B3D2E]">{invite.householdName}</p>
                <p className="text-xs text-[#52635D]">
                  Você foi convidado para acompanhar esta casa juntos.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onAcceptInvite(invite)}
                className="min-h-[42px] px-4 rounded-xl bg-[#0B3D2E] text-white text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#135440] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Check className="w-4 h-4 text-[#00FF88]" />
                Aceitar convite
              </button>
            </div>
          ))}
        </section>
      )}

      {/* Comparativo dos últimos meses */}
      <section className="bg-white rounded-3xl p-6 border border-[#E1E7E4]">
        <h2 className="font-display text-lg font-bold text-[#0B3D2E]">
          Evolução dos últimos 5 meses
        </h2>
        <p className="text-xs text-[#52635D] mt-0.5 mb-5">
          Compare suas entradas com o total de contas mês a mês
        </p>

        <div className="h-[240px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthlyHistory} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E9EFEC" vertical={false} />
              <XAxis dataKey="month" tick={{ fill: '#52635D', fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#52635D', fontSize: 12 }} axisLine={false} tickLine={false} />
              <Tooltip
                formatter={(val: unknown) => formatBRL(Number(val))}
                contentStyle={{
                  borderRadius: '12px',
                  border: '1px solid #E1E7E4',
                  fontSize: '13px',
                }}
              />
              <Bar dataKey="Entradas" fill="#0B3D2E" radius={[6, 6, 0, 0]} maxBarSize={32} />
              <Bar dataKey="Contas" fill="#B93125" radius={[6, 6, 0, 0]} maxBarSize={32} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Configurações da casa */}
        <section className="bg-white rounded-3xl p-6 border border-[#E1E7E4]">
          <h2 className="font-display text-lg font-bold text-[#0B3D2E] mb-4">
            Personalizar a casa
          </h2>
          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label htmlFor="hh-name" className="block text-sm font-semibold text-[#0F1F1A] mb-1.5">
                Nome da casa
              </label>
              <input
                id="hh-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={LIMITS.HOUSEHOLD_NAME_MAX}
                className="w-full min-h-[46px] px-4 rounded-xl bg-[#F4F6F5] border border-[#DCE3DF] text-sm text-[#0F1F1A] focus:outline-none focus:ring-2 focus:ring-[#0B3D2E] focus:bg-white"
              />
            </div>

            <div>
              <label htmlFor="hh-greeting" className="block text-sm font-semibold text-[#0F1F1A] mb-1.5">
                Nome na saudação
              </label>
              <input
                id="hh-greeting"
                type="text"
                value={greetingName}
                onChange={(e) => setGreetingName(e.target.value)}
                maxLength={LIMITS.GREETING_NAME_MAX}
                placeholder="Ex: Inho"
                className="w-full min-h-[46px] px-4 rounded-xl bg-[#F4F6F5] border border-[#DCE3DF] text-sm text-[#0F1F1A] focus:outline-none focus:ring-2 focus:ring-[#0B3D2E] focus:bg-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="hh-self" className="block text-sm font-semibold text-[#0F1F1A] mb-1.5">
                  Rótulo “Eu”
                </label>
                <input
                  id="hh-self"
                  type="text"
                  value={memberLabelSelf}
                  onChange={(e) => setMemberLabelSelf(e.target.value)}
                  maxLength={LIMITS.MEMBER_LABEL_MAX}
                  className="w-full min-h-[46px] px-4 rounded-xl bg-[#F4F6F5] border border-[#DCE3DF] text-sm text-[#0F1F1A] focus:outline-none focus:ring-2 focus:ring-[#0B3D2E] focus:bg-white"
                />
              </div>

              <div>
                <label htmlFor="hh-partner" className="block text-sm font-semibold text-[#0F1F1A] mb-1.5">
                  Rótulo “Esposa”
                </label>
                <input
                  id="hh-partner"
                  type="text"
                  value={memberLabelPartner}
                  onChange={(e) => setMemberLabelPartner(e.target.value)}
                  maxLength={LIMITS.MEMBER_LABEL_MAX}
                  className="w-full min-h-[46px] px-4 rounded-xl bg-[#F4F6F5] border border-[#DCE3DF] text-sm text-[#0F1F1A] focus:outline-none focus:ring-2 focus:ring-[#0B3D2E] focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label htmlFor="hh-goal" className="block text-sm font-semibold text-[#0F1F1A] mb-1.5">
                Meta mensal de economia (R$)
              </label>
              <input
                id="hh-goal"
                type="text"
                inputMode="decimal"
                value={savingsGoalText}
                onChange={(e) => setSavingsGoalText(e.target.value)}
                className="w-full min-h-[46px] px-4 rounded-xl bg-[#F4F6F5] border border-[#DCE3DF] text-sm font-semibold tabular-nums text-[#0F1F1A] focus:outline-none focus:ring-2 focus:ring-[#0B3D2E] focus:bg-white"
              />
            </div>

            {settingsMsg && (
              <p className="text-sm text-[#135440] font-medium">{settingsMsg}</p>
            )}

            <button
              type="submit"
              disabled={savingSettings}
              className="w-full min-h-[48px] rounded-2xl bg-[#0B3D2E] text-white font-display font-bold text-sm hover:bg-[#135440] transition-colors cursor-pointer disabled:opacity-60"
            >
              {savingSettings ? 'Salvando...' : 'Salvar ajustes'}
            </button>
          </form>
        </section>

        {/* Compartilhar a casa com o cônjuge */}
        <section className="bg-white rounded-3xl p-6 border border-[#E1E7E4] flex flex-col">
          <div className="flex items-center gap-2.5 mb-2">
            <Users className="w-5 h-5 text-[#0B3D2E]" />
            <h2 className="font-display text-lg font-bold text-[#0B3D2E]">
              Compartilhar com a família
            </h2>
          </div>

          {isOwner ? (
            <>
              <p className="text-sm text-[#52635D] mb-5">
                Convide o e-mail Google da sua esposa ou parceiro(a) para acompanhar e atualizar as contas da casa juntos.
              </p>

              <form onSubmit={handleInvite} className="space-y-3">
                <input
                  type="email"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  maxLength={LIMITS.EMAIL_MAX}
                  placeholder="exemplo@gmail.com"
                  aria-label="E-mail Google do cônjuge"
                  className="w-full min-h-[46px] px-4 rounded-xl bg-[#F4F6F5] border border-[#DCE3DF] text-sm text-[#0F1F1A] focus:outline-none focus:ring-2 focus:ring-[#0B3D2E] focus:bg-white"
                />
                {inviteError && (
                  <p className="text-xs text-[#B93125] font-medium">{inviteError}</p>
                )}
                <button
                  type="submit"
                  disabled={sendingInvite}
                  className="w-full min-h-[48px] rounded-2xl bg-[#00FF88] text-[#0B3D2E] font-display font-bold text-sm flex items-center justify-center gap-2 hover:bg-[#00e87b] transition-colors cursor-pointer disabled:opacity-60"
                >
                  <UserPlus className="w-4 h-4" />
                  {sendingInvite ? 'Enviando...' : 'Enviar convite'}
                </button>
              </form>

              {pendingSent.length > 0 && (
                <div className="mt-6 pt-5 border-t border-[#EEF2F0]">
                  <p className="text-xs font-semibold text-[#52635D] mb-2">
                    Convites pendentes
                  </p>
                  <div className="divide-y divide-[#EEF2F0]">
                    {pendingSent.map((inv) => (
                      <div key={inv.id} className="py-2.5 flex items-center justify-between gap-2 text-sm">
                        <span className="text-[#0F1F1A] truncate">{inv.invitedEmail}</span>
                        <button
                          type="button"
                          onClick={() => onRevokeInvite(inv.id)}
                          aria-label={`Cancelar convite para ${inv.invitedEmail}`}
                          className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-xl text-[#52635D] hover:bg-[#FDECEA] hover:text-[#B93125] transition-colors cursor-pointer shrink-0"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="flex-1 flex flex-col justify-between">
              <p className="text-sm text-[#52635D]">
                Você está acessando a casa compartilhada <strong>{household.name}</strong>. Tudo o que você altera aparece em tempo real para a família.
              </p>
              <button
                type="button"
                onClick={onLeaveHousehold}
                className="mt-6 w-full min-h-[46px] rounded-2xl bg-[#FDECEA] text-[#912018] font-semibold text-sm hover:bg-[#fadbd8] transition-colors cursor-pointer"
              >
                Voltar para minha casa individual
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
