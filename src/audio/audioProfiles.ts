import type { BattlePhase, GameScreenState } from '../game/types';

export type BgmMode = 'title_prologue' | 'exploration' | 'battle';
export type LegacyBgmMode = BgmMode | 'title';

export type SfxKind =
  | 'select'
  | 'tile_blue'
  | 'forecast_confirm'
  | 'move'
  | 'melee'
  | 'cast'
  | 'moon_skill'
  | 'stella_skill'
  | 'mercury_skill'
  | 'mercury_bubbles'
  | 'mercury_wave'
  | 'tecna_skill'
  | 'tecna_laser'
  | 'tecna_pulse'
  | 'drone_laser'
  | 'robot_slash'
  | 'cutin_zenith'
  | 'combo_chord'
  | 'cutin'
  | 'flash'
  | 'hit'
  | 'enemy_defeat'
  | 'coin'
  | 'heal'
  | 'regen'
  | 'pair'
  | 'level_up'
  | 'chapter_banner'
  | 'school_bell'
  | 'victory'
  | 'defeat';

export type VoicePitchClass = 'high' | 'mid' | 'low';

export interface SpeakerVoiceProfile {
  pitchClass: VoicePitchClass;
  baseFreqHz: number;
  waveType: OscillatorType;
  gainScale: number;
  minIntervalMs: number;
  pitchJitter: number;
}

export interface BgmTrackScore {
  id: BgmMode;
  stepMs: number;
  melody: ReadonlyArray<number | null>;
  harmony: ReadonlyArray<number | null>;
  bass: ReadonlyArray<number | null>;
  pulse: ReadonlyArray<0 | 1 | 2>;
}

const VOICE_HIGH_SPEAKERS = new Set([
  'bunny_civil',
  'sailor_moon',
  'stella_civil',
  'stella_winx',
]);

const VOICE_LOW_SPEAKERS = new Set([
  'npc_vendor',
  'mamoru_civil',
  'beryl',
  'mega_trix',
  'icy',
  'darcy',
  'stormy',
  'shadow_fiend',
  'zenith_drone',
  'zenith_robot',
]);

export function normalizeBgmMode(mode: LegacyBgmMode): BgmMode {
  return mode === 'title' ? 'title_prologue' : mode;
}

export function resolveBgmMode(params: {
  screenState: GameScreenState;
  battlePhase: BattlePhase;
  explorationActive: boolean;
}): BgmMode {
  const { screenState, battlePhase, explorationActive } = params;
  if (screenState === 'title') {
    return 'title_prologue';
  }
  if (battlePhase === 'prologue' || battlePhase === 'prologue_end' || battlePhase === 'chapter1_end') {
    return 'title_prologue';
  }
  if (explorationActive) {
    return 'exploration';
  }
  if (screenState === 'playing' || screenState === 'paused') {
    return 'battle';
  }
  return 'title_prologue';
}

export function getSpeakerVoiceProfile(speakerId?: string): SpeakerVoiceProfile {
  const id = (speakerId ?? '').toLowerCase();

  if (VOICE_HIGH_SPEAKERS.has(id)) {
    return {
      pitchClass: 'high',
      baseFreqHz: id.includes('stella') ? 715 : 645,
      waveType: 'sine',
      gainScale: 0.72,
      minIntervalMs: 56,
      pitchJitter: 48,
    };
  }

  if (VOICE_LOW_SPEAKERS.has(id)) {
    return {
      pitchClass: 'low',
      baseFreqHz:
        id === 'mamoru_civil'
          ? 215
          : id === 'npc_vendor'
          ? 238
          : id === 'beryl' || id === 'mega_trix'
          ? 196
          : 262,
      waveType: 'triangle',
      gainScale: 0.78,
      minIntervalMs: 68,
      pitchJitter: 24,
    };
  }

  // Mid voice: Naru, Luna, Ami, Tecna, Ikuko, cidadãos, estudante, Galática, TV
  return {
    pitchClass: 'mid',
    baseFreqHz:
      id === 'luna' || id === 'luna_clean'
        ? 492
        : id === 'ami_civil' || id === 'sailor_mercury'
        ? 532
        : id === 'tecna_winx' || id === 'tecna_civil'
        ? 560
        : id === 'makoto_civil' || id === 'sailor_jupiter'
        ? 420
        : id === 'npc_naru'
        ? 462
        : id === 'galaxia'
        ? 415
        : 438,
    waveType: id === 'tecna_winx' || id === 'tecna_civil' ? 'triangle' : 'sine',
    gainScale: 0.68,
    minIntervalMs: 60,
    pitchJitter: id === 'tecna_winx' || id === 'tecna_civil' ? 22 : 34,
  };
}

/**
 * Only trigger a soft voice blip when the newly revealed chunk of text contains
 * an actual spoken letter/digit (skips spaces and punctuation pauses).
 */
export function shouldPlayDialogueBlip(
  fullText: string,
  prevVisibleChars: number,
  nextVisibleChars: number
): boolean {
  if (nextVisibleChars <= prevVisibleChars) return false;
  const slice = fullText.slice(Math.max(0, prevVisibleChars), nextVisibleChars);
  return /[\p{L}\p{N}]/u.test(slice);
}

export function getSkillCastSfx(
  attackerTemplateId: string
): 'moon_skill' | 'stella_skill' | 'mercury_skill' | 'tecna_skill' | 'drone_laser' | 'robot_slash' | 'cast' {
  if (attackerTemplateId === 'sailor_moon') return 'moon_skill';
  if (attackerTemplateId === 'stella_winx') return 'stella_skill';
  if (attackerTemplateId === 'sailor_mercury') return 'mercury_skill';
  if (attackerTemplateId === 'tecna_winx') return 'tecna_skill';
  if (attackerTemplateId === 'sailor_jupiter') return 'tecna_skill';
  if (attackerTemplateId === 'zenith_drone') return 'drone_laser';
  if (attackerTemplateId === 'zenith_robot') return 'robot_slash';
  return 'cast';
}

export function getSkillSpecificSfx(
  attackerTemplateId: string,
  skillId?: string
): SfxKind {
  if (skillId === 'mercury_bolhas_sabao') return 'mercury_bubbles';
  if (skillId === 'mercury_ilusao_aquatica' || skillId === 'mercury_fulgor_aquatico') {
    return 'mercury_wave';
  }
  if (skillId === 'mercury_barreira_agua') return 'mercury_bubbles';
  if (skillId === 'tecna_raio_tecnologico') return 'tecna_laser';
  if (
    skillId === 'tecna_firewall_digital' ||
    skillId === 'tecna_sobrecarga_sistema' ||
    skillId === 'tecna_tempestade_dados'
  ) {
    return 'tecna_pulse';
  }
  return getSkillCastSfx(attackerTemplateId);
}

// Note frequency helpers (A4 = 440 Hz equal temperament)
const NOTE_HZ = {
  A2: 110.0,
  Bb2: 116.54,
  B2: 123.47,
  C3: 130.81,
  D3: 146.83,
  E3: 164.81,
  F3: 174.61,
  G3: 196.0,
  A3: 220.0,
  Bb3: 233.08,
  B3: 246.94,
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  F4: 349.23,
  Fs4: 369.99,
  G4: 392.0,
  A4: 440.0,
  Bb4: 466.16,
  B4: 493.88,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  F5: 698.46,
  Fs5: 739.99,
  G5: 783.99,
  A5: 880.0,
  Bb5: 932.33,
  B5: 987.77,
  C6: 1046.5,
  D6: 1174.66,
  E6: 1318.51,
} as const;

const N = null;

/**
 * Three light, crystalline procedural JRPG scores inspired by Jeanne d'Arc (PSP):
 * - title_prologue: celestial space harp & music box (Dm / F / Bb / A sus)
 * - exploration: cheerful relaxed morning electric-piano / marimba (G / Em / C / D)
 * - battle: heroic rhythmic tactical pulse (Am / F / G / Em-E)
 */
export const BGM_TRACKS: Record<BgmMode, BgmTrackScore> = {
  title_prologue: {
    id: 'title_prologue',
    stepMs: 360,
    melody: [
      NOTE_HZ.A5, N, NOTE_HZ.F5, NOTE_HZ.E5, NOTE_HZ.D5, N, NOTE_HZ.A4, N,
      NOTE_HZ.C5, NOTE_HZ.D5, NOTE_HZ.E5, N, NOTE_HZ.G5, N, NOTE_HZ.F5, N,
      NOTE_HZ.Bb5, N, NOTE_HZ.A5, NOTE_HZ.G5, NOTE_HZ.F5, N, NOTE_HZ.D5, N,
      NOTE_HZ.E5, N, NOTE_HZ.A4, NOTE_HZ.C5, NOTE_HZ.E5, N, N, N,
      NOTE_HZ.D6, N, NOTE_HZ.C6, NOTE_HZ.A5, NOTE_HZ.G5, N, NOTE_HZ.F5, N,
      NOTE_HZ.E5, N, NOTE_HZ.F5, NOTE_HZ.G5, NOTE_HZ.A5, N, N, N,
      NOTE_HZ.G5, N, NOTE_HZ.F5, NOTE_HZ.E5, NOTE_HZ.D5, N, NOTE_HZ.F5, N,
      NOTE_HZ.E5, N, NOTE_HZ.D5, NOTE_HZ.C5, NOTE_HZ.D5, N, N, N,
    ],
    harmony: [
      NOTE_HZ.D4, NOTE_HZ.A4, NOTE_HZ.F4, NOTE_HZ.A4, NOTE_HZ.D4, NOTE_HZ.A4, NOTE_HZ.F4, NOTE_HZ.A4,
      NOTE_HZ.F4, NOTE_HZ.C5, NOTE_HZ.A4, NOTE_HZ.C5, NOTE_HZ.F4, NOTE_HZ.C5, NOTE_HZ.A4, NOTE_HZ.C5,
      NOTE_HZ.Bb3, NOTE_HZ.F4, NOTE_HZ.D4, NOTE_HZ.F4, NOTE_HZ.Bb3, NOTE_HZ.F4, NOTE_HZ.D4, NOTE_HZ.F4,
      NOTE_HZ.A3, NOTE_HZ.E4, NOTE_HZ.C4, NOTE_HZ.E4, NOTE_HZ.A3, NOTE_HZ.E4, NOTE_HZ.G4, NOTE_HZ.E4,
    ],
    bass: [
      NOTE_HZ.D3, N, N, N, N, N, N, N,
      NOTE_HZ.F3, N, N, N, N, N, N, N,
      NOTE_HZ.Bb2, N, N, N, N, N, N, N,
      NOTE_HZ.A2, N, N, N, N, N, N, N,
    ],
    pulse: [
      0, 0, 0, 0, 0, 0, 0, 0,
      0, 0, 0, 0, 0, 0, 0, 0,
    ],
  },

  exploration: {
    id: 'exploration',
    stepMs: 270,
    melody: [
      NOTE_HZ.B4, N, NOTE_HZ.D5, NOTE_HZ.G5, NOTE_HZ.Fs5, N, NOTE_HZ.D5, N,
      NOTE_HZ.E5, N, NOTE_HZ.D5, NOTE_HZ.B4, NOTE_HZ.G4, N, N, N,
      NOTE_HZ.C5, N, NOTE_HZ.E5, NOTE_HZ.G5, NOTE_HZ.A5, N, NOTE_HZ.G5, N,
      NOTE_HZ.Fs5, N, NOTE_HZ.D5, NOTE_HZ.B4, NOTE_HZ.A4, N, N, N,
      NOTE_HZ.G4, NOTE_HZ.B4, NOTE_HZ.D5, N, NOTE_HZ.G5, N, NOTE_HZ.Fs5, NOTE_HZ.E5,
      NOTE_HZ.D5, N, NOTE_HZ.B4, NOTE_HZ.G4, NOTE_HZ.E4, N, N, N,
      NOTE_HZ.C5, N, NOTE_HZ.D5, NOTE_HZ.E5, NOTE_HZ.Fs5, N, NOTE_HZ.D5, N,
      NOTE_HZ.G5, N, NOTE_HZ.Fs5, NOTE_HZ.E5, NOTE_HZ.G5, N, N, N,
    ],
    harmony: [
      NOTE_HZ.G3, N, NOTE_HZ.B3, NOTE_HZ.D4, NOTE_HZ.G3, N, NOTE_HZ.B3, NOTE_HZ.D4,
      NOTE_HZ.E3, N, NOTE_HZ.G3, NOTE_HZ.B3, NOTE_HZ.E3, N, NOTE_HZ.G3, NOTE_HZ.B3,
      NOTE_HZ.C4, N, NOTE_HZ.E4, NOTE_HZ.G4, NOTE_HZ.C4, N, NOTE_HZ.E4, NOTE_HZ.G4,
      NOTE_HZ.D4, N, NOTE_HZ.Fs4, NOTE_HZ.A4, NOTE_HZ.D4, N, NOTE_HZ.Fs4, NOTE_HZ.A4,
    ],
    bass: [
      NOTE_HZ.G3, N, N, N, NOTE_HZ.D3, N, N, N,
      NOTE_HZ.E3, N, N, N, NOTE_HZ.B2, N, N, N,
      NOTE_HZ.C3, N, N, N, NOTE_HZ.G3, N, N, N,
      NOTE_HZ.D3, N, N, N, NOTE_HZ.A2, N, N, N,
    ],
    pulse: [
      0, 0, 1, 0, 0, 0, 1, 0,
      0, 0, 1, 0, 0, 0, 1, 0,
    ],
  },

  battle: {
    id: 'battle',
    stepMs: 210,
    melody: [
      NOTE_HZ.A4, N, NOTE_HZ.C5, NOTE_HZ.E5, NOTE_HZ.A5, N, NOTE_HZ.G5, NOTE_HZ.E5,
      NOTE_HZ.F5, N, NOTE_HZ.E5, NOTE_HZ.C5, NOTE_HZ.D5, N, NOTE_HZ.E5, N,
      NOTE_HZ.G5, N, NOTE_HZ.F5, NOTE_HZ.D5, NOTE_HZ.E5, N, NOTE_HZ.C5, NOTE_HZ.B4,
      NOTE_HZ.A4, N, NOTE_HZ.B4, NOTE_HZ.C5, NOTE_HZ.E5, N, N, N,
      NOTE_HZ.C6, N, NOTE_HZ.B5, NOTE_HZ.G5, NOTE_HZ.A5, N, NOTE_HZ.E5, N,
      NOTE_HZ.F5, N, NOTE_HZ.G5, NOTE_HZ.A5, NOTE_HZ.B5, N, NOTE_HZ.G5, N,
      NOTE_HZ.A5, N, NOTE_HZ.G5, NOTE_HZ.F5, NOTE_HZ.E5, N, NOTE_HZ.D5, NOTE_HZ.C5,
      NOTE_HZ.B4, N, NOTE_HZ.E5, NOTE_HZ.G5, NOTE_HZ.A5, N, N, N,
    ],
    harmony: [
      NOTE_HZ.A3, NOTE_HZ.E4, NOTE_HZ.C4, NOTE_HZ.E4, NOTE_HZ.A3, NOTE_HZ.E4, NOTE_HZ.C4, NOTE_HZ.E4,
      NOTE_HZ.F3, NOTE_HZ.C4, NOTE_HZ.A3, NOTE_HZ.C4, NOTE_HZ.F3, NOTE_HZ.C4, NOTE_HZ.A3, NOTE_HZ.C4,
      NOTE_HZ.G3, NOTE_HZ.D4, NOTE_HZ.B3, NOTE_HZ.D4, NOTE_HZ.G3, NOTE_HZ.D4, NOTE_HZ.B3, NOTE_HZ.D4,
      NOTE_HZ.E3, NOTE_HZ.B3, NOTE_HZ.G3, NOTE_HZ.B3, NOTE_HZ.E3, NOTE_HZ.B3, NOTE_HZ.D4, NOTE_HZ.B3,
    ],
    bass: [
      NOTE_HZ.A2, N, NOTE_HZ.A2, NOTE_HZ.A2, NOTE_HZ.A2, N, NOTE_HZ.E3, N,
      NOTE_HZ.F3, N, NOTE_HZ.F3, NOTE_HZ.F3, NOTE_HZ.F3, N, NOTE_HZ.C3, N,
      NOTE_HZ.G3, N, NOTE_HZ.G3, NOTE_HZ.G3, NOTE_HZ.G3, N, NOTE_HZ.D3, N,
      NOTE_HZ.E3, N, NOTE_HZ.E3, NOTE_HZ.E3, NOTE_HZ.E3, N, NOTE_HZ.B2, N,
    ],
    pulse: [
      2, 0, 1, 0, 2, 0, 1, 0,
      2, 0, 1, 0, 2, 1, 1, 0,
    ],
  },
};
