import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Compass,
  Home,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  CH4_SCENE1_ASSETS,
  CH4_SCENE2_ASSETS,
  CHARACTER_ASSETS,
  EXPLORE_4X4_GREEN_ASSETS,
  GALAXY_SPHERE_GALLERY_SHEET_URL,
} from '../config/assetRegistry';
import {
  getProcessedCh4GridFrames,
  getProcessedCharacterAssets,
  getProcessedGreenScreenGridFrames,
  resolveCharacterFrame,
  subscribeProcessedAssets,
} from '../canvas/spriteProcessor';
import {
  CH4_SCENE2_ACT_LABELS,
  CH4_SCENE2_NEXT_SCENE_TITLE,
  CH4_SCENE2_SCRIPT,
  CH4_SCENE2_SUBTITLE,
  CH4_SCENE2_TITLE,
} from '../game/ch4Scene2';
import { SAILOR_V_SKILLS } from '../game/ch4Scene1';
import type { Direction, PrologueBeat } from '../game/types';
import { synthAudio } from '../audio/synthAudio';
import { DialogueBox } from './DialogueBox';
import { FullscreenToggleButton } from './FullscreenToggleButton';
import { PortraitAvatar } from './PortraitAvatar';
import { Ch4TransformSequenceOverlay } from './Ch4TransformSequenceOverlay';
import {
  getExplore4x4FrameIndex,
  type DetailedTransformHeroId,
} from '../game/crownBasement';

const LOGICAL_W = 1280;
const LOGICAL_H = 720;

interface Chapter4Scene2ViewProps {
  bgmEnabled: boolean;
  alreadyCompleted?: boolean;
  onToggleAudio: () => void;
  onComplete: () => void;
  onExitToTitle: () => void;
  onOpenJournal: (templateIds?: string[]) => void;
}

interface SparkleParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

interface CastSpot {
  id: string;
  templateId: string;
  label: string;
  x: number;
  y: number;
  dir: Direction;
  height: number;
  ch4Grid?: {
    key: string;
    url: string;
    rows: number;
    cols: number;
    frameIndex: number;
    flipX?: boolean;
    preserveWhite?: boolean;
  };
}

const STATIC_CAST: CastSpot[] = [
  {
    id: 'tecna',
    templateId: 'tecna_civil',
    label: 'Tecna',
    x: 495,
    y: 325,
    dir: 'down',
    height: 112,
  },
  {
    id: 'ami',
    templateId: 'ami_civil',
    label: 'Ami',
    x: 605,
    y: 322,
    dir: 'down',
    height: 112,
  },
  {
    id: 'makoto',
    templateId: 'makoto_civil',
    label: 'Makoto',
    x: 728,
    y: 328,
    dir: 'down',
    height: 118,
  },
  {
    id: 'luna',
    templateId: 'luna',
    label: 'Luna',
    x: 645,
    y: 392,
    dir: 'down',
    height: 62,
  },
  {
    id: 'bunny',
    templateId: 'bunny_civil',
    label: 'Bunny',
    x: 390,
    y: 416,
    dir: 'right',
    height: 114,
  },
  {
    id: 'bloom',
    templateId: 'bloom_civil',
    label: 'Bloom',
    x: 845,
    y: 406,
    dir: 'left',
    height: 112,
  },
  {
    id: 'stella',
    templateId: 'stella_civil',
    label: 'Stella',
    x: 942,
    y: 444,
    dir: 'left',
    height: 114,
  },
  {
    id: 'flora',
    templateId: 'flora_civil',
    label: 'Flora',
    x: 812,
    y: 492,
    dir: 'left',
    height: 112,
  },
];

const SCENE2_JOURNAL_TEMPLATE_IDS = [
  'minako_civil',
  'sailor_v',
  'sailor_venus',
  'artemis',
  'luna',
  'bunny_civil',
  'ami_civil',
  'makoto_civil',
  'bloom_civil',
  'stella_civil',
  'flora_civil',
  'tecna_civil',
];

const SPHERE_OPTS = {
  preserveWhiteInterior: false,
  cleanEnclosedPockets: true,
  minEnclosedArea: 40,
  floodMinWhite: 230,
  floodMaxChroma: 22,
} as const;

export const Chapter4Scene2View: React.FC<Chapter4Scene2ViewProps> = ({
  bgmEnabled,
  alreadyCompleted = false,
  onToggleAudio,
  onComplete,
  onExitToTitle,
  onOpenJournal,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bgImgRef = useRef<HTMLImageElement | null>(null);
  const particlesRef = useRef<SparkleParticle[]>([]);
  const act2EnterStartRef = useRef<number | null>(null);
  const maskFlashRef = useRef(0);
  const completionSavedRef = useRef(alreadyCompleted);

  const [stepIndex, setStepIndex] = useState(0);
  const [done, setDone] = useState(false);
  const [showHikawaPreview, setShowHikawaPreview] = useState(false);
  const [autoPlay, setAutoPlay] = useState(false);
  const [assetTick, setAssetTick] = useState(0);
  const [transformQueue, setTransformQueue] = useState<DetailedTransformHeroId[] | null>(null);

  const beatIndexRef = useRef(stepIndex);
  beatIndexRef.current = stepIndex;

  const currentBeat = CH4_SCENE2_SCRIPT[Math.min(CH4_SCENE2_SCRIPT.length - 1, stepIndex)];

  const dialogueBeat: PrologueBeat = useMemo(
    () => ({
      id: currentBeat.id,
      triggerNumber: stepIndex + 1,
      sceneId: 'salao_dourado',
      speakerId: currentBeat.speakerId,
      speakerName: currentBeat.speakerName,
      speakerTitle: currentBeat.speakerTitle,
      faction: 'ally',
      portraitMood: currentBeat.mood,
      text: currentBeat.text,
    }),
    [currentBeat, stepIndex]
  );

  // Trigger audio cues and visual effects on beat changes
  const spawnSparkles = useCallback((cx: number, cy: number, color: string, count = 28) => {
    const arr = particlesRef.current;
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.35;
      const spd = 45 + Math.random() * 145;
      arr.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 35,
        life: 0.75 + Math.random() * 0.65,
        maxLife: 1.4,
        size: 3 + Math.random() * 4,
        color,
      });
    }
  }, []);

  useEffect(() => {
    if (!currentBeat) return;
    if (currentBeat.effect === 'door_open') {
      synthAudio.playSfx('arcade_chime');
      spawnSparkles(230, 505, '#38BDF8', 20);
    } else if (currentBeat.effect === 'minako_enter') {
      act2EnterStartRef.current = performance.now();
      synthAudio.playSfx('select');
    } else if (currentBeat.effect === 'cats_reunion') {
      spawnSparkles(608, 420, '#FDE047', 16);
      synthAudio.playSfx('select');
    } else if (currentBeat.effect === 'remove_mask_flash') {
      maskFlashRef.current = 1.0;
      spawnSparkles(515, 445, '#FACC15', 42);
      spawnSparkles(515, 445, '#FFFFFF', 24);
      synthAudio.playSfx('victory');
    } else if (currentBeat.effect === 'venus_awakened') {
      maskFlashRef.current = Math.max(maskFlashRef.current, 0.55);
      spawnSparkles(515, 440, '#FDE047', 34);
      setTransformQueue(['sailor_venus']);
    } else if (currentBeat.effect === 'hikawa_alert') {
      spawnSparkles(640, 128, '#F87171', 26);
      synthAudio.playSfx('hit');
    }
  }, [currentBeat, spawnSparkles]);

  // Preload background & processed sheets
  useEffect(() => {
    const img = new Image();
    img.src = CH4_SCENE2_ASSETS.secretBaseBgUrl;
    img.onload = () => {
      bgImgRef.current = img;
    };

    getProcessedGreenScreenGridFrames(
      'explore_4x4_minako',
      EXPLORE_4X4_GREEN_ASSETS.minakoCivilUrl,
      4,
      4
    );
    getProcessedGreenScreenGridFrames(
      'explore_4x4_bloom',
      EXPLORE_4X4_GREEN_ASSETS.bloomCivilUrl,
      4,
      4
    );
    getProcessedGreenScreenGridFrames(
      'explore_4x4_flora',
      EXPLORE_4X4_GREEN_ASSETS.floraCivilUrl,
      4,
      4
    );
    getProcessedCh4GridFrames(
      'ch4_sailor_venus_battle',
      CH4_SCENE2_ASSETS.sailorVenusBattleUrl,
      3,
      3
    );
    getProcessedCh4GridFrames(
      'ch4_sailor_v_battle',
      CH4_SCENE1_ASSETS.sailorVBattleUrl,
      3,
      3
    );
    getProcessedCh4GridFrames(
      'ch4_artemis_explore',
      CH4_SCENE1_ASSETS.artemisExploreUrl,
      2,
      2,
      { preserveWhiteInterior: true }
    );
    getProcessedCh4GridFrames(
      'gallery_esfera_galactica',
      GALAXY_SPHERE_GALLERY_SHEET_URL,
      1,
      3,
      SPHERE_OPTS
    );

    const unsub = subscribeProcessedAssets(() => setAssetTick((t) => t + 1));
    return unsub;
  }, []);

  const finishScene = useCallback(() => {
    setDone(true);
    setAutoPlay(false);
    if (!completionSavedRef.current) {
      completionSavedRef.current = true;
    }
    onComplete();
    synthAudio.playSfx('victory');
  }, [onComplete]);

  const handleAdvance = useCallback(() => {
    synthAudio.unlock();
    if (stepIndex < CH4_SCENE2_SCRIPT.length - 1) {
      synthAudio.playSfx('select');
      setStepIndex((i) => i + 1);
    } else {
      finishScene();
    }
  }, [stepIndex, finishScene]);

  const handleReplay = useCallback(() => {
    synthAudio.unlock();
    synthAudio.playSfx('select');
    act2EnterStartRef.current = null;
    maskFlashRef.current = 0;
    particlesRef.current = [];
    setShowHikawaPreview(false);
    setStepIndex(0);
    setDone(false);
  }, []);

  // Main animation loop (60fps responsive canvas)
  useEffect(() => {
    let raf = 0;
    let lastTs = performance.now();

    const drawGridSprite = (
      ctx: CanvasRenderingContext2D,
      frames: HTMLCanvasElement[] | null,
      idx: number,
      cx: number,
      footY: number,
      targetH: number,
      flipX = false,
      glowColor?: string
    ) => {
      if (!frames || !frames[idx]) return;
      const frame = frames[idx];
      const scale = targetH / Math.max(1, frame.height);
      const dw = frame.width * scale;
      const dh = targetH;

      // Ground shadow
      ctx.save();
      ctx.fillStyle = 'rgba(2, 6, 23, 0.52)';
      ctx.beginPath();
      ctx.ellipse(cx, footY - 2, dw * 0.34, Math.max(6, dh * 0.08), 0, 0, Math.PI * 2);
      ctx.fill();

      if (glowColor) {
        const rg = ctx.createRadialGradient(cx, footY - dh * 0.45, 6, cx, footY - dh * 0.45, dw * 0.72);
        rg.addColorStop(0, glowColor);
        rg.addColorStop(1, 'rgba(250, 204, 21, 0)');
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(cx, footY - dh * 0.45, dw * 0.72, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.translate(cx, footY);
      if (flipX) ctx.scale(-1, 1);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(frame, -dw / 2, -dh, dw, dh);
      ctx.restore();
    };

    const drawCastMember = (
      ctx: CanvasRenderingContext2D,
      spot: CastSpot,
      t: number,
      isSpeaking: boolean
    ) => {
      const bob = isSpeaking ? Math.sin(t * 10) * 3 : Math.sin(t * 2.2 + spot.x * 0.01) * 1.4;
      const glow = isSpeaking ? 'rgba(250, 204, 21, 0.32)' : undefined;

      if (spot.ch4Grid) {
        const frames = getProcessedCh4GridFrames(
          spot.ch4Grid.key,
          spot.ch4Grid.url,
          spot.ch4Grid.rows,
          spot.ch4Grid.cols,
          spot.ch4Grid.preserveWhite ? { preserveWhiteInterior: true } : undefined
        );
        drawGridSprite(
          ctx,
          frames,
          spot.ch4Grid.frameIndex,
          spot.x,
          spot.y + bob,
          spot.height,
          spot.ch4Grid.flipX,
          glow
        );
        return;
      }

      const slot = CHARACTER_ASSETS[spot.templateId];
      const processed = slot?.spriteBundle
        ? getProcessedCharacterAssets(spot.templateId, slot.spriteBundle)
        : null;
      if (!processed) return;

      const resolved = resolveCharacterFrame(processed, 'idle', spot.dir, t);
      const scale = spot.height / Math.max(1, processed.frameHeight);
      const dw = processed.frameWidth * scale;
      const dh = processed.frameHeight * scale;

      ctx.save();
      ctx.fillStyle = 'rgba(2, 6, 23, 0.5)';
      ctx.beginPath();
      ctx.ellipse(spot.x, spot.y - 2, dw * 0.28, Math.max(6, dh * 0.075), 0, 0, Math.PI * 2);
      ctx.fill();

      if (glow) {
        const rg = ctx.createRadialGradient(
          spot.x,
          spot.y - dh * 0.45,
          6,
          spot.x,
          spot.y - dh * 0.45,
          dw * 0.55
        );
        rg.addColorStop(0, glow);
        rg.addColorStop(1, 'rgba(250, 204, 21, 0)');
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(spot.x, spot.y - dh * 0.45, dw * 0.55, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.translate(spot.x, spot.y + bob);
      if (resolved.flipX) ctx.scale(-1, 1);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(
        resolved.canvas,
        -processed.anchorX * scale,
        -processed.anchorY * scale,
        dw,
        dh
      );
      ctx.restore();
    };

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      const t = now / 1000;

      const canvas = canvasRef.current;
      if (!canvas) {
        raf = requestAnimationFrame(render);
        return;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        raf = requestAnimationFrame(render);
        return;
      }

      ctx.clearRect(0, 0, LOGICAL_W, LOGICAL_H);

      // 1. Secret Base Background (reused from Chapter 3)
      if (bgImgRef.current) {
        ctx.drawImage(bgImgRef.current, 0, 0, LOGICAL_W, LOGICAL_H);
      } else {
        ctx.fillStyle = '#070B1E';
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
      }

      // Subtle atmospheric dark tint so sprites pop cleanly
      ctx.fillStyle = 'rgba(7, 13, 38, 0.22)';
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      const idx = beatIndexRef.current;
      const beat = CH4_SCENE2_SCRIPT[Math.min(CH4_SCENE2_SCRIPT.length - 1, idx)];
      const minakoVisible = idx >= 7; // s2_a2_2 onwards
      const isMaskedFlash = idx === 14; // s2_a3_2
      const isVenusAwakened = idx >= 15; // s2_a3_3 onwards
      const isHikawaAlert = idx >= 17; // s2_a3_5 onwards

      // 2. Floating Esfera Galáctica Hologram over center terminal
      const sphereFrames = getProcessedCh4GridFrames(
        'gallery_esfera_galactica',
        GALAXY_SPHERE_GALLERY_SHEET_URL,
        1,
        3,
        SPHERE_OPTS
      );
      if (sphereFrames && sphereFrames.length > 0) {
        const sFrame = sphereFrames[isHikawaAlert ? 2 : Math.floor(t * 0.9) % 2];
        const hy = 126 + Math.sin(t * 2.1) * 5;
        const glowCol = isHikawaAlert ? 'rgba(248,113,113,0.42)' : 'rgba(56,189,248,0.34)';
        const rg = ctx.createRadialGradient(640, hy, 8, 640, hy, 66);
        rg.addColorStop(0, glowCol);
        rg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(640, hy, 66, 0, Math.PI * 2);
        ctx.fill();
        ctx.save();
        ctx.globalAlpha = 0.82;
        ctx.drawImage(sFrame, 640 - 38, hy - 38, 76, 76);
        ctx.restore();
      }

      // Red alert pulse during Templo Hikawa warning
      if (isHikawaAlert) {
        const pulse = 0.5 + 0.5 * Math.sin(t * 6.5);
        ctx.save();
        ctx.strokeStyle = `rgba(248, 113, 113, ${0.35 + pulse * 0.5})`;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(640, 126, 46 + pulse * 26, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Soft cyan glow at metallic secret door when opening in Act 2
      if (idx >= 6 && idx <= 8) {
        const doorGlow = ctx.createRadialGradient(205, 495, 10, 205, 495, 140);
        doorGlow.addColorStop(0, 'rgba(56, 189, 248, 0.45)');
        doorGlow.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = doorGlow;
        ctx.beginPath();
        ctx.arc(205, 495, 140, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3. Sort all visible characters by foot Y for authentic depth layering
      const renderables: Array<{ y: number; draw: () => void }> = [];

      for (const spot of STATIC_CAST) {
        const speaking = beat?.speakerId === spot.templateId;
        renderables.push({
          y: spot.y,
          draw: () => drawCastMember(ctx, spot, t, speaking),
        });
      }

      if (minakoVisible) {
        const enterStart = act2EnterStartRef.current ?? now - 2000;
        const p = Math.min(1, Math.max(0, (now - enterStart) / 1400));
        const eased = 1 - Math.pow(1 - p, 3);
        const mx = 250 + (515 - 250) * eased;
        const my = 508 + (486 - 508) * eased;
        const ax = 292 + (580 - 292) * eased;
        const ay = 532 + (472 - 532) * eased;
        const walking = p < 0.99;

        const minakoSpeaking =
          beat?.speakerId === 'minako_civil' ||
          beat?.speakerId === 'sailor_v' ||
          beat?.speakerId === 'sailor_venus';

        renderables.push({
          y: my,
          draw: () => {
            if (isVenusAwakened) {
              const vFrames = getProcessedCh4GridFrames(
                'ch4_sailor_venus_battle',
                CH4_SCENE2_ASSETS.sailorVenusBattleUrl,
                3,
                3
              );
              // R2C1 (idx 3) joyful peace-sign wink, alternating gently with R1C1 (idx 0) battle stance
              const frameIdx = idx === 15 ? 3 : 0;
              drawGridSprite(
                ctx,
                vFrames,
                frameIdx,
                mx,
                my + Math.sin(t * 3.2) * 2,
                124,
                false,
                'rgba(250, 204, 21, 0.48)'
              );
            } else if (isMaskedFlash) {
              const maskedFrames = getProcessedCh4GridFrames(
                'ch4_sailor_v_battle',
                CH4_SCENE1_ASSETS.sailorVBattleUrl,
                3,
                3
              );
              drawGridSprite(
                ctx,
                maskedFrames,
                3,
                mx,
                my,
                122,
                false,
                'rgba(250, 204, 21, 0.62)'
              );
            } else {
              const mFrames = getProcessedGreenScreenGridFrames(
                'explore_4x4_minako',
                EXPLORE_4X4_GREEN_ASSETS.minakoCivilUrl,
                4,
                4
              );
              const walkStep = walking ? 1 + Math.floor(t * 8) : 0;
              const minakoDir: Direction = idx >= 9 && !walking ? 'down' : 'right';
              const frameIdx = getExplore4x4FrameIndex(minakoDir, walkStep);
              drawGridSprite(
                ctx,
                mFrames,
                frameIdx,
                mx,
                my + (minakoSpeaking ? Math.sin(t * 9) * 2.5 : 0),
                118,
                false,
                minakoSpeaking ? 'rgba(250, 204, 21, 0.34)' : undefined
              );
            }
          },
        });

        renderables.push({
          y: ay,
          draw: () => {
            const artFrames = getProcessedCh4GridFrames(
              'ch4_artemis_explore',
              CH4_SCENE1_ASSETS.artemisExploreUrl,
              2,
              2,
              { preserveWhiteInterior: true }
            );
            const aIdx = walking ? (Math.floor(t * 7) % 2 === 0 ? 1 : 0) : 0;
            drawGridSprite(
              ctx,
              artFrames,
              aIdx,
              ax,
              ay + (beat?.speakerId === 'artemis' ? Math.sin(t * 10) * 2.5 : 0),
              58,
              false,
              beat?.speakerId === 'artemis' ? 'rgba(253, 224, 71, 0.35)' : undefined
            );
          },
        });
      }

      renderables.sort((a, b) => a.y - b.y);
      for (const r of renderables) r.draw();

      // 4. Golden Mask-Removal Flash & Sparkles
      if (maskFlashRef.current > 0.01) {
        ctx.save();
        ctx.fillStyle = `rgba(254, 240, 138, ${maskFlashRef.current * 0.55})`;
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
        ctx.restore();
        maskFlashRef.current = Math.max(0, maskFlashRef.current - dt * 1.1);
      }

      const parts = particlesRef.current;
      for (let i = parts.length - 1; i >= 0; i--) {
        const pt = parts[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) {
          parts.splice(i, 1);
          continue;
        }
        const a = Math.max(0, pt.life / pt.maxLife);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size * a + 1, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Soft ambient floating dust motes
      ctx.save();
      for (let i = 0; i < 16; i++) {
        const px = ((i * 97 + t * 14) % LOGICAL_W);
        const py = ((i * 59 + Math.sin(t * 0.7 + i) * 28 + 180) % 520);
        ctx.fillStyle = i % 2 === 0 ? 'rgba(56,189,248,0.28)' : 'rgba(253,224,71,0.28)';
        ctx.beginPath();
        ctx.arc(px, py, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [assetTick]);

  return (
    <div className="relative w-full h-full bg-[#070B1E] overflow-hidden select-none flex items-center justify-center">
      <div className="game-fullscreen-frame relative w-full max-w-[1280px] max-h-full aspect-video [container-type:size] overflow-hidden shadow-2xl border border-[#E5C97B]/30 bg-[#070B1E]">
        <canvas
          ref={canvasRef}
          width={LOGICAL_W}
          height={LOGICAL_H}
          className="w-full h-full block"
        />

        {/* Top-left compact scene title & Act pill */}
        <div className="absolute top-2 left-2 z-20 flex flex-col gap-0.5 max-w-[58%] pointer-events-none">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#0B0F26]/88 border border-[#E5C97B]/45 backdrop-blur-xs">
            <Sparkles className="w-3.5 h-3.5 text-[#FACC15] shrink-0" />
            <span className="text-[11px] sm:text-xs font-black tracking-wide text-amber-200 truncate">
              {CH4_SCENE2_TITLE}: {CH4_SCENE2_SUBTITLE}
            </span>
          </div>
          {!done && (
            <div className="inline-flex self-start px-2 py-0.5 rounded bg-[#0B0F26]/80 border border-sky-400/35 text-[10px] sm:text-[11px] font-bold text-sky-200 truncate">
              {CH4_SCENE2_ACT_LABELS[currentBeat.act]}
            </div>
          )}
        </div>

        {/* Top-right compact utility bar */}
        <div className="absolute top-2 right-2 z-20 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onOpenJournal(SCENE2_JOURNAL_TEMPLATE_IDS)}
            className="h-8 px-2.5 flex items-center gap-1 bg-[#0B0F26]/88 hover:bg-[#17204A] border border-[#E5C97B]/45 text-amber-100 text-xs font-bold rounded-lg cursor-pointer transition whitespace-nowrap"
          >
            <BookOpen className="w-3.5 h-3.5 text-[#FACC15] shrink-0" />
            <span>Diário</span>
          </button>
          <button
            type="button"
            onClick={onToggleAudio}
            aria-label={bgmEnabled ? 'Silenciar áudio' : 'Ativar áudio'}
            className="w-8 h-8 rounded-lg bg-[#0B0F26]/88 hover:bg-[#171E47] border border-purple-300/40 text-slate-100 flex items-center justify-center shrink-0 cursor-pointer"
          >
            {bgmEnabled ? (
              <Volume2 className="w-4 h-4 text-amber-300" />
            ) : (
              <VolumeX className="w-4 h-4 text-slate-400" />
            )}
          </button>
          <FullscreenToggleButton
            className="w-8 h-8 rounded-lg bg-[#0B0F26]/88 hover:bg-[#171E47] border border-purple-300/40 text-slate-100 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
            iconClassName="w-4 h-4 text-amber-300 shrink-0"
          />
          <button
            type="button"
            onClick={onExitToTitle}
            aria-label="Voltar ao título"
            className="w-8 h-8 rounded-lg bg-[#0B0F26]/88 hover:bg-[#171E47] border border-slate-500/50 text-slate-100 flex items-center justify-center shrink-0 cursor-pointer"
          >
            <Home className="w-4 h-4 text-slate-200" />
          </button>
        </div>

        {/* Active JRPG DialogueBox */}
        {!done && (
          <DialogueBox
            beat={dialogueBeat}
            stepIndex={stepIndex}
            totalSteps={CH4_SCENE2_SCRIPT.length}
            speed="normal"
            autoPlay={autoPlay}
            onToggleAutoPlay={() => setAutoPlay((v) => !v)}
            onAdvance={handleAdvance}
            onSkip={finishScene}
            skipLabel="Concluir Cena"
            sceneLabel="Capítulo 4 · Cena 2 · Sala Secreta"
          />
        )}

        {/* Completion & Evolution Summary Modal */}
        {done && (
          <div className="absolute inset-0 z-30 bg-[#050816]/80 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4">
            <div className="w-full max-w-[min(600px,95cqw)] max-h-[92cqh] overflow-y-auto rounded-2xl bg-[#0B0F26]/96 border-2 border-[#E5C97B] p-3.5 sm:p-5 text-center shadow-2xl space-y-3">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-black tracking-widest uppercase text-[#FACC15]">
                <Sparkles className="w-3.5 h-3.5" />
                Evolução de Personagem & Registro no Diário
              </div>
              <h2 className="text-lg sm:text-2xl font-black text-white leading-tight">
                {CH4_SCENE2_SUBTITLE}
              </h2>

              {/* Visual Sailor V -> Sailor Vênus evolution strip */}
              <div className="flex items-center justify-center gap-3 sm:gap-5 py-1">
                <div className="flex flex-col items-center gap-1">
                  <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden border border-slate-500/70 opacity-75">
                    <PortraitAvatar templateId="sailor_v" name="Sailor V" mood="neutral" />
                  </div>
                  <span className="text-[11px] font-semibold text-slate-400 line-through">
                    Sailor V
                  </span>
                </div>
                <span className="text-xl sm:text-2xl font-black text-[#FACC15]">▸</span>
                <div className="flex flex-col items-center gap-1">
                  <div className="w-18 h-18 sm:w-24 sm:h-24 rounded-2xl overflow-hidden border-2 border-[#FACC15] shadow-[0_0_20px_rgba(250,204,21,0.45)]">
                    <PortraitAvatar
                      templateId="sailor_venus"
                      name="Sailor Vênus"
                      mood="neutral"
                    />
                  </div>
                  <span className="text-xs font-black text-amber-200">Sailor Vênus</span>
                </div>
              </div>

              <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                Minako Aino guardou a máscara vermelha e assumiu oficialmente seu visual com a
                tiara dourada como <strong>Sailor Vênus</strong>! Perfil, retrato e sprite de
                combate foram atualizados mantendo suas 4 habilidades:{' '}
                <span className="text-amber-200 font-semibold">
                  {SAILOR_V_SKILLS.map((s) => s.name).join(', ')}
                </span>
                .
              </p>

              {showHikawaPreview && (
                <div className="rounded-xl bg-[#111838] border border-sky-400/50 p-2.5 text-xs sm:text-sm text-sky-100 leading-snug">
                  <strong>{CH4_SCENE2_NEXT_SCENE_TITLE}</strong> está desbloqueado no seu
                  progresso e registrado no Diário! A batalha no Templo Hikawa será o próximo
                  capítulo da jornada.
                </div>
              )}

              <div className="flex flex-wrap justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowHikawaPreview(true)}
                  className="flex items-center gap-1.5 bg-gradient-to-r from-[#E5C97B] to-[#FACC15] hover:brightness-110 text-[#0B0F26] font-black text-xs sm:text-sm px-3.5 py-2 rounded-xl cursor-pointer"
                >
                  <Compass className="w-4 h-4" />
                  Liberado · Cap. 4 Cena 3 (Templo Hikawa)
                </button>
                <button
                  type="button"
                  onClick={() => onOpenJournal(SCENE2_JOURNAL_TEMPLATE_IDS)}
                  className="flex items-center gap-1.5 bg-[#17204A] hover:bg-[#22306C] border border-[#E5C97B]/60 text-amber-100 font-bold text-xs sm:text-sm px-3.5 py-2 rounded-xl cursor-pointer"
                >
                  <BookOpen className="w-4 h-4" />
                  Abrir Diário
                </button>
                <button
                  type="button"
                  onClick={handleReplay}
                  className="flex items-center gap-1.5 bg-[#12183A] hover:bg-[#1B2552] border border-slate-600 text-slate-200 font-bold text-xs sm:text-sm px-3 py-2 rounded-xl cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  Rever Cena
                </button>
                <button
                  type="button"
                  onClick={onExitToTitle}
                  className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-100 font-bold text-xs sm:text-sm px-3 py-2 rounded-xl cursor-pointer"
                >
                  <Home className="w-4 h-4" />
                  Voltar ao Título
                </button>
              </div>
            </div>
          </div>
        )}

        {transformQueue && (
          <Ch4TransformSequenceOverlay
            queue={transformQueue}
            onComplete={() => setTransformQueue(null)}
          />
        )}
      </div>
    </div>
  );
};
