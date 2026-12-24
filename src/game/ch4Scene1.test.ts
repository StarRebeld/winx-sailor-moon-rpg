import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  CH4_SCENE1_ASSETS,
  CH4_SCENE2_ASSETS,
  CHARACTER_ASSETS,
  PROJECTILE_ASSETS,
} from '../config/assetRegistry';
import {
  applyCh4TurnStartTick,
  buildCh4Scene1Units,
  CH4_ACT1_WATCH_DIALOGUES,
  CH4_ACT2_PORTAL_DIALOGUES,
  CH4_ACT3_POSSESSION_DIALOGUES,
  CH4_ACT5_RESCUE_DIALOGUES,
  CH4_VFX_SEQUENCES,
  createBloomWinxUnit,
  createFloraWinxUnit,
  createKnutUnit,
  createMorgaUnit,
  createSailorVUnit,
  resolveCh4Scene1UnitSheetKey,
  TELHADO_NOTURNO_CH4_MAP,
} from './ch4Scene1';
import {
  computeJournalMissions,
  getUnlockedBestiaryIds,
  getUnlockedCharacterIds,
} from './journalData';
import { resolveSingleTargetStrike } from './tacticalCombat';
import { chooseEnemyAction, getEffectiveStats } from './tacticalLogic';

const OPTIONAL_CH4_VFX_KEYS = new Set([
  'sailorVVfxUrl',
  'bloomWinxVfxUrl',
  'floraWinxVfxUrl',
  'villainsCh4VfxUrl',
]);

test('Chapter 4 Scene 1 assets use relative ./assets/ URLs and required files exist on disk', () => {
  const entries = Object.entries(CH4_SCENE1_ASSETS);
  assert.ok(entries.length >= 27);
  for (const [key, url] of entries) {
    assert.equal(url.startsWith('./assets/'), true, `${key} must use relative ./assets/ path`);
    if (OPTIONAL_CH4_VFX_KEYS.has(key)) continue;
    const diskPath = path.join(process.cwd(), 'public', url.replace(/^\.\//, ''));
    assert.ok(fs.existsSync(diskPath), `Missing Ch4 asset ${key}: ${diskPath}`);
  }
});

test('Chapter 4 Scene 1 follows exact 5-act Mayumi Osaka & Tuxedo Mask script', () => {
  // Act 1: Sailor V & Artemis already on rooftop
  assert.equal(CH4_ACT1_WATCH_DIALOGUES[0].speakerId, 'sailor_v');
  assert.equal(CH4_ACT1_WATCH_DIALOGUES.some((l) => l.speakerId === 'artemis'), true);

  // Act 2: Portal opens -> Bloom & Flora Magic Winx chased by Knut
  assert.equal(CH4_ACT2_PORTAL_DIALOGUES.some((l) => l.pose === 'portal_open'), true);
  assert.equal(CH4_ACT2_PORTAL_DIALOGUES.some((l) => l.speakerId === 'bloom_winx'), true);
  assert.equal(CH4_ACT2_PORTAL_DIALOGUES.some((l) => l.speakerId === 'flora_winx'), true);
  assert.equal(
    CH4_ACT2_PORTAL_DIALOGUES.some((l) => l.speakerId === 'knut' && l.pose === 'knut_chase'),
    true
  );

  // Act 3: Mayumi Osaka dizzy -> Evil Seed strikes chest -> Morga -> Knut alliance
  const mayumiLine = CH4_ACT3_POSSESSION_DIALOGUES.find(
    (l) => l.speakerId === 'mayumi_osaka' && l.pose === 'mayumi_enter'
  );
  assert.ok(mayumiLine);
  assert.match(mayumiLine.text, /Onde estou\.\.\.\?/);
  assert.equal(
    CH4_ACT3_POSSESSION_DIALOGUES.some(
      (l) => l.speakerId === 'mayumi_osaka' && l.pose === 'evil_seed_strike' && l.portraitMood === 'damage'
    ),
    true
  );
  assert.equal(
    CH4_ACT3_POSSESSION_DIALOGUES.some((l) => l.speakerId === 'morga' && l.pose === 'morga_transform'),
    true
  );
  assert.equal(
    CH4_ACT3_POSSESSION_DIALOGUES.some((l) => l.speakerId === 'knut' && l.pose === 'knut_ally_morga'),
    true
  );

  // Act 5: Evil Seed escape -> Tuxedo Mask destroys with rose -> Mayumi saved & carried -> Tecna + Luna
  const poses = CH4_ACT5_RESCUE_DIALOGUES.map((l) => l.pose);
  assert.deepEqual(poses, [
    'evil_seed_escape',
    'tuxedo_appear_throw',
    'rose_purify',
    'mayumi_saved',
    'tuxedo_praise',
    'tuxedo_carry_exit',
    'tecna_fly_luna',
    'tecna_warn',
  ]);
});

test('Playable heroes have exclusive 4-skill kits, 0-MP basic attacks and Venus Love-Me Chain roots target', () => {
  const sv = createSailorVUnit();
  const bloom = createBloomWinxUnit();
  const flora = createFloraWinxUnit();

  for (const hero of [sv, bloom, flora]) {
    assert.equal(hero.skills.length, 4);
    assert.ok(hero.basicAttackName && hero.basicAttackName.length > 0);
  }
  const chainSkill = sv.skills.find((s) => s.id === 'sv_venus_love_me_chain')!;
  assert.ok(chainSkill);
  assert.equal(chainSkill.statusEffect?.id, 'root');
  assert.equal(chainSkill.statusEffect?.turns, 1);
  assert.equal(bloom.skills.some((s) => s.id === 'bloom_fire_shield'), true);
  assert.equal(bloom.skills.some((s) => s.id === 'bloom_dragon_fury'), true);
  assert.equal(flora.skills.some((s) => s.id === 'flora_binding_ivy'), true);
  assert.equal(flora.skills.some((s) => s.id === 'flora_petal_breeze'), true);
});

test('Knut is 100% melee with melee_rusher AI and charges toward allies', () => {
  const knut = createKnutUnit(6, 2);
  assert.equal(knut.aiProfile, 'melee_rusher');
  for (const sk of knut.skills) {
    assert.ok(sk.maxRange <= 1, `Knut skill ${sk.id} must be melee (maxRange <= 1)`);
  }
  const bloom = createBloomWinxUnit(2, 2);
  const decision = chooseEnemyAction(knut, [knut, bloom], TELHADO_NOTURNO_CH4_MAP);
  const distBefore = Math.abs(knut.x - bloom.x) + Math.abs(knut.y - bloom.y);
  const distAfter = Math.abs(decision.moveTo.x - bloom.x) + Math.abs(decision.moveTo.y - bloom.y);
  assert.ok(distAfter < distBefore, `Expected Knut to rush closer (${distBefore} -> ${distAfter})`);
});

test('Morga Raio Drenador heals 30% lifesteal and status effects apply expected stat modifiers', () => {
  const morga = { ...createMorgaUnit(4, 2), hp: 60 };
  const bloom = createBloomWinxUnit(2, 2);
  const drainSkill = morga.skills.find((s) => s.id === 'morga_drain_ray')!;
  assert.equal(drainSkill.lifestealPct, 30);

  const res = resolveSingleTargetStrike(
    [morga, bloom],
    morga,
    bloom,
    'skill',
    TELHADO_NOTURNO_CH4_MAP,
    drainSkill,
    () => 0.1,
    { disableRewards: true }
  );
  const nextMorga = res.nextUnits.find((u) => u.id === morga.id)!;
  assert.ok(nextMorga.hp > morga.hp, 'Morga must heal via 30% lifesteal on Raio Drenador');

  const chained = {
    ...bloom,
    statusEffects: [
      { id: 'love_chain' as const, label: 'Acorrentado', kind: 'debuff' as const, turnsRemaining: 1 },
    ],
  };
  assert.equal(getEffectiveStats(chained).mov, 0);

  const rooted = {
    ...bloom,
    statusEffects: [
      { id: 'root' as const, label: 'Enraizado', kind: 'debuff' as const, turnsRemaining: 1 },
    ],
  };
  assert.equal(getEffectiveStats(rooted).mov, 0);

  const shielded = {
    ...bloom,
    statusEffects: [
      { id: 'fire_shield' as const, label: 'Escudo de Fogo', kind: 'buff' as const, turnsRemaining: 2 },
    ],
  };
  const baseStats = getEffectiveStats(bloom);
  const shieldedStats = getEffectiveStats(shielded);
  assert.equal(shieldedStats.def, baseStats.def + 3);
  assert.equal(shieldedStats.res, baseStats.res + 6);
});

test('applyCh4TurnStartTick grants +10 MP regen and heals units with Flora regen buff', () => {
  const flora = {
    ...createFloraWinxUnit(),
    hp: 70,
    mp: 30,
    statusEffects: [
      { id: 'regen' as const, label: 'Regeneração', kind: 'buff' as const, turnsRemaining: 2 },
    ],
  };
  const { nextUnits, regenEvents } = applyCh4TurnStartTick([flora], 'ally');
  assert.equal(nextUnits[0].mp, 40);
  assert.equal(nextUnits[0].hp, 82);
  assert.equal(regenEvents.length, 1);
  assert.equal(regenEvents[0].amount, 12);
});

test('Journal unlocks all Chapter 4 Scene 1 entries including Mayumi Osaka', () => {
  const units = buildCh4Scene1Units();
  assert.equal(units.length, 7);

  const chars = getUnlockedCharacterIds({
    mode: 'exploration',
    scene: '4_1_telhado_noturno',
    ch4Scene1Completed: true,
  });
  for (const id of ['sailor_v', 'artemis', 'bloom_winx', 'flora_winx', 'tuxedo_mask', 'mayumi_osaka']) {
    assert.equal(chars.has(id), true, `Missing unlocked char: ${id}`);
  }

  const bestiary = getUnlockedBestiaryIds({
    mode: 'exploration',
    scene: '4_1_telhado_noturno',
    ch4Scene1Completed: true,
  });
  for (const id of ['morga', 'knut', 'dark_specter']) {
    assert.equal(bestiary.has(id), true, `Missing unlocked bestiary: ${id}`);
  }

  const missions = computeJournalMissions({
    mode: 'exploration',
    scene: '4_1_telhado_noturno',
    ch4Scene1Completed: false,
  });
  assert.match(missions.primary.chapterLabel, /Capítulo 4/);
});

test('All Chapter 4 Scene 1 skills map to valid 3×2 VFX sequences AND valid fallback sheets on disk', () => {
  const units = buildCh4Scene1Units();
  for (const unit of units) {
    for (const sk of unit.skills) {
      // 1. Check 3×2 sequence definition
      const seq = CH4_VFX_SEQUENCES[sk.id];
      assert.ok(seq, `Skill ${sk.id} missing 3×2 sequence in CH4_VFX_SEQUENCES`);
      assert.ok(seq.steps.length >= 1, `Sequence for ${sk.id} must have at least 1 step`);
      for (const st of seq.steps) {
        assert.ok(st.cellIndex >= 0 && st.cellIndex <= 5, `Invalid cellIndex ${st.cellIndex} in ${sk.id}`);
        assert.ok(st.endFrac > st.startFrac, `Invalid timing in ${sk.id}`);
      }

      // 2. Check fallback existing VFX sprite sheet exists on disk
      const spec = PROJECTILE_ASSETS[sk.projectileId];
      assert.ok(spec, `Skill ${sk.id} references missing projectileId "${sk.projectileId}"`);
      assert.ok(
        spec.processedEffectUrl,
        `Skill ${sk.id} projectile "${sk.projectileId}" must use an existing VFX sprite sheet`
      );
      const diskPath = path.join(
        process.cwd(),
        'public',
        spec.processedEffectUrl.replace(/^\.\//, '')
      );
      assert.ok(
        fs.existsSync(diskPath),
        `Missing VFX sheet file for ${sk.id} (${sk.projectileId}): ${diskPath}`
      );
    }
  }
});

test('Sailor V and Sailor Venus resolve to official combat and portrait sheets and never fall back to dark_specter', () => {
  assert.equal(resolveCh4Scene1UnitSheetKey('sailor_v'), 'sailor_v');
  assert.equal(resolveCh4Scene1UnitSheetKey('sailor_venus'), 'sailor_v');
  assert.equal(resolveCh4Scene1UnitSheetKey('sailor_v_explore'), 'sailor_v');
  assert.equal(resolveCh4Scene1UnitSheetKey('dark_specter'), 'dark_specter');
  assert.equal(resolveCh4Scene1UnitSheetKey('unknown_ally'), null);

  for (const venusAwakened of [false, true]) {
    const units = buildCh4Scene1Units(venusAwakened);
    const sailorUnit = units.find((u) => u.id === 'ch4_sailor_v');
    assert.ok(sailorUnit);
    assert.equal(resolveCh4Scene1UnitSheetKey(sailorUnit.templateId), 'sailor_v');
    assert.notEqual(resolveCh4Scene1UnitSheetKey(sailorUnit.templateId), 'dark_specter');
  }

  for (const id of ['sailor_v', 'sailor_venus'] as const) {
    const entry = CHARACTER_ASSETS[id];
    assert.ok(entry?.portraitGridUrl, `${id} missing portraitGridUrl`);
    assert.ok(entry?.spriteBundle?.sheet1Url, `${id} missing spriteBundle.sheet1Url`);
    assert.equal(entry.spriteBundle.sheet1Url, CH4_SCENE1_ASSETS.sailorVBattleUrl);
    assert.equal(entry.portraitGridUrl, CH4_SCENE1_ASSETS.sailorVPortraitsUrl);

    for (const url of [entry.spriteBundle.sheet1Url, entry.portraitGridUrl]) {
      const diskPath = path.join(process.cwd(), 'public', url.replace(/^\.\//, ''));
      assert.ok(fs.existsSync(diskPath), `Missing ${id} asset on disk: ${diskPath}`);
    }
  }

  assert.equal(CH4_SCENE2_ASSETS.sailorVenusBattleUrl, CH4_SCENE1_ASSETS.sailorVBattleUrl);
  assert.equal(CH4_SCENE2_ASSETS.sailorVenusPortraitsUrl, CH4_SCENE1_ASSETS.sailorVPortraitsUrl);
});
