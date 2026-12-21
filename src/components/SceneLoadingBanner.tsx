import React from 'react';
import { Loader2 } from 'lucide-react';

interface SceneLoadingBannerProps {
  visible: boolean;
  label?: string;
}

/**
 * Subtle centered non-blocking fade banner shown briefly when entering a scene/chapter
 * whose assets are still finishing download on slower mobile connections.
 */
export const SceneLoadingBanner: React.FC<SceneLoadingBannerProps> = ({
  visible,
  label = 'Carregando cenário...',
}) => {
  return (
    <div
      aria-live="polite"
      aria-hidden={!visible}
      className={`pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[60] transition-opacity duration-200 ${
        visible ? 'opacity-100' : 'opacity-0'
      }`}
    >
      <div className="flex items-center gap-2 rounded-xl bg-[#0B0F26]/92 border border-[#E5C97B]/80 px-4 py-2 shadow-[0_8px_28px_rgba(0,0,0,0.75)] backdrop-blur-sm text-amber-100 text-[14px] font-semibold whitespace-nowrap">
        <Loader2 className="w-4 h-4 text-[#E5C97B] animate-spin shrink-0" />
        <span>{label}</span>
      </div>
    </div>
  );
};
