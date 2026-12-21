import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { CHARACTER_ASSETS, CLASSROOM_3A_SHEET_URL } from '../config/assetRegistry';
import {
  createAmiCivilUnit,
  createBerylUnit,
  createBunnyCivilUnit,
  createGalaxiaUnit,
  createIkukoUnit,
  createLunaUnit,
  createMegaTrixBoss,
  createPrologueBattleEnemies,
  createSailorJupiterUnit,
  createSailorMercuryUnit,
  createTecnaCivilUnit,
  createMakotoCivilUnit,
  createMamoruCivilUnit,
  createTecnaWinxUnit,
  createZenithDroneUnit,
  createZenithRobotUnit,
} from '../game/scenarios';
import type { PortraitMood, SpriteAnimState, Unit } from '../game/types';
import { getCharacterSpriteSheet } from '../canvas/spriteGenerator';
import {
  getProcessedCharacterAssets,
  getProcessedClassroom3ASheet,
  resolveCharacterFrame,
  subscribeProcessedAssets,
} from '../canvas/spriteProcessor';
import { PortraitAvatar } from './PortraitAvatar';

interface CharacterGalleryModalProps {
  onClose: () => void;
}

const PREVIEW_POSES: Array<{ state: SpriteAnimState; label: string }> = [
  { state: 'idle', label: 'Idle' },
  { state: 'walk', label: 'Andar' },
  { state: 'melee', label: 'Melee' },
  { state: 'cast', label: 'Magia' },
  { state: 'guard', label: 'Escudo' },
  { state: 'damage', label: 'Dano' },
  { state: 'defeat', label: 'KO' },
];

const PREVIEW_MOODS: Array<{ mood: PortraitMood; label: string }> = [
  { mood: 'neutral', label: 'Neutro' },
  { mood: 'battle', label: 'Batalha' },
  { mood: 'damage', label: 'Choque' },
  { mood: 'cutin', label: 'Cut-In' },
];

const SpritePreview: React.FC<{
  templateId: string;
  animState: SpriteAnimState;
}> = ({ templateId, animState }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [assetTick, setAssetTick] = useState(0);

  useEffect(() => {
    return subscribeProcessedAssets(() => setAssetTick((t) => t + 1));
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const slot = CHARACTER_ASSETS[templateId] ?? CHARACTER_ASSETS.galaxia;
    let elapsed = 0;
    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.imageSmoothingEnabled = false;

      const processed = slot.spriteBundle
        ? getProcessedCharacterAssets(templateId, slot.spriteBundle)
        : null;

      if (templateId === 'classroom_haruna') {
        const sheet3a = getProcessedClassroom3ASheet(CLASSROOM_3A_SHEET_URL);
        if (sheet3a) {
          ctx.imageSmoothingEnabled = true;
          const poseImg =
            animState === 'angry'
              ? sheet3a.haruna.angry
              : animState === 'talk'
              ? sheet3a.haruna.explaining
              : sheet3a.haruna.idle;
          const ratio = poseImg.width / Math.max(1, poseImg.height);
          const maxH = canvas.height - 8;
          const maxW = canvas.width - 8;
          const drawH = Math.min(maxH, maxW / Math.max(0.1, ratio));
          const drawW = drawH * ratio;
          ctx.drawImage(
            poseImg,
            (canvas.width - drawW) / 2,
            canvas.height - 4 - drawH,
            drawW,
            drawH
          );
          elapsed += 0.16;
          return;
        }
      }

      if (processed) {
        const frame = resolveCharacterFrame(
          processed,
          animState,
          animState === 'walk' ? 'right' : 'down',
          elapsed
        );
        const drawW = 78;
        const drawH = 73;
        ctx.save();
        ctx.translate(canvas.width / 2, canvas.height - 6);
        if (frame.flipX) ctx.scale(-1, 1);
        const anchorScaleX = drawW / processed.frameWidth;
        const anchorScaleY = drawH / processed.frameHeight;
        ctx.drawImage(
          frame.canvas,
          -processed.anchorX * anchorScaleX,
          -processed.anchorY * anchorScaleY,
          drawW,
          drawH
        );
        ctx.restore();
      } else {
        const sheet = getCharacterSpriteSheet(templateId);
        const cfg = slot.spriteConfig;
        const spec = cfg.animations[animState] ?? cfg.animations.idle;
        const col = Math.floor(elapsed * spec.fps) % spec.frames;
        const sx = cfg.margin + col * (cfg.frameWidth + cfg.spacing);
        const sy = cfg.margin + spec.row * (cfg.frameHeight + cfg.spacing);

        ctx.drawImage(
          sheet,
          sx,
          sy,
          cfg.frameWidth,
          cfg.frameHeight,
          0,
          0,
          canvas.width,
          canvas.height
        );
      }

      elapsed += 0.16;
    };

    draw();
    const timer = window.setInterval(draw, 160);
    return () => window.clearInterval(timer);
  }, [templateId, animState, assetTick]);

  return (
    <canvas
      ref={canvasRef}
      width={84}
      height={84}
      className="w-20 h-20 pixelated rounded-xl bg-[#090C1C] border border-purple-300/30 shrink-0"
    />
  );
};

export const CharacterGalleryModal: React.FC<CharacterGalleryModalProps> = ({
  onClose,
}) => {
  const allCharacters: Unit[] = [
    createGalaxiaUnit(),
    createMegaTrixBoss(),
    ...createPrologueBattleEnemies(),
    createBerylUnit(),
    createBunnyCivilUnit(),
    createLunaUnit(),
    createIkukoUnit(),
    {
      id: 'npc_classroom_haruna',
      templateId: 'classroom_haruna',
      name: 'Professora Haruna',
      title: 'Professora · Escola Juuban',
      series: 'Sailor Moon',
      faction: 'ally',
      x: 0,
      y: 0,
      renderX: 0,
      renderY: 0,
      hp: 80,
      maxHp: 80,
      mp: 30,
      maxMp: 30,
      atk: 8,
      mag: 10,
      def: 8,
      res: 10,
      mov: 3,
      spd: 10,
      hasMoved: false,
      hasActed: false,
      animState: 'idle',
      animTimer: 0,
      direction: 'down',
      hitFlashTimer: 0,
      lore: 'Professora dedicada da turma de Bunny na Escola Juuban. Rigorosa com atrasos e notas baixas, mas acolhedora com alunas novas como Stella.',
      skills: [],
    },
    createAmiCivilUnit(),
    createSailorMercuryUnit(),
    createTecnaCivilUnit(),
    createTecnaWinxUnit(),
    createMakotoCivilUnit(),
    createSailorJupiterUnit(),
    createMamoruCivilUnit(),
    createZenithDroneUnit(1, 7, 1),
    createZenithRobotUnit(1, 8, 2),
  ];

  const [selectedId, setSelectedId] = useState(allCharacters[0].id);
  const [previewPose, setPreviewPose] = useState<SpriteAnimState>('idle');
  const [previewMood, setPreviewMood] = useState<PortraitMood>('neutral');
  const current =
    allCharacters.find((c) => c.id === selectedId) ?? allCharacters[0];
  const hasPortraitGrid =
    Boolean(
      (CHARACTER_ASSETS[current.templateId] ?? CHARACTER_ASSETS.galaxia).portraitGridUrl
    ) ||
    current.templateId === 'zenith_drone' ||
    current.templateId === 'zenith_robot';

  return (
    <div
      className="absolute inset-0 z-50 bg-black/75 flex items-center justify-center p-[clamp(6px,1.5cqh,16px)]"
      role="dialog"
      aria-modal="true"
      aria-label="Galeria de Personagens"
    >
      <div className="w-full max-w-[min(896px,95cqw)] max-h-[92cqh] rounded-2xl bg-[#0B0F26] border border-amber-300/40 shadow-2xl flex flex-col overflow-hidden">
        <div className="shrink-0 flex items-center justify-between px-3.5 py-2 sm:px-5 sm:py-3 border-b border-slate-700/70">
          <div className="min-w-0">
            <h2 className="font-display text-lg sm:text-xl font-bold text-amber-200 truncate">
              Galeria de Personagens
            </h2>
            <p className="text-[12.5px] sm:text-sm text-slate-200 truncate">
              Elenco Dimensional · Retratos HD, Sprites e Slots Customizáveis
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar galeria"
            className="min-h-[36px] min-w-[36px] sm:min-h-[40px] sm:min-w-[40px] rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </div>

        <div className="flex-1 grid grid-cols-12 overflow-hidden min-h-0">
          {/* Lista lateral de seleção */}
          <div className="col-span-4 border-r border-slate-700/70 overflow-y-auto p-2 sm:p-3 space-y-1">
            {allCharacters.map((char) => {
              const active = char.id === current.id;
              return (
                <button
                  key={char.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(char.id);
                    setPreviewPose('idle');
                    setPreviewMood('neutral');
                  }}
                  className={`w-full min-h-[40px] sm:min-h-[46px] px-2 sm:px-3 py-1.5 rounded-xl border text-left transition-colors flex items-center gap-2 cursor-pointer ${
                    active
                      ? 'bg-amber-400/15 border-amber-300 text-amber-100'
                      : 'bg-[#101634] hover:bg-[#171F48] border-slate-700/50 text-slate-200'
                  }`}
                >
                  <div className="w-7 h-7 sm:w-9 sm:h-9 rounded-lg overflow-hidden border border-white/20 shrink-0">
                    <PortraitAvatar
                      templateId={char.templateId}
                      name={char.name}
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[13px] sm:text-sm font-bold truncate">
                      {char.name}
                    </div>
                    <div className="text-[12px] sm:text-[13px] text-slate-300 truncate">
                      {char.series} · {char.faction === 'ally' ? 'Aliada' : 'Inimiga'}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Detalhes do personagem selecionado */}
          <div className="col-span-8 overflow-y-auto p-3 sm:p-5 space-y-3 sm:space-y-4">
            <div className="flex items-start gap-3 sm:gap-4">
              <div className="flex flex-col items-center gap-1.5 shrink-0">
                <div className="w-20 h-20 sm:w-28 sm:h-28 rounded-2xl overflow-hidden border-2 border-amber-300/60 bg-[#080B1C]">
                  <PortraitAvatar
                    templateId={current.templateId}
                    name={current.name}
                    mood={previewMood}
                  />
                </div>
                {hasPortraitGrid && (
                  <div className="grid grid-cols-2 gap-1 w-full">
                    {PREVIEW_MOODS.map((m) => {
                      const label =
                        current.templateId === 'mega_trix'
                          ? m.mood === 'neutral'
                            ? 'Curiosa'
                            : m.mood === 'battle'
                            ? 'Calma'
                            : m.mood === 'damage'
                            ? 'Defensiva'
                            : 'Raios'
                          : current.templateId === 'darcy' ||
                            current.templateId === 'icy' ||
                            current.templateId === 'stormy'
                          ? m.mood === 'neutral'
                            ? 'Neutra'
                            : m.mood === 'battle'
                            ? 'Batalha'
                            : m.mood === 'damage'
                            ? 'Choque'
                            : 'Suprema'
                          : current.templateId === 'beryl'
                          ? m.mood === 'neutral'
                            ? 'Boas-vindas'
                            : m.mood === 'battle'
                            ? 'Plano'
                            : m.mood === 'damage'
                            ? 'Séria'
                            : 'Triunfo'
                          : current.templateId === 'bunny_civil'
                          ? m.mood === 'neutral'
                            ? 'Alegre'
                            : m.mood === 'battle'
                            ? 'Desespero'
                            : m.mood === 'damage'
                            ? 'Surpresa'
                            : 'Decidida'
                          : current.templateId === 'luna'
                          ? m.mood === 'neutral'
                            ? 'Curiosa'
                            : m.mood === 'battle'
                            ? 'Brava'
                            : m.mood === 'damage'
                            ? 'Assustada'
                            : 'Chamando'
                          : current.templateId === 'ikuko'
                          ? m.mood === 'neutral'
                            ? 'Neutra'
                            : m.mood === 'battle'
                            ? 'Brava'
                            : m.mood === 'damage'
                            ? 'Surpresa'
                            : 'Acenando'
                          : current.templateId === 'ami_civil'
                          ? m.mood === 'neutral'
                            ? 'Neutra'
                            : m.mood === 'battle'
                            ? 'Analisando'
                            : m.mood === 'damage'
                            ? 'Choque'
                            : 'Determinada'
                          : current.templateId === 'classroom_haruna'
                          ? m.mood === 'neutral'
                            ? 'Neutra'
                            : m.mood === 'battle'
                            ? 'Brava'
                            : m.mood === 'damage'
                            ? 'Choque'
                            : 'Explicando'
                          : current.templateId === 'tecna_civil'
                          ? m.mood === 'neutral'
                            ? 'Neutra'
                            : m.mood === 'battle'
                            ? 'PDA'
                            : m.mood === 'damage'
                            ? 'Choque'
                            : 'Determinada'
                          : current.templateId === 'makoto_civil'
                          ? m.mood === 'neutral'
                            ? 'Neutra'
                            : m.mood === 'battle'
                            ? 'Bentô'
                            : m.mood === 'damage'
                            ? 'Assustada'
                            : 'Caneta Júpiter'
                          : current.templateId === 'mamoru_civil'
                          ? m.mood === 'neutral'
                            ? 'Neutro'
                            : m.mood === 'battle'
                            ? 'Amigável'
                            : m.mood === 'damage'
                            ? 'Pensativo'
                            : 'Sério'
                          : current.templateId === 'sailor_mercury' ||
                            current.templateId === 'tecna_winx' ||
                            current.templateId === 'sailor_jupiter'
                          ? m.mood === 'neutral'
                            ? 'Neutra'
                            : m.mood === 'battle'
                            ? current.templateId === 'sailor_jupiter'
                              ? 'Relâmpagos'
                              : 'Batalha'
                            : m.mood === 'damage'
                            ? 'Choque'
                            : 'Cut-In Suprema'
                          : m.label;
                      return (
                        <button
                          key={m.mood}
                          type="button"
                          onClick={() => setPreviewMood(m.mood)}
                          className={`px-2 py-1 rounded text-[12px] sm:text-[13px] font-semibold cursor-pointer border ${
                            previewMood === m.mood
                              ? 'bg-amber-400 text-[#080B1A] border-amber-200'
                              : 'bg-[#12183A] text-slate-200 border-slate-600 hover:border-amber-300/60'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="flex-1 min-w-0 space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-lg sm:text-xl font-bold text-amber-100">
                      {current.name}
                    </h3>
                    <p className="text-[13px] sm:text-sm text-purple-200">
                      {current.title} · {current.series}
                    </p>
                  </div>
                  <SpritePreview
                    templateId={current.templateId}
                    animState={previewPose}
                  />
                </div>

                <div className="flex flex-wrap gap-1">
                  {(current.templateId === 'bunny_civil'
                    ? [
                        { state: 'idle' as const, label: 'Idle' },
                        { state: 'walk' as const, label: 'Andar' },
                        { state: 'stair_slip' as const, label: 'Escorregão' },
                        { state: 'stair_roll' as const, label: 'Rolando' },
                        { state: 'stair_land' as const, label: 'Queda' },
                        { state: 'dizzy' as const, label: 'Tonta' },
                      ]
                    : current.templateId === 'luna'
                    ? [
                        { state: 'idle' as const, label: 'Sentada' },
                        { state: 'walk' as const, label: 'Andar' },
                        { state: 'cheer' as const, label: 'Feliz' },
                        { state: 'surprised' as const, label: 'Susto' },
                        { state: 'talk' as const, label: 'Falando' },
                      ]
                    : current.templateId === 'ami_civil'
                    ? [
                        { state: 'idle' as const, label: 'Idle' },
                        { state: 'walk' as const, label: 'Andar' },
                        { state: 'talk' as const, label: 'Computador' },
                        { state: 'surprised' as const, label: 'Susto' },
                        { state: 'cheer' as const, label: 'Caneta' },
                        { state: 'sit' as const, label: 'Agachar' },
                      ]
                    : current.templateId === 'ikuko'
                    ? [
                        { state: 'idle' as const, label: 'Frente' },
                        { state: 'walk' as const, label: 'Perfil' },
                        { state: 'angry' as const, label: 'Brava' },
                        { state: 'cheer' as const, label: 'Acenando' },
                        { state: 'cook' as const, label: 'Fogão' },
                      ]
                    : current.templateId === 'classroom_haruna'
                    ? [
                        { state: 'idle' as const, label: 'Normal' },
                        { state: 'talk' as const, label: 'Explicando' },
                        { state: 'angry' as const, label: 'Brava' },
                      ]
                    : current.templateId === 'tecna_civil' ||
                      current.templateId === 'makoto_civil' ||
                      current.templateId === 'mamoru_civil'
                    ? [
                        { state: 'idle' as const, label: 'Frente' },
                        { state: 'walk' as const, label: 'Andar' },
                      ]
                    : PREVIEW_POSES
                  ).map((p) => (
                    <button
                      key={p.state}
                      type="button"
                      onClick={() => setPreviewPose(p.state)}
                      className={`px-2.5 py-1 rounded text-[12px] sm:text-[13px] font-semibold border cursor-pointer ${
                        previewPose === p.state
                          ? 'bg-purple-500 text-white border-purple-300'
                          : 'bg-[#12183A] text-slate-200 border-slate-600 hover:border-purple-300/60'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>

                <p className="text-[13.5px] sm:text-[15px] text-slate-200 leading-relaxed">
                  {current.lore}
                </p>

                <div className="grid grid-cols-5 gap-2 pt-1 text-center font-mono-nums">
                  {[
                    ['HP', current.maxHp],
                    ['MP', current.maxMp],
                    ['ATQ', current.atk],
                    ['MAG', current.mag],
                    ['MOV', current.mov],
                  ].map(([label, val]) => (
                    <div
                      key={String(label)}
                      className="rounded-lg bg-[#12183A] border border-slate-600/70 py-1.5"
                    >
                      <div className="text-[12px] sm:text-[13px] font-semibold text-slate-300">{label}</div>
                      <div className="text-[15px] sm:text-base font-bold text-amber-200">{val}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <h4 className="text-[13.5px] sm:text-sm font-bold text-slate-200 mb-2">
                Habilidades Mágicas ({current.skills.length})
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {current.skills.map((sk, idx) => (
                  <div
                    key={sk.id}
                    className={`rounded-xl px-3 py-2.5 border ${
                      idx === 3 && sk.isSupreme
                        ? 'bg-[#1A1530] border-amber-300/75 shadow-[0_0_12px_rgba(250,204,21,0.2)]'
                        : 'bg-[#111634] border-slate-700/60'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="text-[13.5px] sm:text-sm font-bold text-amber-100 truncate">
                          {sk.name}
                        </span>
                        {idx === 3 && sk.isSupreme && (
                          <span className="text-[10.5px] font-extrabold tracking-wide px-1.5 py-0.5 rounded bg-amber-400/25 text-amber-300 border border-amber-300/60 shrink-0 leading-none">
                            SUPREMA
                          </span>
                        )}
                      </div>
                      <span className="text-[12.5px] sm:text-[13px] font-mono-nums font-semibold text-sky-300 shrink-0">
                        {sk.mpCost} MP · Alc {sk.minRange}-{sk.maxRange}
                        {sk.aoeRadius ? ` · ${sk.aoeRadius * 2 + 1}x${sk.aoeRadius * 2 + 1}` : ''}
                      </span>
                    </div>
                    <p className="text-[13px] text-slate-200/90 mt-1 leading-snug">
                      {sk.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl bg-[#070A18] border border-slate-800 px-3.5 py-2.5 text-[12.5px] sm:text-[13px] text-slate-300">
              Slot de Asset Customizável:{' '}
              <span className="font-mono-nums text-amber-200">
                CHARACTER_ASSETS.{current.templateId}
              </span>{' '}
              em <span className="text-slate-200">src/config/assetRegistry.ts</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
