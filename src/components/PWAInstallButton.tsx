import { useState } from 'react';
import { Download, Share, Smartphone } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'card' | 'compact';
}

export function PWAInstallButton({ variant = 'card' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    if (variant === 'compact') {
      return (
        <button
          type="button"
          onClick={install}
          className="min-h-[40px] px-4 rounded-xl bg-[#E5F9B8] text-[#0B3D2E] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[#d8f39b] transition-colors cursor-pointer whitespace-nowrap"
        >
          <Download className="w-4 h-4" />
          Instalar app
        </button>
      );
    }

    return (
      <button
        type="button"
        onClick={install}
        className="w-full bg-white rounded-3xl p-5 card-soft flex items-center justify-between gap-3 hover:bg-[#FCFDFC] transition-colors cursor-pointer text-left"
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-[#E5F9B8] text-[#0B3D2E] flex items-center justify-center shrink-0">
            <Smartphone className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="font-display text-base font-bold text-[#0B3D2E]">
              Instalar no celular
            </p>
            <p className="text-xs text-[#5C6E67] truncate">
              Use como aplicativo na tela inicial, 100% offline
            </p>
          </div>
        </div>
        <Download className="w-5 h-5 text-[#136B46] shrink-0" />
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        {variant === 'compact' ? (
          <button
            type="button"
            onClick={() => setShowIOSGuide(true)}
            className="min-h-[40px] px-4 rounded-xl bg-[#E5F9B8] text-[#0B3D2E] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[#d8f39b] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Smartphone className="w-4 h-4" />
            Instalar no iPhone
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setShowIOSGuide(true)}
            className="w-full bg-white rounded-3xl p-5 card-soft flex items-center justify-between gap-3 hover:bg-[#FCFDFC] transition-colors cursor-pointer text-left"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-11 h-11 rounded-2xl bg-[#E5F9B8] text-[#0B3D2E] flex items-center justify-center shrink-0">
                <Smartphone className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="font-display text-base font-bold text-[#0B3D2E]">
                  Instalar no iPhone
                </p>
                <p className="text-xs text-[#5C6E67] truncate">
                  Veja como adicionar à tela inicial
                </p>
              </div>
            </div>
            <Share className="w-5 h-5 text-[#136B46] shrink-0" />
          </button>
        )}

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
            role="dialog"
            aria-modal="true"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="font-display text-lg font-extrabold text-[#0B3D2E]">
                Instalar no iPhone / iPad
              </h3>
              <ol className="mt-3 space-y-2 text-sm text-[#5C6E67] list-decimal list-inside">
                <li>
                  Toque no botão <strong className="text-[#0B3D2E]">Compartilhar</strong> do Safari.
                </li>
                <li>
                  Role para baixo e toque em <strong className="text-[#0B3D2E]">Adicionar à Tela de Início</strong>.
                </li>
                <li>
                  Confirme em <strong className="text-[#0B3D2E]">Adicionar</strong>. Pronto!
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full min-h-[46px] rounded-2xl bg-[#0B3D2E] text-white font-semibold text-sm cursor-pointer"
              >
                Entendi
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
