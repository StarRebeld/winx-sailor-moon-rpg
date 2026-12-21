import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  PROJECTILE_ASSETS,
  UI_FRAME_DIARY_URL,
  UI_HUD_MEDALLIONS_2X2_URL,
} from '../config/assetRegistry';
import { resolveAssetUrl } from '../config/resolveAssetUrl';
import {
  CHAPTER_PACK_ORDER,
  getChapterPackForPhaseOrScene,
  getPreloadQueueOrder,
  resolveInitialChapterPack,
} from './chapterPreloader';
import type { SavedGameState } from './types';

test('GitHub Pages static hosting config: .nojekyll, vite base ./, and deploy.yml workflow', () => {
  const nojekyllPath = path.join(process.cwd(), 'public', '.nojekyll');
  assert.ok(fs.existsSync(nojekyllPath), 'public/.nojekyll must exist for GitHub Pages');

  const viteCfg = fs.readFileSync(path.join(process.cwd(), 'vite.config.ts'), 'utf8');
  assert.match(viteCfg, /base:\s*['"]\.\/['"]/);

  const workflowPath = path.join(process.cwd(), '.github', 'workflows', 'deploy.yml');
  const workflow = fs.readFileSync(workflowPath, 'utf8');
  assert.match(workflow, /workflow_dispatch/);
  assert.match(workflow, /branches:\s*\[main\]/);
  assert.match(workflow, /contents:\s*read/);
  assert.match(workflow, /pages:\s*write/);
  assert.match(workflow, /id-token:\s*write/);
  assert.match(workflow, /node-version:\s*20/);
  assert.match(workflow, /cache:\s*['"]npm['"]/);
  assert.match(workflow, /npx tsc --noEmit/);
  assert.match(workflow, /npm run build/);
  assert.match(workflow, /actions\/upload-pages-artifact@v3/);
  assert.match(workflow, /actions\/deploy-pages@v4/);
});

test('resolveAssetUrl emits relative ./ paths and assetRegistry contains zero leading-slash URLs', () => {
  assert.equal(resolveAssetUrl('assets/aistudio/foo.png'), './assets/aistudio/foo.png');
  assert.equal(resolveAssetUrl('/assets/aistudio/foo.png'), './assets/aistudio/foo.png');

  assert.equal(UI_FRAME_DIARY_URL.startsWith('./assets/'), true);
  assert.equal(UI_HUD_MEDALLIONS_2X2_URL.startsWith('./assets/'), true);

  for (const proj of Object.values(PROJECTILE_ASSETS)) {
    if (proj.processedEffectUrl) {
      assert.equal(
        proj.processedEffectUrl.startsWith('/'),
        false,
        `Projectile ${proj.id} URL must be relative, got ${proj.processedEffectUrl}`
      );
      assert.equal(proj.processedEffectUrl.startsWith('./assets/'), true);
    }
  }
});

test('Chapter lazy preloader prioritizes saved chapter (or prologue) and queues all 6 packs uniquely', () => {
  assert.equal(resolveInitialChapterPack(null), 'prologue');
  assert.equal(resolveInitialChapterPack(undefined), 'prologue');

  const fakeSaved = (overrides: Partial<SavedGameState>): SavedGameState => ({
    version: 2,
    savedAt: Date.now(),
    turnNumber: 1,
    phase: 'player',
    prologueCompleted: true,
    isPrologueBattle: false,
    mapId: 'salao_dourado',
    units: [],
    metrics: { turns: 1, damageDealt: 0, skillsCast: 0, enemiesDefeated: 0 },
    ...overrides,
  });

  assert.equal(
    resolveInitialChapterPack(fakeSaved({ isPrologueBattle: true })),
    'prologue'
  );
  assert.equal(
    resolveInitialChapterPack(
      fakeSaved({ exploration: { scene: '1a_quarto', bunnyOutfit: 'pajama', bunnyPos: { x: 0, y: 0, dir: 'down' }, toastPickedUp: false, talkedToMom: false } })
    ),
    'ch1_part1'
  );
  assert.equal(
    resolveInitialChapterPack(fakeSaved({ isTokyoBattle: true })),
    'ch1_part2'
  );
  assert.equal(
    resolveInitialChapterPack(fakeSaved({ isZenithBattle: true })),
    'ch2_zenith'
  );
  assert.equal(
    resolveInitialChapterPack(fakeSaved({ isRooftopBattle: true })),
    'ch3_school'
  );
  assert.equal(
    resolveInitialChapterPack(
      fakeSaved({ exploration: { scene: '5b_crown', bunnyOutfit: 'uniform', bunnyPos: { x: 0, y: 0, dir: 'down' }, toastPickedUp: true, talkedToMom: true } })
    ),
    'ch3_crown'
  );

  assert.equal(getChapterPackForPhaseOrScene('player', '5b_crown'), 'ch3_crown');
  assert.equal(getChapterPackForPhaseOrScene('player', '3d_telhado'), 'ch3_school');
  assert.equal(getChapterPackForPhaseOrScene('player', '2d_praca'), 'ch1_part2');

  const queue = getPreloadQueueOrder('ch2_zenith');
  assert.equal(queue[0], 'ch2_zenith');
  assert.equal(queue.length, CHAPTER_PACK_ORDER.length);
  assert.equal(new Set(queue).size, CHAPTER_PACK_ORDER.length);
});
