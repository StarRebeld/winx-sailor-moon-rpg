import React, { useEffect, useState } from 'react';
import { Coins, Sparkles } from 'lucide-react';
import {
  getProcessedEconomyIcons,
  subscribeProcessedAssets,
} from '../canvas/spriteProcessor';
import { ECONOMY_ICONS_SHEET_URL } from '../config/assetRegistry';
import type { EconomyIconId } from '../game/types';

interface EconomyIconProps {
  id: EconomyIconId;
  className?: string;
  alt?: string;
}

export const EconomyIcon: React.FC<EconomyIconProps> = ({
  id,
  className = 'w-6 h-6',
  alt,
}) => {
  const [, setVersion] = useState(0);

  useEffect(() => {
    return subscribeProcessedAssets(() => setVersion((v) => v + 1));
  }, []);

  const icons = getProcessedEconomyIcons(ECONOMY_ICONS_SHEET_URL);
  const src = icons?.[id];

  if (!src) {
    return id === 'coin' ? (
      <Coins className={`${className} text-amber-300 shrink-0`} />
    ) : (
      <Sparkles className={`${className} text-amber-200 shrink-0`} />
    );
  }

  return (
    <img
      src={src}
      alt={alt ?? id}
      className={`${className} object-contain shrink-0 select-none pointer-events-none`}
      draggable={false}
    />
  );
};
