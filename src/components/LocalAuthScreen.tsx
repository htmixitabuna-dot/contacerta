import { FormEvent, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  ShieldCheck,
  User as UserIcon,
  WifiOff,
} from 'lucide-react';
import { ContaCertaLogo } from './BrandMark';
import { PWAInstallButton } from './PWAInstallButton';
import { LIMITS } from '../lib/validation';

interface LocalAuthScreenProps {
  mode: 'setup' | 'login';
  usernameHint: string;
  onCreateAccount: (username: string, password: string) => Promise<void>;
  onLogin: (username: string, password: string) => Promise<string | null>;
  onForgotPasswordReset: () => void;
}

export function LocalAuthScreen({
  mode,
  usernameHint,
  onCreateAccount,
  onLogin,
  onForgotPasswordReset,
}: LocalAuthScreenProps) {
  const [username, setUsername] = useState(mode === 'login' ? usernameHint : '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const isSetup = mode === 'setup';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanUser = username.trim();
    if (cleanUser.length < LIMITS.USERNAME_MIN || cleanUser.length > LIMITS.USERNAME_MAX) {
      setError(`Informe um nome de usuário entre ${LIMITS.USERNAME_MIN} e ${LIMITS.USERNAME_MAX} caracteres.`);
      return;
    }

    if (password.length < LIMITS.PASSWORD_MIN) {
      setError(`A senha precisa ter pelo menos ${LIMITS.PASSWORD_MIN} caracteres.`);
      return;
    }

    if (isSetup && password !== confirmPassword) {
      setError('As senhas digitadas não conferem.');
      return;
    }

    setBusy(true);
    try {
      if (isSetup) {
        await onCreateAccount(cleanUser, password);
      } else {
        const loginErr = await onLogin(cleanUser, password);
        if (loginErr) {
          setError(loginErr);
          setPassword('');
        }
      }
    } catch {
      setError('Não foi possível acessar o armazenamento local deste aparelho.');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmReset = () => {
    setConfirmResetOpen(false);
    setUsername('');
    setPassword('');
    setConfirmPassword('');
    setError(null);
    onForgotPasswordReset();
  };

  return (
    <div className="min-h-screen bg-[#F5F8F6] flex flex-col">
      <header className="w-full max-w-5xl mx-auto px-5 h-16 flex items-center justify-between gap-3">
        <ContaCertaLogo />
        <PWAInstallButton variant="compact" />
      </header>

      <main className="flex-1 flex items-center justify-center px-5 py-6 sm:py-10">
        <div className="w-full max-w-md bg-white rounded-3xl p-6 sm:p-8 card-soft border border-[#E2ECE6]">
          <div className="w-14 h-14 rounded-2xl hero-salary-bg flex items-center justify-center mb-5">
            <Lock className="w-7 h-7 text-[#A3F318]" />
          </div>

          <h1 className="font-display text-2xl sm:text-[1.7rem] font-extrabold text-[#0B3D2E] leading-tight">
            {isSetup ? 'Crie seu acesso local' : 'Entrar no Conta Certa'}
          </h1>
          <p className="text-sm text-[#5C6E67] mt-1.5 leading-relaxed">
            {isSetup
              ? 'Na primeira vez, escolha um usuário e uma senha. Tudo fica salvo e protegido só neste celular, sem internet e sem nuvem.'
              : 'Digite seu usuário e senha para desbloquear suas contas salvas neste aparelho.'}
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {error && (
              <div
                role="alert"
                className="px-4 py-3 rounded-2xl bg-[#FFF0EA] border border-[#F8CBB8] text-[#B43D12] text-sm font-medium"
              >
                {error}
              </div>
            )}

            <div>
              <label htmlFor="auth-user" className="block text-sm font-semibold text-[#0B3D2E] mb-1.5">
                Nome de usuário
              </label>
              <div className="relative">
                <UserIcon className="w-4 h-4 text-[#7E8F89] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="auth-user"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  maxLength={LIMITS.USERNAME_MAX}
                  placeholder="Ex: Ana ou Inho"
                  autoFocus={!isSetup || !username}
                  className="w-full min-h-[50px] pl-11 pr-4 rounded-2xl bg-[#F5F8F6] border border-[#DCE5E0] text-[#0F231C] text-base placeholder:text-[#869790] focus:outline-none focus:ring-2 focus:ring-[#0B3D2E] focus:bg-white transition-colors"
                />
              </div>
            </div>

            <div>
              <label htmlFor="auth-pass" className="block text-sm font-semibold text-[#0B3D2E] mb-1.5">
                Senha
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#7E8F89] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="auth-pass"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={isSetup ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  maxLength={LIMITS.PASSWORD_MAX}
                  placeholder={isSetup ? 'Mínimo de 4 caracteres' : 'Digite sua senha'}
                  className="w-full min-h-[50px] pl-11 pr-12 rounded-2xl bg-[#F5F8F6] border border-[#DCE5E0] text-[#0F231C] text-base placeholder:text-[#869790] focus:outline-none focus:ring-2 focus:ring-[#0B3D2E] focus:bg-white transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                  className="w-11 h-11 absolute right-1 top-1/2 -translate-y-1/2 flex items-center justify-center rounded-xl text-[#5C6E67] hover:text-[#0B3D2E] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            {isSetup && (
              <div>
                <label htmlFor="auth-confirm" className="block text-sm font-semibold text-[#0B3D2E] mb-1.5">
                  Confirmar senha
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#7E8F89] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="auth-confirm"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    maxLength={LIMITS.PASSWORD_MAX}
                    placeholder="Repita sua senha"
                    className="w-full min-h-[50px] pl-11 pr-4 rounded-2xl bg-[#F5F8F6] border border-[#DCE5E0] text-[#0F231C] text-base placeholder:text-[#869790] focus:outline-none focus:ring-2 focus:ring-[#0B3D2E] focus:bg-white transition-colors"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full min-h-[54px] mt-2 px-6 rounded-2xl bg-[#00FF88] text-[#0B3D2E] font-display font-extrabold text-base flex items-center justify-center gap-2 hover:bg-[#00e87b] active:scale-[0.98] transition-all disabled:opacity-60 cursor-pointer shadow-[0_6px_18px_rgba(0,255,136,0.28)]"
            >
              {busy
                ? isSetup
                  ? 'Criando acesso seguro...'
                  : 'Verificando...'
                : isSetup
                  ? 'Criar e começar'
                  : 'Entrar'}
              {!busy && <ArrowRight className="w-5 h-5" />}
            </button>
          </form>

          {!isSetup && (
            <div className="mt-4 text-center">
              <button
                type="button"
                onClick={() => setConfirmResetOpen(true)}
                className="min-h-[40px] px-3 text-sm font-semibold text-[#5C6E67] hover:text-[#EF5A29] transition-colors cursor-pointer underline underline-offset-4"
              >
                Esqueci minha senha
              </button>
            </div>
          )}

          <div className="mt-6 pt-5 border-t border-[#EDF2EF] flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs text-[#5C6E67]">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#12794C]" />
              Senha criptografada no aparelho
            </span>
            <span className="inline-flex items-center gap-1.5">
              <WifiOff className="w-4 h-4 text-[#12794C]" />
              100% offline
            </span>
          </div>
        </div>
      </main>

      {/* Modal de confirmação para Esqueci minha senha */}
      {confirmResetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-5"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-dialog-title"
          onClick={() => setConfirmResetOpen(false)}
        >
          <div
            className="w-full max-w-sm bg-white rounded-3xl p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-12 h-12 rounded-2xl bg-[#FFF0EA] text-[#EF5A29] flex items-center justify-center mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h2 id="reset-dialog-title" className="font-display text-xl font-extrabold text-[#0B3D2E]">
              Esqueci minha senha
            </h2>
            <p className="text-sm text-[#5C6E67] leading-relaxed mt-2">
              Como seus dados ficam salvos <strong className="text-[#0B3D2E]">apenas neste celular</strong> e não existem em nenhum servidor, criar uma nova senha vai <strong className="text-[#B43D12]">apagar todas as contas e registros locais</strong>.
            </p>
            <p className="text-xs text-[#5C6E67] mt-2">
              Deseja apagar os dados locais e criar um novo acesso?
            </p>

            <div className="mt-6 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setConfirmResetOpen(false)}
                className="flex-1 min-h-[48px] rounded-2xl bg-[#F4F6F5] text-[#0B3D2E] font-semibold text-sm hover:bg-[#E7ECEA] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmReset}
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
