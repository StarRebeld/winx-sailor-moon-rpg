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
  getProcessedGreenScreenGridFrames,
  subscribeProcessedAssets,
} from '../canvas/spriteProcessor';
import { EXPLORE_4X4_GREEN_ASSETS } from '../config/assetRegistry';
import {
  CROWN_BASEMENT_ACT_LABELS,
  CROWN_BASEMENT_ACTOR_ORDER,
  CROWN_BASEMENT_ACTORS,
  CROWN_BASEMENT_ASSETS,
  CROWN_BASEMENT_EXIT_POINT,
  CROWN_BASEMENT_JOURNAL_TEMPLATE_IDS,
  CROWN_BASEMENT_NEXT_SCENE_TITLE,
  CROWN_BASEMENT_SCRIPT,
  CROWN_BASEMENT_SUBTITLE,
  CROWN_BASEMENT_TITLE,
  getExplore4x4FrameIndex,
  resolveActorFacingFlip,
  resolveExploreDirection,
  type BasementActorId,
  type BasementPose,
  type DetailedTransformHeroId,
  type ReactionIconKind,
} from '../game/crownBasement';
import type { Direction, PrologueBeat } from '../game/types';
import { synthAudio } from '../audio/synthAudio';
import { DialogueBox } from './DialogueBox';
import { FullscreenToggleButton } from './FullscreenToggleButton';
import { Ch4TransformSequenceOverlay } from './Ch4TransformSequenceOverlay';

const LOGICAL_W = 1280;
const LOGICAL_H = 720;

const ALERT_MONITORS: Array<{ x: number; y: number; w: number; h: number }> = [
  { x: 384, y: 34, w: 168, h: 126 }, // Mapa mundial (esquerda)
  { x: 562, y: 22, w: 232, h: 138 }, // Globo central
  { x: 804, y: 28, w: 98, h: 126 },  // Radar circular
  { x: 904, y: 42, w: 126, h: 122 }, // Monitor galáctico
];

interface DustPuff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

interface CrownBasementSceneViewProps {
  bgmEnabled: boolean;
  alreadyCompleted?: boolean;
  onToggleAudio: () => void;
  onComplete: () => void;
  onExitToTitle: () => void;
  onOpenJournal: (templateIds?: string[]) => void;
  onContinueToHikawa?: () => void;
}

/**
 * Draws crisp 16-bit SNES pixel-art reaction icons (!, ?, heart, star) above speaking characters.
 */
function drawPixelReactionIcon(
  ctx: CanvasRenderingContext2D,
  kind: ReactionIconKind,
  cx: number,
  cy: number,
  elapsedSec: number
): void {
  const pop = Math.min(1, elapsedSec / 0.18);
  const bounce = Math.sin(elapsedSec * 7.5) * 3.5;
  const scale = pop < 1 ? 0.4 + 0.85 * Math.sin(pop * (Math.PI * 0.65)) : 1.0;

  ctx.save();
  ctx.translate(Math.round(cx), Math.round(cy + bounce));
  ctx.scale(scale, scale);

  // Soft dark pixel speech bubble backdrop
  ctx.fillStyle = 'rgba(11, 15, 38, 0.92)';
  ctx.strokeStyle =
    kind === '!'
      ? '#FB7185'
      : kind === '?'
      ? '#38BDF8'
      : kind === 'heart'
      ? '#F472B6'
      : '#FACC15';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(-18, -18, 36, 32, 8);
  ctx.fill();
  ctx.stroke();

  // Small tail triangle
  ctx.beginPath();
  ctx.moveTo(-5, 14);
  ctx.lineTo(0, 21);
  ctx.lineTo(5, 14);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  const px = 3.2;
  const drawGrid = (grid: string[], palette: Record<string, string>) => {
    const rows = grid.length;
    const cols = grid[0].length;
    const ox = -(cols * px) / 2;
    const oy = -(rows * px) / 2 - 2;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const ch = grid[r][c];
        const col = palette[ch];
        if (!col) continue;
        ctx.fillStyle = col;
        ctx.fillRect(Math.round(ox + c * px), Math.round(oy + r * px), Math.ceil(px), Math.ceil(px));
      }
    }
  };

  if (kind === 'heart') {
    drawGrid(
      [
        '.RR.RR.',
        'RWWRRRR',
        'RRRRRRR',
        'RRRRRRR',
        '.RRRRR.',
        '..RRR..',
        '...R...',
      ],
      { R: '#F43F5E', W: '#FBCFE8' }
    );
  } else if (kind === 'star') {
    drawGrid(
      [
        '...Y...',
        '...Y...',
        '.YYYYY.',
        'YYWWYYY',
        '.YYYYY.',
        '..Y.Y..',
        '.Y...Y.',
      ],
      { Y: '#FACC15', W: '#FEF9C3' }
    );
  } else if (kind === '!') {
    drawGrid(
      [
        '.RR.',
        'RWWR',
        'RRRR',
        '.RR.',
        '.RR.',
        '....',
        '.RR.',
      ],
      { R: '#FF4D6D', W: '#FFE4E6' }
    );
  } else {
    drawGrid(
      [
        '.BBB.',
        'BWWWB',
        '...BB',
        '..BB.',
        '..B..',
        '.....',
        '..B..',
      ],
      { B: '#38BDF8', W: '#E0F2FE' }
    );
  }

  ctx.restore();
}

export const CrownBasementSceneView: React.FC<CrownBasementSceneViewProps> = ({
  bgmEnabled,
  alreadyCompleted = false,
  onToggleAudio,
  onComplete,
  onExitToTitle,
  onOpenJournal,
  onContinueToHikawa,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bgImgRef = useRef<HTMLImageElement | null>(null);
  const dustRef = useRef<DustPuff[]>([]);
  const completionSavedRef = useRef(alreadyCompleted);

  const act1StartRef = useRef<number>(performance.now());
  const act2StartRef = useRef<number | null>(null);
  const lunaJumpStartRef = useRef<number | null>(null);
  const exitRunStartRef = useRef<number | null>(null);
  const beatStartRef = useRef<number>(performance.now());
  const exitTimerRef = useRef<number | null>(null);

  const [stepIndex, setStepIndex] = useState(0);
  const [exitingGroup, setExitingGroup] = useState(false);
  const [done, setDone] = useState(false);
  const [autoPlay, setAutoPlay] = useState(false);
  const [assetTick, setAssetTick] = useState(0);
  const [transformQueue, setTransformQueue] = useState<DetailedTransformHeroId[] | null>(null);

  const stepRef = useRef(stepIndex);
  stepRef.current = stepIndex;
  const exitingRef = useRef(exitingGroup);
  exitingRef.current = exitingGroup;
  const doneRef = useRef(done);
  doneRef.current = done;

  const currentBeat = CROWN_BASEMENT_SCRIPT[Math.min(CROWN_BASEMENT_SCRIPT.length - 1, stepIndex)];

  const dialogueBeat: PrologueBeat = useMemo(
    () => ({
      id: currentBeat.id,
      triggerNumber: stepIndex + 1,
      sceneId: 'salao_dourado',
      speakerId: CROWN_BASEMENT_ACTORS[currentBeat.speaker].templateId,
      speakerName: currentBeat.speakerName,
      speakerTitle: currentBeat.speakerTitle,
      faction: 'ally',
      portraitMood: currentBeat.mood,
      text: currentBeat.text,
    }),
    [currentBeat, stepIndex]
  );

  // Load background & subscribe to processed sprite sheets
  useEffect(() => {
    const unsub = subscribeProcessedAssets(() => setAssetTick((t) => t + 1));
    const img = new Image();
    img.src = CROWN_BASEMENT_ASSETS.bgUrl;
    img.onload = () => {
      bgImgRef.current = img;
      setAssetTick((t) => t + 1);
    };

    // Kick off green-screen (#00FF00) slicing for both 4x4 story sheets and 4-direction exploration sheets
    getProcessedGreenScreenGridFrames('cb_sheet1', CROWN_BASEMENT_ASSETS.sheet1Url, 4, 4);
    getProcessedGreenScreenGridFrames('cb_sheet2', CROWN_BASEMENT_ASSETS.sheet2Url, 4, 4);
    getProcessedGreenScreenGridFrames('explore_4x4_minako', EXPLORE_4X4_GREEN_ASSETS.minakoCivilUrl, 4, 4);
    getProcessedGreenScreenGridFrames('explore_4x4_bloom', EXPLORE_4X4_GREEN_ASSETS.bloomCivilUrl, 4, 4);
    getProcessedGreenScreenGridFrames('explore_4x4_flora', EXPLORE_4X4_GREEN_ASSETS.floraCivilUrl, 4, 4);

    synthAudio.setBgmMode('crown_arcade');
    return unsub;
  }, []);

  useEffect(() => {
    return () => {
      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current);
      }
    };
  }, []);

  // Trigger choreography markers & SFX when advancing beats
  useEffect(() => {
    const beat = CROWN_BASEMENT_SCRIPT[stepIndex];
    if (!beat) return;
    beatStartRef.current = performance.now();

    if (beat.effect === 'arrival_walk') {
      act1StartRef.current = performance.now();
      synthAudio.playSfx('move');
    } else if (beat.effect === 'red_alert_run') {
      if (act2StartRef.current === null) {
        act2StartRef.current = performance.now();
      }
      synthAudio.playSfx('hit');
    } else if (beat.effect === 'luna_jump_console') {
      if (lunaJumpStartRef.current === null) {
        lunaJumpStartRef.current = performance.now();
      }
      synthAudio.playSfx('flash');
    } else if (beat.reactionIcon === 'heart' || beat.reactionIcon === 'star') {
      synthAudio.playSfx('pair');
    } else if (beat.reactionIcon === '!' || beat.reactionIcon === '?') {
      synthAudio.playSfx('select');
    }
  }, [stepIndex]);

  const finishScene = useCallback(() => {
    if (exitTimerRef.current !== null) {
      window.clearTimeout(exitTimerRef.current);
      exitTimerRef.current = null;
    }
    setAutoPlay(false);
    setExitingGroup(false);
    setDone(true);
    synthAudio.playSfx('victory');
    if (!completionSavedRef.current) {
      completionSavedRef.current = true;
      onComplete();
    }
  }, [onComplete]);

  const handleAdvance = useCallback(() => {
    if (done || exitingGroup) return;
    if (stepIndex + 1 < CROWN_BASEMENT_SCRIPT.length) {
      synthAudio.playSfx('select');
      setStepIndex((i) => i + 1);
      return;
    }

    // Ato 3 finale: ALL 8 girls + Luna & Artemis run together toward the exit door!
    setAutoPlay(false);
    setExitingGroup(true);
    exitRunStartRef.current = performance.now();
    synthAudio.playSfx('move');
    exitTimerRef.current = window.setTimeout(() => {
      finishScene();
    }, 2350);
  }, [done, exitingGroup, finishScene, stepIndex]);

  const handleReplay = useCallback(() => {
    if (exitTimerRef.current !== null) {
      window.clearTimeout(exitTimerRef.current);
      exitTimerRef.current = null;
    }
    dustRef.current = [];
    act1StartRef.current = performance.now();
    act2StartRef.current = null;
    lunaJumpStartRef.current = null;
    exitRunStartRef.current = null;
    beatStartRef.current = performance.now();
    setExitingGroup(false);
    setDone(false);
    setStepIndex(0);
    setAutoPlay(false);
  }, []);

  // Main 60fps canvas animation loop
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();

    const spawnDust = (x: number, y: number, color = 'rgba(186, 230, 253, 0.7)') => {
      if (dustRef.current.length > 90) return;
      dustRef.current.push({
        x: x + (Math.random() - 0.5) * 14,
        y: y - 2 + (Math.random() - 0.5) * 6,
        vx: (Math.random() - 0.5) * 28 + 18,
        vy: -14 - Math.random() * 20,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.7,
        size: 4 + Math.random() * 5,
        color,
      });
    };

    const draw = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      const t = now / 1000;

      const canvas = canvasRef.current;
      if (!canvas) {
        rafId = requestAnimationFrame(draw);
        return;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        rafId = requestAnimationFrame(draw);
        return;
      }

      const beatIdx = stepRef.current;
      const beat = CROWN_BASEMENT_SCRIPT[Math.min(CROWN_BASEMENT_SCRIPT.length - 1, beatIdx)];
      const isExiting = exitingRef.current;
      const isDone = doneRef.current;
      const redAlertActive = beat.act >= 2 && !isDone;

      ctx.clearRect(0, 0, LOGICAL_W, LOGICAL_H);

      // 1) Background: bg_crown_basement
      if (bgImgRef.current) {
        ctx.drawImage(bgImgRef.current, 0, 0, LOGICAL_W, LOGICAL_H);
      } else {
        const grad = ctx.createLinearGradient(0, 0, 0, LOGICAL_H);
        grad.addColorStop(0, '#0B1330');
        grad.addColorStop(1, '#091B3A');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
      }

      // 2) Subtle living glow on central monitors (turns crimson red alert in Acts 2-3!)
      const pulse = 0.5 + 0.5 * Math.sin(t * (redAlertActive ? 9.5 : 2.6));
      if (redAlertActive) {
        // Red alert monitor overlays + sweeping warning vignette
        ctx.save();
        for (const m of ALERT_MONITORS) {
          ctx.fillStyle = `rgba(239, 68, 68, ${0.18 + pulse * 0.32})`;
          ctx.fillRect(m.x, m.y, m.w, m.h);
          ctx.strokeStyle = `rgba(254, 202, 202, ${0.45 + pulse * 0.5})`;
          ctx.lineWidth = 2.5;
          ctx.strokeRect(m.x + 1, m.y + 1, m.w - 2, m.h - 2);
        }

        // Dual energy spikes blinking on the central radar monitor!
        const radarCx = 853;
        const radarCy = 91;
        const pingR = 8 + ((t * 42) % 36);
        ctx.strokeStyle = `rgba(244, 114, 182, ${Math.max(0, 1 - pingR / 44)})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(radarCx - 16, radarCy + 10, pingR, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = `rgba(251, 146, 60, ${Math.max(0, 1 - ((pingR + 18) % 44) / 44)})`;
        ctx.beginPath();
        ctx.arc(radarCx + 18, radarCy - 12, (pingR + 18) % 44, 0, Math.PI * 2);
        ctx.stroke();

        // Twin blip dots: Magix fairy (pink) & Hikawa fire spirit (amber-red)
        ctx.fillStyle = '#F472B6';
        ctx.beginPath();
        ctx.arc(radarCx - 16, radarCy + 10, 4.5 + pulse * 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FB923C';
        ctx.beginPath();
        ctx.arc(radarCx + 18, radarCy - 12, 4.5 + (1 - pulse) * 1.5, 0, Math.PI * 2);
        ctx.fill();

        // Subtle crimson ambient wash over the reflective floor
        const floorGlow = ctx.createRadialGradient(670, 210, 20, 670, 390, 520);
        floorGlow.addColorStop(0, `rgba(239, 68, 68, ${0.14 + pulse * 0.1})`);
        floorGlow.addColorStop(1, 'rgba(239, 68, 68, 0)');
        ctx.fillStyle = floorGlow;
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

        // Top-right mini warning readout right on the Earth screen
        ctx.fillStyle = `rgba(127, 29, 29, ${0.78 + pulse * 0.16})`;
        ctx.fillRect(606, 62, 142, 26);
        ctx.strokeStyle = '#FCA5A5';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(606, 62, 142, 26);
        ctx.fillStyle = '#FEF2F2';
        ctx.font = 'bold 12px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('ALERTA: PICO DUPLO', 677, 79);
        ctx.restore();
      } else {
        // Gentle calm cyan-blue monitor hum during Act 1
        ctx.save();
        const calmGlow = ctx.createRadialGradient(675, 110, 30, 675, 180, 420);
        calmGlow.addColorStop(0, `rgba(56, 189, 248, ${0.09 + pulse * 0.05})`);
        calmGlow.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = calmGlow;
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
        ctx.restore();
      }

      // 3) Subtle glowing highlight around the lower-left exit door during Act 3
      if (beat.act === 3 || isExiting) {
        ctx.save();
        const doorGlow = ctx.createRadialGradient(206, 560, 12, 206, 560, 120);
        doorGlow.addColorStop(0, `rgba(250, 204, 21, ${0.28 + pulse * 0.18})`);
        doorGlow.addColorStop(1, 'rgba(250, 204, 21, 0)');
        ctx.fillStyle = doorGlow;
        ctx.fillRect(80, 440, 260, 240);
        ctx.restore();
      }

      // 4) Load processed green-screen frames
      const sheet1 = getProcessedGreenScreenGridFrames(
        'cb_sheet1',
        CROWN_BASEMENT_ASSETS.sheet1Url,
        4,
        4
      );
      const sheet2 = getProcessedGreenScreenGridFrames(
        'cb_sheet2',
        CROWN_BASEMENT_ASSETS.sheet2Url,
        4,
        4
      );
      const explore4x4Map: Partial<Record<BasementActorId, HTMLCanvasElement[] | null>> = {
        minako: getProcessedGreenScreenGridFrames('explore_4x4_minako', EXPLORE_4X4_GREEN_ASSETS.minakoCivilUrl, 4, 4),
        bloom: getProcessedGreenScreenGridFrames('explore_4x4_bloom', EXPLORE_4X4_GREEN_ASSETS.bloomCivilUrl, 4, 4),
        flora: getProcessedGreenScreenGridFrames('explore_4x4_flora', EXPLORE_4X4_GREEN_ASSETS.floraCivilUrl, 4, 4),
      };

      // Compute dynamic actor positions, poses, and facing for this exact frame
      const act1Elapsed = (now - act1StartRef.current) / 1000;
      const act2Elapsed = act2StartRef.current !== null ? (now - act2StartRef.current) / 1000 : -1;
      const lunaJumpElapsed =
        lunaJumpStartRef.current !== null ? (now - lunaJumpStartRef.current) / 1000 : -1;
      const exitElapsed =
        exitRunStartRef.current !== null ? (now - exitRunStartRef.current) / 1000 : -1;
      const beatElapsed = (now - beatStartRef.current) / 1000;

      const resolvedPos = new Map<BasementActorId, { x: number; y: number }>();
      const renderables: Array<{ y: number; draw: () => void }> = [];

      // First pass: calculate every actor's current position so faceTarget uses live coordinates
      for (const actorId of CROWN_BASEMENT_ACTOR_ORDER) {
        const def = CROWN_BASEMENT_ACTORS[actorId];
        let x = def.homeX;
        let y = def.homeY;

        // Act 1 entrance walk for Minako, Bloom, Flora, and Artemis
        if (def.entryX !== undefined && def.entryY !== undefined) {
          const p = Math.min(1, Math.max(0, act1Elapsed / 1.55));
          const eased = 1 - Math.pow(1 - p, 3);
          x = def.entryX + (def.homeX - def.entryX) * eased;
          y = def.entryY + (def.homeY - def.entryY) * eased;
        }

        // Act 2 terminal sprint for Ami & Tecna
        if ((actorId === 'ami' || actorId === 'tecna') && def.terminalX !== undefined && def.terminalY !== undefined) {
          if (act2Elapsed >= 0) {
            const p = Math.min(1, Math.max(0, act2Elapsed / 0.72));
            const eased = 1 - Math.pow(1 - p, 2);
            x = def.homeX + (def.terminalX - def.homeX) * eased;
            y = def.homeY + (def.terminalY - def.homeY) * eased;
          }
        }

        // Act 2 Luna leaps up onto the central console!
        if (actorId === 'luna' && def.terminalX !== undefined && def.terminalY !== undefined) {
          if (lunaJumpElapsed >= 0) {
            const p = Math.min(1, Math.max(0, lunaJumpElapsed / 0.52));
            const eased = 1 - Math.pow(1 - p, 2);
            x = def.homeX + (def.terminalX - def.homeX) * eased;
            const arc = Math.sin(p * Math.PI) * 58;
            y = def.homeY + (def.terminalY - def.homeY) * eased - arc;
          }
        }

        // Act 3 group run out the lower-left exit door!
        if (isExiting && exitElapsed >= 0) {
          const startX = x;
          const startY = y;
          const idxOrder = CROWN_BASEMENT_ACTOR_ORDER.indexOf(actorId);
          const delay = idxOrder * 0.08;
          const p = Math.min(1, Math.max(0, (exitElapsed - delay) / 1.35));
          const eased = Math.pow(p, 1.15);
          x = startX + (CROWN_BASEMENT_EXIT_POINT.x - startX) * eased;
          y = startY + (CROWN_BASEMENT_EXIT_POINT.y - startY) * eased;
        }

        resolvedPos.set(actorId, { x, y });
      }

      // Second pass: build y-sorted draw commands
      for (const actorId of CROWN_BASEMENT_ACTOR_ORDER) {
        const def = CROWN_BASEMENT_ACTORS[actorId];
        const pos = resolvedPos.get(actorId)!;
        const isSpeaking = !isExiting && !isDone && beat.speaker === actorId;
        const isArriving =
          def.entryX !== undefined && act1Elapsed < 1.5 && beat.act === 1 && !isExiting;
        const isTerminalSprinting =
          (actorId === 'ami' || actorId === 'tecna') && act2Elapsed >= 0 && act2Elapsed < 0.72 && !isExiting;
        const isLunaJumping =
          actorId === 'luna' && lunaJumpElapsed >= 0 && lunaJumpElapsed < 0.54 && !isExiting;
        const isAtTerminal =
          (actorId === 'ami' || actorId === 'tecna') && act2Elapsed >= 0.72 && !isExiting;

        let pose: BasementPose = 'idle';
        if (isExiting) {
          pose = 'run';
        } else if (isArriving) {
          pose = 'walk';
        } else if (isTerminalSprinting) {
          pose = 'run';
        } else if (isLunaJumping) {
          pose = 'jump';
        } else if (isSpeaking) {
          pose = beat.pose;
        } else if (isAtTerminal) {
          pose = 'computer';
        } else if (actorId === 'luna' && lunaJumpElapsed >= 0.54) {
          pose = 'idle';
        }

        // Compute horizontal facing so speakers turn toward whom they're addressing
        let flipX = false;
        if (isExiting) {
          flipX = resolveActorFacingFlip(pos.x, CROWN_BASEMENT_EXIT_POINT.x, def.naturalFacing);
        } else if (isArriving) {
          flipX = resolveActorFacingFlip(pos.x, def.homeX, def.naturalFacing);
        } else if (isTerminalSprinting && def.terminalX !== undefined) {
          flipX = resolveActorFacingFlip(pos.x, def.terminalX, def.naturalFacing);
        } else if (isSpeaking && beat.faceTarget) {
          const targetX =
            beat.faceTarget === 'exit'
              ? CROWN_BASEMENT_EXIT_POINT.x
              : beat.faceTarget === 'console'
              ? 660
              : resolvedPos.get(beat.faceTarget)?.x ?? 640;
          flipX = resolveActorFacingFlip(pos.x, targetX, def.naturalFacing);
        } else if (isAtTerminal) {
          // Slightly face toward the group / console center
          flipX = actorId === 'tecna';
        } else if (pose !== 'idle') {
          flipX = resolveActorFacingFlip(pos.x, 640, def.naturalFacing);
        } else {
          // Resting characters face softly inward toward the center circle
          const defaultCenter = actorId === 'minako' || actorId === 'bloom' || actorId === 'flora' || actorId === 'artemis' ? 760 : 520;
          if (Math.abs(def.homeX - 640) > 120) {
            flipX = resolveActorFacingFlip(pos.x, defaultCenter, def.naturalFacing);
          }
        }

        // Spawn dust puffs while running
        if ((isExiting || isTerminalSprinting || isArriving) && Math.random() < (isExiting ? 0.34 : 0.16)) {
          spawnDust(
            pos.x,
            pos.y,
            isExiting ? 'rgba(253, 224, 71, 0.55)' : 'rgba(186, 230, 253, 0.6)'
          );
        }

        const spec = def.frames[pose];
        const sourceFrames = spec.sheet === 1 ? sheet1 : sheet2;
        const frameIdx = spec.row * 4 + spec.col;
        let frameCanvas = sourceFrames?.[frameIdx] ?? null;

        // Native 4x4 directional idle/walk/run override (zero horizontal mirroring!) for Minako, Bloom & Flora
        const native4x4Frames = explore4x4Map[actorId];
        if (native4x4Frames && (pose === 'idle' || pose === 'walk' || pose === 'run')) {
          let moveDx = 0;
          let moveDy = 0;
          let facingFallback: Direction = 'down';

          if (isExiting) {
            moveDx = CROWN_BASEMENT_EXIT_POINT.x - pos.x;
            moveDy = CROWN_BASEMENT_EXIT_POINT.y - pos.y;
            facingFallback = 'left';
          } else if (isArriving) {
            moveDx = def.homeX - pos.x;
            moveDy = def.homeY - pos.y;
            facingFallback = 'right';
          } else if (isSpeaking && beat.faceTarget) {
            const target =
              beat.faceTarget === 'exit'
                ? CROWN_BASEMENT_EXIT_POINT
                : beat.faceTarget === 'console'
                ? { x: 660, y: 260 }
                : resolvedPos.get(beat.faceTarget) ?? { x: 640, y: pos.y };
            moveDx = target.x - pos.x;
            moveDy = target.y - pos.y;
            facingFallback = 'down';
          } else {
            // Resting stance looks naturally toward the center reunion circle
            moveDx = 640 - pos.x;
            moveDy = 0;
            facingFallback = 'right';
          }

          const dir = resolveExploreDirection(moveDx, moveDy, facingFallback);
          const isMoving = pose === 'walk' || pose === 'run';
          const walkStep = isMoving ? 1 + Math.floor(t * (pose === 'run' ? 11 : 8) + pos.x * 0.02) : 0;
          const nativeIdx = getExplore4x4FrameIndex(dir, walkStep);
          const nativeCanvas = native4x4Frames[nativeIdx];
          if (nativeCanvas) {
            frameCanvas = nativeCanvas;
            flipX = false;
          }
        }

        // Lively bobbing / hop animation
        let bobY = 0;
        let alpha = 1;
        if (isExiting) {
          const idxOrder = CROWN_BASEMENT_ACTOR_ORDER.indexOf(actorId);
          const p = Math.min(1, Math.max(0, (exitElapsed - idxOrder * 0.08) / 1.35));
          bobY = -Math.abs(Math.sin(t * 15 + idxOrder)) * 11;
          if (p > 0.78) alpha = Math.max(0, 1 - (p - 0.78) / 0.22);
        } else if (isArriving || isTerminalSprinting) {
          bobY = -Math.abs(Math.sin(t * 13 + pos.x * 0.05)) * 7;
        } else if (isSpeaking) {
          bobY =
            beat.pose === 'jump'
              ? -Math.abs(Math.sin(beatElapsed * 6.8)) * 14
              : Math.sin(beatElapsed * 8) * 2.5 - 3;
        } else {
          bobY = Math.sin(t * 2.4 + def.homeX * 0.02) * 1.4;
        }

        renderables.push({
          y: pos.y,
          draw: () => {
            if (alpha <= 0.02) return;
            ctx.save();
            ctx.globalAlpha = alpha;

            // Ground shadow
            ctx.fillStyle = isSpeaking
              ? 'rgba(250, 204, 21, 0.34)'
              : 'rgba(2, 6, 23, 0.48)';
            ctx.beginPath();
            ctx.ellipse(
              pos.x,
              pos.y + 3,
              def.displayHeight * (isSpeaking ? 0.3 : 0.24),
              def.displayHeight * 0.085,
              0,
              0,
              Math.PI * 2
            );
            ctx.fill();

            // Active speaker spotlight ring
            if (isSpeaking) {
              ctx.strokeStyle = redAlertActive
                ? 'rgba(253, 224, 71, 0.85)'
                : 'rgba(250, 204, 21, 0.82)';
              ctx.lineWidth = 2.5;
              ctx.beginPath();
              ctx.ellipse(
                pos.x,
                pos.y + 3,
                def.displayHeight * 0.32 + pulse * 3,
                def.displayHeight * 0.105 + pulse * 1,
                0,
                0,
                Math.PI * 2
              );
              ctx.stroke();
            }

            if (frameCanvas) {
              const aspect = frameCanvas.width / Math.max(1, frameCanvas.height);
              const focusScale = isSpeaking ? 1.07 : 1;
              const dh = def.displayHeight * focusScale;
              const dw = dh * aspect;

              ctx.save();
              ctx.translate(pos.x, pos.y + bobY);
              if (flipX) ctx.scale(-1, 1);
              ctx.imageSmoothingEnabled = false;
              if (isSpeaking) {
                ctx.shadowColor = redAlertActive
                  ? 'rgba(253, 224, 71, 0.65)'
                  : 'rgba(254, 240, 138, 0.58)';
                ctx.shadowBlur = 14;
              }
              ctx.drawImage(
                frameCanvas,
                0,
                0,
                frameCanvas.width,
                frameCanvas.height,
                -dw / 2,
                -dh,
                dw,
                dh
              );
              ctx.restore();
            } else {
              // Brief placeholder silhouette while green-screen sheets process
              ctx.fillStyle = 'rgba(148, 163, 184, 0.45)';
              ctx.beginPath();
              ctx.roundRect(pos.x - 16, pos.y - def.displayHeight * 0.85, 32, def.displayHeight * 0.85, 10);
              ctx.fill();
            }

            // Reaction pixel-art icon (!, ?, heart, star) above speaking character
            if (isSpeaking && beat.reactionIcon) {
              drawPixelReactionIcon(
                ctx,
                beat.reactionIcon,
                pos.x,
                pos.y - def.displayHeight * 1.12 - 22 + bobY * 0.35,
                beatElapsed
              );
            }

            ctx.restore();
          },
        });
      }

      // Draw y-sorted cast
      renderables.sort((a, b) => a.y - b.y);
      for (const r of renderables) r.draw();

      // Update & draw dust puffs
      for (let i = dustRef.current.length - 1; i >= 0; i--) {
        const p = dustRef.current[i];
        p.life -= dt;
        if (p.life <= 0) {
          dustRef.current.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        const a = Math.max(0, p.life / p.maxLife);
        ctx.save();
        ctx.globalAlpha = a * 0.85;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (1.2 - a * 0.4), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Gentle transition fade-out during the final moments of the group exit run
      if (isExiting && exitElapsed > 1.7) {
        const fade = Math.min(1, (exitElapsed - 1.7) / 0.65);
        ctx.fillStyle = `rgba(5, 8, 22, ${fade})`;
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [assetTick]);

  return (
    <div className="relative w-full h-full bg-[#050816] select-none overflow-hidden">
      <canvas
        ref={canvasRef}
        width={LOGICAL_W}
        height={LOGICAL_H}
        className="w-full h-full block object-cover"
      />

      {/* Top HUD Bar */}
      <div className="absolute top-2.5 inset-x-3 z-20 flex items-start justify-between gap-2 pointer-events-none">
        <div className="pointer-events-auto rounded-xl bg-[#0B0F26]/90 border border-[#E5C97B]/55 px-3 py-1.5 shadow-lg">
          <div className="text-[10.5px] font-black tracking-widest text-[#FACC15] uppercase leading-tight">
            {CROWN_BASEMENT_TITLE}
          </div>
          <div className="text-xs sm:text-sm font-bold text-amber-50 leading-tight">
            {done
              ? CROWN_BASEMENT_NEXT_SCENE_TITLE
              : CROWN_BASEMENT_ACT_LABELS[currentBeat.act]}
          </div>
        </div>

        <div className="pointer-events-auto flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onOpenJournal(CROWN_BASEMENT_JOURNAL_TEMPLATE_IDS)}
            aria-label="Abrir Diário"
            className="h-8 px-2.5 rounded-lg bg-[#0B0F26]/88 hover:bg-[#171E47] border border-[#E5C97B]/50 text-amber-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Diário</span>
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
      </div>

      {/* Active JRPG DialogueBox */}
      {!done && !exitingGroup && (
        <DialogueBox
          beat={dialogueBeat}
          stepIndex={stepIndex}
          totalSteps={CROWN_BASEMENT_SCRIPT.length}
          speed="normal"
          autoPlay={autoPlay}
          onToggleAutoPlay={() => setAutoPlay((v) => !v)}
          onAdvance={handleAdvance}
          onSkip={finishScene}
          skipLabel="Avançar >>"
          sceneLabel="Capítulo 4 · The Crown Basement"
        />
      )}

      {/* Running-out banner during Ato 3 group sprint */}
      {exitingGroup && !done && (
        <div className="absolute bottom-5 inset-x-0 z-30 flex justify-center pointer-events-none">
          <div className="rounded-xl bg-[#0B0F26]/92 border border-[#FACC15]/75 px-4 py-2 text-amber-100 text-sm sm:text-base font-black tracking-wide shadow-2xl">
            Rumo ao Templo Hikawa! ▸
          </div>
        </div>
      )}

      {/* Transition summary modal connecting straight to Templo Hikawa (Cena 2) */}
      {done && (
        <div className="absolute inset-0 z-30 bg-[#050816]/82 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4">
          <div className="w-full max-w-[min(560px,95cqw)] max-h-[92cqh] overflow-y-auto rounded-2xl bg-[#0B0F26]/96 border-2 border-[#E5C97B] p-4 sm:p-5 text-center shadow-2xl space-y-3">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-black tracking-widest uppercase text-[#FACC15]">
              <Sparkles className="w-3.5 h-3.5" />
              Cena Concluída · Próximo Destino
            </div>
            <h2 className="text-lg sm:text-2xl font-black text-white leading-tight">
              {CROWN_BASEMENT_SUBTITLE}
            </h2>
            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
              As 8 meninas reunidas — <strong>Bunny, Ami, Makoto, Minako, Bloom, Stella, Flora e Tecna</strong> — junto de{' '}
              <strong>Luna e Artemis</strong> partiram correndo da Base Secreta do Crown Arcade após o alerta duplo no radar!
              O próximo destino é o <strong>{CROWN_BASEMENT_NEXT_SCENE_TITLE}</strong>, onde uma fada de Magix (<strong>Musa</strong>) e <strong>Sailor Mars</strong> estão em perigo.
            </p>
            <div className="flex flex-wrap justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => onContinueToHikawa?.()}
                className="flex items-center gap-1.5 bg-gradient-to-r from-[#E5C97B] to-[#FACC15] hover:brightness-110 text-[#0B0F26] font-black text-xs sm:text-sm px-3.5 py-2 rounded-xl cursor-pointer"
              >
                <Compass className="w-4 h-4" />
                Ir ao Templo Hikawa ▸
              </button>
              <button
                type="button"
                onClick={() => setTransformQueue(['sailor_venus', 'bloom_winx', 'flora_winx'])}
                className="flex items-center gap-1.5 bg-purple-600/85 hover:bg-purple-500 border border-purple-300/70 text-white font-bold text-xs sm:text-sm px-3.5 py-2 rounded-xl cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-amber-200" />
                Transformações (6q)
              </button>
              <button
                type="button"
                onClick={() => onOpenJournal(CROWN_BASEMENT_JOURNAL_TEMPLATE_IDS)}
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
  );
};
