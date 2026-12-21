import React from 'react';
import type { CutInData } from '../game/types';
import { PortraitAvatar } from './PortraitAvatar';

interface CutInBannerProps {
  cutIn: CutInData | null;
}

export const CutInBanner: React.FC<CutInBannerProps> = ({ cutIn }) => {
  if (!cutIn) return null;

  const isEnemy = cutIn.faction === 'enemy';
  const isIcy = cutIn.unitTemplateId === 'icy';
  const isStormy = cutIn.unitTemplateId === 'stormy';
  const isSailorMoon = cutIn.unitTemplateId === 'sailor_moon';
  const isStellaWinx = cutIn.unitTemplateId === 'stella_winx';
  const isSailorMercury = cutIn.unitTemplateId === 'sailor_mercury';
  const isTecnaWinx = cutIn.unitTemplateId === 'tecna_winx';
  const isZenithEnemy =
    cutIn.unitTemplateId === 'zenith_drone' || cutIn.unitTemplateId === 'zenith_robot';

  return (
    <div
      className="absolute inset-0 z-40 pointer-events-none flex items-center justify-center overflow-hidden bg-black/45"
      aria-live="assertive"
    >
      {/* Faixa diagonal cinematográfica */}
      <div
        className={`animate-cutin-band relative w-full h-36 sm:h-48 border-y-4 overflow-hidden flex items-center ${
          isIcy
            ? 'border-sky-300 shadow-[0_0_50px_rgba(56,189,248,0.65)]'
            : isStormy
            ? 'border-fuchsia-300 shadow-[0_0_50px_rgba(232,121,249,0.7)]'
            : isSailorMoon
            ? 'border-pink-200 shadow-[0_0_55px_rgba(244,114,182,0.75)]'
            : isStellaWinx
            ? 'border-yellow-200 shadow-[0_0_55px_rgba(250,204,21,0.8)]'
            : isSailorMercury
            ? 'border-cyan-200 shadow-[0_0_58px_rgba(56,189,248,0.85)]'
            : isTecnaWinx
            ? 'border-emerald-300 shadow-[0_0_58px_rgba(74,222,128,0.8)]'
            : isZenithEnemy
            ? 'border-rose-400 shadow-[0_0_52px_rgba(244,63,94,0.82)]'
            : 'border-amber-300 shadow-[0_0_50px_rgba(250,204,21,0.55)]'
        }`}
        style={{
          background: isIcy
            ? 'linear-gradient(90deg, #081A38 0%, #0284C7 45%, #38BDF8 100%)'
            : isStormy
            ? 'linear-gradient(90deg, #1E0636 0%, #9333EA 45%, #EC4899 100%)'
            : isSailorMoon
            ? 'linear-gradient(90deg, #171E54 0%, #BE185D 50%, #FACC15 100%)'
            : isStellaWinx
            ? 'linear-gradient(90deg, #431407 0%, #EA580C 48%, #FACC15 100%)'
            : isSailorMercury
            ? 'linear-gradient(90deg, #061A3A 0%, #0369A1 46%, #38BDF8 85%, #BAE6FD 100%)'
            : isTecnaWinx
            ? 'linear-gradient(90deg, #1E1042 0%, #6D28D9 42%, #10B981 82%, #6EE7B7 100%)'
            : isZenithEnemy
            ? 'linear-gradient(90deg, #110F29 0%, #3730A3 42%, #E11D48 92%)'
            : isEnemy
            ? 'linear-gradient(90deg, #1E0B36 0%, #7E22CE 45%, #BE185D 100%)'
            : 'linear-gradient(90deg, #0E173B 0%, #2563EB 45%, #D97706 100%)',
        }}
      >
        <div className="animate-speed-lines absolute inset-0 opacity-70" />

        <div className="relative z-10 max-w-5xl mx-auto w-full px-6 sm:px-14 flex items-center justify-between gap-4 sm:gap-6">
          <div className="flex flex-col gap-1 min-w-0 flex-1">
            <span className="text-[13px] sm:text-sm font-semibold tracking-wider text-amber-200">
              {cutIn.unitName} · {cutIn.unitTitle}
            </span>
            <h2 className="font-display text-2xl sm:text-3xl md:text-4xl font-extrabold text-white leading-tight drop-shadow-[0_3px_10px_rgba(0,0,0,0.85)]">
              {cutIn.skillName}
            </h2>
            <p className="text-[14px] sm:text-base italic text-amber-100/95 line-clamp-2">
              “{cutIn.quote}”
            </p>
          </div>

          <div className="animate-cutin-portrait w-28 h-32 sm:w-44 sm:h-44 rounded-xl overflow-hidden border-2 border-white/80 shadow-2xl shrink-0 bg-[#090C1E]">
            <PortraitAvatar
              templateId={cutIn.unitTemplateId}
              name={cutIn.unitName}
              useCutIn
            />
          </div>
        </div>
      </div>
    </div>
  );
};
