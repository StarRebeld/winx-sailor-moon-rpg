import React, { useEffect, useState } from 'react';
import { Backpack, BookOpen, Compass, Search } from 'lucide-react';
import {
  getProcessedHudMedallions,
  subscribeProcessedAssets,
} from '../canvas/spriteProcessor';
import { UI_HUD_MEDALLIONS_2X2_URL } from '../config/assetRegistry';

export type HudMedallionId = 'diary' | 'bag' | 'inspect' | 'menu';

interface HudMedallionButtonProps {
  id: HudMedallionId;
  label: string;
  ariaLabel?: string;
  onClick: () => void;
  active?: boolean;
  badgeCount?: number;
  sizeClass?: string;
}

export const HudMedallionButton: React.FC<HudMedallionButtonProps> = ({
  id,
  label,
  ariaLabel,
  onClick,
  active = false,
  badgeCount,
  sizeClass = 'w-[clamp(42px,8cqh,58px)] h-[clamp(42px,8cqh,58px)]',
}) => {
  const [, setVersion] = useState(0);

  useEffect(() => {
    return subscribeProcessedAssets(() => setVersion((v) => v + 1));
  }, []);

  const medallions = getProcessedHudMedallions(UI_HUD_MEDALLIONS_2X2_URL);
  const src = medallions?.[id];

  const renderFallback = () => {
    const iconCls = 'w-[54%] h-[54%] text-[#E5C97B]';
    if (id === 'diary') return <BookOpen className={iconCls} />;
    if (id === 'bag') return <Backpack className={iconCls} />;
    if (id === 'inspect') return <Search className={iconCls} />;
    return <Compass className={iconCls} />;
  };

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel ?? label}
      aria-pressed={active ? true : undefined}
      className="group relative flex flex-col items-center gap-[2px] cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 rounded-xl shrink-0"
    >
      <span
        className={`${sizeClass} relative flex items-center justify-center rounded-full transition-transform duration-150 group-hover:scale-105 group-active:scale-95 ${
          active
            ? 'ring-2 ring-cyan-300 shadow-[0_0_20px_rgba(56,189,248,0.85)]'
            : 'drop-shadow-[0_4px_10px_rgba(0,0,0,0.75)]'
        }`}
      >
        {src ? (
          <img
            src={src}
            alt={label}
            draggable={false}
            referrerPolicy="no-referrer"
            className="w-full h-full object-contain pointer-events-none"
          />
        ) : (
          <span className="w-full h-full rounded-full bg-[#0B0F26]/92 border-2 border-[#E5C97B]/85 flex items-center justify-center">
            {renderFallback()}
          </span>
        )}

        {typeof badgeCount === 'number' && badgeCount > 0 && (
          <span
            aria-hidden="true"
            className="absolute -top-0.5 -right-0.5 min-w-[20px] h-[20px] px-1 rounded-full bg-[#0B0F26] border border-[#E5C97B] font-mono-nums text-[11px] font-extrabold text-amber-200 flex items-center justify-center shadow"
          >
            {badgeCount}
          </span>
        )}
      </span>

      <span
        className={`text-[clamp(10.5px,1.65cqh,12.5px)] font-bold leading-none whitespace-nowrap tracking-wide drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)] ${
          active ? 'text-cyan-200' : 'text-amber-100 group-hover:text-amber-200'
        }`}
      >
        {label}
      </span>
    </button>
  );
};
