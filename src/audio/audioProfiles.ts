import type { BattlePhase, ExplorationSceneId, GameScreenState } from '../game/types';

export type BgmMode =
  | 'title_prologue'
  | 'exploration'
  | 'juuban_school'
  | 'crown_arcade'
  | 'hikawa_temple'
  | 'alfea_magix'
  | 'red_fountain'
  | 'dark_tower'
  | 'battle'
  | 'rooftop_crisis'
  | 'tactical_boss';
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
  | 'jupiter_thunder'
  | 'darcy_illusion'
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
  | 'critical_hit'
  | 'guard_shield'
  | 'enemy_defeat'
  | 'coin'
  | 'heal'
  | 'regen'
  | 'pair'
  | 'level_up'
  | 'chapter_banner'
  | 'school_bell'
  | 'bento_cheer'
  | 'dark_portal'
  | 'transformation_fanfare'
  | 'arcade_chime'
  | 'terminal_scan'
  | 'tactical_turn_ally'
  | 'tactical_turn_enemy'
  | 'journal_page'
  | 'chest_open'
  | 'monster_alert'
  | 'skill_fire_light'
  | 'skill_water_ice'
  | 'skill_thunder_tech'
  | 'skill_music_nature'
  | 'skill_shadow'
  | 'skill_physical'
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
  explorationScene?: ExplorationSceneId;
  isRooftopBattle?: boolean;
  isBossBattle?: boolean;
  darkPortalActive?: boolean;
}): BgmMode {
  const {
    screenState,
    battlePhase,
    explorationActive,
    explorationScene,
    isRooftopBattle,
    isBossBattle,
    darkPortalActive,
  } = params;
  if (screenState === 'title') {
    return 'title_prologue';
  }
  if (battlePhase === 'prologue' || battlePhase === 'prologue_end' || battlePhase === 'chapter1_end') {
    return 'title_prologue';
  }
  if (explorationActive) {
    if (battlePhase === 'chapter3_school') {
      if (explorationScene === '3d_telhado' && darkPortalActive) {
        return 'rooftop_crisis';
      }
      return 'juuban_school';
    }
    if (battlePhase === 'chapter4_crown') {
      return 'crown_arcade';
    }
    return 'exploration';
  }
  if (screenState === 'playing' || screenState === 'paused') {
    if (isRooftopBattle) {
      return 'rooftop_crisis';
    }
    if (isBossBattle) {
      return 'tactical_boss';
    }
    return 'battle';
  }
  return 'title_prologue';
}

export function resolveOverworldBgmMode(
  mapId: string,
  inBattle = false,
  isBossBattle = false
): BgmMode {
  if (inBattle) {
    return isBossBattle ? 'tactical_boss' : 'battle';
  }
  switch (mapId) {
    case 'templo_hikawa':
      return 'hikawa_temple';
    case 'patio_alfea':
    case 'salao_alfea':
    case 'escritorio_faragonda':
    case 'dormitorio_winx':
    case 'sala_pocoes_alfea':
    case 'praca_magix':
    case 'loja_magix':
      return 'alfea_magix';
    case 'fonte_rubra':
    case 'interior_fonte_rubra':
      return 'red_fountain';
    case 'floresta_negra':
    case 'torre_nebulosa':
    case 'corredor_torre_nebulosa':
    case 'coracao_torre_nebulosa':
    case 'laboratorio_torre_nebulosa':
      return 'dark_tower';
    case 'ruas_juuban':
    case 'parque_portal_tokyo':
    default:
      return 'exploration';
  }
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
):
  | 'moon_skill'
  | 'stella_skill'
  | 'mercury_skill'
  | 'jupiter_thunder'
  | 'darcy_illusion'
  | 'tecna_skill'
  | 'drone_laser'
  | 'robot_slash'
  | 'cast' {
  if (attackerTemplateId === 'sailor_moon') return 'moon_skill';
  if (attackerTemplateId === 'stella_winx') return 'stella_skill';
  if (attackerTemplateId === 'sailor_mercury') return 'mercury_skill';
  if (attackerTemplateId === 'sailor_jupiter') return 'jupiter_thunder';
  if (attackerTemplateId === 'darcy' || attackerTemplateId === 'stormy') return 'darcy_illusion';
  if (attackerTemplateId === 'tecna_winx') return 'tecna_skill';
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
  if (skillId?.startsWith('jupiter_')) return 'jupiter_thunder';
  if (skillId?.startsWith('darcy_')) return 'darcy_illusion';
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

/**
 * Maps any tactical skill (or basic physical attack) to one of the 6 core
 * 16-bit SNES elemental SFX families requested for grid 10x6 combat.
 */
export function getElementalSkillSfx(
  skill: { id?: string; iconKey?: string; name?: string; type?: string } | null | undefined,
  attackerTemplateId?: string
): SfxKind {
  if (!skill) return 'skill_physical';
  if (skill.type === 'heal') return 'heal';

  const id = (skill.id ?? '').toLowerCase();
  const icon = (skill.iconKey ?? '').toLowerCase();
  const name = (skill.name ?? '').toLowerCase();
  const tpl = (attackerTemplateId ?? '').toLowerCase();

  // Música / Natureza (Musa, Flora, Mirta)
  if (
    tpl === 'musa_winx' ||
    tpl === 'flora_winx' ||
    tpl === 'mirta' ||
    id.startsWith('musa_') ||
    id.startsWith('flora_') ||
    icon === 'music' ||
    icon === 'nature' ||
    icon === 'leaf' ||
    /melod|sonor|sinfon|hera|pétal|petal|brisa|flor|natura|víneo|vine/.test(name)
  ) {
    return 'skill_music_nature';
  }

  // Fogo / Luz (Bloom, Stella, Sailor Mars, Sailor V, Sailor Moon)
  if (
    tpl === 'bloom_winx' ||
    tpl === 'stella_winx' ||
    tpl === 'sailor_mars' ||
    tpl === 'sailor_v' ||
    tpl === 'sailor_venus' ||
    tpl === 'sailor_moon' ||
    id.startsWith('bloom_') ||
    id.startsWith('stella_') ||
    id.startsWith('mars_') ||
    id.startsWith('sv_') ||
    icon === 'fire' ||
    icon === 'sun' ||
    icon === 'moon' ||
    icon === 'star' ||
    /fogo|chama|dragão|solar|sol |luz|lua|prisma|estrela|mandala|serpente|amor|vênus/.test(name)
  ) {
    return 'skill_fire_light';
  }

  // Trovão / Tecnologia (Jupiter, Stormy, Tecna, Timmy, Drones)
  if (
    tpl === 'sailor_jupiter' ||
    tpl === 'stormy' ||
    tpl === 'tecna_winx' ||
    tpl === 'timmy' ||
    tpl === 'zenith_drone' ||
    id.startsWith('jupiter_') ||
    id.startsWith('tecna_') ||
    id.startsWith('timmy_') ||
    icon === 'lightning' ||
    icon === 'storm' ||
    icon === 'tech' ||
    icon === 'thunder' ||
    /trov|raio|elétr|eletr|laser|plasma|pem|dados|scanner|firewall|tempestade|ciclone/.test(name)
  ) {
    return 'skill_thunder_tech';
  }

  // Água / Gelo (Mercury, Icy)
  if (
    tpl === 'sailor_mercury' ||
    tpl === 'icy' ||
    id.startsWith('mercury_') ||
    id.startsWith('icy_') ||
    icon === 'water' ||
    icon === 'ice' ||
    /água|agua|aquát|bolha|gelo|glacial|nevasc|onda|cristal de gelo/.test(name)
  ) {
    return 'skill_water_ice';
  }

  // Sombras (Trix/Darcy, Jadeite, Nephrite, Zoisite, Kunzite, Morga, Beryl, Espectros, Gárgulas)
  if (
    tpl === 'darcy' ||
    tpl === 'jadeite' ||
    tpl === 'nephrite' ||
    tpl === 'zoisite' ||
    tpl === 'kunzite' ||
    tpl === 'morga' ||
    tpl === 'beryl' ||
    tpl === 'mega_trix' ||
    tpl === 'dark_specter' ||
    tpl === 'shadow_fiend' ||
    tpl === 'gargula_torre' ||
    tpl === 'guardiao_pantano' ||
    icon === 'shadow' ||
    icon === 'dark' ||
    /sombr|trevas|eclipse|abismo|vazio|dren|constelação maldita|youma|hipn/.test(name)
  ) {
    return 'skill_shadow';
  }

  // Golpes Físicos (espada, bengala, clava, lança, Especialistas, Tuxedo, Knut, Troll, Minotauro)
  return 'skill_physical';
}

// Note frequency helpers (A4 = 440 Hz equal temperament)
const NOTE_HZ = {
  G2: 98.0,
  Ab2: 103.83,
  A2: 110.0,
  Bb2: 116.54,
  B2: 123.47,
  C3: 130.81,
  D3: 146.83,
  Eb3: 155.56,
  E3: 164.81,
  F3: 174.61,
  Fs3: 185.0,
  G3: 196.0,
  Ab3: 207.65,
  A3: 220.0,
  Bb3: 233.08,
  B3: 246.94,
  C4: 261.63,
  Cs4: 277.18,
  D4: 293.66,
  Eb4: 311.13,
  E4: 329.63,
  F4: 349.23,
  Fs4: 369.99,
  G4: 392.0,
  Ab4: 415.3,
  A4: 440.0,
  Bb4: 466.16,
  B4: 493.88,
  C5: 523.25,
  D5: 587.33,
  Eb5: 622.25,
  E5: 659.25,
  F5: 698.46,
  Fs5: 739.99,
  G5: 783.99,
  Ab5: 830.61,
  A5: 880.0,
  Bb5: 932.33,
  B5: 987.77,
  C6: 1046.5,
  D6: 1174.66,
  Eb6: 1244.51,
  E6: 1318.51,
  F6: 1396.91,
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

  // Orquestral de câmara suave para a Escola Juuban (Fá maior: flauta, cordas e harpa)
  juuban_school: {
    id: 'juuban_school',
    stepMs: 285,
    melody: [
      NOTE_HZ.A4, N, NOTE_HZ.C5, NOTE_HZ.F5, NOTE_HZ.E5, N, NOTE_HZ.D5, NOTE_HZ.C5,
      NOTE_HZ.D5, N, NOTE_HZ.A4, N, NOTE_HZ.F4, N, N, N,
      NOTE_HZ.Bb4, N, NOTE_HZ.D5, NOTE_HZ.F5, NOTE_HZ.G5, N, NOTE_HZ.F5, NOTE_HZ.E5,
      NOTE_HZ.C5, N, NOTE_HZ.D5, NOTE_HZ.E5, NOTE_HZ.G5, N, N, N,
      NOTE_HZ.F5, N, NOTE_HZ.G5, NOTE_HZ.A5, NOTE_HZ.G5, N, NOTE_HZ.F5, NOTE_HZ.E5,
      NOTE_HZ.D5, N, NOTE_HZ.E5, NOTE_HZ.F5, NOTE_HZ.A4, N, N, N,
      NOTE_HZ.G4, N, NOTE_HZ.Bb4, NOTE_HZ.D5, NOTE_HZ.C5, N, NOTE_HZ.E5, NOTE_HZ.G5,
      NOTE_HZ.F5, N, NOTE_HZ.E5, NOTE_HZ.D5, NOTE_HZ.F5, N, N, N,
    ],
    harmony: [
      NOTE_HZ.F3, NOTE_HZ.C4, NOTE_HZ.A3, NOTE_HZ.C4, NOTE_HZ.F3, NOTE_HZ.C4, NOTE_HZ.A3, NOTE_HZ.C4,
      NOTE_HZ.D3, NOTE_HZ.A3, NOTE_HZ.F3, NOTE_HZ.A3, NOTE_HZ.D3, NOTE_HZ.A3, NOTE_HZ.F3, NOTE_HZ.A3,
      NOTE_HZ.Bb2, NOTE_HZ.F3, NOTE_HZ.D3, NOTE_HZ.F3, NOTE_HZ.Bb2, NOTE_HZ.F3, NOTE_HZ.D3, NOTE_HZ.F3,
      NOTE_HZ.C3, NOTE_HZ.G3, NOTE_HZ.E3, NOTE_HZ.G3, NOTE_HZ.C3, NOTE_HZ.G3, NOTE_HZ.E3, NOTE_HZ.G3,
    ],
    bass: [
      NOTE_HZ.F3, N, N, N, NOTE_HZ.C3, N, N, N,
      NOTE_HZ.D3, N, N, N, NOTE_HZ.A2, N, N, N,
      NOTE_HZ.Bb2, N, N, N, NOTE_HZ.F3, N, N, N,
      NOTE_HZ.C3, N, N, N, NOTE_HZ.G2, N, N, N,
    ],
    pulse: [
      0, 0, 1, 0, 0, 0, 1, 0,
      0, 0, 1, 0, 0, 0, 1, 0,
    ],
  },

  // Mistério neon-orquestral para o Centro Comercial, Fliperama Crown e Base Secreta (Mi menor)
  crown_arcade: {
    id: 'crown_arcade',
    stepMs: 235,
    melody: [
      NOTE_HZ.E5, N, NOTE_HZ.G5, NOTE_HZ.B5, NOTE_HZ.A5, N, NOTE_HZ.G5, N,
      NOTE_HZ.Fs5, N, NOTE_HZ.E5, NOTE_HZ.D5, NOTE_HZ.E5, N, N, N,
      NOTE_HZ.C5, N, NOTE_HZ.E5, NOTE_HZ.G5, NOTE_HZ.B5, N, NOTE_HZ.A5, NOTE_HZ.G5,
      NOTE_HZ.Fs5, N, NOTE_HZ.D5, NOTE_HZ.B4, NOTE_HZ.D5, N, N, N,
      NOTE_HZ.G5, N, NOTE_HZ.A5, NOTE_HZ.B5, NOTE_HZ.E6, N, NOTE_HZ.B5, N,
      NOTE_HZ.C6, N, NOTE_HZ.B5, NOTE_HZ.A5, NOTE_HZ.G5, N, N, N,
      NOTE_HZ.A5, N, NOTE_HZ.G5, NOTE_HZ.Fs5, NOTE_HZ.E5, N, NOTE_HZ.G5, NOTE_HZ.A5,
      NOTE_HZ.B5, N, NOTE_HZ.Fs5, NOTE_HZ.D5, NOTE_HZ.E5, N, N, N,
    ],
    harmony: [
      NOTE_HZ.E3, NOTE_HZ.B3, NOTE_HZ.G3, NOTE_HZ.B3, NOTE_HZ.E3, NOTE_HZ.B3, NOTE_HZ.G3, NOTE_HZ.B3,
      NOTE_HZ.C3, NOTE_HZ.G3, NOTE_HZ.E3, NOTE_HZ.G3, NOTE_HZ.C3, NOTE_HZ.G3, NOTE_HZ.E3, NOTE_HZ.G3,
      NOTE_HZ.D3, NOTE_HZ.A3, NOTE_HZ.Fs3, NOTE_HZ.A3, NOTE_HZ.D3, NOTE_HZ.A3, NOTE_HZ.Fs3, NOTE_HZ.A3,
      NOTE_HZ.B2, NOTE_HZ.Fs3, NOTE_HZ.D3, NOTE_HZ.Fs3, NOTE_HZ.B2, NOTE_HZ.Fs3, NOTE_HZ.D3, NOTE_HZ.Fs3,
    ],
    bass: [
      NOTE_HZ.E3, N, NOTE_HZ.E3, N, NOTE_HZ.B2, N, NOTE_HZ.E3, N,
      NOTE_HZ.C3, N, NOTE_HZ.C3, N, NOTE_HZ.G2, N, NOTE_HZ.C3, N,
      NOTE_HZ.D3, N, NOTE_HZ.D3, N, NOTE_HZ.A2, N, NOTE_HZ.D3, N,
      NOTE_HZ.B2, N, NOTE_HZ.B2, N, NOTE_HZ.Fs3, N, NOTE_HZ.B2, N,
    ],
    pulse: [
      2, 0, 1, 0, 0, 1, 1, 0,
      2, 0, 1, 0, 0, 1, 1, 0,
    ],
  },

  // Orquestral dramático para o Portal Sombrio e a Batalha de Darcy no Telhado (Dó menor)
  rooftop_crisis: {
    id: 'rooftop_crisis',
    stepMs: 185,
    melody: [
      NOTE_HZ.C5, N, NOTE_HZ.Eb5, NOTE_HZ.G5, NOTE_HZ.Ab5, N, NOTE_HZ.G5, NOTE_HZ.Eb5,
      NOTE_HZ.F5, N, NOTE_HZ.D5, NOTE_HZ.Eb5, NOTE_HZ.C5, N, NOTE_HZ.G4, N,
      NOTE_HZ.Ab5, N, NOTE_HZ.G5, NOTE_HZ.F5, NOTE_HZ.Eb5, N, NOTE_HZ.F5, NOTE_HZ.G5,
      NOTE_HZ.B4, N, NOTE_HZ.D5, NOTE_HZ.G5, NOTE_HZ.F5, N, NOTE_HZ.Eb5, NOTE_HZ.D5,
      NOTE_HZ.C6, N, NOTE_HZ.Bb5, NOTE_HZ.Ab5, NOTE_HZ.G5, N, NOTE_HZ.Eb5, NOTE_HZ.C5,
      NOTE_HZ.F5, N, NOTE_HZ.Ab5, NOTE_HZ.C6, NOTE_HZ.B5, N, NOTE_HZ.G5, N,
      NOTE_HZ.Eb6, N, NOTE_HZ.D6, NOTE_HZ.C6, NOTE_HZ.B5, N, NOTE_HZ.G5, NOTE_HZ.F5,
      NOTE_HZ.G5, N, NOTE_HZ.D5, NOTE_HZ.B4, NOTE_HZ.C5, N, N, N,
    ],
    harmony: [
      NOTE_HZ.C4, NOTE_HZ.Eb4, NOTE_HZ.G4, NOTE_HZ.Eb4, NOTE_HZ.C4, NOTE_HZ.Eb4, NOTE_HZ.G4, NOTE_HZ.Eb4,
      NOTE_HZ.Ab3, NOTE_HZ.C4, NOTE_HZ.Eb4, NOTE_HZ.C4, NOTE_HZ.Ab3, NOTE_HZ.C4, NOTE_HZ.Eb4, NOTE_HZ.C4,
      NOTE_HZ.F3, NOTE_HZ.Ab3, NOTE_HZ.C4, NOTE_HZ.Ab3, NOTE_HZ.F3, NOTE_HZ.Ab3, NOTE_HZ.C4, NOTE_HZ.Ab3,
      NOTE_HZ.G3, NOTE_HZ.B3, NOTE_HZ.D4, NOTE_HZ.B3, NOTE_HZ.G3, NOTE_HZ.B3, NOTE_HZ.F4, NOTE_HZ.D4,
    ],
    bass: [
      NOTE_HZ.C3, NOTE_HZ.C3, N, NOTE_HZ.C3, NOTE_HZ.G2, N, NOTE_HZ.C3, N,
      NOTE_HZ.Ab2, NOTE_HZ.Ab2, N, NOTE_HZ.Ab2, NOTE_HZ.Eb3, N, NOTE_HZ.Ab2, N,
      NOTE_HZ.F3, NOTE_HZ.F3, N, NOTE_HZ.F3, NOTE_HZ.C3, N, NOTE_HZ.F3, N,
      NOTE_HZ.G2, NOTE_HZ.G2, N, NOTE_HZ.G2, NOTE_HZ.D3, N, NOTE_HZ.G2, N,
    ],
    pulse: [
      2, 1, 1, 2, 0, 1, 2, 1,
      2, 1, 1, 2, 1, 1, 2, 0,
    ],
  },

  // Orquestral épico de metais, cordas e tímpanos para chefes e batalhas decisivas (Ré menor)
  tactical_boss: {
    id: 'tactical_boss',
    stepMs: 190,
    melody: [
      NOTE_HZ.D5, N, NOTE_HZ.F5, NOTE_HZ.A5, NOTE_HZ.D6, N, NOTE_HZ.C6, NOTE_HZ.A5,
      NOTE_HZ.Bb5, N, NOTE_HZ.A5, NOTE_HZ.G5, NOTE_HZ.A5, N, NOTE_HZ.F5, N,
      NOTE_HZ.G5, N, NOTE_HZ.Bb5, NOTE_HZ.D6, NOTE_HZ.C6, N, NOTE_HZ.A5, NOTE_HZ.F5,
      NOTE_HZ.E5, N, NOTE_HZ.G5, NOTE_HZ.A5, NOTE_HZ.G5, N, NOTE_HZ.E5, N,
      NOTE_HZ.F6, N, NOTE_HZ.E6, NOTE_HZ.D6, NOTE_HZ.C6, N, NOTE_HZ.Bb5, NOTE_HZ.A5,
      NOTE_HZ.Bb5, N, NOTE_HZ.C6, NOTE_HZ.D6, NOTE_HZ.E6, N, NOTE_HZ.C6, N,
      NOTE_HZ.D6, N, NOTE_HZ.A5, NOTE_HZ.F5, NOTE_HZ.G5, N, NOTE_HZ.Bb5, NOTE_HZ.A5,
      NOTE_HZ.A5, N, NOTE_HZ.G5, NOTE_HZ.E5, NOTE_HZ.D5, N, N, N,
    ],
    harmony: [
      NOTE_HZ.D4, NOTE_HZ.A4, NOTE_HZ.F4, NOTE_HZ.A4, NOTE_HZ.D4, NOTE_HZ.A4, NOTE_HZ.F4, NOTE_HZ.A4,
      NOTE_HZ.Bb3, NOTE_HZ.F4, NOTE_HZ.D4, NOTE_HZ.F4, NOTE_HZ.Bb3, NOTE_HZ.F4, NOTE_HZ.D4, NOTE_HZ.F4,
      NOTE_HZ.F3, NOTE_HZ.C4, NOTE_HZ.A3, NOTE_HZ.C4, NOTE_HZ.F3, NOTE_HZ.C4, NOTE_HZ.A3, NOTE_HZ.C4,
      NOTE_HZ.A3, NOTE_HZ.E4, NOTE_HZ.C4, NOTE_HZ.E4, NOTE_HZ.A3, NOTE_HZ.E4, NOTE_HZ.G4, NOTE_HZ.E4,
    ],
    bass: [
      NOTE_HZ.D3, NOTE_HZ.D3, N, NOTE_HZ.D3, NOTE_HZ.A2, N, NOTE_HZ.D3, N,
      NOTE_HZ.Bb2, NOTE_HZ.Bb2, N, NOTE_HZ.Bb2, NOTE_HZ.F3, N, NOTE_HZ.Bb2, N,
      NOTE_HZ.F3, NOTE_HZ.F3, N, NOTE_HZ.F3, NOTE_HZ.C3, N, NOTE_HZ.F3, N,
      NOTE_HZ.A2, NOTE_HZ.A2, N, NOTE_HZ.A2, NOTE_HZ.E3, N, NOTE_HZ.A2, N,
    ],
    pulse: [
      2, 0, 1, 2, 0, 1, 2, 1,
      2, 1, 1, 2, 1, 1, 2, 0,
    ],
  },

  // Atmosfera mística de templo japonês (Escala pentatônica: flauta + sinos suaves)
  hikawa_temple: {
    id: 'hikawa_temple',
    stepMs: 340,
    melody: [
      NOTE_HZ.E5, N, NOTE_HZ.Fs5, N, NOTE_HZ.A5, N, NOTE_HZ.B5, N,
      NOTE_HZ.A5, N, NOTE_HZ.Fs5, NOTE_HZ.E5, NOTE_HZ.D5, N, N, N,
      NOTE_HZ.B4, N, NOTE_HZ.D5, N, NOTE_HZ.E5, N, NOTE_HZ.Fs5, N,
      NOTE_HZ.E5, N, NOTE_HZ.D5, NOTE_HZ.B4, NOTE_HZ.A4, N, N, N,
      NOTE_HZ.A5, N, NOTE_HZ.B5, NOTE_HZ.D6, NOTE_HZ.B5, N, NOTE_HZ.A5, N,
      NOTE_HZ.Fs5, N, NOTE_HZ.E5, NOTE_HZ.D5, NOTE_HZ.E5, N, N, N,
      NOTE_HZ.D5, N, NOTE_HZ.E5, NOTE_HZ.Fs5, NOTE_HZ.A5, N, NOTE_HZ.Fs5, N,
      NOTE_HZ.E5, N, NOTE_HZ.B4, NOTE_HZ.D5, NOTE_HZ.E5, N, N, N,
    ],
    harmony: [
      NOTE_HZ.E4, N, N, NOTE_HZ.B4, N, N, NOTE_HZ.A4, N,
      NOTE_HZ.Fs4, N, N, NOTE_HZ.D4, N, N, NOTE_HZ.E4, N,
      NOTE_HZ.B3, N, N, NOTE_HZ.Fs4, N, N, NOTE_HZ.E4, N,
      NOTE_HZ.D4, N, N, NOTE_HZ.A3, N, N, NOTE_HZ.B3, N,
    ],
    bass: [
      NOTE_HZ.E3, N, N, N, N, N, N, N,
      NOTE_HZ.D3, N, N, N, N, N, N, N,
      NOTE_HZ.B2, N, N, N, N, N, N, N,
      NOTE_HZ.A2, N, N, N, NOTE_HZ.B2, N, N, N,
    ],
    pulse: [
      0, 0, 0, 0, 1, 0, 0, 0,
      0, 0, 0, 0, 1, 0, 0, 0,
    ],
  },

  // Melodia mágica brilhante de Alfea & Magix (Lá maior: sinos de cristal e harpas)
  alfea_magix: {
    id: 'alfea_magix',
    stepMs: 255,
    melody: [
      NOTE_HZ.C5, NOTE_HZ.E5, NOTE_HZ.G5, N, NOTE_HZ.C6, N, NOTE_HZ.B5, NOTE_HZ.G5,
      NOTE_HZ.A5, N, NOTE_HZ.G5, NOTE_HZ.F5, NOTE_HZ.E5, N, N, N,
      NOTE_HZ.F5, NOTE_HZ.A5, NOTE_HZ.C6, N, NOTE_HZ.D6, N, NOTE_HZ.C6, NOTE_HZ.A5,
      NOTE_HZ.G5, N, NOTE_HZ.E5, NOTE_HZ.F5, NOTE_HZ.G5, N, N, N,
      NOTE_HZ.E6, N, NOTE_HZ.D6, NOTE_HZ.C6, NOTE_HZ.B5, N, NOTE_HZ.G5, NOTE_HZ.A5,
      NOTE_HZ.B5, N, NOTE_HZ.C6, NOTE_HZ.D6, NOTE_HZ.E6, N, N, N,
      NOTE_HZ.F6, N, NOTE_HZ.E6, NOTE_HZ.D6, NOTE_HZ.C6, N, NOTE_HZ.A5, NOTE_HZ.G5,
      NOTE_HZ.A5, N, NOTE_HZ.G5, NOTE_HZ.E5, NOTE_HZ.C5, N, N, N,
    ],
    harmony: [
      NOTE_HZ.C4, NOTE_HZ.E4, NOTE_HZ.G4, NOTE_HZ.C5, NOTE_HZ.G4, NOTE_HZ.E4, NOTE_HZ.G4, NOTE_HZ.C5,
      NOTE_HZ.F4, NOTE_HZ.A4, NOTE_HZ.C5, NOTE_HZ.F5, NOTE_HZ.C5, NOTE_HZ.A4, NOTE_HZ.C5, NOTE_HZ.A4,
      NOTE_HZ.G4, NOTE_HZ.B4, NOTE_HZ.D5, NOTE_HZ.G5, NOTE_HZ.D5, NOTE_HZ.B4, NOTE_HZ.D5, NOTE_HZ.B4,
      NOTE_HZ.A4, NOTE_HZ.C5, NOTE_HZ.E5, NOTE_HZ.G5, NOTE_HZ.E5, NOTE_HZ.C5, NOTE_HZ.E5, NOTE_HZ.G4,
    ],
    bass: [
      NOTE_HZ.C3, N, N, N, NOTE_HZ.G3, N, N, N,
      NOTE_HZ.F3, N, N, N, NOTE_HZ.C3, N, N, N,
      NOTE_HZ.G3, N, N, N, NOTE_HZ.D3, N, N, N,
      NOTE_HZ.A2, N, N, N, NOTE_HZ.G2, N, N, N,
    ],
    pulse: [
      0, 0, 1, 0, 0, 0, 1, 0,
      0, 0, 1, 0, 0, 1, 1, 0,
    ],
  },

  // Tema heróico e tecnológico enérgico da Fonte Rubra (Sol maior / Mi menor)
  red_fountain: {
    id: 'red_fountain',
    stepMs: 205,
    melody: [
      NOTE_HZ.G4, N, NOTE_HZ.B4, NOTE_HZ.D5, NOTE_HZ.G5, N, NOTE_HZ.Fs5, NOTE_HZ.D5,
      NOTE_HZ.E5, N, NOTE_HZ.G5, NOTE_HZ.B5, NOTE_HZ.A5, N, NOTE_HZ.G5, N,
      NOTE_HZ.D5, N, NOTE_HZ.Fs5, NOTE_HZ.A5, NOTE_HZ.D6, N, NOTE_HZ.B5, NOTE_HZ.A5,
      NOTE_HZ.G5, N, NOTE_HZ.Fs5, NOTE_HZ.E5, NOTE_HZ.Fs5, N, N, N,
      NOTE_HZ.E5, N, NOTE_HZ.G5, NOTE_HZ.B5, NOTE_HZ.E6, N, NOTE_HZ.D6, NOTE_HZ.B5,
      NOTE_HZ.C6, N, NOTE_HZ.B5, NOTE_HZ.A5, NOTE_HZ.G5, N, NOTE_HZ.E5, N,
      NOTE_HZ.A5, N, NOTE_HZ.B5, NOTE_HZ.C6, NOTE_HZ.D6, N, NOTE_HZ.A5, N,
      NOTE_HZ.B5, N, NOTE_HZ.A5, NOTE_HZ.Fs5, NOTE_HZ.G5, N, N, N,
    ],
    harmony: [
      NOTE_HZ.G3, NOTE_HZ.D4, NOTE_HZ.B3, NOTE_HZ.D4, NOTE_HZ.G3, NOTE_HZ.D4, NOTE_HZ.B3, NOTE_HZ.D4,
      NOTE_HZ.E3, NOTE_HZ.B3, NOTE_HZ.G3, NOTE_HZ.B3, NOTE_HZ.E3, NOTE_HZ.B3, NOTE_HZ.G3, NOTE_HZ.B3,
      NOTE_HZ.D3, NOTE_HZ.A3, NOTE_HZ.Fs3, NOTE_HZ.A3, NOTE_HZ.D3, NOTE_HZ.A3, NOTE_HZ.Fs3, NOTE_HZ.A3,
      NOTE_HZ.C3, NOTE_HZ.G3, NOTE_HZ.E3, NOTE_HZ.G3, NOTE_HZ.D3, NOTE_HZ.A3, NOTE_HZ.Fs3, NOTE_HZ.A3,
    ],
    bass: [
      NOTE_HZ.G3, N, NOTE_HZ.G3, N, NOTE_HZ.D3, N, NOTE_HZ.G3, N,
      NOTE_HZ.E3, N, NOTE_HZ.E3, N, NOTE_HZ.B2, N, NOTE_HZ.E3, N,
      NOTE_HZ.D3, N, NOTE_HZ.D3, N, NOTE_HZ.A2, N, NOTE_HZ.D3, N,
      NOTE_HZ.C3, N, NOTE_HZ.C3, N, NOTE_HZ.D3, N, NOTE_HZ.Fs3, N,
    ],
    pulse: [
      2, 0, 1, 0, 2, 0, 1, 0,
      2, 0, 1, 0, 2, 1, 1, 0,
    ],
  },

  // Trilha sombria com órgão gótico e graves de suspense (Floresta Negra & Torre Nebulosa)
  dark_tower: {
    id: 'dark_tower',
    stepMs: 295,
    melody: [
      NOTE_HZ.D4, N, NOTE_HZ.F4, NOTE_HZ.G4, NOTE_HZ.Ab4, N, NOTE_HZ.G4, NOTE_HZ.F4,
      NOTE_HZ.E4, N, NOTE_HZ.G4, NOTE_HZ.Bb4, NOTE_HZ.A4, N, N, N,
      NOTE_HZ.D5, N, NOTE_HZ.C5, NOTE_HZ.Bb4, NOTE_HZ.Ab4, N, NOTE_HZ.G4, NOTE_HZ.F4,
      NOTE_HZ.E4, N, NOTE_HZ.F4, NOTE_HZ.D4, NOTE_HZ.Cs4, N, N, N,
      NOTE_HZ.F4, N, NOTE_HZ.Ab4, NOTE_HZ.C5, NOTE_HZ.B4, N, NOTE_HZ.Ab4, NOTE_HZ.G4,
      NOTE_HZ.A4, N, NOTE_HZ.G4, NOTE_HZ.F4, NOTE_HZ.E4, N, N, N,
      NOTE_HZ.D5, N, NOTE_HZ.Bb4, NOTE_HZ.G4, NOTE_HZ.Ab4, N, NOTE_HZ.F4, NOTE_HZ.E4,
      NOTE_HZ.D4, N, NOTE_HZ.A3, NOTE_HZ.C4, NOTE_HZ.D4, N, N, N,
    ],
    harmony: [
      NOTE_HZ.D3, NOTE_HZ.A3, NOTE_HZ.F3, NOTE_HZ.A3, NOTE_HZ.D3, NOTE_HZ.A3, NOTE_HZ.Ab3, NOTE_HZ.F3,
      NOTE_HZ.Bb2, NOTE_HZ.F3, NOTE_HZ.D3, NOTE_HZ.F3, NOTE_HZ.A2, NOTE_HZ.E3, NOTE_HZ.C3, NOTE_HZ.E3,
      NOTE_HZ.F3, NOTE_HZ.C4, NOTE_HZ.Ab3, NOTE_HZ.C4, NOTE_HZ.G3, NOTE_HZ.D4, NOTE_HZ.B3, NOTE_HZ.D4,
      NOTE_HZ.A2, NOTE_HZ.E3, NOTE_HZ.Bb2, NOTE_HZ.E3, NOTE_HZ.A2, NOTE_HZ.E3, NOTE_HZ.C3, NOTE_HZ.E3,
    ],
    bass: [
      NOTE_HZ.D3, N, N, N, NOTE_HZ.Ab2, N, N, N,
      NOTE_HZ.G2, N, N, N, NOTE_HZ.A2, N, N, N,
      NOTE_HZ.F3, N, N, N, NOTE_HZ.G2, N, N, N,
      NOTE_HZ.Bb2, N, N, N, NOTE_HZ.A2, N, N, N,
    ],
    pulse: [
      2, 0, 0, 0, 0, 0, 1, 0,
      2, 0, 0, 0, 0, 0, 1, 0,
    ],
  },
};
