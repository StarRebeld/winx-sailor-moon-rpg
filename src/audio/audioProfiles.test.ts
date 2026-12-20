import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BGM_TRACKS,
  getSkillCastSfx,
  getSpeakerVoiceProfile,
  normalizeBgmMode,
  resolveBgmMode,
  shouldPlayDialogueBlip,
} from './audioProfiles';

test('resolves BGM mode across title, prologue, exploration, and tactical battle', () => {
  assert.equal(
    resolveBgmMode({
      screenState: 'title',
      battlePhase: 'player',
      explorationActive: false,
    }),
    'title_prologue'
  );
  assert.equal(
    resolveBgmMode({
      screenState: 'playing',
      battlePhase: 'prologue',
      explorationActive: false,
    }),
    'title_prologue'
  );
  assert.equal(
    resolveBgmMode({
      screenState: 'playing',
      battlePhase: 'chapter1_1a',
      explorationActive: true,
    }),
    'exploration'
  );
  assert.equal(
    resolveBgmMode({
      screenState: 'playing',
      battlePhase: 'chapter1_2c',
      explorationActive: true,
    }),
    'exploration'
  );
  assert.equal(
    resolveBgmMode({
      screenState: 'playing',
      battlePhase: 'player',
      explorationActive: false,
    }),
    'battle'
  );
  assert.equal(
    resolveBgmMode({
      screenState: 'paused',
      battlePhase: 'enemy',
      explorationActive: false,
    }),
    'battle'
  );
  assert.equal(normalizeBgmMode('title'), 'title_prologue');
});

test('assigns distinct high, mid, and low speaker voice pitch profiles', () => {
  const bunny = getSpeakerVoiceProfile('bunny_civil');
  const stella = getSpeakerVoiceProfile('stella_winx');
  const naru = getSpeakerVoiceProfile('npc_naru');
  const luna = getSpeakerVoiceProfile('luna');
  const vendor = getSpeakerVoiceProfile('npc_vendor');
  const beryl = getSpeakerVoiceProfile('beryl');

  assert.equal(bunny.pitchClass, 'high');
  assert.equal(stella.pitchClass, 'high');
  assert.equal(naru.pitchClass, 'mid');
  assert.equal(luna.pitchClass, 'mid');
  assert.equal(vendor.pitchClass, 'low');
  assert.equal(beryl.pitchClass, 'low');

  assert.ok(bunny.baseFreqHz > luna.baseFreqHz);
  assert.ok(luna.baseFreqHz > vendor.baseFreqHz);
  assert.ok(stella.baseFreqHz > beryl.baseFreqHz);
});

test('skips whitespace and punctuation for dialogue voice blips', () => {
  const text = 'Olá, ... Bunny!';
  assert.equal(shouldPlayDialogueBlip(text, 0, 2), true); // "Ol"
  assert.equal(shouldPlayDialogueBlip(text, 4, 8), false); // ", .."
  assert.equal(shouldPlayDialogueBlip(text, 8, 9), false); // " "
  assert.equal(shouldPlayDialogueBlip(text, 9, 11), true); // "Bu"
  assert.equal(shouldPlayDialogueBlip(text, 14, 15), false); // "!"
});

test('maps Sailor Moon and Stella skills to signature cast SFX', () => {
  assert.equal(getSkillCastSfx('sailor_moon'), 'moon_skill');
  assert.equal(getSkillCastSfx('stella_winx'), 'stella_skill');
  assert.equal(getSkillCastSfx('galaxia'), 'cast');
  assert.equal(getSkillCastSfx('icy'), 'cast');
});

test('all three procedural BGM scores contain valid non-empty layered tracks', () => {
  for (const mode of ['title_prologue', 'exploration', 'battle'] as const) {
    const score = BGM_TRACKS[mode];
    assert.equal(score.id, mode);
    assert.ok(score.stepMs > 120 && score.stepMs < 500);
    assert.ok(score.melody.length >= 32);
    assert.ok(score.harmony.length >= 16);
    assert.ok(score.bass.length >= 16);
    assert.ok(score.pulse.length >= 16);
    assert.ok(score.melody.some((f) => typeof f === 'number' && f > 100));
    assert.ok(score.bass.some((f) => typeof f === 'number' && f > 60));
  }
  // Battle tempo should feel brisker than exploration, which is brisker than celestial prologue
  assert.ok(BGM_TRACKS.battle.stepMs < BGM_TRACKS.exploration.stepMs);
  assert.ok(BGM_TRACKS.exploration.stepMs < BGM_TRACKS.title_prologue.stepMs);
});
