import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BGM_TRACKS,
  getElementalSkillSfx,
  getSkillCastSfx,
  getSkillSpecificSfx,
  getSpeakerVoiceProfile,
  normalizeBgmMode,
  resolveBgmMode,
  resolveOverworldBgmMode,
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
  assert.equal(
    resolveBgmMode({
      screenState: 'playing',
      battlePhase: 'chapter3_school',
      explorationActive: true,
      explorationScene: '3b_hall',
    }),
    'juuban_school'
  );
  assert.equal(
    resolveBgmMode({
      screenState: 'playing',
      battlePhase: 'chapter3_school',
      explorationActive: true,
      explorationScene: '3d_telhado',
      darkPortalActive: true,
    }),
    'rooftop_crisis'
  );
  assert.equal(
    resolveBgmMode({
      screenState: 'playing',
      battlePhase: 'chapter4_crown',
      explorationActive: true,
      explorationScene: '5b_crown',
    }),
    'crown_arcade'
  );
  assert.equal(
    resolveBgmMode({
      screenState: 'playing',
      battlePhase: 'player',
      explorationActive: false,
      isRooftopBattle: true,
    }),
    'rooftop_crisis'
  );
  assert.equal(
    resolveBgmMode({
      screenState: 'playing',
      battlePhase: 'enemy',
      explorationActive: false,
      isBossBattle: true,
    }),
    'tactical_boss'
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

test('maps Sailor Moon, Stella, Jupiter, and Darcy skills to signature cast SFX', () => {
  assert.equal(getSkillCastSfx('sailor_moon'), 'moon_skill');
  assert.equal(getSkillCastSfx('stella_winx'), 'stella_skill');
  assert.equal(getSkillCastSfx('sailor_jupiter'), 'jupiter_thunder');
  assert.equal(getSkillCastSfx('darcy'), 'darcy_illusion');
  assert.equal(getSkillSpecificSfx('sailor_jupiter', 'jupiter_trovao'), 'jupiter_thunder');
  assert.equal(getSkillSpecificSfx('darcy', 'darcy_ilusao'), 'darcy_illusion');
  assert.equal(getSkillCastSfx('galaxia'), 'cast');
  assert.equal(getSkillCastSfx('icy'), 'cast');
});

test('all eleven procedural BGM scores contain valid non-empty layered tracks', () => {
  for (const mode of [
    'title_prologue',
    'exploration',
    'juuban_school',
    'crown_arcade',
    'hikawa_temple',
    'alfea_magix',
    'red_fountain',
    'dark_tower',
    'battle',
    'rooftop_crisis',
    'tactical_boss',
  ] as const) {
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
  // Battle and boss tempos should feel brisker than exploration/school themes
  assert.ok(BGM_TRACKS.rooftop_crisis.stepMs < BGM_TRACKS.juuban_school.stepMs);
  assert.ok(BGM_TRACKS.tactical_boss.stepMs < BGM_TRACKS.battle.stepMs);
  assert.ok(BGM_TRACKS.battle.stepMs < BGM_TRACKS.exploration.stepMs);
  assert.ok(BGM_TRACKS.exploration.stepMs < BGM_TRACKS.title_prologue.stepMs);
});

test('resolves overworld BGM mode for all 17 maps, normal battles, and boss battles', () => {
  assert.equal(resolveOverworldBgmMode('templo_hikawa'), 'hikawa_temple');
  for (const mapId of [
    'patio_alfea',
    'salao_alfea',
    'escritorio_faragonda',
    'dormitorio_winx',
    'sala_pocoes_alfea',
    'praca_magix',
    'loja_magix',
  ]) {
    assert.equal(resolveOverworldBgmMode(mapId), 'alfea_magix');
  }
  for (const mapId of ['fonte_rubra', 'interior_fonte_rubra']) {
    assert.equal(resolveOverworldBgmMode(mapId), 'red_fountain');
  }
  for (const mapId of [
    'floresta_negra',
    'torre_nebulosa',
    'corredor_torre_nebulosa',
    'coracao_torre_nebulosa',
    'laboratorio_torre_nebulosa',
  ]) {
    assert.equal(resolveOverworldBgmMode(mapId), 'dark_tower');
  }
  for (const mapId of ['ruas_juuban', 'parque_portal_tokyo']) {
    assert.equal(resolveOverworldBgmMode(mapId), 'exploration');
  }
  assert.equal(resolveOverworldBgmMode('praca_magix', true, false), 'battle');
  assert.equal(resolveOverworldBgmMode('coracao_torre_nebulosa', true, true), 'tactical_boss');
});

test('maps skills to all six elemental 16-bit SFX families and heal', () => {
  assert.equal(getElementalSkillSfx(null, 'brandon'), 'skill_physical');
  assert.equal(
    getElementalSkillSfx({ id: 'moon_heal', type: 'heal', name: 'Cura Lunar' }, 'sailor_moon'),
    'heal'
  );
  assert.equal(
    getElementalSkillSfx({ id: 'bloom_fogo', name: 'Chama do Dragão' }, 'bloom_winx'),
    'skill_fire_light'
  );
  assert.equal(
    getElementalSkillSfx({ id: 'stella_raio_solaria', name: 'Raio Solar' }, 'stella_winx'),
    'skill_fire_light'
  );
  assert.equal(
    getElementalSkillSfx({ id: 'icy_gelo', name: 'Lança de Gelo' }, 'icy'),
    'skill_water_ice'
  );
  assert.equal(
    getElementalSkillSfx({ id: 'mercury_agua', name: 'Névoa de Água' }, 'sailor_mercury'),
    'skill_water_ice'
  );
  assert.equal(
    getElementalSkillSfx({ id: 'jupiter_trovao', name: 'Trovão Supremo' }, 'sailor_jupiter'),
    'skill_thunder_tech'
  );
  assert.equal(
    getElementalSkillSfx({ id: 'tecna_pem', name: 'Pulso Laser' }, 'tecna_winx'),
    'skill_thunder_tech'
  );
  assert.equal(
    getElementalSkillSfx({ id: 'musa_onda', name: 'Sinfonia Sonora' }, 'musa_winx'),
    'skill_music_nature'
  );
  assert.equal(
    getElementalSkillSfx({ id: 'flora_petalas', name: 'Pétalas de Hera' }, 'flora_winx'),
    'skill_music_nature'
  );
  assert.equal(
    getElementalSkillSfx({ id: 'darcy_ilusao', name: 'Esfera Sombria' }, 'darcy'),
    'skill_shadow'
  );
  assert.equal(
    getElementalSkillSfx({ id: 'sky_golpe', name: 'Corte de Espada' }, 'sky'),
    'skill_physical'
  );
});
