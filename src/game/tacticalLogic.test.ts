import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BERYL_CASTLE_MAP,
  BERYL_SPAWN_TILE,
  BUNNY_WAKE_LAND_TILE,
  GALAXIA_SPAWN_TILE,
  GALAXY_SPHERE_TILE,
  GOLDEN_HALL_MAP,
  IKUKO_STOVE_TILE,
  MAGIC_ORB_TILE,
  MEGA_TRIX_ENTRY_TILE,
  OPPORTUNITY_PORTAL_TILE,
  PROLOGUE_SCRIPT,
  QUARTO_BUNNY_MAP,
  QUARTO_STAIR_TILES,
  QUARTO_WARDROBE_TILES,
  TERREO_EXIT_TILES,
  TERREO_STAIR_LAND_TILE,
  TERREO_TABLE_TILES,
  TERREO_TSUKINO_MAP,
  TOKYO_BATTLE_MAP,
  createBerylUnit,
  createBunnyCivilUnit,
  createFairyStellaUnit,
  createGalaxiaUnit,
  createIkukoUnit,
  createMegaTrixBoss,
  createPrologueBattleEnemies,
  createSailorMoonUnit,
  createShadowFiendUnit,
} from './scenarios';
import {
  MP_REGEN_PER_TURN,
  calculateMeleeDamage,
  calculateSkillDamage,
  checkBattleOutcome,
  chooseEnemyAction,
  computeAoeTiles,
  computeReachableTiles,
  findExplorationPath,
  findPath,
  getEffectiveStats,
  isPassableTerrain,
  startFactionTurn,
} from './tacticalLogic';
import {
  EXPLORATION_WALK_SPEED_PX,
  MOM_BLOCK_COOLDOWN_MS,
  WALK_ARRIVAL_EPSILON_PX,
  getBunnyFootHitbox,
  isFootHitboxBlocked,
  makeFootBox,
  resolveAxisSeparatedMove,
  tileCenterToFootPx,
  unitToFootPx,
} from './explorationPhysics';
import {
  computeCanvasBackingSize,
  getLightingProfile,
} from '../canvas/hd25dLighting';
import {
  HOUSE_1A_COORDS,
  HOUSE_1B_COORDS,
  SCENE_1A_25D,
  SCENE_1B_25D,
  SCENE_2A_25D,
  TOKYO_2C_NPCS,
  TOKYO_STREET_COORDS,
  findPath25D,
  getDepthScale2A,
  getFootHitbox25D,
  getTokyo2CSolidBoxes,
  isFootBlocked25D,
  isPointWalkable25D,
  resolveAxisSeparatedMove25D,
} from './house25d';
import {
  INITIAL_COINS,
  SHOP_CATALOG,
  applyItemToUnit,
  buyShopItem,
  consumeInventoryItem,
  formatActualHealText,
  getDefaultInventory,
  getEnemyCoinReward,
} from './economy';

test('Golden Hall blocks throne, lateral winged pillars, and outer voids while keeping hall and entrances walkable', () => {
  assert.equal(isPassableTerrain(GOLDEN_HALL_MAP.terrain[1][9]), false);
  assert.equal(isPassableTerrain(GOLDEN_HALL_MAP.terrain[2][9]), false);
  assert.equal(isPassableTerrain(GOLDEN_HALL_MAP.terrain[5][3]), false);
  assert.equal(isPassableTerrain(GOLDEN_HALL_MAP.terrain[5][15]), false);
  assert.equal(isPassableTerrain(GOLDEN_HALL_MAP.terrain[9][2]), false);
  assert.equal(isPassableTerrain(GOLDEN_HALL_MAP.terrain[9][16]), false);

  assert.equal(
    GOLDEN_HALL_MAP.terrain[GALAXY_SPHERE_TILE.y][GALAXY_SPHERE_TILE.x],
    'galaxy_sphere'
  );
  assert.equal(
    isPassableTerrain(
      GOLDEN_HALL_MAP.terrain[GALAXIA_SPAWN_TILE.y][GALAXIA_SPAWN_TILE.x]
    ),
    true
  );
  assert.equal(
    isPassableTerrain(
      GOLDEN_HALL_MAP.terrain[MEGA_TRIX_ENTRY_TILE.y][MEGA_TRIX_ENTRY_TILE.x]
    ),
    true
  );
  assert.equal(isPassableTerrain(GOLDEN_HALL_MAP.terrain[5][1]), true);
  assert.equal(isPassableTerrain(GOLDEN_HALL_MAP.terrain[5][17]), true);
});

test('computeReachableTiles respects throne/pillars and enemy blockers for Galática vs Trix', () => {
  const galaxia = createGalaxiaUnit(); // (9,4), mov 4, centered directly in front of Galaxy Sphere (9,3)
  const enemies = createPrologueBattleEnemies(); // Icy (9,8), Darcy (7,7), Stormy (11,7)
  const units = [galaxia, ...enemies];

  assert.equal(galaxia.x, 9);
  assert.equal(galaxia.y, 4);

  const tiles = computeReachableTiles(galaxia, units, GOLDEN_HALL_MAP);
  assert.equal(
    tiles.some((t) => t.x === 4 && t.y === 5),
    false
  );
  // Icy occupies (9,8) -> cannot stop on (9,8)
  assert.equal(
    tiles.some((t) => t.x === 9 && t.y === 8),
    false
  );
  // Can step onto Esfera Galáxia (9,3) or advance toward the hall center (9,6)
  assert.equal(
    tiles.some((t) => t.x === 9 && t.y === 3),
    true
  );
  assert.equal(
    tiles.some((t) => t.x === 9 && t.y === 6),
    true
  );
});

test('findPath returns valid contiguous steps across the central hall', () => {
  const galaxia = createGalaxiaUnit(); // (8,3)
  const enemies = createPrologueBattleEnemies();
  const path = findPath(galaxia, 8, 5, [galaxia, ...enemies], GOLDEN_HALL_MAP);
  assert.equal(path.length, 2);
  assert.deepEqual(path[path.length - 1], { x: 8, y: 5 });
});

test('Strict roster contains ONLY Galática, Mega Trix, Icy, Darcy, Stormy, and Rainha Beryl', () => {
  const galaxia = createGalaxiaUnit();
  const megaTrix = createMegaTrixBoss();
  const enemies = createPrologueBattleEnemies();
  const beryl = createBerylUnit();

  const allTemplateIds = [
    galaxia.templateId,
    megaTrix.templateId,
    ...enemies.map((e) => e.templateId),
    beryl.templateId,
  ];
  assert.deepEqual(allTemplateIds, [
    'galaxia',
    'mega_trix',
    'icy',
    'darcy',
    'stormy',
    'beryl',
  ]);
  assert.equal(galaxia.name, 'Galática');
  assert.equal(galaxia.skills.length, 4);
  galaxia.skills.forEach((skill, index) => {
    assert.equal(skill.isSupreme, index === 3);
  });
});

test('startFactionTurn regenerates +10 MP and clamps at maxMp', () => {
  const galaxia = createGalaxiaUnit();
  galaxia.mp = 20;
  const icy = createPrologueBattleEnemies()[0];
  icy.mp = icy.maxMp - 4;

  const { units, regenEvents } = startFactionTurn([galaxia, icy], 'ally');
  assert.equal(units[0].mp, 20 + MP_REGEN_PER_TURN);
  assert.equal(regenEvents[0].amount, MP_REGEN_PER_TURN);

  const enemyTurn = startFactionTurn([galaxia, icy], 'enemy');
  assert.equal(enemyTurn.units[1].mp, icy.maxMp);
  assert.equal(enemyTurn.regenEvents[0].amount, 4);
});

test('melee and magic skill calculations respect star_rune and galaxy_sphere defense bonuses', () => {
  const galaxia = createGalaxiaUnit();
  const icy = createPrologueBattleEnemies()[0];

  const normalMelee = calculateMeleeDamage(galaxia, icy, GOLDEN_HALL_MAP);
  icy.x = GALAXY_SPHERE_TILE.x;
  icy.y = GALAXY_SPHERE_TILE.y; // galaxy_sphere (+3 DEF/RES)
  const sphereMelee = calculateMeleeDamage(galaxia, icy, GOLDEN_HALL_MAP);
  assert.ok(sphereMelee.damage <= normalMelee.damage);

  const supremeSkill = galaxia.skills[3]; // Supernova Galáctica
  const skillRes = calculateSkillDamage(galaxia, icy, supremeSkill, GOLDEN_HALL_MAP);
  assert.ok(skillRes.amount > normalMelee.damage);
  assert.equal(skillRes.isCrit, true);
});

test('enemy AI advances toward Galática or attacks when within range', () => {
  const galaxia = createGalaxiaUnit();
  const enemies = createPrologueBattleEnemies();
  const units = [galaxia, ...enemies];
  const icy = enemies[0]; // at (9,7), mov 3

  const decision = chooseEnemyAction(icy, units, GOLDEN_HALL_MAP);
  assert.equal(decision.enemyId, icy.id);
  assert.ok(decision.moveTo.y <= icy.y);
});

test('checkBattleOutcome detects ongoing, victory, and defeat states', () => {
  const galaxia = createGalaxiaUnit();
  const enemies = createPrologueBattleEnemies();
  assert.equal(checkBattleOutcome([galaxia, ...enemies]), 'ongoing');
  assert.equal(checkBattleOutcome([galaxia]), 'victory');
  assert.equal(
    checkBattleOutcome([
      galaxia,
      ...enemies.map((e) => ({ ...e, hp: 0 })),
    ]),
    'victory'
  );
  assert.equal(
    checkBattleOutcome([
      { ...galaxia, hp: 0 },
      ...enemies.map((e) => ({ ...e, hp: 0 })),
    ]),
    'victory'
  );
  assert.equal(checkBattleOutcome([{ ...galaxia, hp: 0 }, ...enemies]), 'defeat');
  assert.equal(checkBattleOutcome(enemies), 'defeat');
});

test('Galaxia has all 4 cosmic skills and Colapso da Esfera Galáctica covers all 3 Trix in 3x3 AoE', () => {
  const galaxia = createGalaxiaUnit();
  assert.equal(galaxia.skills.length, 4);
  assert.deepEqual(
    galaxia.skills.map((s) => [s.name, s.mpCost, s.maxRange]),
    [
      ['Orbe Estelar', 15, 5],
      ['Corrente de Nébulas', 20, 5],
      ['Égide da Galáxia', 25, 0],
      ['Colapso da Esfera Galáctica', 35, 5],
    ]
  );

  const nebulaChains = galaxia.skills[1];
  assert.equal(nebulaChains.statusEffect?.id, 'cosmic_slow');
  assert.equal(nebulaChains.statusEffect?.turns, 2);

  const aegis = galaxia.skills[2];
  assert.equal(aegis.type, 'heal');
  assert.equal(aegis.aoeTargetAllies, true);
  assert.equal(aegis.aoeRadius, 1);
  assert.equal(aegis.statusEffect?.id, 'cosmic_aegis');
  assert.ok((aegis.barrierAmount ?? 0) > 0);

  const supreme = galaxia.skills[3];
  assert.equal(supreme.type, 'aoe');
  assert.equal(supreme.isSupreme, true);
  assert.equal(supreme.aoeRadius, 1);

  const aoeTiles = computeAoeTiles(9, 6, 1, GOLDEN_HALL_MAP);
  assert.equal(aoeTiles.some((t) => t.x === 9 && t.y === 5), true);
  assert.equal(aoeTiles.some((t) => t.x === 8 && t.y === 6), true);
  assert.equal(aoeTiles.some((t) => t.x === 10 && t.y === 6), true);
});

test('Official Prologue script includes Parte A, Parte B tutorial battle handoff, and Parte C across all 9 Triggers', () => {
  const triggers = [...new Set(PROLOGUE_SCRIPT.map((b) => b.triggerNumber))];
  assert.deepEqual(triggers, [1, 2, 3, 4, 5, 6, 7, 8, 9]);

  const forbidden = new Set([
    'bloom',
    'sailor_moon',
    'stella',
    'sailor_mars',
    'shadow_sentinel',
  ]);
  assert.equal(
    PROLOGUE_SCRIPT.some((b) => forbidden.has(b.speakerId)),
    false
  );

  const battleTriggerIdx = PROLOGUE_SCRIPT.findIndex(
    (b) => b.startTutorialBattleAfter === true
  );
  const partCIdx = PROLOGUE_SCRIPT.findIndex((b) => b.id === 't4_galaxia_hurt');
  assert.ok(battleTriggerIdx > 0);
  assert.equal(partCIdx, battleTriggerIdx + 1);

  const scene1Beats = PROLOGUE_SCRIPT.filter((b) => b.sceneId === 'salao_dourado');
  const scene2Beats = PROLOGUE_SCRIPT.filter((b) => b.sceneId === 'castelo_beryl');
  assert.ok(scene1Beats.every((b) => b.triggerNumber <= 5));
  assert.ok(scene2Beats.every((b) => b.triggerNumber >= 6));

  const mt1 = PROLOGUE_SCRIPT.find((b) => b.id === 't1_megatrix_1');
  const gx1 = PROLOGUE_SCRIPT.find((b) => b.id === 't1_galaxia_1');
  const mt2 = PROLOGUE_SCRIPT.find((b) => b.id === 't1_megatrix_2');
  const t2ChargeIdx = PROLOGUE_SCRIPT.findIndex((b) => b.id === 't2_unfusion_charge');
  const t2IcyIdx = PROLOGUE_SCRIPT.findIndex((b) => b.id === 't2_icy_1');

  assert.equal(mt1?.portraitMood, 'neutral');
  assert.equal(gx1?.reactionPortrait?.templateId, 'mega_trix');
  assert.equal(gx1?.reactionPortrait?.mood, 'damage');
  assert.equal(mt2?.portraitMood, 'battle');
  assert.ok(t2ChargeIdx > 0 && t2IcyIdx === t2ChargeIdx + 1);
  assert.equal(PROLOGUE_SCRIPT[t2ChargeIdx].portraitMood, 'cutin');

  assert.equal(
    BERYL_CASTLE_MAP.terrain[MAGIC_ORB_TILE.y][MAGIC_ORB_TILE.x],
    'magic_orb'
  );
  assert.equal(isPassableTerrain(BERYL_CASTLE_MAP.terrain[1][9]), false); // Throne
  assert.equal(isPassableTerrain(BERYL_CASTLE_MAP.terrain[4][3]), false); // Crystal/Pillar
  assert.equal(isPassableTerrain(BERYL_CASTLE_MAP.terrain[8][2]), false); // Water abyss
  assert.equal(BERYL_CASTLE_MAP.terrain[6][9], 'star_rune'); // Central runic circle
  assert.equal(
    isPassableTerrain(
      BERYL_CASTLE_MAP.terrain[BERYL_SPAWN_TILE.y][BERYL_SPAWN_TILE.x]
    ),
    true
  );
  assert.equal(
    isPassableTerrain(
      BERYL_CASTLE_MAP.terrain[OPPORTUNITY_PORTAL_TILE.y][OPPORTUNITY_PORTAL_TILE.x]
    ),
    true
  );

  const darcy = createPrologueBattleEnemies().find((u) => u.templateId === 'darcy')!;
  assert.equal(darcy.skills.length, 4);
  assert.deepEqual(
    darcy.skills.map((s) => [s.name, s.mpCost, s.maxRange, s.isSupreme]),
    [
      ['Olhar Hipnótico', 15, 3, false],
      ['Estilhaços de Escuridão', 20, 3, false],
      ['Espelhos Ilusórios', 25, 2, false],
      ['Eclipse das Trevas', 35, 4, true],
    ]
  );
  assert.equal(darcy.skills[3].type, 'aoe');
  assert.equal(darcy.skills[3].aoeRadius, 1);

  const t4Darcy = PROLOGUE_SCRIPT.find((b) => b.id === 't4_darcy_reply');
  const t6Beryl = PROLOGUE_SCRIPT.find((b) => b.id === 't6_beryl_welcome');
  const t7Beryl = PROLOGUE_SCRIPT.find((b) => b.id === 't7_beryl_plan');
  const t8Icy = PROLOGUE_SCRIPT.find((b) => b.id === 't8_icy_agree');
  const t8Beryl = PROLOGUE_SCRIPT.find((b) => b.id === 't8_beryl_portal');

  assert.equal(t4Darcy?.portraitMood, 'neutral');
  assert.equal(t6Beryl?.portraitMood, 'neutral');
  assert.equal(t7Beryl?.portraitMood, 'battle');
  assert.equal(t8Icy?.portraitMood, 'neutral');
  assert.equal(t8Icy?.reactionPortrait?.templateId, 'beryl');
  assert.equal(t8Icy?.reactionPortrait?.mood, 'damage');
  assert.equal(t8Beryl?.portraitMood, 'cutin');

  const icy = createPrologueBattleEnemies().find((u) => u.templateId === 'icy')!;
  assert.equal(icy.skills.length, 4);
  assert.deepEqual(
    icy.skills.map((s) => [s.name, s.mpCost, s.maxRange, s.isSupreme]),
    [
      ['Lança de Gelo', 15, 3, false],
      ['Prisão Glacial', 20, 3, false],
      ['Armadura de Cristal', 25, 2, false],
      ['Nevasca Absoluta', 35, 4, true],
    ]
  );
  assert.equal(icy.skills[3].type, 'aoe');
  assert.equal(icy.skills[3].aoeRadius, 1);

  const tbIcy = PROLOGUE_SCRIPT.find((b) => b.id === 'tb_icy_fight');
  const t4Icy = PROLOGUE_SCRIPT.find((b) => b.id === 't4_icy_shock');
  assert.equal(tbIcy?.portraitMood, 'battle');
  assert.equal(t4Icy?.portraitMood, 'damage');

  const stormy = createPrologueBattleEnemies().find((u) => u.templateId === 'stormy')!;
  assert.equal(stormy.skills.length, 4);
  assert.deepEqual(
    stormy.skills.map((s) => [s.name, s.mpCost, s.maxRange, s.isSupreme]),
    [
      ['Raio Tempestuoso', 15, 3, false],
      ['Ciclone Elétrico', 20, 3, false],
      ['Carga de Tempestade', 25, 2, false],
      ['Fúria do Furacão', 35, 4, true],
    ]
  );
  assert.equal(stormy.skills[3].type, 'aoe');
  assert.equal(stormy.skills[3].aoeRadius, 1);

  const t3Stormy = PROLOGUE_SCRIPT.find((b) => b.id === 't3_stormy_cast');
  const t4Stormy = PROLOGUE_SCRIPT.find((b) => b.id === 't4_stormy_reply');
  assert.equal(t3Stormy?.portraitMood, 'battle');
  assert.equal(t4Stormy?.portraitMood, 'neutral');
});

test('Chapter 1 Part 1: Quarto da Bunny and Terreo da Casa Tsukino allow walking to all interactions and exits', () => {
  const pathToStairs = findExplorationPath(
    BUNNY_WAKE_LAND_TILE.x,
    BUNNY_WAKE_LAND_TILE.y,
    QUARTO_STAIR_TILES[0].x,
    QUARTO_STAIR_TILES[0].y,
    [],
    QUARTO_BUNNY_MAP
  );
  assert.ok(pathToStairs.length > 0);
  assert.deepEqual(pathToStairs[pathToStairs.length - 1], QUARTO_STAIR_TILES[0]);

  const pathToWardrobeFront = findExplorationPath(
    BUNNY_WAKE_LAND_TILE.x,
    BUNNY_WAKE_LAND_TILE.y,
    QUARTO_WARDROBE_TILES[0].x,
    QUARTO_WARDROBE_TILES[0].y + 1,
    [],
    QUARTO_BUNNY_MAP
  );
  assert.ok(pathToWardrobeFront.length > 0);

  const ikuko = createIkukoUnit(IKUKO_STOVE_TILE.x, IKUKO_STOVE_TILE.y);
  const npcs = [ikuko];

  // From stair landing to adjacent tile of kitchen table (e.g. (9,5)), adjacent to Ikuko ((11,4)), and front exit door
  const pathToTable = findExplorationPath(
    TERREO_STAIR_LAND_TILE.x,
    TERREO_STAIR_LAND_TILE.y,
    TERREO_TABLE_TILES[0].x,
    TERREO_TABLE_TILES[0].y + 1,
    npcs,
    TERREO_TSUKINO_MAP
  );
  assert.ok(pathToTable.length > 0);

  const pathToIkuko = findExplorationPath(
    TERREO_STAIR_LAND_TILE.x,
    TERREO_STAIR_LAND_TILE.y,
    IKUKO_STOVE_TILE.x,
    IKUKO_STOVE_TILE.y + 1,
    npcs,
    TERREO_TSUKINO_MAP
  );
  assert.ok(pathToIkuko.length > 0);

  const pathToExit = findExplorationPath(
    TERREO_STAIR_LAND_TILE.x,
    TERREO_STAIR_LAND_TILE.y,
    TERREO_EXIT_TILES[0].x,
    TERREO_EXIT_TILES[0].y,
    npcs,
    TERREO_TSUKINO_MAP
  );
  assert.ok(pathToExit.length > 0);
  assert.deepEqual(pathToExit[pathToExit.length - 1], TERREO_EXIT_TILES[0]);

  // Verify tatami TV room is reachable from hallway
  const pathToTvFront = findExplorationPath(
    TERREO_STAIR_LAND_TILE.x,
    TERREO_STAIR_LAND_TILE.y,
    14,
    6,
    npcs,
    TERREO_TSUKINO_MAP
  );
  assert.ok(pathToTvFront.length > 0);

  const bunnyCivil = createBunnyCivilUnit();
  assert.equal(bunnyCivil.templateId, 'bunny_civil');
});

test('Exploration physics: foot-only hitbox, 300 px/s speed, 1.5s Mom cooldown, and axis-separated wall sliding', () => {
  assert.equal(EXPLORATION_WALK_SPEED_PX, 300);
  assert.equal(EXPLORATION_WALK_SPEED_PX * 4, 1200);
  assert.equal(MOM_BLOCK_COOLDOWN_MS, 1500);
  assert.equal(WALK_ARRIVAL_EPSILON_PX, 6);

  const hb1A = getBunnyFootHitbox('1a_quarto');
  const hb1B = getBunnyFootHitbox('1b_terreo');
  assert.ok(hb1A.halfW <= 14 && hb1A.height <= 18);
  assert.ok(hb1B.halfW <= 12 && hb1B.height <= 14);

  // Spawn center is cleanly passable in both rooms
  const start1A = tileCenterToFootPx(BUNNY_WAKE_LAND_TILE);
  assert.equal(isFootHitboxBlocked(start1A.x, start1A.y, hb1A, QUARTO_BUNNY_MAP), false);

  const start1B = tileCenterToFootPx(TERREO_STAIR_LAND_TILE);
  assert.equal(isFootHitboxBlocked(start1B.x, start1B.y, hb1B, TERREO_TSUKINO_MAP), false);

  // Diagonal push up-right against the top wall above y=5 slides along X without bouncing back
  const nearWall = tileCenterToFootPx({ x: 5, y: 5 });
  const slid = resolveAxisSeparatedMove(
    nearWall.x,
    nearWall.y,
    10,
    -50,
    hb1A,
    QUARTO_BUNNY_MAP
  );
  assert.equal(slid.blockedY, true);
  assert.equal(slid.blockedX, false);
  assert.ok(slid.x > nearWall.x + 9.9);
  assert.ok(slid.y <= nearWall.y); // never teleports backwards below start

  // 1-tile kitchen doorway (x=9, y=4..5) allows smooth pass-through without snagging
  const doorHall = tileCenterToFootPx({ x: 9, y: 5 });
  const passed = resolveAxisSeparatedMove(
    doorHall.x,
    doorHall.y,
    0,
    -62,
    hb1B,
    TERREO_TSUKINO_MAP
  );
  assert.equal(passed.blockedY, false);
  assert.ok(passed.y < doorHall.y - 60);

  // When Ikuko blocks (9,4), Bunny stops cleanly in front of her feet without bouncing
  const ikukoFoot = unitToFootPx(9, 4);
  const ikukoBox = makeFootBox(ikukoFoot.x, ikukoFoot.y, { halfW: 11, height: 14 });
  const blockedByMom = resolveAxisSeparatedMove(
    doorHall.x,
    doorHall.y,
    0,
    -80,
    hb1B,
    TERREO_TSUKINO_MAP,
    [ikukoBox]
  );
  assert.equal(blockedByMom.blockedY, true);
  assert.ok(blockedByMom.y <= doorHall.y);
  assert.ok(blockedByMom.y >= ikukoBox.maxY + hb1B.height - 0.1);
});

test('HD 2.5D lighting: DPR-aware backing store caps safely for mobile and desktop and covers all 4 scenes', () => {
  // Never drops below logical 1280x720
  assert.deepEqual(
    computeCanvasBackingSize(640, 360, 1280, 720, 1, false),
    { width: 1280, height: 720 }
  );
  // Mobile coarse pointer caps DPR at 1.5x
  assert.deepEqual(
    computeCanvasBackingSize(1280, 720, 1280, 720, 3, true),
    { width: 1920, height: 1080 }
  );
  // Desktop caps DPR at 2.0x and never exceeds 2560x1440
  assert.deepEqual(
    computeCanvasBackingSize(1280, 720, 1280, 720, 3, false),
    { width: 2560, height: 1440 }
  );
  assert.deepEqual(
    computeCanvasBackingSize(1920, 1080, 1280, 720, 2, false),
    { width: 2560, height: 1440 }
  );

  for (const mapId of [
    'salao_dourado',
    'castelo_beryl',
    'quarto_bunny',
    'terreo_tsukino',
  ]) {
    const profile = getLightingProfile(mapId);
    assert.ok(profile.vignetteStrength >= 0 && profile.vignetteStrength <= 1);
    assert.ok(profile.aoAlpha > 0 && profile.aoAlpha <= 1);
    assert.ok(profile.keyGlowPos.rx > 0 && profile.keyGlowPos.ry > 0);
  }
});

test('Golden Hall tactical battle grid provides a walkable 10x6 central area (x=5..14, y=3..8)', () => {
  let passableCount = 0;
  for (let y = 3; y <= 8; y++) {
    for (let x = 5; x <= 14; x++) {
      if (isPassableTerrain(GOLDEN_HALL_MAP.terrain[y][x])) {
        passableCount += 1;
      }
    }
  }
  assert.equal(passableCount, 60);
});

test('2.5D house maps: walkability, solid furniture, doorway pathfinding, and slanted wall sliding', () => {
  const hb1A = getFootHitbox25D('1a_quarto');
  const hb1B = getFootHitbox25D('1b_terreo');

  // Scene 1A key anchors
  assert.equal(
    isFootBlocked25D(HOUSE_1A_COORDS.wakeStandFoot.x, HOUSE_1A_COORDS.wakeStandFoot.y, hb1A, SCENE_1A_25D),
    false
  );
  // Inside bed frame is blocked
  assert.equal(isPointWalkable25D(220, 380, SCENE_1A_25D), false);
  // Inside wardrobe is blocked
  assert.equal(isPointWalkable25D(980, 320, SCENE_1A_25D), false);
  // Scene 1A path from wake stand to wardrobe front and staircase exit
  assert.ok(findPath25D(356, 428, 982, 382, hb1A, SCENE_1A_25D).length > 0);
  assert.ok(findPath25D(356, 428, 1034, 614, hb1A, SCENE_1A_25D).length > 0);

  // Slanted bedroom edge slides smoothly from open floor beside the bed
  const slid1A = resolveAxisSeparatedMove25D(320, 420, -40, 20, hb1A, SCENE_1A_25D);
  assert.equal(slid1A.blockedX, true);
  assert.ok(slid1A.y >= 420);

  // Scene 1B key anchors (start at ~22%, 24%; landing at exact 33%, 62%)
  assert.equal(HOUSE_1B_COORDS.stairStartFoot.x, 282);
  assert.equal(HOUSE_1B_COORDS.stairStartFoot.y, 173);
  assert.equal(HOUSE_1B_COORDS.stairLandingFoot.x, 422);
  assert.equal(HOUSE_1B_COORDS.stairLandingFoot.y, 446);
  assert.equal(
    isFootBlocked25D(HOUSE_1B_COORDS.stairLandingFoot.x, HOUSE_1B_COORDS.stairLandingFoot.y, hb1B, SCENE_1B_25D),
    false
  );
  // Dining table & chabudai are solid
  assert.equal(isPointWalkable25D(760, 290, SCENE_1B_25D), false);
  assert.equal(isPointWalkable25D(990, 540, SCENE_1B_25D), false);

  // Connected doorways: hallway -> kitchen -> tatami room -> genkan exit
  const pKitchen = findPath25D(422, 446, 716, 358, hb1B, SCENE_1B_25D);
  assert.ok(pKitchen.length > 0, 'Hallway should connect to kitchen via open doorway');
  const pTatami = findPath25D(716, 358, 1018, 468, hb1B, SCENE_1B_25D);
  assert.ok(pTatami.length > 0, 'Kitchen should connect to tatami room via open shoji doors');
  const pGenkan = findPath25D(1018, 468, 626, 556, hb1B, SCENE_1B_25D);
  assert.ok(pGenkan.length > 0, 'Tatami room should connect back to genkan exit');
});

test('Scene 2A Tokyo Street: anchors, canal water blocking, bridge pathfinding, depth scaling, and lighting', () => {
  const hb2A = getFootHitbox25D('2a_tokyo');
  const groundAnchors = [
    TOKYO_STREET_COORDS.bunnySpawn,
    TOKYO_STREET_COORDS.bunnySpotLuna,
    TOKYO_STREET_COORDS.bunnyApproachLuna,
    TOKYO_STREET_COORDS.bunnyShockStepBack,
    TOKYO_STREET_COORDS.lunaGroundFoot,
    TOKYO_STREET_COORDS.lunaWallPerchFoot,
    TOKYO_STREET_COORDS.stellaCrashFoot,
    TOKYO_STREET_COORDS.bunnyAfterCrash,
    TOKYO_STREET_COORDS.stellaAfterCrash,
    TOKYO_STREET_COORDS.ambushCenter,
  ];
  for (const pt of groundAnchors) {
    assert.equal(isFootBlocked25D(pt.x, pt.y, hb2A, SCENE_2A_25D), false);
  }

  // Canal water and houses are solid
  assert.equal(isPointWalkable25D(200, 480, SCENE_2A_25D), false);
  assert.equal(isPointWalkable25D(200, 200, SCENE_2A_25D), false);

  // Foreground avenue connects across the arched bridge to the upper street
  assert.ok(findPath25D(416, 548, 290, 355, hb2A, SCENE_2A_25D).length > 0);
  // Foreground avenue connects to upper right road
  assert.ok(findPath25D(416, 548, 980, 390, hb2A, SCENE_2A_25D).length > 0);

  // Depth perspective scales from 100% foreground down to ~82% upper street
  assert.equal(getDepthScale2A(580), 1);
  assert.ok(Math.abs(getDepthScale2A(355) - 0.82) < 0.001);
  assert.ok(getDepthScale2A(460) < 1 && getDepthScale2A(460) > 0.82);

  // Tokyo street lighting profile is configured
  const lighting = getLightingProfile('rua_toquio');
  assert.ok(lighting.vignetteStrength >= 0 && lighting.vignetteStrength <= 1);
  assert.ok(lighting.aoAlpha > 0);
});

test('Scene 2B Tokyo Battle: 10x6 grid, Sailor Moon & Fairy Stella movesets, 3 Shadow Fiends, and outcomes', () => {
  assert.equal(TOKYO_BATTLE_MAP.cols, 10);
  assert.equal(TOKYO_BATTLE_MAP.rows, 6);
  assert.equal(TOKYO_BATTLE_MAP.terrain.length, 6);
  assert.equal(TOKYO_BATTLE_MAP.terrain[0].length, 10);
  assert.ok(TOKYO_BATTLE_MAP.terrain.every((row) => row.every((t) => isPassableTerrain(t))));

  const sailorMoon = createSailorMoonUnit(2, 3);
  const fairyStella = createFairyStellaUnit(2, 1);
  const fiends = [
    createShadowFiendUnit(1, 7, 1),
    createShadowFiendUnit(2, 8, 3),
    createShadowFiendUnit(3, 7, 4),
  ];

  // Sailor Moon: 4 classic skills (15/20/25/35 MP), 4th is SUPREMA
  assert.equal(sailorMoon.templateId, 'sailor_moon');
  assert.equal(sailorMoon.skills.length, 4);
  assert.deepEqual(
    sailorMoon.skills.map((s) => [s.name, s.mpCost, s.isSupreme]),
    [
      ['Tiara Lunar: Ação!', 15, false],
      ['Onda Sônica de Choro', 20, false],
      ['Luz Restauradora da Lua', 25, false],
      ['Pelo Poder do Prisma Lunar!', 35, true],
    ]
  );
  assert.equal(sailorMoon.skills[0].knockbackTiles, 1);
  assert.ok((sailorMoon.skills[0].stunChance ?? 0) > 0);
  assert.equal(sailorMoon.skills[1].type, 'aoe');
  assert.ok((sailorMoon.skills[1].stunChance ?? 0) > 0);
  assert.equal(sailorMoon.skills[2].type, 'heal');
  assert.equal(sailorMoon.skills[2].cleanseDebuffs, true);
  assert.equal(sailorMoon.skills[3].type, 'aoe');

  // Fairy Stella: 4 solar skills (Flash Solar w/ blind, Raio de Solária, Chuva de Estrelas 3x3, Explosão Solar SUPREMA 35 MP)
  assert.equal(fairyStella.templateId, 'stella_winx');
  assert.equal(fairyStella.skills.length, 4);
  assert.deepEqual(
    fairyStella.skills.map((s) => [s.name, s.mpCost, s.isSupreme]),
    [
      ['Flash Solar', 15, false],
      ['Raio de Solária', 20, false],
      ['Chuva de Estrelas', 25, false],
      ['Explosão Solar', 35, true],
    ]
  );
  assert.equal(fairyStella.skills[0].statusEffect?.id, 'blind');
  assert.equal(fairyStella.skills[1].type, 'damage');
  assert.equal(fairyStella.skills[2].type, 'aoe');
  assert.equal(fairyStella.skills[3].type, 'aoe');

  // 3 Dimensional Shadow Fiends
  assert.equal(fiends.length, 3);
  fiends.forEach((f) => {
    assert.equal(f.templateId, 'shadow_fiend');
    assert.equal(f.faction, 'enemy');
    assert.equal(f.skills[0].projectileId, 'shadow_dark_orb');
  });

  // Independent combatant outcomes
  assert.equal(checkBattleOutcome([sailorMoon, fairyStella, ...fiends]), 'ongoing');
  assert.equal(
    checkBattleOutcome([sailorMoon, fairyStella, ...fiends.map((f) => ({ ...f, hp: 0 }))]),
    'victory'
  );
  assert.equal(
    checkBattleOutcome([{ ...sailorMoon, hp: 0 }, { ...fairyStella, hp: 0 }, ...fiends]),
    'defeat'
  );

  // Battle lighting profile matches Tokyo Street
  const battleLighting = getLightingProfile('rua_toquio_battle');
  assert.ok(battleLighting.vignetteStrength >= 0 && battleLighting.vignetteStrength <= 1);
  assert.ok(battleLighting.aoAlpha > 0);
});

test('Prologue status effects alter effective stats, expire per turn, and combat RNG varies damage', () => {
  const base = createGalaxiaUnit();
  const shielded = {
    ...base,
    statusEffects: [
      { id: 'cosmic_shield' as const, label: 'Escudo Cósmico', kind: 'buff' as const, turnsRemaining: 2 },
    ],
  };
  const chilledAndBroken = {
    ...base,
    statusEffects: [
      { id: 'frozen_slow' as const, label: 'Congelado', kind: 'debuff' as const, turnsRemaining: 1 },
      { id: 'armor_break' as const, label: 'Defesa Reduzida', kind: 'debuff' as const, turnsRemaining: 2 },
    ],
  };

  assert.equal(getEffectiveStats(shielded).def, base.def + 5);
  assert.equal(getEffectiveStats(shielded).res, base.res + 5);
  assert.equal(getEffectiveStats(chilledAndBroken).mov, Math.max(1, base.mov - 1));
  assert.equal(getEffectiveStats(chilledAndBroken).spd, Math.max(1, base.spd - 4));
  assert.equal(getEffectiveStats(chilledAndBroken).def, Math.max(0, base.def - 4));

  const nextTurn = startFactionTurn([chilledAndBroken], 'ally');
  assert.equal(
    nextTurn.units[0].statusEffects?.some((st) => st.id === 'frozen_slow'),
    false
  );
  assert.equal(
    nextTurn.units[0].statusEffects?.find((st) => st.id === 'armor_break')?.turnsRemaining,
    1
  );

  const enemies = createPrologueBattleEnemies();
  const lowSeq = [0.0, 0.99];
  const highSeq = [0.99, 0.99];
  const critSeq = [0.5, 0.01];
  const lowRoll = calculateMeleeDamage(base, enemies[0], GOLDEN_HALL_MAP, {
    useRng: true,
    rng: () => lowSeq.shift() ?? 0.99,
  });
  const highRoll = calculateMeleeDamage(base, enemies[0], GOLDEN_HALL_MAP, {
    useRng: true,
    rng: () => highSeq.shift() ?? 0.99,
  });
  const critRoll = calculateMeleeDamage(base, enemies[0], GOLDEN_HALL_MAP, {
    useRng: true,
    rng: () => critSeq.shift() ?? 0.01,
  });
  assert.equal(lowRoll.isCrit, false);
  assert.equal(highRoll.isCrit, false);
  assert.equal(critRoll.isCrit, true);
  assert.ok(highRoll.damage > lowRoll.damage);
  assert.ok(critRoll.damage > lowRoll.damage);
});

test('Scene 2C Tokyo NPCs and street stall lie on walkable sidewalks, patrol stays clear, and solid collision blocks entry', () => {
  const hitbox = getFootHitbox25D('2a_tokyo');
  const staticAnchors = [
    { name: 'stall', x: TOKYO_2C_NPCS.stall.x, y: TOKYO_2C_NPCS.stall.y },
    { name: 'vendor', x: TOKYO_2C_NPCS.vendor.x, y: TOKYO_2C_NPCS.vendor.y },
    { name: 'naru', x: TOKYO_2C_NPCS.naru.x, y: TOKYO_2C_NPCS.naru.y },
    { name: 'citizen', x: TOKYO_2C_NPCS.citizen.x, y: TOKYO_2C_NPCS.citizen.y },
  ];
  for (const a of staticAnchors) {
    assert.equal(
      isPointWalkable25D(a.x, a.y, SCENE_2A_25D),
      true,
      `${a.name} (${a.x}, ${a.y}) should sit on walkable sidewalk`
    );
  }

  // Verify the student's entire patrol loop stays inside walkable sidewalk without clipping walls or stall
  const staticBoxes = getTokyo2CSolidBoxes(null);
  const loop = TOKYO_2C_NPCS.student.patrolLoop;
  for (let i = 0; i < loop.length; i++) {
    const a = loop[i];
    const b = loop[(i + 1) % loop.length];
    for (let s = 0; s <= 10; s++) {
      const t = s / 10;
      const px = a.x + (b.x - a.x) * t;
      const py = a.y + (b.y - a.y) * t;
      assert.equal(
        isFootBlocked25D(px, py, hitbox, SCENE_2A_25D, staticBoxes),
        false,
        `student patrol segment ${i} step ${s} (${px.toFixed(1)}, ${py.toFixed(1)}) should be clear`
      );
    }
  }

  // Solid boxes block player from stepping directly onto the stall base or NPCs
  const allBoxes = getTokyo2CSolidBoxes(loop[0]);
  assert.equal(
    isFootBlocked25D(TOKYO_2C_NPCS.stall.x, TOKYO_2C_NPCS.stall.y - 6, hitbox, SCENE_2A_25D, allBoxes),
    true
  );
  assert.equal(
    isFootBlocked25D(TOKYO_2C_NPCS.vendor.x, TOKYO_2C_NPCS.vendor.y - 4, hitbox, SCENE_2A_25D, allBoxes),
    true
  );
  assert.equal(
    isFootBlocked25D(TOKYO_2C_NPCS.naru.x, TOKYO_2C_NPCS.naru.y - 4, hitbox, SCENE_2A_25D, allBoxes),
    true
  );
  assert.equal(
    isFootBlocked25D(TOKYO_2C_NPCS.citizen.x, TOKYO_2C_NPCS.citizen.y - 4, hitbox, SCENE_2A_25D, allBoxes),
    true
  );
});

test('Coin economy: rewards by enemy tier, shop purchases, HP/MP clamping, and item consumption', () => {
  assert.equal(INITIAL_COINS, 100);
  assert.equal(SHOP_CATALOG.length, 3);

  // Common monster (+15), Elite / Portal Guard / Boss (+100)
  const common = createShadowFiendUnit(1, 7, 1);
  const elite = { ...common, templateId: 'portal_guard_elite', title: 'Guarda de Portal' };
  const [icy] = createPrologueBattleEnemies();
  const beryl = createBerylUnit();

  assert.equal(getEnemyCoinReward(common), 15);
  assert.equal(getEnemyCoinReward(elite), 100);
  assert.equal(getEnemyCoinReward(icy), 100);
  assert.equal(getEnemyCoinReward(beryl), 100);

  // Buying Melonpan (30), Cereais (45), then failing Chocolate (60) with 25 coins left
  let inv = getDefaultInventory();
  const buy1 = buyShopItem(100, inv, 'melonpan');
  assert.equal(buy1.ok, true);
  assert.equal(buy1.coins, 70);
  assert.equal(buy1.inventory.find((i) => i.id === 'melonpan')?.quantity, 1);

  const buy2 = buyShopItem(buy1.coins, buy1.inventory, 'cereais');
  assert.equal(buy2.ok, true);
  assert.equal(buy2.coins, 25);
  assert.equal(buy2.inventory.find((i) => i.id === 'cereais')?.quantity, 1);

  const buyFail = buyShopItem(buy2.coins, buy2.inventory, 'chocolate');
  assert.equal(buyFail.ok, false);
  assert.equal(buyFail.coins, 25);
  assert.equal(buyFail.inventory.find((i) => i.id === 'chocolate'), undefined);

  // Applying Cereais (+30 HP / +15 MP) clamps cleanly at maxHp / maxMp
  const sailor = { ...createSailorMoonUnit(2, 3), hp: 90, mp: 55 };
  const healed = applyItemToUnit(sailor, { healHp: 30, healMp: 15 });
  assert.equal(healed.unit.hp, Math.min(sailor.maxHp, 120));
  assert.equal(healed.unit.mp, Math.min(sailor.maxMp, 70));
  assert.equal(formatActualHealText(healed.healedHp, healed.healedMp), `+${healed.healedHp} HP +${healed.healedMp} MP`);

  // Consuming removes item when quantity drops to 0
  const afterUse = consumeInventoryItem(buy2.inventory, 'cereais');
  assert.equal(afterUse.find((i) => i.id === 'cereais'), undefined);
});

test('Smarter enemy AI: heals critically wounded enemy ally when holding a heal skill', () => {
  const hero = { ...createSailorMoonUnit(1, 2), hp: 100 };
  const healer = {
    ...createShadowFiendUnit(1, 5, 2),
    mp: 40,
    skills: [
      {
        id: 'dark_mend',
        name: 'Cura Sombria',
        iconKey: 'heal' as const,
        mpCost: 15,
        minRange: 0,
        maxRange: 3,
        power: 18,
        flatHeal: 40,
        type: 'heal' as const,
        isSupreme: false,
        projectileId: 'dark_orb',
        description: 'Cura um aliado.',
        quote: '',
      },
    ],
  };
  const woundedAlly = {
    ...createShadowFiendUnit(2, 6, 2),
    hp: 15,
    maxHp: 80,
    isBoss: true,
  };

  const decision = chooseEnemyAction(healer, [hero, healer, woundedAlly], TOKYO_BATTLE_MAP);
  assert.equal(decision.action, 'skill');
  assert.equal(decision.skill?.id, 'dark_mend');
  assert.equal(decision.targetId, woundedAlly.id);
});

test('Smarter enemy AI: favors AoE hitting multiple allies and respects Firewall/barriers when choosing targets', () => {
  const aoeEnemy = {
    ...createShadowFiendUnit(1, 5, 2),
    mag: 22,
    mp: 40,
    skills: [
      {
        id: 'void_burst',
        name: 'Explosão do Vazio',
        iconKey: 'shadow' as const,
        mpCost: 20,
        minRange: 1,
        maxRange: 4,
        aoeRadius: 1,
        aoeShape: 'square' as const,
        power: 14,
        type: 'aoe' as const,
        isSupreme: false,
        projectileId: 'dark_orb',
        description: 'Área 3x3.',
        quote: '',
      },
    ],
  };
  const allyA = { ...createSailorMoonUnit(2, 2), id: 'a1', hp: 80, maxHp: 100 };
  const allyB = { ...createFairyStellaUnit(3, 2), id: 'a2', hp: 80, maxHp: 100 };
  const decision = chooseEnemyAction(aoeEnemy, [aoeEnemy, allyA, allyB], TOKYO_BATTLE_MAP);
  assert.equal(decision.action, 'skill');
  assert.equal(decision.skill?.id, 'void_burst');

  // Target selection prefers debuffed exposed hero over identically damaged shielded hero
  const attacker = {
    ...createShadowFiendUnit(2, 5, 2),
    atk: 26,
    skills: [],
  };
  const shielded = {
    ...createSailorMoonUnit(4, 2),
    id: 'shielded',
    hp: 90,
    maxHp: 100,
    barrierHp: 40,
    statusEffects: [{ id: 'firewall_hex' as const, label: 'Firewall', kind: 'buff' as const, turnsRemaining: 2 }],
  };
  const exposed = {
    ...createFairyStellaUnit(6, 2),
    id: 'exposed',
    hp: 90,
    maxHp: 100,
    statusEffects: [{ id: 'system_overload' as const, label: 'Sobrecarga', kind: 'debuff' as const, turnsRemaining: 2 }],
  };
  const pickTarget = chooseEnemyAction(attacker, [attacker, shielded, exposed], TOKYO_BATTLE_MAP);
  assert.equal(pickTarget.action, 'melee');
  assert.equal(pickTarget.targetId, 'exposed');
});

