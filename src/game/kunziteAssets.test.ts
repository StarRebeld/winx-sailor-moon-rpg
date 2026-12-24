import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { KUNZITE_ASSETS } from '../config/assetRegistry';
import { createKunziteUnit } from './chapter7';
import {
  KUNZITE_BASIC_ATTACK,
  KUNZITE_PORTRAIT_CELL_INDEX,
  KUNZITE_SKILLS,
  resolveKunziteCombatFrameIndex,
  resolveKunzitePoseSequenceForSkill,
  resolveKunziteVfxMeta,
} from './kunziteAssets';
import { getEffectiveStats } from './tacticalLogic';

test('Kunzite 4×4 sprite sheet e folha VFX 4×4 existem no disco com caminhos corretos', () => {
  const spriteRel = KUNZITE_ASSETS.spriteSheetUrl.replace(/^\.\//, '');
  const vfxRel = KUNZITE_ASSETS.vfxSheetUrl.replace(/^\.\//, '');
  assert.ok(fs.existsSync(path.join('public', spriteRel)), `Faltando sprite: ${spriteRel}`);
  assert.ok(fs.existsSync(path.join('public', vfxRel)), `Faltando VFX: ${vfxRel}`);
  assert.equal(KUNZITE_PORTRAIT_CELL_INDEX, 15);
});

test('Kunzite mapeia todas as poses das 4 linhas (idle, movimento, ações, dano, derrotado)', () => {
  assert.equal(resolveKunziteCombatFrameIndex('idle', 0), 0);
  assert.equal(resolveKunziteCombatFrameIndex('idle', 0.25), 1);
  assert.equal(resolveKunziteCombatFrameIndex('idle', 0.5), 2);
  assert.equal(resolveKunziteCombatFrameIndex('idle', 0.75), 3);

  assert.equal(resolveKunziteCombatFrameIndex('walk', 0), 4);
  assert.equal(resolveKunziteCombatFrameIndex('walk', 0.14), 5);
  assert.equal(resolveKunziteCombatFrameIndex('walk', 0.27), 6);
  assert.equal(resolveKunziteCombatFrameIndex('walk', 0.41), 7);

  assert.equal(resolveKunziteCombatFrameIndex('cast_orb'), 8);
  assert.equal(resolveKunziteCombatFrameIndex('guard'), 9);
  assert.equal(resolveKunziteCombatFrameIndex('slash'), 10);
  assert.equal(resolveKunziteCombatFrameIndex('shot'), 11);

  assert.equal(resolveKunziteCombatFrameIndex('damage'), 12);
  assert.equal(resolveKunziteCombatFrameIndex('defeat'), 13);
});

test('Kunzite possui ataque básico Corte Prateado, 4 skills oficiais, VFX e debuffs corretos', () => {
  assert.equal(KUNZITE_BASIC_ATTACK.name, 'Corte Prateado');
  assert.equal(KUNZITE_BASIC_ATTACK.mpCost, 0);
  assert.equal(KUNZITE_BASIC_ATTACK.minRange, 1);
  assert.equal(KUNZITE_BASIC_ATTACK.maxRange, 1);
  assert.equal(KUNZITE_BASIC_ATTACK.damageKind, 'physical');
  assert.deepEqual(resolveKunzitePoseSequenceForSkill(KUNZITE_BASIC_ATTACK.id), ['slash']);

  assert.equal(KUNZITE_SKILLS.length, 4);

  const [s1, s2, s3, s4] = KUNZITE_SKILLS;
  // Skill 1 (15 MP): Lâmina de Luz Sombria (linha reta 3, mágico, empurrão 1, VFX Linha 1)
  assert.equal(s1.name, 'Lâmina de Luz Sombria');
  assert.equal(s1.mpCost, 15);
  assert.equal(s1.aoeShape, 'line');
  assert.equal(s1.aoeLength, 3);
  assert.equal(s1.knockbackTiles, 1);
  assert.equal(s1.damageKind, 'magical');
  assert.deepEqual(resolveKunzitePoseSequenceForSkill(s1.id), ['slash']);
  assert.equal(resolveKunziteVfxMeta(s1.id)?.row, 0);

  // Skill 2 (20 MP): Esfera do Reino das Trevas (alc 2–4, mágico + debuff ATQ 2t, VFX Linha 2)
  assert.equal(s2.name, 'Esfera do Reino das Trevas');
  assert.equal(s2.mpCost, 20);
  assert.equal(s2.minRange, 2);
  assert.equal(s2.maxRange, 4);
  assert.equal(s2.damageKind, 'magical');
  assert.equal(s2.statusEffect?.id, 'atk_down_20');
  assert.equal(s2.statusEffect?.turns, 2);
  assert.deepEqual(resolveKunzitePoseSequenceForSkill(s2.id), ['cast_orb']);
  assert.equal(resolveKunziteVfxMeta(s2.id)?.row, 1);

  // Skill 3 (25 MP): Prisão de Cristal Negro (alc 2–3, mágico + crystal_prison MOV=0 1t, VFX Linha 3)
  assert.equal(s3.name, 'Prisão de Cristal Negro');
  assert.equal(s3.mpCost, 25);
  assert.equal(s3.minRange, 2);
  assert.equal(s3.maxRange, 3);
  assert.equal(s3.damageKind, 'magical');
  assert.equal(s3.statusEffect?.id, 'crystal_prison');
  assert.equal(s3.statusEffect?.turns, 1);
  assert.deepEqual(resolveKunzitePoseSequenceForSkill(s3.id), ['shot']);
  assert.equal(resolveKunziteVfxMeta(s3.id)?.row, 2);

  // Skill 4 (35 MP): Tempestade de Lâminas Celestiais (alc 2–3 cruz '+', hit-stop + shake, Frame 0 -> Frame 3, VFX Linha 4)
  assert.equal(s4.name, 'Tempestade de Lâminas Celestiais');
  assert.equal(s4.mpCost, 35);
  assert.equal(s4.minRange, 2);
  assert.equal(s4.maxRange, 3);
  assert.equal(s4.aoeShape, 'cross');
  assert.equal(s4.isSupreme, true);
  assert.equal(s4.damageKind, 'magical');
  assert.deepEqual(resolveKunzitePoseSequenceForSkill(s4.id), ['cast_orb', 'shot']);
  assert.equal(resolveKunziteVfxMeta(s4.id)?.row, 3);
  assert.equal(resolveKunziteVfxMeta(s4.id)?.hitJuice, 'supreme');

  // Verify getEffectiveStats applies atk_down_20 (-20% ATK), mov_down_2 (-2 MOV) and crystal_prison (MOV = 0)
  const kunzite = createKunziteUnit();
  const debuffed = getEffectiveStats({
    ...kunzite,
    atk: 30,
    mov: 4,
    statusEffects: [
      { id: 'atk_down_20', label: 'ATQ −20%', kind: 'debuff', turnsRemaining: 2 },
      { id: 'mov_down_2', label: '−2 MOV', kind: 'debuff', turnsRemaining: 1 },
    ],
  });
  assert.equal(debuffed.atk, 24);
  assert.equal(debuffed.mov, 2);

  const imprisoned = getEffectiveStats({
    ...kunzite,
    mov: 4,
    statusEffects: [
      { id: 'crystal_prison', label: 'Prisão de Cristal (MOV=0)', kind: 'debuff', turnsRemaining: 1 },
    ],
  });
  assert.equal(imprisoned.mov, 0);
});
