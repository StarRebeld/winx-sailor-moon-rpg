import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  CHARACTER_ASSETS,
  MAGIX_MONSTERS_ASSETS,
  MAGIX_NPC_ASSETS,
  OVERWORLD_MAP_ASSETS,
} from '../config/assetRegistry';
import { MAGIX_SHOP_CATALOG } from './alfeaSpecialists';
import { applyGreenScreenTransformChromaKeyRgba } from './crownBasement';
import { addItemToInventory } from './economy';
import {
  createGargulaTorreUnit,
  createGuardiaoPantanoUnit,
  createTrollPantanoUnit,
} from './magixMonsters';
import {
  OVERWORLD_HEROES,
  OVERWORLD_MAPS,
  OVERWORLD_MAP_LIST,
  clampAndSlideMovement,
  computePatrolPosition,
  createOverworldEncounterUnits,
  findNearbyInteractable,
  findTriggeredWarp,
  isPointWalkable,
  resolveDynamicWarpDestination,
} from './overworldData';

function toPublicPath(assetUrl: string): string {
  return path.join('public', assetUrl.replace(/^\.\//, ''));
}

test('All 17 official 16:9 overworld backdrop assets exist on disk', () => {
  assert.equal(Object.keys(OVERWORLD_MAP_ASSETS).length, 17);
  for (const [key, url] of Object.entries(OVERWORLD_MAP_ASSETS)) {
    const filePath = toPublicPath(url);
    assert.equal(fs.existsSync(filePath), true, `Missing overworld map ${key}: ${filePath}`);
    assert.ok(fs.statSync(filePath).size > 50_000, `Unexpectedly small overworld map ${key}`);
  }
});

test('Overworld exposes all 10 playable civil heroines', () => {
  assert.equal(OVERWORLD_HEROES.length, 10);
  assert.deepEqual(
    OVERWORLD_HEROES.map((h) => h.id),
    ['bunny', 'ami', 'rei', 'makoto', 'minako', 'bloom', 'stella', 'flora', 'tecna', 'musa']
  );
  // Ensure the 5 native 4×4 green-screen heroes are wired accurately
  for (const id of ['rei', 'minako', 'bloom', 'flora', 'musa'] as const) {
    const hero = OVERWORLD_HEROES.find((h) => h.id === id);
    assert.equal(hero?.source.kind, 'explore4x4');
  }
});

test('Every warp connects to a real map with a walkable spawn point', () => {
  for (const map of OVERWORLD_MAP_LIST) {
    assert.equal(
      isPointWalkable(map, map.defaultSpawn.x, map.defaultSpawn.y),
      true,
      `Default spawn blocked on ${map.id}`
    );
    for (const warp of map.warps) {
      const target = OVERWORLD_MAPS[warp.targetMap];
      assert.ok(target, `Invalid targetMap ${warp.targetMap} on warp ${warp.id}`);
      assert.equal(
        isPointWalkable(target, warp.spawnX, warp.spawnY),
        true,
        `Warp ${warp.id} arrival (${warp.spawnX},${warp.spawnY}) blocked on ${target.id}`
      );
      // Confirm warp zone itself actually triggers on its center
      const triggered = findTriggeredWarp(map, warp.x + warp.w / 2, warp.y + warp.h / 2);
      assert.equal(triggered?.id, warp.id, `Warp center did not trigger ${warp.id}`);
    }
  }
});

test('Realistic collision keeps water, buildings, and sealed Cloud Tower gate blocked while bridges remain walkable', () => {
  // Tokyo Park pond blocks water, allows wooden bridge
  const park = OVERWORLD_MAPS.parque_portal_tokyo;
  assert.equal(isPointWalkable(park, 480, 220), false, 'North pond must block');
  assert.equal(isPointWalkable(park, 480, 490), false, 'South pond must block');
  assert.equal(isPointWalkable(park, 480, 350), true, 'Wooden bridge must be walkable');

  // Dark Forest swamp & river block water, allow right bridge and northwest chest trail
  const forest = OVERWORLD_MAPS.floresta_negra;
  assert.equal(isPointWalkable(forest, 600, 620), false, 'Swamp water must block');
  assert.equal(isPointWalkable(forest, 1000, 290), true, 'Right wooden bridge must be walkable');
  assert.equal(isPointWalkable(forest, 392, 162), true, 'Treasure chest trail must be reachable');
  const nearChest = findNearbyInteractable(forest, 400, 175);
  assert.equal(nearChest?.kind, 'chest');

  // Cloud Tower main gate is sealed while courtyard & left bridge remain walkable
  const tower = OVERWORLD_MAPS.torre_nebulosa;
  assert.equal(isPointWalkable(tower, 750, 220), false, 'Sealed Cloud Tower gate must block');
  assert.equal(isPointWalkable(tower, 180, 398), true, 'Left cliff bridge must be walkable');
  assert.equal(isPointWalkable(tower, 750, 400), true, 'Arcane courtyard must be walkable');

  // Sliding movement keeps player against barrier instead of sticking/tunneling
  const slid = clampAndSlideMovement(tower, 750, 290, 20, -40);
  assert.ok(slid.y >= 280, 'Player must not clip into Cloud Tower sealed gate');
});

test('Cloud Tower 3 interior maps connect bidirectionally with realistic obstacle collisions', () => {
  const tower = OVERWORLD_MAPS.torre_nebulosa;
  const corridor = OVERWORLD_MAPS.corredor_torre_nebulosa;
  const heart = OVERWORLD_MAPS.coracao_torre_nebulosa;
  const lab = OVERWORLD_MAPS.laboratorio_torre_nebulosa;

  // Exterior gate warp opens only once 3/3 Light Keys unseal Cloud Tower
  const gateWarp = tower.warps.find((w) => w.id === 'torre_to_corredor');
  assert.ok(gateWarp && gateWarp.requiresCloudTowerUnsealed === true);
  assert.equal(gateWarp.targetMap, 'corredor_torre_nebulosa');

  // Corridor warps: bottom -> exterior, top green stairs -> lab, right purple portal -> heart
  assert.equal(corridor.warps.find((w) => w.id === 'corredor_to_torre')?.targetMap, 'torre_nebulosa');
  assert.equal(corridor.warps.find((w) => w.id === 'corredor_to_lab')?.targetMap, 'laboratorio_torre_nebulosa');
  assert.equal(corridor.warps.find((w) => w.id === 'corredor_to_coracao')?.targetMap, 'coracao_torre_nebulosa');
  assert.equal(isPointWalkable(corridor, 640, 400), true, 'Corridor stone floor must be walkable');
  assert.equal(isPointWalkable(corridor, 260, 160), false, 'Corridor upper wall must block');
  assert.equal(isPointWalkable(corridor, 1110, 315), true, 'Corridor right purple portal must be reachable');

  // Heart Chamber: left purple portal returns to corridor, center seal open, crystal pedestal & columns block
  const heartBack = heart.warps.find((w) => w.id === 'coracao_to_corredor');
  assert.equal(heartBack?.targetMap, 'corredor_torre_nebulosa');
  assert.equal(isPointWalkable(heart, 640, 420), true, 'Heart Chamber arcane seal center must stay open for 10x6 battles');
  assert.equal(isPointWalkable(heart, 640, 200), false, 'Cloud Tower Heart crystal pedestal must block');
  assert.equal(isPointWalkable(heart, 250, 240), false, 'Left purple crystal pedestal must block');
  assert.equal(isPointWalkable(heart, 1020, 240), false, 'Right purple crystal pedestal must block');
  assert.equal(isPointWalkable(heart, 438, 200), false, 'Top-left green glass column must block');
  assert.equal(isPointWalkable(heart, 842, 200), false, 'Top-right green glass column must block');

  // Alchemy Lab: bottom door returns to corridor stairs, cauldron/tables/capsules block, corridors walkable
  const labBack = lab.warps.find((w) => w.id === 'lab_to_corredor');
  assert.equal(labBack?.targetMap, 'corredor_torre_nebulosa');
  assert.equal(isPointWalkable(lab, 640, 200), false, 'Central cauldron must block');
  assert.equal(isPointWalkable(lab, 220, 240), false, 'Upper-left alchemy table must block');
  assert.equal(isPointWalkable(lab, 1050, 240), false, 'Upper-right alchemy table must block');
  assert.equal(isPointWalkable(lab, 60, 340), false, 'Left green glass capsule must block');
  assert.equal(isPointWalkable(lab, 1220, 340), false, 'Right green glass capsule must block');
  assert.equal(isPointWalkable(lab, 200, 410), false, 'Mid-left alchemy desk must block');
  assert.equal(isPointWalkable(lab, 1110, 410), false, 'Mid-right alchemy desk must block');
  assert.equal(isPointWalkable(lab, 640, 400), true, 'Lab central corridor must be free');
  assert.equal(isPointWalkable(lab, 220, 325), true, 'Gap between left alchemy tables must be walkable');
  assert.equal(isPointWalkable(lab, 964, 536), true, 'Alchemy chest position must be walkable');
});

test('Patrolling monsters and 10x6 tactical encounters generate valid Forest & Cloud Tower battles', () => {
  const forest = OVERWORLD_MAPS.floresta_negra;
  const tower = OVERWORLD_MAPS.torre_nebulosa;
  assert.ok(forest.monsters.length >= 2);
  assert.ok(tower.monsters.length >= 2);

  for (const m of [...forest.monsters, ...tower.monsters]) {
    const pos = computePatrolPosition(m, 1.25);
    assert.ok(Number.isFinite(pos.x) && Number.isFinite(pos.y));
  }

  const forestUnits = createOverworldEncounterUnits('forest');
  assert.equal(forestUnits.filter((u) => u.faction === 'ally').length, 4);
  assert.ok(forestUnits.filter((u) => u.faction === 'enemy').length >= 3);

  const towerUnits = createOverworldEncounterUnits('cloud_tower');
  assert.equal(towerUnits.filter((u) => u.faction === 'ally').length, 4);
  assert.ok(towerUnits.filter((u) => u.faction === 'enemy').length >= 4);
  const ctJadeite = towerUnits.find((u) => u.templateId === 'jadeite');
  const frMino = forestUnits.find((u) => u.templateId === 'minotauro_magix');
  const ctMino = towerUnits.find((u) => u.templateId === 'minotauro_magix');
  assert.ok(ctJadeite && frMino && ctMino);
  assert.ok(ctMino.maxHp > frMino.maxHp, 'Cloud Tower enemies must be higher level than Forest');
});

test('Alfea College 4 interior maps connect bidirectionally with chests, NPCs, rest sofas, and combat tip books', () => {
  const patio = OVERWORLD_MAPS.patio_alfea;
  const salao = OVERWORLD_MAPS.salao_alfea;
  const escritorio = OVERWORLD_MAPS.escritorio_faragonda;
  const dormitorio = OVERWORLD_MAPS.dormitorio_winx;
  const pocoes = OVERWORLD_MAPS.sala_pocoes_alfea;

  // Bidirectional doorway links
  assert.ok(patio.warps.some((w) => w.targetMap === 'salao_alfea'));
  assert.ok(salao.warps.some((w) => w.targetMap === 'patio_alfea'));
  assert.ok(salao.warps.some((w) => w.targetMap === 'escritorio_faragonda'));
  assert.ok(salao.warps.some((w) => w.targetMap === 'dormitorio_winx'));
  assert.ok(salao.warps.some((w) => w.targetMap === 'sala_pocoes_alfea'));
  assert.ok(escritorio.warps.some((w) => w.targetMap === 'salao_alfea'));
  assert.ok(dormitorio.warps.some((w) => w.targetMap === 'salao_alfea'));
  assert.ok(pocoes.warps.some((w) => w.targetMap === 'salao_alfea'));

  // Arrival points on all Alfea connections must NOT immediately re-trigger a warp
  const alfeaMaps = [patio, salao, escritorio, dormitorio, pocoes];
  for (const m of alfeaMaps) {
    for (const w of m.warps) {
      const target = OVERWORLD_MAPS[w.targetMap];
      assert.equal(
        findTriggeredWarp(target, w.spawnX, w.spawnY),
        null,
        `Warp ${w.id} spawns inside another warp on ${target.id} at (${w.spawnX}, ${w.spawnY})`
      );
    }
  }

  // All 4 interior maps have an interactive chest granting items and stacking via addItemToInventory
  let testInv = [] as ReturnType<typeof addItemToInventory>;
  for (const interior of [salao, escritorio, dormitorio, pocoes]) {
    const chest = interior.interactables.find((it) => it.kind === 'chest');
    assert.ok(chest, `Missing chest on ${interior.id}`);
    assert.ok((chest.chestItems?.length ?? 0) >= 1, `Chest on ${interior.id} must grant chestItems`);
    for (const ci of chest.chestItems ?? []) {
      const { quantity, ...def } = ci;
      testInv = addItemToInventory(testInv, def, quantity);
    }
  }
  const pocao = testInv.find((it) => it.id === 'pocao_vida');
  const eter = testInv.find((it) => it.id === 'eter_magix');
  const elixir = testInv.find((it) => it.id === 'elixir_completo');
  assert.equal(pocao?.quantity, 3, '1 potion in salao + 2 in pocoes = 3');
  assert.equal(eter?.quantity, 2, '1 ether in dormitorio + 1 in pocoes = 2');
  assert.equal(elixir?.quantity, 1, '1 elixir in escritorio = 1');

  // Escritório: Faragonda heals (rest) + grants Chave de Luz 3, Griselda gives tactical tips
  const faragonda = escritorio.interactables.find((it) => it.id === 'escritorio_faragonda_npc');
  const griselda = escritorio.interactables.find((it) => it.id === 'escritorio_griselda_npc');
  assert.equal(faragonda?.kind, 'rest');
  assert.match(faragonda?.text ?? '', /Chave de Luz 3/);
  assert.ok(griselda && griselda.kind === 'dialogue');
  assert.ok(escritorio.npcs?.some((n) => n.name === 'Faragonda' && n.sheet === 'alfea_staff'));
  assert.ok(escritorio.npcs?.some((n) => n.name === 'Griselda' && n.sheet === 'alfea_staff'));

  // Dormitório: rest point on sofas + Winx fairies hiding when selected as leader
  const sofas = dormitorio.interactables.find((it) => it.id === 'dormitorio_winx_sofas');
  assert.equal(sofas?.kind, 'rest');
  assert.ok((dormitorio.npcs?.length ?? 0) >= 4);
  for (const npc of dormitorio.npcs ?? []) {
    assert.ok(npc.hideWhenLeaderId, `Dormitory NPC ${npc.name} must define hideWhenLeaderId`);
    assert.ok(npc.sheet === 'explore4x4' || npc.sheet === 'cb');
  }

  // Sala de Poções: books explaining Physical vs. Magical damage
  const fisBook = pocoes.interactables.find((it) => it.id === 'pocoes_livro_fisico');
  const magBook = pocoes.interactables.find((it) => it.id === 'pocoes_livro_magico');
  assert.ok(fisBook && /Físic|DEF/i.test(fisBook.text));
  assert.ok(magBook && /Mágic|RES/i.test(magBook.text));
});

test('Magix NPCs (Shopkeeper & Citizen) register 2x2 green-screen sheet with cyan/mint protection and wire Praça Central de Magix', () => {
  assert.match(MAGIX_NPC_ASSETS.magixNpcsSheetUrl, /^\.\/assets\/aistudio\//);
  const sheetPath = toPublicPath(MAGIX_NPC_ASSETS.magixNpcsSheetUrl);
  assert.equal(fs.existsSync(sheetPath), true, `Missing Magix NPC sheet: ${sheetPath}`);
  assert.ok(fs.statSync(sheetPath).size > 50_000);

  const praca = OVERWORLD_MAPS.praca_magix;
  const loja = OVERWORLD_MAPS.loja_magix;
  const lojistaNpc = loja.npcs?.find((n) => n.id === 'npc_lojista_magix');
  const cidadaNpc = praca.npcs?.find((n) => n.id === 'npc_cidada_magix');
  assert.ok(lojistaNpc && cidadaNpc);
  assert.equal(praca.npcs?.some((n) => n.id === 'npc_lojista_magix'), false, 'Lojista moved inside loja_magix');
  assert.equal(lojistaNpc.sheet, 'magix_npcs');
  assert.equal(lojistaNpc.row, 0);
  assert.equal(lojistaNpc.idleCol, 0);
  assert.equal(lojistaNpc.talkCol, 1);
  assert.equal(cidadaNpc.sheet, 'magix_npcs');
  assert.equal(cidadaNpc.row, 1);
  assert.equal(cidadaNpc.idleCol, 0);
  assert.equal(cidadaNpc.talkCol, 1);

  assert.equal(isPointWalkable(praca, cidadaNpc.x, cidadaNpc.y), true, 'Cidadã must stand in walkable plaza by fountain');

  // Shop interactable sits inside loja_magix behind the central counter and exposes all 4 required Magix shop items
  const shop = loja.interactables.find((it) => it.id === 'loja_magic_shop');
  assert.equal(shop?.kind, 'shop');
  assert.ok(findNearbyInteractable(loja, shop.x, shop.y)?.id === 'loja_magic_shop');
  assert.deepEqual(
    MAGIX_SHOP_CATALOG.map((it) => it.name),
    ['Poção de Vida', 'Éter de Magix', 'Elixir Completo', 'Amuleto Purificador']
  );

  // Citizen dialogue covers 3 Chaves de Luz, Floresta Negra, Fonte Rubra, and Alfea
  const citizen = praca.interactables.find((it) => it.id === 'magix_citizen_info');
  assert.equal(citizen?.kind, 'dialogue');
  assert.match(citizen?.text ?? '', /3 Chaves de Luz/);
  assert.match(citizen?.text ?? '', /Floresta Negra/);
  assert.match(citizen?.text ?? '', /Fonte Rubra/);
  assert.equal(findNearbyInteractable(praca, cidadaNpc.x, cidadaNpc.y)?.id, 'magix_citizen_info');
  // Must stay distinct from the central fountain rest point
  assert.equal(findNearbyInteractable(praca, 640, 452)?.id, 'magix_fountain_info');

  // Chroma-key check on 4x4 synthetic tile matching real sampled pixels from image_6e716347.png
  const rgba = new Uint8ClampedArray([
    // Row 0: pure/sampled #00FF00 background around all outer borders
    20, 251, 11, 255,   22, 250, 13, 255,   20, 251, 11, 255,   22, 250, 13, 255,
    // Row 1: background | cyan hair | aqua eye/hair | background
    20, 251, 11, 255,  116, 235, 215, 255, 121, 223, 237, 255,  22, 250, 13, 255,
    // Row 2: background | emerald potion glow | mint sparkle | background
    20, 251, 11, 255,   46, 104, 90, 255,  164, 202, 203, 255,  22, 250, 13, 255,
    // Row 3: bottom #00FF00 background
    20, 251, 11, 255,   22, 250, 13, 255,   20, 251, 11, 255,   22, 250, 13, 255,
  ]);
  applyGreenScreenTransformChromaKeyRgba(rgba, 4, 4);
  // Outer background stripped
  assert.equal(rgba[3], 0);
  assert.equal(rgba[(1 * 4 + 0) * 4 + 3], 0);
  assert.equal(rgba[(3 * 4 + 3) * 4 + 3], 0);
  // Cyan hair, aqua highlight, emerald potion glow, and mint sparkle remain 100% opaque
  assert.equal(rgba[(1 * 4 + 1) * 4 + 3], 255);
  assert.equal(rgba[(1 * 4 + 2) * 4 + 3], 255);
  assert.equal(rgba[(2 * 4 + 1) * 4 + 3], 255);
  assert.equal(rgba[(2 * 4 + 2) * 4 + 3], 255);
});

test('Magix monsters (Troll, Gargoyle, Corrupted Swamp Guardian) register 3x4 sheet, moss-green protection, gallery entries, and map patrols', () => {
  assert.match(MAGIX_MONSTERS_ASSETS.sheetUrl, /^\.\/assets\/aistudio\//);
  const sheetPath = toPublicPath(MAGIX_MONSTERS_ASSETS.sheetUrl);
  assert.equal(fs.existsSync(sheetPath), true, `Missing Magix monsters sheet: ${sheetPath}`);
  assert.ok(fs.statSync(sheetPath).size > 50_000);

  // Gallery/asset slots + unit factories with 3 skills each
  const troll = createTrollPantanoUnit();
  const garg = createGargulaTorreUnit();
  const boss = createGuardiaoPantanoUnit();
  for (const unit of [troll, garg, boss]) {
    assert.ok(CHARACTER_ASSETS[unit.templateId], `Missing CHARACTER_ASSETS slot for ${unit.templateId}`);
    assert.equal(unit.faction, 'enemy');
    assert.equal(unit.skills.length, 3);
    assert.ok(unit.title.length > 0);
  }
  assert.equal(boss.isBoss, true);

  // Map patrols & boss placement must all be walkable at t=0
  const forest = OVERWORLD_MAPS.floresta_negra;
  const tower = OVERWORLD_MAPS.torre_nebulosa;
  const forestTrolls = forest.monsters.filter((m) => m.kind === 'troll_pantano');
  const forestBoss = forest.monsters.find((m) => m.kind === 'guardiao_pantano');
  const towerGargs = tower.monsters.filter((m) => m.kind === 'gargula_torre');
  assert.ok(forestTrolls.length >= 2, 'Floresta Negra must have patrolling Swamp Trolls');
  assert.ok(forestBoss, 'Floresta Negra must have Corrupted Swamp Guardian boss');
  assert.equal(forestBoss.encounterTier, 'forest_boss');
  assert.ok(towerGargs.length >= 2, 'Torre Nebulosa must have patrolling Gargoyles');

  for (const m of [...forestTrolls, forestBoss, ...towerGargs]) {
    const map = m.kind === 'gargula_torre' ? tower : forest;
    assert.equal(
      isPointWalkable(map, m.baseX, m.baseY),
      true,
      `Monster ${m.id} (${m.baseX},${m.baseY}) must be walkable on ${map.id}`
    );
  }

  // Tactical encounter compositions
  const frUnits = createOverworldEncounterUnits('forest');
  assert.ok(frUnits.some((u) => u.templateId === 'troll_pantano'));
  const bossUnits = createOverworldEncounterUnits('forest_boss');
  assert.ok(bossUnits.some((u) => u.templateId === 'guardiao_pantano' && u.isBoss));
  assert.equal(bossUnits.filter((u) => u.templateId === 'troll_pantano').length, 2);
  const ctUnits = createOverworldEncounterUnits('cloud_tower');
  assert.equal(ctUnits.filter((u) => u.templateId === 'gargula_torre').length, 2);

  // Moss-green chroma safety test matching sampled pixels from image_a8a05cc0.png
  const rgba = new Uint8ClampedArray([
    22, 243, 15, 255,  24, 240, 15, 255,  26, 241, 15, 255,  29, 239, 16, 255,
    22, 243, 15, 255,  56, 168, 58, 255,  81, 123, 49, 255,  24, 240, 15, 255,
    22, 243, 15, 255,  24, 149, 19, 255, 100, 202, 103, 255, 24, 240, 15, 255,
    22, 243, 15, 255,  24, 240, 15, 255,  26, 241, 15, 255,  29, 239, 16, 255,
  ]);
  applyGreenScreenTransformChromaKeyRgba(rgba, 4, 4);
  assert.equal(rgba[3], 0);
  assert.equal(rgba[(3 * 4 + 3) * 4 + 3], 0);
  // Moss-green troll skin, hair, smoke aura, and treant foliage stay 100% opaque
  assert.equal(rgba[(1 * 4 + 1) * 4 + 3], 255);
  assert.equal(rgba[(1 * 4 + 2) * 4 + 3], 255);
  assert.equal(rgba[(2 * 4 + 1) * 4 + 3], 255);
  assert.equal(rgba[(2 * 4 + 2) * 4 + 3], 255);
});

test('Red Fountain interior and Magix Shop interior connect bidirectionally with chests, NPCs, and non-overlapping warps', () => {
  const patioRf = OVERWORLD_MAPS.fonte_rubra;
  const interiorRf = OVERWORLD_MAPS.interior_fonte_rubra;
  const pracaMagix = OVERWORLD_MAPS.praca_magix;
  const lojaMagix = OVERWORLD_MAPS.loja_magix;

  // Bidirectional warps
  assert.ok(patioRf.warps.some((w) => w.targetMap === 'interior_fonte_rubra'));
  assert.ok(interiorRf.warps.some((w) => w.targetMap === 'fonte_rubra'));
  assert.ok(pracaMagix.warps.some((w) => w.targetMap === 'loja_magix'));
  assert.ok(lojaMagix.warps.some((w) => w.targetMap === 'praca_magix'));

  // No warp spawns inside another warp zone
  for (const map of [patioRf, interiorRf, pracaMagix, lojaMagix]) {
    for (const w of map.warps) {
      const target = OVERWORLD_MAPS[w.targetMap];
      assert.equal(
        findTriggeredWarp(target, w.spawnX, w.spawnY),
        null,
        `Warp ${w.id} spawns inside another warp on ${target.id} at (${w.spawnX}, ${w.spawnY})`
      );
    }
  }

  // Sky & Brandon remain outside at Red Fountain; Timmy & Riven are inside with tactical tips
  assert.deepEqual(
    (patioRf.npcs ?? []).map((n) => n.name).sort(),
    ['Brandon', 'Sky']
  );
  assert.deepEqual(
    (interiorRf.npcs ?? []).map((n) => n.name).sort(),
    ['Riven', 'Timmy']
  );
  const timmyTip = interiorRf.interactables.find((it) => it.id === 'rf_timmy_tactics');
  const rivenTip = interiorRf.interactables.find((it) => it.id === 'rf_riven_tactics');
  assert.ok(timmyTip && /Físic|Mágic/i.test(timmyTip.text));
  assert.ok(rivenTip && /Especialistas|Arena/i.test(rivenTip.text));

  // Interactive chests exist in top-right of Red Fountain interior and bottom-right of Magix shop
  const rfChest = interiorRf.interactables.find((it) => it.kind === 'chest');
  const lojaChest = lojaMagix.interactables.find((it) => it.kind === 'chest');
  assert.ok(rfChest && rfChest.x > 1000 && rfChest.y < 360);
  assert.ok((rfChest.chestItems?.length ?? 0) >= 1);
  assert.ok(lojaChest && lojaChest.x > 1000 && lojaChest.y > 420);
  assert.ok((lojaChest.chestItems?.length ?? 0) >= 1);

  // Chest items stack properly
  let inv = [] as ReturnType<typeof addItemToInventory>;
  for (const chest of [rfChest, lojaChest]) {
    for (const ci of chest.chestItems ?? []) {
      const { quantity, ...def } = ci;
      inv = addItemToInventory(inv, def, quantity);
    }
  }
  assert.equal(inv.find((it) => it.id === 'pocao_vida')?.quantity, 2);
  assert.equal(inv.find((it) => it.id === 'eter_magix')?.quantity, 1);
  assert.equal(inv.find((it) => it.id === 'amuleto_purificador')?.quantity, 1);

  // Interior collisions block the central holographic table and shop counter
  assert.equal(isPointWalkable(interiorRf, 640, 390), false, 'Blue holographic table must block walking');
  assert.equal(isPointWalkable(lojaMagix, 640, 290), false, 'Magix shop counter must block walking');
  assert.equal(isPointWalkable(lojaMagix, 640, 420), true, 'Floor in front of Magix shop counter must be walkable');
});

test('Magix Plaza and Alfea Courtyard exits, sole dimensional portal, and stone street collisions match artwork', () => {
  const praca = OVERWORLD_MAPS.praca_magix;
  const patio = OVERWORLD_MAPS.patio_alfea;

  // Verify exact Magix Plaza exit orientations
  const toPark = praca.warps.find((w) => w.id === 'magix_to_park')!;
  const toLoja = praca.warps.find((w) => w.id === 'magix_to_loja')!;
  const toAlfea = praca.warps.find((w) => w.id === 'magix_to_alfea')!;
  const toFonte = praca.warps.find((w) => w.id === 'magix_to_fonte')!;
  const toFloresta = praca.warps.find((w) => w.id === 'magix_to_floresta')!;
  assert.equal(toPark.indicator, 'portal');
  assert.ok(toPark.x < 100, 'Blue dimensional portal must sit on west edge');
  assert.ok(toLoja.x > 300 && toLoja.x < 450 && toLoja.y < 230, 'Potion shop door must sit northwest');
  assert.equal(toAlfea.indicator, 'up');
  assert.equal(toFonte.indicator, 'right');
  assert.ok(toFonte.x > 1150, 'Red Fountain road must exit east edge');
  assert.equal(toFloresta.indicator, 'down');
  assert.ok(toFloresta.y > 600, 'Dark Forest road must exit south edge');

  // Verify Magix Plaza stone streets are 100% open while fountain, planters, and benches block
  assert.equal(isPointWalkable(praca, 640, 355), false, 'Central fountain must block');
  assert.equal(isPointWalkable(praca, 280, 280), false, 'NW horizontal planter must block');
  assert.equal(isPointWalkable(praca, 450, 495), false, 'SW curved planter must block');
  assert.equal(isPointWalkable(praca, 470, 244), false, 'NW plaza bench must block');
  assert.equal(isPointWalkable(praca, 280, 340), true, 'West stone street must be open');
  assert.equal(isPointWalkable(praca, 1000, 340), true, 'East stone street must be open');
  assert.equal(isPointWalkable(praca, 640, 210), true, 'North road to Alfea arch must be open');
  assert.equal(isPointWalkable(praca, 640, 560), true, 'South road to Dark Forest must be open');
  assert.equal(isPointWalkable(praca, 378, 222), true, 'Potion shop doorway must be walkable');

  // Verify Alfea Courtyard 4 exact exits and open trails
  const alfeaToMagix = patio.warps.find((w) => w.id === 'alfea_to_magix')!;
  const alfeaToSalao = patio.warps.find((w) => w.id === 'alfea_to_salao')!;
  const alfeaToFloresta = patio.warps.find((w) => w.id === 'alfea_to_floresta')!;
  const alfeaToFonte = patio.warps.find((w) => w.id === 'alfea_to_fonte')!;
  assert.equal(alfeaToMagix.indicator, 'down');
  assert.equal(alfeaToSalao.indicator, 'up');
  assert.equal(alfeaToFloresta.indicator, 'left');
  assert.equal(alfeaToFloresta.x, 0);
  assert.equal(alfeaToFonte.indicator, 'right');
  assert.ok(alfeaToFonte.x > 1050 && alfeaToFonte.y < 210);
  assert.equal(isPointWalkable(patio, 80, 390), true, 'West trail to Dark Forest must be walkable');
  assert.equal(isPointWalkable(patio, 1110, 260), true, 'East lane to golden gate must be walkable');
  assert.equal(isPointWalkable(patio, 1110, 190), true, 'East golden gate threshold must be walkable');

  // Sole cross-dimension connection must be parque_portal_tokyo <-> praca_magix
  const tokyoMaps = OVERWORLD_MAP_LIST.filter((m) => m.region === 'Tóquio');
  const crossDimWarps = tokyoMaps.flatMap((m) =>
    m.warps.filter((w) => OVERWORLD_MAPS[w.targetMap].region !== 'Tóquio').map((w) => `${m.id}->${w.targetMap}`)
  );
  assert.deepEqual(crossDimWarps, ['parque_portal_tokyo->praca_magix']);
});

test('Dark Forest, Red Fountain, and Cloud Tower exits, dynamic returns, and collisions match artworks', () => {
  // 1) Dark Forest: west cobblestone exit, east wooden bridge, lower wooden walkway, clearing, chest trail
  const forest = OVERWORLD_MAPS.floresta_negra;
  assert.equal(forest.warps.length, 2, 'Dark Forest should only have west return path and east bridge exit');
  const forestWest = forest.warps.find((w) => w.id === 'floresta_to_magix')!;
  const forestEast = forest.warps.find((w) => w.id === 'floresta_to_torre')!;
  assert.equal(forestWest.indicator, 'left');
  assert.equal(forestEast.indicator, 'right');
  assert.equal(isPointWalkable(forest, 640, 360), true, 'Dark Forest clearing must be walkable');
  assert.equal(isPointWalkable(forest, 740, 524), true, 'Lower horizontal wooden walkway must be walkable');
  assert.equal(isPointWalkable(forest, 910, 548), true, 'Lower diagonal wooden walkway ramp must be walkable');
  assert.equal(isPointWalkable(forest, 1010, 290), true, 'Right wooden bridge must be walkable');
  assert.equal(isPointWalkable(forest, 1010, 210), false, 'River north of wooden bridge must block');
  assert.equal(isPointWalkable(forest, 1010, 380), false, 'River south of wooden bridge must block');
  assert.equal(isPointWalkable(forest, 392, 162), true, 'NW chest trail must be walkable');

  // Dynamic west return: defaults to Magix, returns to Alfea if entered from Alfea
  assert.equal(resolveDynamicWarpDestination('floresta_negra', forestWest).targetMap, 'praca_magix');
  assert.equal(
    resolveDynamicWarpDestination('floresta_negra', forestWest, { floresta_negra: 'patio_alfea' }).targetMap,
    'patio_alfea'
  );

  // 2) Red Fountain: south metallic gate between red banners, NW fortress door, ship, dummies, free circular arena
  const fonte = OVERWORLD_MAPS.fonte_rubra;
  assert.equal(fonte.warps.length, 2, 'Red Fountain should have only south metallic gate and NW fortress door');
  const fonteSouth = fonte.warps.find((w) => w.id === 'fonte_to_magix')!;
  const fonteFortress = fonte.warps.find((w) => w.id === 'fonte_to_interior')!;
  assert.equal(fonteSouth.indicator, 'down');
  assert.ok(fonteSouth.y > 600, 'Red Fountain return gate must be at south edge');
  assert.equal(fonteFortress.indicator, 'up');
  assert.ok(fonteFortress.x < 360 && fonteFortress.y < 320, 'Fortress door must sit northwest');
  assert.equal(isPointWalkable(fonte, 640, 405), true, 'Circular arena center must be completely open');
  assert.equal(isPointWalkable(fonte, 640, 570), true, 'South courtyard arrival must be walkable');
  assert.equal(isPointWalkable(fonte, 1040, 260), false, 'Parked ship on right must block');
  assert.equal(isPointWalkable(fonte, 200, 615), false, 'Training dummies bottom-left must block');
  assert.equal(isPointWalkable(fonte, 275, 275), true, 'NW fortress stairs threshold must be walkable');
  assert.equal(resolveDynamicWarpDestination('fonte_rubra', fonteSouth).targetMap, 'praca_magix');
  assert.equal(
    resolveDynamicWarpDestination('fonte_rubra', fonteSouth, { fonte_rubra: 'patio_alfea' }).targetMap,
    'patio_alfea'
  );

  // 3) Cloud Tower: west stone bridge, top gargoyle double gate locked until 3 keys, cliffs/gargoyles/braziers blocked
  const tower = OVERWORLD_MAPS.torre_nebulosa;
  const towerWest = tower.warps.find((w) => w.id === 'torre_to_floresta')!;
  const towerGate = tower.warps.find((w) => w.id === 'torre_to_corredor')!;
  assert.equal(towerWest.indicator, 'left');
  assert.equal(towerWest.targetMap, 'floresta_negra');
  assert.equal(towerGate.indicator, 'up');
  assert.equal(towerGate.requiresCloudTowerUnsealed, true);
  assert.equal(isPointWalkable(tower, 180, 392), true, 'West stone bridge must be walkable');
  assert.equal(isPointWalkable(tower, 750, 405), true, 'Central courtyard must be walkable');
  assert.equal(isPointWalkable(tower, 750, 240, undefined, undefined, { cloudTowerUnsealed: false }), false, 'Sealed gate must block before 3 keys');
  assert.equal(isPointWalkable(tower, 750, 240, undefined, undefined, { cloudTowerUnsealed: true }), true, 'Unsealed gate must allow entry after 3 keys');
  assert.equal(isPointWalkable(tower, 640, 235), false, 'Left gargoyle statue must block');
  assert.equal(isPointWalkable(tower, 855, 235), false, 'Right gargoyle statue must block');
  assert.equal(isPointWalkable(tower, 595, 282), false, 'Purple brazier left of gate must block');
  assert.equal(isPointWalkable(tower, 902, 282), false, 'Purple brazier right of gate must block');
  assert.equal(isPointWalkable(tower, 180, 290), false, 'North cliff beside bridge must block');
  assert.equal(isPointWalkable(tower, 180, 490), false, 'South cliff beside bridge must block');
});
