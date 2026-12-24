export type Faction = 'ally' | 'enemy';

export type UniverseSeries = 'Winx' | 'Sailor Moon' | 'Trix' | 'Sombra';

export type SpriteAnimState =
  | 'idle'
  | 'walk'
  | 'melee'
  | 'cast'
  | 'damage'
  | 'guard'
  | 'defeat'
  | 'toast_run'
  | 'fall'
  | 'dizzy'
  | 'surprised'
  | 'talk'
  | 'cheer'
  | 'angry'
  | 'cook'
  | 'stair_slip'
  | 'stair_roll'
  | 'stair_land'
  | 'sit'
  | 'jump'
  | 'perch';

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
  | 'magic_orb'
  | 'stair_exit'
  | 'house_exit';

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

export type StatusEffectId =
  | 'cosmic_shield'
  | 'cosmic_aegis'
  | 'cosmic_slow'
  | 'frozen_slow'
  | 'freeze'
  | 'armor_break'
  | 'bubble_mist'
  | 'water_barrier'
  | 'firewall_hex'
  | 'system_overload'
  | 'blind'
  | 'overcharged'
  | 'paralyzed'
  | 'hypnosis'
  | 'mirror_evasion'
  | 'crystal_armor'
  | 'storm_charge'
  | 'fire_shield'
  | 'root'
  | 'regen'
  | 'love_chain'
  | 'seal_mag'
  | 'burn'
  | 'passion_crit'
  | 'fragile_resonance'
  | 'melody_harmony'
  | 'magic_silence'
  | 'cursed_constellation'
  | 'def_down_20'
  | 'illusion_blind'
  | 'confusion'
  | 'stealth'
  | 'pumpkin_curse'
  | 'def_res_down_20'
  | 'atk_down_20'
  | 'mov_down_2'
  | 'poison'
  | 'mp_drain'
  | 'crystal_prison'
  | 'rooted'
  | 'snared'
  | 'silenced'
  | 'blinded'
  | 'stunned'
  | 'frozen';

export interface ActiveStatusEffect {
  id: StatusEffectId;
  label: string;
  kind: 'buff' | 'debuff';
  turnsRemaining: number;
}

export interface SkillStatusEffectConfig {
  id: StatusEffectId;
  label: string;
  kind: 'buff' | 'debuff';
  chance: number;
  turns: number;
  target: 'self' | 'target';
}

export interface Skill {
  id: string;
  name: string;
  iconKey: SkillIconKey;
  mpCost: number;
  minRange: number;
  maxRange: number;
  aoeRadius?: number;
  aoeShape?: 'square' | 'line' | 'cross' | 'cone' | 'ring';
  aoeLength?: number;
  aoeTargetAllies?: boolean;
  power: number;
  flatHeal?: number;
  type: 'damage' | 'heal' | 'aoe';
  damageKind?: 'physical' | 'magical';
  isSupreme: boolean;
  isSelfBuff?: boolean;
  hybridScale?: boolean;
  critBonusPct?: number;
  projectileId: string;
  description: string;
  quote: string;
  stunChance?: number;
  barrierAmount?: number;
  knockbackTiles?: number;
  guaranteedHit?: boolean;
  ignoreResPct?: number;
  castPose?: 'cast' | 'shield' | 'dash' | 'melee';
  cleanseDebuffs?: boolean;
  lifestealPct?: number;
  unlockLevel?: number;
  bonusVsDarkPct?: number;
  mpRestoreAllies?: number;
  statusEffect?: SkillStatusEffectConfig;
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
  barrierHp?: number;
  stunned?: boolean;
  statusEffects?: ActiveStatusEffect[];
  level?: number;
  xp?: number;
  basicAttackName?: string;
  basicAttackCritBonusPct?: number;
  aiProfile?: 'melee_rusher' | 'balanced';
  equippedArtifactId?: string | null;
  lore: string;
}

export type HeroId = 'bunny' | 'stella' | 'ami' | 'tecna' | 'makoto';

export interface LevelUpStatGains {
  maxHp: number;
  maxMp: number;
  power: number;
  def: number;
  res: number;
  spd: number;
}

export interface LevelUpBannerEntry {
  heroId: HeroId;
  displayName: string;
  newLevel: number;
  levelsGained: number;
  gains: LevelUpStatGains;
}

export interface LevelUpBannerData {
  entries: LevelUpBannerEntry[];
  newLevel: number;
}

export interface HeroProgressEntry {
  level: number;
  xp: number;
  bonusMaxHp: number;
  bonusMaxMp: number;
  bonusPower: number;
  bonusDef: number;
  bonusRes: number;
  bonusSpd: number;
}

export type HeroProgressMap = Record<HeroId, HeroProgressEntry>;

export interface TransformationOverlayState {
  active: boolean;
  targetTemplateId:
    | 'bunny_civil'
    | 'stella_civil'
    | 'ami_civil'
    | 'makoto_civil'
    | 'tecna_civil';
  sheetId:
    | 'sailor_moon_transform'
    | 'stella_winx_transform'
    | 'sailor_mercury_transform'
    | 'sailor_jupiter_transform'
    | 'tecna_winx_transform';
  vfxId: 'sailor_moon_vfx' | 'stella_winx_vfx' | null;
  frameIndex: number; // 0..5 (or 0..8 for 3x3)
  totalFrames?: number; // 6 for 2x3, 9 for 3x3
  vfxIndex: number; // 0 = ribbons (Effect 1), 1 = starburst (Effect 2), 2 = halo/ring (Effect 3)
  vfxScale: number;
  vfxRotation: number;
  vfxAlpha: number;
  x: number; // world px center
  y: number; // world px feet
  scale: number;
  glowColor: string;
  vignetteColor?: string;
  shockwaveProgress?: number; // 0..1 expanding light shockwave
}

export type GameScreenState = 'title' | 'playing' | 'paused' | 'gameover';

export type BattlePhase =
  | 'prologue'
  | 'prologue_end'
  | 'chapter1_1a'
  | 'chapter1_1b'
  | 'chapter1_2a'
  | 'chapter1_2b_ambush'
  | 'chapter1_2b_victory'
  | 'chapter1_2c'
  | 'chapter1_2d'
  | 'chapter1_2e'
  | 'chapter1_3a'
  | 'chapter1_end'
  | 'chapter2_4a'
  | 'chapter2_4b'
  | 'chapter3_school'
  | 'chapter4_crown'
  | 'chapter4_scene1'
  | 'player'
  | 'animating'
  | 'enemy'
  | 'victory'
  | 'defeat';

export type ActionMode =
  | 'select'
  | 'move'
  | 'melee'
  | 'skill'
  | 'inspect';

export type TokyoNpcId = 'naru' | 'vendor' | 'student' | 'citizen';

export type ClassroomNpcId = 'haruna' | 'naru' | 'umino' | 'stella';

export type HarunaPose = 'idle' | 'explaining' | 'angry';

export type AmiCivilPose =
  | 'idle'
  | 'walk_front'
  | 'walk_back'
  | 'computer'
  | 'startled'
  | 'worried'
  | 'run'
  | 'pen'
  | 'crouch';

export interface TokyoNpcDialogueChoice {
  id: string;
  label: string;
  accent?: 'primary' | 'secondary';
}

export interface TokyoNpcRenderState {
  activeNpcId: TokyoNpcId | null;
  vendorMood: 'idle' | 'wave' | 'offer' | 'smile';
  nearbyNpcId: TokyoNpcId | null;
  student: {
    x: number;
    y: number;
    dir: Direction;
    moving: boolean;
    animPhase: number;
  };
}

export interface ExplorationDialogue {
  speakerId: string;
  speakerName: string;
  speakerTitle: string;
  portraitMood: PortraitMood;
  portraitDataUrl?: string;
  text: string;
  offScreen?: boolean;
  previewImageUrl?: string;
  previewImageLabel?: string;
  choices?: TokyoNpcDialogueChoice[];
}

export type EconomyIconId = 'coin' | 'melonpan' | 'cereais' | 'chocolate';

export interface InventoryItem {
  id: string;
  name: string;
  quantity: number;
  healHp: number;
  healMp?: number;
  purifies?: boolean;
  price?: number;
  iconKey?: EconomyIconId;
  description: string;
}

export interface ExplorationRenderState {
  active: boolean;
  scene: ExplorationSceneId;
  stage: 'sleeping' | 'changing_clothes' | 'stair_fall' | 'cutscene' | 'free_roam';
  bunnyOutfit: 'pajama' | 'uniform';
  stellaOutfit?: 'civil' | 'uniform';
  activeLeader?: 'bunny' | 'stella';
  scene2CMode?: boolean;
  tokyoNpcState?: TokyoNpcRenderState | null;
  plazaMonsters?: PlazaMonsterPatrol[] | null;
  schoolStudents?: SchoolStudentWalker[] | null;
  heroProgress?: HeroProgressMap;
  levelUpBanner?: LevelUpBannerData | null;
  floatingWardrobe?: {
    x: number;
    y: number;
    frameIndex: 0 | 1 | 2;
    alpha: number;
    scale: number;
    sparkleProgress?: number;
  } | null;
  stellaSparkleProgress?: number;
  wardrobeShake?: boolean;
  wardrobeOpenProgress?: number; // 0 = closed, 1 = open
  bunnySpinAngle?: number; // 0..2*PI fast outfit spin
  outfitSparkleProgress?: number; // 0..1 during magical star/sparkle burst
  bedMadeAnim?: number; // 0..1 quick bed-making animation
  bedMade?: boolean;
  tvNewsOpen?: boolean;
  momBlockingKitchen?: boolean;
  leftKitchenAfterToast?: boolean;
  stairFallPhase?: 'alert' | 'sliding' | 'landed' | 'dizzy' | null;
  stairFallProgress?: number;
  skyPortal?: { x: number; y: number; progress: number; style: 'golden' | 'dark' } | null;
  rightBattlePortal?: { x: number; y: number; progress: number } | null;
  darkAmbushProgress?: number; // 0..1 creeping dark shadows at end of Scene 2A
  scratchEffect?: { x: number; y: number; progress: number } | null;
  alertMark?: { x: number; y: number; text: string; progress: number } | null;
  cutsceneDone2A?: boolean;
  portalCrashBeat?: 'falling' | 'squashed' | 'arguing' | null;
  transformOverlay?: TransformationOverlayState | null;
  bunnyBrooch?: { x: number; y: number; progress: number } | null;
  bunnyInBed: boolean;
  bunnyHasToast: boolean;
  toastPickedUp: boolean;
  talkedToMom: boolean;
  inventory: InventoryItem[];
  toastNotification: string | null;
  wardrobeTiles: GridPoint[];
  stairTiles: GridPoint[];
  tableTiles: GridPoint[];
  exitTiles: GridPoint[];
  bedTiles?: GridPoint[];
  deskTiles?: GridPoint[];
  tvTiles?: GridPoint[];
  harunaPose?: HarunaPose;
  nearbyClassroomNpcId?: ClassroomNpcId | null;
  activeClassroomNpcId?: ClassroomNpcId | null;
  classroomTalkedIds?: ClassroomNpcId[];
  classroomBellRung?: boolean;
  amiPose?: AmiCivilPose;
  zenithInspectedIds?: Array<'turret' | 'tecna' | 'portal'>;
  schoolFloor?: 0 | 1 | 2;
  courtyardBentoDone?: boolean;
  darkPortalActive?: boolean;
  darkPortalPos?: { x: number; y: number } | null;
  postRooftopActive?: boolean;
  crownMamoruMet?: boolean;
  crownSecretDoorOpen?: boolean;
  baseScanned?: boolean;
  classroomCompleted?: boolean;
  rooftopCompleted?: boolean;
  classroomRoomId?: '3a_principal' | '1f_left' | '1f_right' | '2f_left' | '2f_right';
  collectedClassroomSnacks?: string[];
  bunnySeated3A?: boolean;
  stellaSeated3A?: boolean;
  classroomFloorId?: '3b_hall' | '3b_corredor_1f' | '3b_corredor_2f';
  classroomDoorSide?: 'left' | 'right';
  collectedClassroomSnackIds?: string[];
  bunnyBlushActive?: boolean;
  nearbyPrompt: string | null;
}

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
  enemySpeed?: 1 | 2;
  difficulty?: 'story' | 'normal' | 'veteran';
  reducedMotion?: boolean;
  autoEndTurn?: boolean;
  battleTransforms?: 'always' | 'skip_repeat' | 'off';
}

export interface UndoMoveSnapshot {
  unitId: string;
  fromX: number;
  fromY: number;
  fromDirection: Direction;
}

export interface TurnOrderEntry {
  unitId: string;
  templateId: string;
  name: string;
  faction: Faction;
  hp: number;
  maxHp: number;
  spd: number;
  acted: boolean;
  stunned: boolean;
  slotIndex?: number;
  isRepeat?: boolean;
  activeStatusesCount?: number;
}

export interface ComboAllyInfo {
  unitId: string;
  templateId: string;
  name: string;
  bonusDamage: number;
}

export interface ForecastTargetPreview {
  unitId: string;
  templateId: string;
  name: string;
  currentHp: number;
  maxHp: number;
  currentBarrier: number;
  minDamage: number;
  maxDamage: number;
  avgDamage: number;
  projectedHpMin: number;
  projectedHpMax: number;
  critChancePct: number;
  terrainBonus: number;
  guarded: boolean;
  willDefeatLikely: boolean;
  willDefeatGuaranteed: boolean;
  stunChancePct?: number;
  statusLabel?: string;
  statusChancePct?: number;
  knockbackTiles?: number;
  guaranteedHit?: boolean;
  ignoreResPct?: number;
  damageReductionPct?: number;
  hitChancePct?: number;
  damageAxis?: 'physical' | 'magic' | 'hybrid';
  defenseAdvantage?: 'strong' | 'neutral' | 'weak';
}

export interface ForecastHealPreview {
  unitId: string;
  templateId: string;
  name: string;
  currentHp: number;
  maxHp: number;
  healAmount: number;
  barrierAmount: number;
  projectedHp: number;
  statusLabel?: string;
  affectsAdjacentAllies?: boolean;
}

export interface PendingCombatAction {
  attackerId: string;
  targetId: string;
  kind: 'melee' | 'skill';
  skill?: Skill;
  targetTileOverride?: GridPoint;
}

export interface CombatForecast {
  pending: PendingCombatAction;
  attackerName: string;
  attackerTemplateId: string;
  actionName: string;
  actionKind: 'melee' | 'skill' | 'heal' | 'aoe';
  mpCost: number;
  isSupreme: boolean;
  targets: ForecastTargetPreview[];
  healPreview?: ForecastHealPreview;
  comboAlly?: ComboAllyInfo | null;
}

export interface BattleMetrics {
  turns: number;
  damageDealt: number;
  skillsCast: number;
  enemiesDefeated: number;
  coinsEarned?: number;
  xpEarned?: number;
  partyHeroIds?: HeroId[];
  levelUpsByHero?: Partial<Record<HeroId, number>>;
}

export type ExplorationSceneId =
  | '1a_quarto'
  | '1b_terreo'
  | '2a_tokyo'
  | '2d_praca'
  | '2e_escola'
  | '3a_sala'
  | '4a_zenite'
  | '4b_zenite'
  | '3b_hall'
  | '3b_corredor_1f'
  | '3b_corredor_2f'
  | '3c_patio'
  | '3d_telhado'
  | '3e_sala_aula'
  | '5a_centro'
  | '5b_crown'
  | '5c_base'
  | '4_1_telhado_noturno';

export interface PlazaMonsterPatrol {
  id: string;
  x: number;
  y: number;
  dir: Direction;
  animPhase: number;
  waypointIdx: number;
  waypoints: Array<{ x: number; y: number }>;
  defeated: boolean;
}

export interface SchoolStudentWalker {
  id: string;
  x: number;
  y: number;
  dir: Direction;
  animPhase: number;
  waypointIdx: number;
  speedPxPerSec: number;
  variant: 0 | 1 | 2;
}

export interface SavedExplorationSnapshot {
  scene: ExplorationSceneId;
  scene2CMode?: boolean;
  bunnyOutfit: 'pajama' | 'uniform';
  stellaOutfit?: 'civil' | 'uniform';
  activeLeader?: 'bunny' | 'stella';
  bunnyPos: { x: number; y: number; dir: Direction };
  toastPickedUp: boolean;
  talkedToMom: boolean;
  bedMade?: boolean;
  cutsceneDone2A?: boolean;
  defeatedPlazaMonsterIds?: string[];
  courtyardBentoDone?: boolean;
  darkPortalActive?: boolean;
  postRooftopActive?: boolean;
  crownMamoruMet?: boolean;
  crownSecretDoorOpen?: boolean;
  baseScanned?: boolean;
  classroomCompleted?: boolean;
  rooftopCompleted?: boolean;
  classroomRoomId?: '3a_principal' | '1f_left' | '1f_right' | '2f_left' | '2f_right';
  collectedClassroomSnacks?: string[];
  classroomFloorId?: '3b_hall' | '3b_corredor_1f' | '3b_corredor_2f';
  classroomDoorSide?: 'left' | 'right';
  collectedClassroomSnackIds?: string[];
  ch4Act1Done?: boolean;
  juubanTeacherCutsceneDone?: boolean;
}

export interface SavedGameState {
  version: number;
  savedAt: number;
  turnNumber: number;
  phase: 'player' | 'enemy';
  prologueCompleted: boolean;
  isPrologueBattle?: boolean;
  isTokyoBattle?: boolean;
  isPlazaBattle?: boolean;
  isZenithBattle?: boolean;
  isRooftopBattle?: boolean;
  isCh4Scene1Battle?: boolean;
  ch4Scene1Completed?: boolean;
  ch4Scene2Completed?: boolean;
  sailorVenusAwakened?: boolean;
  hikawaCompleted?: boolean;
  overworldUnlocked?: boolean;
  specialistsUnlocked?: boolean;
  chapter5Completed?: boolean;
  chapter6Completed?: boolean;
  chapter7Completed?: boolean;
  tuxedoUnlocked?: boolean;
  mirtaUnlocked?: boolean;
  faragondaKeyCollected?: boolean;
  lightKeysCount?: number;
  overworldMapId?: string;
  defeatedBossIds?: string[];
  juubanTeacherCutsceneDone?: boolean;
  mapId?:
    | 'salao_dourado'
    | 'rua_toquio_battle'
    | 'praca_comercial_battle'
    | 'plataforma_zenite_battle'
    | 'escola_telhado_battle'
    | 'telhado_noturno_ch4';
  coins?: number;
  inventory?: InventoryItem[];
  heroProgress?: HeroProgressMap;
  exploration?: SavedExplorationSnapshot | null;
  units: Unit[];
  metrics: BattleMetrics;
}
