import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { CHARACTER_ASSETS } from '../config/assetRegistry';
import { createTecnaCivilUnit } from './scenarios';
import { getSpeakerVoiceProfile } from '../audio/audioProfiles';

test('Tecna (Civil) assets are registered with 3x2 magenta directional layout and 2x2 navy portrait grid', () => {
  const slot = CHARACTER_ASSETS.tecna_civil;
  assert.ok(slot, 'CHARACTER_ASSETS.tecna_civil must exist');
  assert.equal(slot.spriteBundle?.layout, 'tecna_3x2_magenta');
  assert.ok(slot.spriteBundle?.sheet1Url, 'sheet1Url must be defined');
  assert.ok(slot.portraitGridUrl, 'portraitGridUrl must be defined');

  const sheetDiskPath = path.join('public', slot.spriteBundle!.sheet1Url.replace(/^\//, ''));
  const portraitDiskPath = path.join('public', slot.portraitGridUrl!.replace(/^\//, ''));
  assert.equal(fs.existsSync(sheetDiskPath), true, `Missing sprite sheet on disk: ${sheetDiskPath}`);
  assert.equal(fs.existsSync(portraitDiskPath), true, `Missing portrait sheet on disk: ${portraitDiskPath}`);
});

test('createTecnaCivilUnit and voice profile match Scene 4B and Character Gallery metadata', () => {
  const unit = createTecnaCivilUnit(5, 3);
  assert.equal(unit.templateId, 'tecna_civil');
  assert.equal(unit.name, 'Tecna (Civil)');
  assert.equal(unit.series, 'Winx');
  assert.equal(unit.faction, 'ally');

  const voice = getSpeakerVoiceProfile('tecna_civil');
  const winxVoice = getSpeakerVoiceProfile('tecna_winx');
  assert.equal(voice.pitchClass, 'mid');
  assert.equal(voice.baseFreqHz, winxVoice.baseFreqHz);
  assert.equal(voice.waveType, winxVoice.waveType);
});
