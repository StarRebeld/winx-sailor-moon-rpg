export type Faction = 'ally' | 'enemy';

export type UniverseSeries = 'Winx' | 'Sailor Moon' | 'Trix' | 'Sombra';

export type SpriteAnimState =
  | 'idle'
  | 'walk'
  | 'melee'
  | 'cast'
  | 'damage'
  | 'guard'
  | 'defeat';

export type Direction = 'down' | 'up' | 'left' | 'right';

export type PortraitMood = 'neutral' | 'battle' | 'damage' | 'cutin';

export type TerrainType =
  | 'floor'
  | 'pillar'
  | 'star_rune'
  | 'void_rift'
  | 'throne'
  | 'wall'
  | 'galaxy_sphere'
  | 'magic_orb';

export type SkillIconKey =
  | 'flame'
  | 'moon'
  | 'sun'
  | 'star'
  | 'shield'
  | 'ice'
  | 'shadow'
  | 'storm'
  | 'heal'
  | 'slash';

export interface Skill {
  id: string;
  name: string;
  iconKey: SkillIconKey;
  mpCost: number;
  minRange: number;
  maxRange: number;
  aoeRadius?: number;
  power: number;
  type: 'damage' | 'heal' | 'aoe';
  isSupreme: boolean;
  projectileId: string;
  description: string;
  quote: string;
}

export interface UnitStats {
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  atk: number;
  mag: number;
  def: number;
  res: number;
  mov: number;
  spd: number;
}

export interface Unit {
  id: string;
  templateId: string;
  name: string;
  title: string;
  series: UniverseSeries;
  faction: Faction;
  x: number;
  y: number;
  renderX: number;
  renderY: number;
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  atk: number;
  mag: number;
  def: number;
  res: number;
  mov: number;
  spd: number;
  hasMoved: boolean;
  hasActed: boolean;
  animState: SpriteAnimState;
  animTimer: number;
  direction: Direction;
  skills: Skill[];
  hitFlashTimer: number;
  isBoss?: boolean;
  lore: string;
}

export type GameScreenState = 'title' | 'playing' | 'paused' | 'gameover';

export type BattlePhase =
  | 'prologue'
  | 'prologue_end'
  | 'player'
  | 'animating'
  | 'enemy'
  | 'victory'
  | 'defeat';

export type ActionMode =
  | 'select'
  | 'move'
  | 'melee'
  | 'skill';

export interface GridPoint {
  x: number;
  y: number;
}

export interface MapConfig {
  id: string;
  name: string;
  subtitle: string;
  cols: number;
  rows: number;
  terrain: TerrainType[][];
}

export type PrologueEffect =
  | 'none'
  | 't1_megatrix_enter'
  | 't1_galaxia_combat'
  | 't2_unfusion_charge'
  | 't2_unfusion'
  | 't2_galaxia_lower_guard'
  | 't3_stormy_spell'
  | 't4_sphere_explosion'
  | 't5_trix_flee'
  | 't6_beryl_arrive'
  | 't7_orb_vision'
  | 't8_opportunity_portal'
  | 't8_beryl_triumphant'
  | 't9_final_flash';

export interface PrologueVisualState {
  portalTile: GridPoint | null;
  portalStyle: 'dark' | 'opportunity';
  sphereMode: 'normal' | 'elevated_chaos';
  cracksVisible: boolean;
  orbVisionsActive: boolean;
}

export interface PrologueBeat {
  id: string;
  triggerNumber: number;
  sceneId: 'salao_dourado' | 'castelo_beryl';
  speakerId: string;
  speakerName: string;
  speakerTitle: string;
  faction: Faction;
  portraitMood?: PortraitMood;
  reactionPortrait?: {
    templateId: string;
    name: string;
    mood: PortraitMood;
  };
  text: string;
  focusTile?: GridPoint;
  zoom?: number;
  effect?: PrologueEffect;
  autoAdvanceMs?: number;
  startTutorialBattleAfter?: boolean;
}

export interface ActiveProjectile {
  id: string;
  projectileId: string;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  progress: number;
  duration: number;
  color: string;
  glowColor: string;
}

export interface FloatingPopup {
  id: string;
  x: number;
  y: number;
  text: string;
  kind: 'damage' | 'heal' | 'mp' | 'crit' | 'system';
  elapsed: number;
  duration: number;
}

export interface CutInData {
  unitTemplateId: string;
  unitName: string;
  unitTitle: string;
  faction: Faction;
  skillName: string;
  quote: string;
  accentColor: string;
}

export interface GameSettings {
  bgmEnabled: boolean;
  bgmVolume: number;
  sfxEnabled: boolean;
  sfxVolume: number;
  gridOpacity: number;
  cameraZoomEnabled: boolean;
  dialogueSpeed: 'normal' | 'fast';
}

export interface BattleMetrics {
  turns: number;
  damageDealt: number;
  skillsCast: number;
  enemiesDefeated: number;
}

export interface SavedGameState {
  version: number;
  savedAt: number;
  turnNumber: number;
  phase: 'player' | 'enemy';
  prologueCompleted: boolean;
  isPrologueBattle?: boolean;
  units: Unit[];
  metrics: BattleMetrics;
}
