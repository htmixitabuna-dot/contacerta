import { useState } from 'react';
import { ArrowRight, CheckCircle2, Home, ShieldCheck } from 'lucide-react';
import { ContaCertaLogo } from './BrandMark';

interface WelcomeScreenProps {
  onSignIn: () => Promise<void>;
  loading: boolean;
  error: string | null;
}

const HERO_IMAGE = '/src/assets/images/lar_em_dia_hero_1798112472480.jpg';

export function WelcomeScreen({ onSignIn, loading, error }: WelcomeScreenProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div className="min-h-screen bg-[#F5F8F6] flex flex-col">
      <header className="w-full max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between">
        <ContaCertaLogo />
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-5 sm:px-8 py-6 sm:py-10 flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-stretch">
          <div className="flex flex-col justify-center py-2">
            <p className="text-sm font-medium text-[#135440] mb-3">
              Controle financeiro da casa e da família
            </p>
            <h1 className="font-display text-[clamp(2.25rem,4.5vw,3.5rem)] leading-[1.08] font-extrabold text-[#0B3D2E] tracking-tight text-balance mb-5">
              Saiba exatamente quanto sobra no fim do mês
            </h1>
            <p className="text-base text-[#52635D] leading-relaxed max-w-xl mb-8">
              Organize salários, contas a pagar, vencimentos da semana e gastos por categoria em um só lugar — rápido no celular e sem planilha complicada.
            </p>

            <div className="space-y-3 mb-8">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#0B3D2E] shrink-0 mt-0.5" />
                <p className="text-sm text-[#0F1F1A]">
                  <strong className="font-semibold">Resumo claro do mês:</strong> quanto entra, quanto sai e quanto fica livre.
                </p>
              </div>
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#0B3D2E] shrink-0 mt-0.5" />
                <p className="text-sm text-[#0F1F1A]">
                  <strong className="font-semibold">Contas sem atraso:</strong> alerta visual do que vence essa semana e quem paga.
                </p>
              </div>
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#0B3D2E] shrink-0 mt-0.5" />
                <p className="text-sm text-[#0F1F1A]">
                  <strong className="font-semibold">Feito para o casal:</strong> sincronizado na nuvem e pronto para compartilhar com o cônjuge.
                </p>
              </div>
            </div>

            {error && (
              <div className="mb-4 px-4 py-3 rounded-xl bg-[#FDECEA] text-[#912018] text-sm border border-[#F5C6C2]">
                {error}
              </div>
            )}

            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <button
                type="button"
                onClick={onSignIn}
                disabled={loading}
                className="min-h-[52px] px-7 py-3.5 rounded-2xl bg-[#00FF88] text-[#0B3D2E] font-display font-bold text-base flex items-center justify-center gap-2.5 hover:bg-[#00e87b] active:scale-[0.98] transition-all disabled:opacity-60 cursor-pointer whitespace-nowrap"
              >
                {loading ? 'Conectando...' : 'Entrar com Google'}
                {!loading && <ArrowRight className="w-5 h-5" />}
              </button>
              <span className="text-xs text-[#52635D] flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 shrink-0 text-[#135440]" />
                Seus dados ficam privados na sua conta
              </span>
            </div>
          </div>

          <div className="relative rounded-3xl overflow-hidden bg-[#0B3D2E] min-h-[300px] sm:min-h-[420px] flex">
            {!imgFailed ? (
              <img
                src={HERO_IMAGE}
                alt="Mesa de jantar iluminada com celular representando organização financeira da casa"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-[#0B3D2E] via-[#135440] to-[#0B3D2E]">
                <Home className="w-14 h-14 text-[#00FF88] mb-4" />
                <p className="font-display text-2xl font-bold text-white">Conta Certa</p>
                <p className="text-sm text-white/80 mt-2 max-w-xs">
                  A tranquilidade financeira da família na palma da mão.
                </p>
              </div>
            )}

            <div className="absolute inset-0 bg-gradient-to-t from-[#0B3D2E]/90 via-[#0B3D2E]/25 to-transparent flex items-end p-6 sm:p-8">
              <div className="w-full grid grid-cols-3 gap-3 text-white">
                <div className="bg-[#0B3D2E]/85 backdrop-blur-sm rounded-2xl p-3.5 border border-white/15">
                  <p className="text-xs text-white/75 mb-1">Salário</p>
                  <p className="font-display text-base sm:text-lg font-bold tabular-nums">R$ 8.000</p>
                </div>
                <div className="bg-[#0B3D2E]/85 backdrop-blur-sm rounded-2xl p-3.5 border border-white/15">
                  <p className="text-xs text-white/75 mb-1">Contas</p>
                  <p className="font-display text-base sm:text-lg font-bold tabular-nums text-[#FFB4AB]">R$ 5.085</p>
                </div>
                <div className="bg-[#00FF88] rounded-2xl p-3.5 text-[#0B3D2E]">
                  <p className="text-xs font-medium text-[#0B3D2E]/80 mb-1">Sobra livre</p>
                  <p className="font-display text-base sm:text-lg font-extrabold tabular-nums">R$ 2.915</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
