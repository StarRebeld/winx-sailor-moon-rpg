import React from 'react';
import { Trophy } from 'lucide-react';
import type { AchievementDef } from '../game/achievements';
import { EconomyIcon } from './EconomyIcon';

interface AchievementToastProps {
  achievement: AchievementDef | null;
}

export const AchievementToast: React.FC<AchievementToastProps> = ({ achievement }) => {
  if (!achievement) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed top-3 left-1/2 -translate-x-1/2 z-[75] max-w-[92vw]"
    >
      <div className="rounded-xl bg-gradient-to-r from-[#2A1D06]/95 via-[#1C1408]/95 to-[#2A1D06]/95 border border-[#FACC15] px-3.5 py-2 shadow-[0_8px_28px_rgba(250,204,21,0.35)] backdrop-blur-sm flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-lg bg-[#FACC15]/20 border border-[#FACC15]/80 flex items-center justify-center shrink-0">
          <Trophy className="w-4 h-4 text-[#FACC15]" />
        </div>
        <div className="min-w-0 leading-tight">
          <div className="text-[10px] font-black uppercase tracking-widest text-[#FDE047]">
            Conquista Desbloqueada!
          </div>
          <div className="text-xs sm:text-sm font-black text-amber-50 truncate">
            {achievement.iconGlyph} {achievement.title}
          </div>
        </div>
        <div className="ml-1 px-2 py-0.5 rounded-lg bg-[#0B0F26]/80 border border-amber-300/60 flex items-center gap-1 text-[11px] font-black text-amber-200 shrink-0">
          <span>+{achievement.rewardCoins}</span>
          <EconomyIcon id="coin" className="w-3.5 h-3.5" alt="Moedas" />
        </div>
      </div>
    </div>
  );
};
