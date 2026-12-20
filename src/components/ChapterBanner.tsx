import React from 'react';
import { synthAudio } from '../audio/synthAudio';

export type ChapterBannerPhase = 'entering' | 'visible' | 'exiting';

export interface ChapterBannerData {
  id: number;
  temporada: string;
  numero: string;
  subtitle: string;
  title: string;
  phase: ChapterBannerPhase;
}

type BannerListener = (banner: ChapterBannerData | null) => void;

const FADE_IN_MS = 500;
const HOLD_MS = 2000;
const FADE_OUT_MS = 500;
const SKIP_FADE_OUT_MS = 220;

let nextBannerId = 1;
let currentBanner: ChapterBannerData | null = null;
let currentResolve: (() => void) | null = null;
let phaseTimers: number[] = [];
const listeners = new Set<BannerListener>();

function clearTimers() {
  phaseTimers.forEach((id) => window.clearTimeout(id));
  phaseTimers = [];
}

function notify() {
  listeners.forEach((fn) => fn(currentBanner));
}

function finishBanner(resolveNow: boolean) {
  clearTimers();
  const resolver = currentResolve;
  currentBanner = null;
  currentResolve = null;
  notify();
  if (resolveNow && resolver) {
    resolver();
  }
}

export function subscribeChapterBanner(listener: BannerListener): () => void {
  listeners.add(listener);
  listener(currentBanner);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Cancela imediatamente qualquer banner ativo (ex: ao trocar de cena ou voltar ao título).
 */
export function clearChapterBanner(): void {
  if (!currentBanner && !currentResolve) return;
  finishBanner(true);
}

/**
 * Dispara o fade-out rápido para pular o banner quando o jogador toca/clica ou pressiona Enter/Espaço.
 */
export function skipChapterBanner(): void {
  if (!currentBanner || currentBanner.phase === 'exiting') return;
  clearTimers();
  currentBanner = { ...currentBanner, phase: 'exiting' };
  notify();
  const id = currentBanner.id;
  const exitTimer = window.setTimeout(() => {
    if (currentBanner?.id !== id) return;
    finishBanner(true);
  }, SKIP_FADE_OUT_MS);
  phaseTimers.push(exitTimer);
}

/**
 * Função reutilizável para exibir o banner cinematográfico de transição de capítulo.
 * Retorna uma Promise que é resolvida quando o fade-out termina ou quando o jogador pula.
 *
 * Exemplo:
 *   await mostrarBannerCapitulo('1ª TEMPORADA', 'CAPÍTULO 1', 'Uma Sailor Senshi nasce!');
 */
export function mostrarBannerCapitulo(
  temporada: string,
  numero: string,
  titulo: string
): Promise<void> {
  // Encerra qualquer exibição anterior sem bloquear quem aguardava
  if (currentBanner || currentResolve) {
    finishBanner(true);
  }

  const cleanSeason = temporada.trim();
  const cleanNumber = numero.trim();
  const subtitle =
    cleanSeason && cleanNumber
      ? `${cleanSeason} — ${cleanNumber}`
      : cleanSeason || cleanNumber;

  const id = nextBannerId++;
  currentBanner = {
    id,
    temporada: cleanSeason,
    numero: cleanNumber,
    subtitle,
    title: titulo.trim(),
    phase: 'entering',
  };
  notify();

  synthAudio.unlock();
  synthAudio.playSfx('chapter_banner');

  return new Promise<void>((resolve) => {
    currentResolve = resolve;

    const showTimer = window.setTimeout(() => {
      if (currentBanner?.id !== id || currentBanner.phase !== 'entering') return;
      currentBanner = { ...currentBanner, phase: 'visible' };
      notify();
    }, 30);

    const exitStartTimer = window.setTimeout(() => {
      if (currentBanner?.id !== id || currentBanner.phase === 'exiting') return;
      currentBanner = { ...currentBanner, phase: 'exiting' };
      notify();
    }, FADE_IN_MS + HOLD_MS);

    const endTimer = window.setTimeout(() => {
      if (currentBanner?.id !== id) return;
      finishBanner(true);
    }, FADE_IN_MS + HOLD_MS + FADE_OUT_MS);

    phaseTimers.push(showTimer, exitStartTimer, endTimer);
  });
}

const STAR_SPARKLES: ReadonlyArray<{
  x: string;
  y: string;
  size: number;
  delay: string;
  duration: string;
}> = [
  { x: '11%', y: '22%', size: 14, delay: '0s', duration: '2.2s' },
  { x: '22%', y: '76%', size: 11, delay: '0.45s', duration: '2.6s' },
  { x: '34%', y: '16%', size: 9, delay: '0.9s', duration: '2.0s' },
  { x: '66%', y: '15%', size: 12, delay: '0.3s', duration: '2.4s' },
  { x: '79%', y: '78%', size: 13, delay: '0.7s', duration: '2.3s' },
  { x: '89%', y: '26%', size: 10, delay: '1.1s', duration: '2.5s' },
  { x: '16%', y: '51%', size: 9, delay: '0.2s', duration: '2.7s' },
  { x: '84%', y: '53%', size: 9, delay: '0.8s', duration: '2.1s' },
];

function FourPointStar({
  className,
  size = 12,
}: {
  className?: string;
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M12 1.5c.6 5.2 2.3 7.9 10.5 10.5-8.2 2.6-9.9 5.3-10.5 10.5-.6-5.2-2.3-7.9-10.5-10.5C9.7 9.4 11.4 6.7 12 1.5Z" />
    </svg>
  );
}

function CornerOrnament({ position }: { position: 'tl' | 'tr' | 'bl' | 'br' }) {
  const flipClass =
    position === 'tr'
      ? 'right-0 top-0 -scale-x-100'
      : position === 'bl'
      ? 'left-0 bottom-0 -scale-y-100'
      : position === 'br'
      ? 'right-0 bottom-0 -scale-x-100 -scale-y-100'
      : 'left-0 top-0';
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none absolute w-[clamp(22px,3.2cqw,34px)] h-[clamp(22px,3.2cqw,34px)] text-amber-300/85 ${flipClass}`}
    >
      <path
        d="M2 30V6a4 4 0 0 1 4-4h24"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <path
        d="M7 22V9a2 2 0 0 1 2-2h13"
        stroke="currentColor"
        strokeWidth="1"
        strokeOpacity="0.55"
      />
      <path
        d="M6.5 6.5l3 3-3 3-3-3 3-3Z"
        fill="currentColor"
      />
    </svg>
  );
}

interface ChapterBannerProps {
  banner: ChapterBannerData | null;
  onSkip: () => void;
}

export const ChapterBanner: React.FC<ChapterBannerProps> = ({ banner, onSkip }) => {
  if (!banner) return null;

  const isShowing = banner.phase === 'visible';
  const isExiting = banner.phase === 'exiting';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${banner.subtitle}: ${banner.title}`}
      onClick={(e) => {
        e.stopPropagation();
        onSkip();
      }}
      onPointerDown={(e) => e.stopPropagation()}
      className={`absolute inset-0 z-[45] flex flex-col items-center justify-center cursor-pointer select-none px-[6%] bg-[#050611]/72 backdrop-blur-[2px] transition-opacity ${
        isShowing
          ? 'opacity-100 duration-500 ease-out'
          : isExiting
          ? 'opacity-0 duration-300 ease-in'
          : 'opacity-0 duration-500 ease-out'
      }`}
    >
      {/* Brilho radial dourado-celestial sutil atrás da moldura */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 58% 42% at 50% 50%, rgba(250,204,21,0.16) 0%, rgba(168,85,247,0.08) 42%, rgba(5,6,17,0.42) 100%)',
        }}
      />

      {/* Brilhos estelares ao redor da moldura */}
      {STAR_SPARKLES.map((star, idx) => (
        <span
          key={idx}
          aria-hidden="true"
          className="animate-chapter-star pointer-events-none absolute text-amber-200 drop-shadow-[0_0_8px_rgba(253,224,71,0.75)]"
          style={{
            left: star.x,
            top: star.y,
            animationDelay: star.delay,
            animationDuration: star.duration,
          }}
        >
          <FourPointStar size={star.size} />
        </span>
      ))}

      {/* Moldura dourada central */}
      <div
        className={`relative w-full max-w-[min(86%,860px)] px-[clamp(24px,4.5cqw,56px)] py-[clamp(24px,4.8cqh,48px)] border border-amber-300/60 bg-gradient-to-b from-[#0E1330]/88 via-[#080B20]/90 to-[#0E1330]/88 shadow-[0_18px_60px_rgba(0,0,0,0.68),0_0_40px_rgba(250,204,21,0.18)] transition-transform ${
          isShowing
            ? 'scale-100 translate-y-0 duration-500 ease-out'
            : isExiting
            ? 'scale-[0.985] -translate-y-1 duration-300 ease-in'
            : 'scale-[0.97] translate-y-2 duration-500 ease-out'
        }`}
      >
        {/* Linha interna fina dourada */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-[6px] border border-amber-200/25"
        />

        <CornerOrnament position="tl" />
        <CornerOrnament position="tr" />
        <CornerOrnament position="bl" />
        <CornerOrnament position="br" />

        <div className="relative flex flex-col items-center text-center">
          {/* Subtítulo da Temporada / Número */}
          <p className="font-sans text-[clamp(10px,1.8cqh,14px)] font-semibold tracking-[0.28em] text-amber-200/95 uppercase drop-shadow-[0_1px_8px_rgba(250,204,21,0.4)]">
            {banner.subtitle}
          </p>

          {/* Divisor dourado com estrela central */}
          <div
            aria-hidden="true"
            className="my-[clamp(10px,1.9cqh,18px)] flex items-center justify-center gap-3 w-full max-w-[320px]"
          >
            <div className="h-[1px] flex-1 bg-gradient-to-r from-transparent via-amber-300/75 to-amber-300" />
            <FourPointStar
              size={14}
              className="text-amber-300 drop-shadow-[0_0_10px_rgba(253,224,71,0.85)]"
            />
            <div className="h-[1px] flex-1 bg-gradient-to-l from-transparent via-amber-300/75 to-amber-300" />
          </div>

          {/* Título principal do Capítulo */}
          <h2
            className="font-display text-[clamp(20px,4.4cqh,42px)] font-bold leading-tight text-[#FFF8E1] tracking-[0.03em] drop-shadow-[0_2px_18px_rgba(250,204,21,0.38)]"
            style={{ textWrap: 'balance' }}
          >
            {banner.title}
          </h2>
        </div>
      </div>

      {/* Indicação discreta para pular */}
      <span className="pointer-events-none absolute bottom-[clamp(14px,3.2cqh,28px)] font-sans text-[clamp(10px,1.55cqh,12.5px)] tracking-[0.14em] text-amber-100/65">
        Toque para pular
      </span>
    </div>
  );
};
