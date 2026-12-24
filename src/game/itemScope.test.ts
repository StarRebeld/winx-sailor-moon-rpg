import assert from 'node:assert/strict';
import test from 'node:test';
import {
  applyItemToPartyResult,
  getBattleItemRangeTag,
  getBattleItemTargets,
  isAllyInBattleItemRange,
} from './itemScope';

test('battle item range allows ONLY self and orthogonally adjacent living allies (Manhattan <= 1)', () => {
  const actor = { id: 'u_self', x: 3, y: 2, hp: 50, faction: 'ally' };
  const orthoN = { id: 'u_n', x: 3, y: 1, hp: 50, faction: 'ally' };
  const orthoE = { id: 'u_e', x: 4, y: 2, hp: 50, faction: 'ally' };
  const diag = { id: 'u_diag', x: 4, y: 3, hp: 50, faction: 'ally' };
  const far = { id: 'u_far', x: 5, y: 2, hp: 50, faction: 'ally' };
  const deadAdj = { id: 'u_dead', x: 2, y: 2, hp: 0, faction: 'ally' };

  assert.equal(isAllyInBattleItemRange(actor, actor), true);
  assert.equal(isAllyInBattleItemRange(actor, orthoN), true);
  assert.equal(isAllyInBattleItemRange(actor, orthoE), true);
  assert.equal(isAllyInBattleItemRange(actor, diag), false, 'Diagonals (Manhattan 2) must be blocked');
  assert.equal(isAllyInBattleItemRange(actor, far), false, 'Distant allies must be blocked');
  assert.equal(isAllyInBattleItemRange(actor, deadAdj), false, 'Defeated allies cannot receive items');

  const valid = getBattleItemTargets([actor, orthoN, orthoE, diag, far, deadAdj], actor);
  assert.deepEqual(
    valid.map((u) => u.id),
    ['u_self', 'u_n', 'u_e']
  );

  assert.equal(getBattleItemRangeTag(actor, actor), 'Você');
  assert.equal(getBattleItemRangeTag(actor, orthoN), 'Adjacente');
  assert.equal(getBattleItemRangeTag(actor, diag), 'Fora de alcance');
});

test('applyItemToPartyResult applies consumables to all unlocked party members simultaneously', () => {
  const party = [
    { id: 'moon', hp: 60, maxHp: 100 },
    { id: 'bloom', hp: 40, maxHp: 100 },
    { id: 'flora', hp: 100, maxHp: 100 },
  ];
  const { nextMembers, summary } = applyItemToPartyResult(party, (m) => {
    const healedHp = Math.min(35, m.maxHp - m.hp);
    return {
      unit: { ...m, hp: m.hp + healedHp },
      healedHp,
      healedMp: 0,
      purifiedCount: 0,
    };
  });
  assert.equal(nextMembers[0].hp, 95);
  assert.equal(nextMembers[1].hp, 75);
  assert.equal(nextMembers[2].hp, 100);
  assert.equal(summary.appliedCount, 2);
  assert.equal(summary.totalHealedHp, 70);
});
