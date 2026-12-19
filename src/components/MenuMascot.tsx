import React, { useEffect, useRef, useState } from 'react';
import {
  getProcessedMascotsSheet,
  subscribeProcessedAssets,
  type ProcessedMascotsSheet,
} from '../canvas/spriteProcessor';
import { TITLE_ASSETS } from '../config/assetRegistry';

export type MenuMascotKind = 'cats' | 'kiko' | 'pixies' | 'lockette' | 'amore';

interface MenuMascotProps {
  kind: MenuMascotKind;
  fps?: number;
  className?: string;
  alt?: string;
  showSparkles?: boolean;
}

const FRAME_CYCLE = [0, 1, 2, 1];

export const MenuMascot: React.FC<MenuMascotProps> = ({
  kind,
  fps = 2.6,
  className = '',
  alt = 'Mascote animado',
  showSparkles = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [sheet, setSheet] = useState<ProcessedMascotsSheet | null>(() =>
    getProcessedMascotsSheet(TITLE_ASSETS.mascotsSheetUrl)
  );

  useEffect(() => {
    const sync = () => {
      const next = getProcessedMascotsSheet(TITLE_ASSETS.mascotsSheetUrl);
      if (next) setSheet(next);
    };
    sync();
    return subscribeProcessedAssets(sync);
  }, []);

  const frames =
    sheet == null
      ? null
      : kind === 'lockette'
      ? sheet.lockette ?? sheet.pixies
      : kind === 'amore'
      ? sheet.amore ?? sheet.pixies
      : sheet[kind];

  useEffect(() => {
    if (!frames || frames.length === 0) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const fw = frames[0].width;
    const fh = frames[0].height;
    if (canvas.width !== fw || canvas.height !== fh) {
      canvas.width = fw;
      canvas.height = fh;
    }

    let rafId = 0;
    let lastDrawn = -1;
    let start: number | null = null;

    const draw = (now: number) => {
      if (start === null) start = now;
      const elapsed = Math.max(0, (now - start) / 1000);
      const step = Math.floor(elapsed * fps) % FRAME_CYCLE.length;
      const frameIdx = Math.min(frames.length - 1, Math.max(0, FRAME_CYCLE[step] ?? 0));
      const frame = frames[frameIdx];
      if (frame && frameIdx !== lastDrawn) {
        lastDrawn = frameIdx;
        ctx.clearRect(0, 0, fw, fh);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(frame, 0, 0);
      }
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [frames, fps]);

  if (!frames || frames.length === 0) return null;

  return (
    <div
      className={`relative pointer-events-none select-none ${className}`}
      aria-label={alt}
      role="img"
    >
      {showSparkles && (
        <>
          <span
            className="absolute -top-1 -left-1 w-2 h-2 rounded-full bg-amber-200 animate-stardust-drift"
            style={{
              boxShadow: '0 0 8px #FDE047',
              animationDuration: '2.4s',
            }}
          />
          <span
            className="absolute top-1/4 -right-1.5 w-1.5 h-1.5 rounded-full bg-pink-200 animate-stardust-drift"
            style={{
              boxShadow: '0 0 7px #F9A8D4',
              animationDuration: '2.9s',
              animationDelay: '0.6s',
            }}
          />
          <span
            className="absolute bottom-2 -left-1.5 w-1.5 h-1.5 rounded-full bg-sky-200 animate-stardust-drift"
            style={{
              boxShadow: '0 0 7px #7DD3FC',
              animationDuration: '2.6s',
              animationDelay: '1.1s',
            }}
          />
        </>
      )}
      <canvas
        ref={canvasRef}
        className="w-full h-full object-contain object-bottom drop-shadow-[0_4px_10px_rgba(4,6,20,0.65)]"
      />
    </div>
  );
};
