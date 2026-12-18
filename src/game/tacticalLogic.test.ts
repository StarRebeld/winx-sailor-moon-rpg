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
  createBerylUnit,
  createBunnyCivilUnit,
  createGalaxiaUnit,
  createIkukoUnit,
  createMegaTrixBoss,
  createPrologueBattleEnemies,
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
  isPassableTerrain,
  startFactionTurn,
} from './tacticalLogic';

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
  const galaxia = createGalaxiaUnit(); // (8,3), mov 4
  const enemies = createPrologueBattleEnemies(); // Icy (9,5), Darcy (8,6), Stormy (10,6)
  const units = [galaxia, ...enemies];

  const tiles = computeReachableTiles(galaxia, units, GOLDEN_HALL_MAP);
  assert.equal(
    tiles.some((t) => t.x === 5 && t.y === 5),
    false
  );
  // Icy occupies (9,5) -> cannot stop on (9,5)
  assert.equal(
    tiles.some((t) => t.x === 9 && t.y === 5),
    false
  );
  // Can step onto Esfera Galáxia (9,3) or advance toward Darcy/Icy at (8,5)
  assert.equal(
    tiles.some((t) => t.x === 9 && t.y === 3),
    true
  );
  assert.equal(
    tiles.some((t) => t.x === 8 && t.y === 5),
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

test('Galaxia has all 4 magic skills and Chuva de Meteoros covers all 3 Trix in 3x3 AoE', () => {
  const galaxia = createGalaxiaUnit();
  assert.equal(galaxia.skills.length, 4);
  assert.deepEqual(
    galaxia.skills.map((s) => [s.name, s.mpCost, s.maxRange]),
    [
      ['Feixe Estelar', 15, 3],
      ['Esfera Cósmica', 25, 2],
      ['Chuva de Meteoros', 35, 3],
      ['Supernova Galáctica', 50, 4],
    ]
  );

  const meteors = galaxia.skills[2];
  assert.equal(meteors.type, 'aoe');
  assert.equal(meteors.aoeRadius, 1);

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
      ['Vórtice Sombrio', 15, 3, false],
      ['Lâminas de Ilusão', 25, 2, false],
      ['Névoa de Pesadelos', 35, 3, false],
      ['Eclipse das Trevas', 50, 4, true],
    ]
  );
  assert.equal(darcy.skills[2].type, 'aoe');
  assert.equal(darcy.skills[2].aoeRadius, 1);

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
      ['Estilhaço Glacial', 15, 3, false],
      ['Lanças de Gelo', 25, 2, false],
      ['Nevasca Cortante', 35, 3, false],
      ['Zero Absoluto', 50, 4, true],
    ]
  );
  assert.equal(icy.skills[2].type, 'aoe');
  assert.equal(icy.skills[2].aoeRadius, 1);

  const tbIcy = PROLOGUE_SCRIPT.find((b) => b.id === 'tb_icy_fight');
  const t4Icy = PROLOGUE_SCRIPT.find((b) => b.id === 't4_icy_shock');
  assert.equal(tbIcy?.portraitMood, 'battle');
  assert.equal(t4Icy?.portraitMood, 'damage');

  const stormy = createPrologueBattleEnemies().find((u) => u.templateId === 'stormy')!;
  assert.equal(stormy.skills.length, 4);
  assert.deepEqual(
    stormy.skills.map((s) => [s.name, s.mpCost, s.maxRange, s.isSupreme]),
    [
      ['Descarga Elétrica', 15, 3, false],
      ['Tornado de Raios', 25, 2, false],
      ['Nuvem Trovejante', 35, 3, false],
      ['Fúria da Tempestade', 50, 4, true],
    ]
  );
  assert.equal(stormy.skills[2].type, 'aoe');
  assert.equal(stormy.skills[2].aoeRadius, 1);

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
    IKUKO_STOVE_TILE.x + 1,
    IKUKO_STOVE_TILE.y,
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

  const bunnyCivil = createBunnyCivilUnit();
  assert.equal(bunnyCivil.templateId, 'bunny_civil');
});
