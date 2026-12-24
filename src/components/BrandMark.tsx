import {
  Car,
  CreditCard,
  HeartPulse,
  Home,
  MoreHorizontal,
  ShoppingCart,
  Smile,
  Wifi,
  Zap,
} from 'lucide-react';
import type { BillCategory } from '../types/finance';

export function ContaCertaLogo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2 select-none shrink-0">
      <svg
        width={compact ? 28 : 34}
        height={compact ? 28 : 34}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <path
          d="M5 18.5L20 6L35 18.5"
          stroke="#0B3D2E"
          strokeWidth="3.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M9 19V31C9 32.6569 10.3431 34 12 34H28C29.6569 34 31 32.6569 31 31V19"
          stroke="#0B3D2E"
          strokeWidth="3.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M14.5 23L19.2 27.5L32.5 11.5"
          stroke="#8BEA12"
          strokeWidth="4.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M27.5 10.5C30.2 8.2 33.4 8 34.8 8.3C34.7 10.6 33.5 13.4 30.8 14.8C29 15.7 27.2 14.8 26.8 13.2C26.5 12.1 26.8 11.1 27.5 10.5Z"
          fill="#8BEA12"
        />
      </svg>
      <span className="relative inline-flex flex-col leading-none">
        <span
          className={`font-display font-extrabold tracking-tight text-[#0B3D2E] whitespace-nowrap ${
            compact ? 'text-lg' : 'text-[1.35rem]'
          }`}
        >
          Conta <span className="text-[#145C40]">Certa</span>
        </span>
        {!compact && (
          <svg
            viewBox="0 0 112 6"
            className="w-full h-1.5 mt-0.5"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M2 4.5C34 1 78 1 110 3.8"
              stroke="#92EE18"
              strokeWidth="2.8"
              strokeLinecap="round"
            />
          </svg>
        )}
      </span>
    </span>
  );
}

/**
 * Ilustração vetorial sutil de carteira translúcida para o card hero de Salário.
 */
export function GlassWalletArt() {
  return (
    <svg
      viewBox="0 0 160 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="w-28 h-24 sm:w-36 sm:h-28 pointer-events-none select-none shrink-0"
    >
      <defs>
        <linearGradient id="gwBody" x1="20" y1="20" x2="140" y2="105" gradientUnits="userSpaceOnUse">
          <stop stopColor="#E6FFE9" stopOpacity="0.48" />
          <stop offset="1" stopColor="#75E86A" stopOpacity="0.14" />
        </linearGradient>
        <linearGradient id="gwFlap" x1="18" y1="18" x2="115" y2="55" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FFFFFF" stopOpacity="0.45" />
          <stop offset="1" stopColor="#9DF52A" stopOpacity="0.2" />
        </linearGradient>
        <radialGradient id="gwGlow" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(95 62) rotate(90) scale(55 72)">
          <stop stopColor="#A6FF24" stopOpacity="0.55" />
          <stop offset="1" stopColor="#A6FF24" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="95" cy="62" rx="70" ry="52" fill="url(#gwGlow)" />
      <circle cx="28" cy="24" r="10" fill="#B5FF47" fillOpacity="0.14" />
      <circle cx="136" cy="26" r="16" stroke="#B5FF47" strokeOpacity="0.2" strokeWidth="1.5" />
      <rect x="26" y="34" width="102" height="66" rx="16" fill="url(#gwBody)" stroke="#E3FFE8" strokeOpacity="0.55" strokeWidth="1.6" />
      <path d="M36 34L104 20C109 19 114 22.5 115 27.5L116 34" fill="url(#gwFlap)" stroke="#E3FFE8" strokeOpacity="0.4" strokeWidth="1.4" />
      <rect x="92" y="55" width="44" height="26" rx="13" fill="#0B3D2E" fillOpacity="0.55" stroke="#E3FFE8" strokeOpacity="0.6" strokeWidth="1.5" />
      <circle cx="106" cy="68" r="5" fill="#B5FF47" />
      <path d="M40 50H76" stroke="#FFFFFF" strokeOpacity="0.28" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M40 84H82" stroke="#FFFFFF" strokeOpacity="0.2" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Ilustração vetorial de moedas empilhadas com broto verde para o card "Quanto Vai Sobrar".
 */
export function CoinsSproutArt() {
  return (
    <svg
      viewBox="0 0 132 108"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="w-24 h-20 sm:w-28 sm:h-24 pointer-events-none select-none shrink-0"
    >
      <defs>
        <linearGradient id="coinTop" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#A9F61E" />
          <stop offset="1" stopColor="#2E9D57" />
        </linearGradient>
        <linearGradient id="coinSide" x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#0E5A39" />
          <stop offset="1" stopColor="#062B1E" />
        </linearGradient>
        <linearGradient id="leafGrad" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#9AF51E" />
          <stop offset="1" stopColor="#1E8B4B" />
        </linearGradient>
      </defs>

      {/* Sombra base */}
      <ellipse cx="66" cy="96" rx="48" ry="8" fill="#0B3D2E" fillOpacity="0.14" />

      {/* Pilha esquerda menor */}
      <ellipse cx="36" cy="84" rx="18" ry="7" fill="url(#coinSide)" />
      <rect x="18" y="75" width="36" height="9" fill="url(#coinSide)" />
      <ellipse cx="36" cy="75" rx="18" ry="7" fill="url(#coinTop)" />
      <ellipse cx="36" cy="69" rx="18" ry="7" fill="url(#coinSide)" />
      <rect x="18" y="61" width="36" height="8" fill="url(#coinSide)" />
      <ellipse cx="36" cy="61" rx="18" ry="7" fill="url(#coinTop)" />

      {/* Pilha direita média */}
      <ellipse cx="96" cy="86" rx="18" ry="7" fill="url(#coinSide)" />
      <rect x="78" y="74" width="36" height="12" fill="url(#coinSide)" />
      <ellipse cx="96" cy="74" rx="18" ry="7" fill="url(#coinTop)" />
      <ellipse cx="96" cy="65" rx="18" ry="7" fill="url(#coinSide)" />
      <rect x="78" y="57" width="36" height="8" fill="url(#coinSide)" />
      <ellipse cx="96" cy="57" rx="18" ry="7" fill="url(#coinTop)" />

      {/* Pilha central mais alta */}
      <ellipse cx="66" cy="89" rx="21" ry="8" fill="url(#coinSide)" />
      <rect x="45" y="73" width="42" height="16" fill="url(#coinSide)" />
      <ellipse cx="66" cy="73" rx="21" ry="8" fill="url(#coinTop)" />
      <ellipse cx="66" cy="63" rx="21" ry="8" fill="url(#coinSide)" />
      <rect x="45" y="51" width="42" height="12" fill="url(#coinSide)" />
      <ellipse cx="66" cy="51" rx="21" ry="8" fill="url(#coinTop)" />
      <ellipse cx="66" cy="44" rx="19" ry="7" fill="url(#coinSide)" />
      <ellipse cx="66" cy="41" rx="19" ry="6.5" fill="url(#coinTop)" />

      {/* Broto verde */}
      <path d="M66 41V22" stroke="#1E8B4B" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M66 25C57 24 50 18 50 11C59 11 65 16 66 25Z" fill="url(#leafGrad)" />
      <path d="M66 22C75 21 82 14 82 7C73 7 67 13 66 22Z" fill="url(#leafGrad)" />
    </svg>
  );
}

/**
 * Ícone colorido contextual para cada conta na lista "Vence essa semana" e "Contas".
 */
export function getBillVisual(name: string, category: BillCategory) {
  const lower = name.toLowerCase();
  if (lower.includes('luz') || lower.includes('energ')) {
    return { Icon: Zap, bg: 'bg-[#FFECE6]', color: 'text-[#EF5A29]' };
  }
  if (lower.includes('internet') || lower.includes('wifi') || lower.includes('fibra')) {
    return { Icon: Wifi, bg: 'bg-[#E6F1FE]', color: 'text-[#2563EB]' };
  }
  if (category === 'Casa' || lower.includes('aluguel') || lower.includes('condom')) {
    return { Icon: Home, bg: 'bg-[#EEE9FE]', color: 'text-[#7C3AED]' };
  }
  if (category === 'Alimentação' || lower.includes('mercado') || lower.includes('super')) {
    return { Icon: ShoppingCart, bg: 'bg-[#E5F9B8]', color: 'text-[#1E6B2F]' };
  }
  if (category === 'Cartão') {
    return { Icon: CreditCard, bg: 'bg-[#FFF3E0]', color: 'text-[#D97706]' };
  }
  if (category === 'Transporte') {
    return { Icon: Car, bg: 'bg-[#E0F2FE]', color: 'text-[#0284C7]' };
  }
  if (category === 'Saúde') {
    return { Icon: HeartPulse, bg: 'bg-[#FCE7F3]', color: 'text-[#DB2777]' };
  }
  if (category === 'Lazer') {
    return { Icon: Smile, bg: 'bg-[#E3F7EC]', color: 'text-[#0D7A4E]' };
  }
  return { Icon: MoreHorizontal, bg: 'bg-[#EEF2F0]', color: 'text-[#52635D]' };
}
