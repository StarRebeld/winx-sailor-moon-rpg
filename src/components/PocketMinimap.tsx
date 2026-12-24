import React from 'react';
import { Eye, EyeOff, Radar } from 'lucide-react';
import {
  OVERWORLD_LOGICAL_H,
  OVERWORLD_LOGICAL_W,
  type OverworldMapDef,
} from '../game/overworldData';
import type { Direction } from '../game/types';

export interface MinimapEntityPos {
  id: string;
  x: number;
  y: number;
  alerted?: boolean;
}

interface PocketMinimapProps {
  map: OverworldMapDef;
  playerPos: { x: number; y: number; dir: Direction };
  openedChests: string[];
  enemies: MinimapEntityPos[];
  visible: boolean;
  onToggleVisible: () => void;
  onOpenWorldMap?: () => void;
}

const RADAR_W = 160;
const RADAR_H = 90;

function dirToAngleDeg(dir: Direction): number {
  switch (dir) {
    case 'right':
      return 0;
    case 'down':
      return 90;
    case 'left':
      return 180;
    case 'up':
      return -90;
  }
}

export const PocketMinimap: React.FC<PocketMinimapProps> = ({
  map,
  playerPos,
  openedChests,
  enemies,
  visible,
  onToggleVisible,
  onOpenWorldMap,
}) => {
  const sx = RADAR_W / OVERWORLD_LOGICAL_W;
  const sy = RADAR_H / OVERWORLD_LOGICAL_H;

  const restPoints = map.interactables.filter((it) => it.kind === 'rest');
  const closedChests = map.interactables.filter(
    (it) => it.kind === 'chest' && !openedChests.includes(it.id)
  );
  const px = Math.max(4, Math.min(RADAR_W - 4, playerPos.x * sx));
  const py = Math.max(4, Math.min(RADAR_H - 4, playerPos.y * sy));

  return (
    <div className="pointer-events-auto flex flex-col items-end gap-1">
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={onToggleVisible}
          aria-label={visible ? 'Ocultar minimapa radar' : 'Mostrar minimapa radar'}
          className="h-7 px-2 rounded-lg bg-[#0B0F26]/82 hover:bg-[#171E47]/95 border border-[#E5C97B]/45 text-amber-100 text-[10px] font-bold flex items-center gap-1 backdrop-blur-xs shadow-md cursor-pointer transition touch-manipulation"
        >
          <Radar className="w-3 h-3 text-cyan-300" />
          <span className="hidden sm:inline">Radar</span>
          {visible ? (
            <EyeOff className="w-3 h-3 text-slate-300" />
          ) : (
            <Eye className="w-3 h-3 text-cyan-300" />
          )}
        </button>
      </div>

      {visible && (
        <div
          onClick={onOpenWorldMap}
          title="Clique para abrir o Mapa Conectado"
          className="rounded-xl bg-[#070B1E]/78 border border-[#E5C97B]/45 backdrop-blur-xs shadow-xl p-1 sm:p-1.5 cursor-pointer select-none transition hover:border-cyan-300/75 touch-manipulation"
        >
          <svg
            width={RADAR_W}
            height={RADAR_H}
            viewBox={`0 0 ${RADAR_W} ${RADAR_H}`}
            className="block rounded-lg overflow-hidden bg-[#0A102B]/90 w-[112px] h-[63px] sm:w-[160px] sm:h-[90px]"
            role="img"
            aria-label={`Minimapa de ${map.name}`}
          >
            {/* Limite caminhável da sala */}
            <rect
              x={map.walkBounds.x * sx}
              y={map.walkBounds.y * sy}
              width={Math.max(4, map.walkBounds.w * sx)}
              height={Math.max(4, map.walkBounds.h * sy)}
              fill="#172452"
              fillOpacity={0.85}
              stroke="#64748B"
              strokeWidth={0.75}
              rx={2}
            />

            {/* Obstáculos / paredes */}
            {map.collisions.map((c, idx) => (
              <rect
                key={idx}
                x={c.x * sx}
                y={c.y * sy}
                width={Math.max(1.5, c.w * sx)}
                height={Math.max(1.5, c.h * sy)}
                fill="#070B1E"
                fillOpacity={0.72}
              />
            ))}

            {/* Saídas / Portas / Warps */}
            {map.warps.map((w) => {
              const cx = (w.x + w.w * 0.5) * sx;
              const cy = (w.y + w.h * 0.5) * sy;
              const rw = Math.max(5, w.w * sx);
              const rh = Math.max(5, w.h * sy);
              return (
                <g key={w.id}>
                  <rect
                    x={Math.max(0.5, Math.min(RADAR_W - rw - 0.5, cx - rw * 0.5))}
                    y={Math.max(0.5, Math.min(RADAR_H - rh - 0.5, cy - rh * 0.5))}
                    width={rw}
                    height={rh}
                    fill="#22D3EE"
                    fillOpacity={0.88}
                    stroke="#ECFEFF"
                    strokeWidth={0.75}
                    rx={1.5}
                  />
                </g>
              );
            })}

            {/* Pontos de cura (rest) */}
            {restPoints.map((it) => {
              const rx = it.x * sx;
              const ry = it.y * sy;
              return (
                <g key={it.id} transform={`translate(${rx}, ${ry})`}>
                  <circle r={4.2} fill="#064E3B" stroke="#34D399" strokeWidth={0.9} />
                  <line x1={-2.2} y1={0} x2={2.2} y2={0} stroke="#6EE7B7" strokeWidth={1.3} />
                  <line x1={0} y1={-2.2} x2={0} y2={2.2} stroke="#6EE7B7" strokeWidth={1.3} />
                </g>
              );
            })}

            {/* Baús fechados */}
            {closedChests.map((it) => {
              const cx = it.x * sx;
              const cy = it.y * sy;
              return (
                <polygon
                  key={it.id}
                  points={`${cx},${cy - 4.2} ${cx + 4.2},${cy} ${cx},${cy + 4.2} ${cx - 4.2},${cy}`}
                  fill="#FACC15"
                  stroke="#713F12"
                  strokeWidth={0.8}
                />
              );
            })}

            {/* Inimigos patrulhando próximos */}
            {enemies.map((en) => {
              const ex = Math.max(3, Math.min(RADAR_W - 3, en.x * sx));
              const ey = Math.max(3, Math.min(RADAR_H - 3, en.y * sy));
              return (
                <g key={en.id}>
                  {en.alerted && (
                    <circle
                      cx={ex}
                      cy={ey}
                      r={5.5}
                      fill="none"
                      stroke="#FB7185"
                      strokeWidth={0.8}
                      strokeOpacity={0.75}
                    />
                  )}
                  <circle
                    cx={ex}
                    cy={ey}
                    r={en.alerted ? 3.2 : 2.6}
                    fill={en.alerted ? '#F43F5E' : '#FB7185'}
                    stroke="#FFF1F2"
                    strokeWidth={0.6}
                  />
                </g>
              );
            })}

            {/* Líder do grupo (seta + halo dourado) */}
            <g transform={`translate(${px}, ${py}) rotate(${dirToAngleDeg(playerPos.dir)})`}>
              <circle r={5.4} fill="#FACC15" fillOpacity={0.28} />
              <polygon
                points="4.8,0 -3.2,-3.2 -1.6,0 -3.2,3.2"
                fill="#FEF08A"
                stroke="#78350F"
                strokeWidth={0.8}
              />
            </g>
          </svg>

          {/* Legenda compacta (oculta em celulares paisagem para não apertar a tela) */}
          <div className="mt-1 hidden sm:flex items-center justify-between gap-1.5 text-[8.5px] font-bold text-slate-300 leading-none px-0.5">
            <span className="flex items-center gap-0.5">
              <span className="w-1.5 h-1.5 rounded-sm bg-cyan-300 inline-block" />
              Saída
            </span>
            <span className="flex items-center gap-0.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block" />
              Cura
            </span>
            <span className="flex items-center gap-0.5">
              <span className="w-1.5 h-1.5 rotate-45 bg-amber-300 inline-block" />
              Baú
            </span>
            <span className="flex items-center gap-0.5">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-400 inline-block" />
              Inim.
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
