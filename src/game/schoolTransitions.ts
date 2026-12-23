import type { ExplorationSceneId, SavedExplorationSnapshot, SavedGameState } from './types';

export interface JuubanCutsceneProgressInput {
  juubanTeacherCutsceneDone?: boolean;
  scene?: ExplorationSceneId | null;
  classroomCompleted?: boolean;
  courtyardBentoDone?: boolean;
  darkPortalActive?: boolean;
  rooftopCompleted?: boolean;
  postRooftopActive?: boolean;
  crownMamoruMet?: boolean;
  crownSecretDoorOpen?: boolean;
  baseScanned?: boolean;
  ch4Act1Done?: boolean;
  isZenithBattle?: boolean;
  isRooftopBattle?: boolean;
  isCh4Scene1Battle?: boolean;
  ch4Scene1Completed?: boolean;
  mapId?: SavedGameState['mapId'];
}

const POST_ZENITH_SCENES: ReadonlySet<ExplorationSceneId> = new Set<ExplorationSceneId>([
  '3b_hall',
  '3b_corredor_1f',
  '3b_corredor_2f',
  '3c_patio',
  '3d_telhado',
  '3e_sala_aula',
  '5a_centro',
  '5b_crown',
  '5c_base',
  '4_1_telhado_noturno',
]);

/**
 * Identifies any campaign state that has already reached or passed the Zênite arc
 * (Scene 4B), Chapter 3 school free-roam, Crown arc, or Chapter 4+.
 */
export function isPostZenithProgress(input: JuubanCutsceneProgressInput | null | undefined): boolean {
  if (!input) return false;
  if (
    input.isZenithBattle ||
    input.isRooftopBattle ||
    input.isCh4Scene1Battle ||
    input.ch4Scene1Completed ||
    input.ch4Act1Done ||
    input.mapId === 'plataforma_zenite_battle' ||
    input.mapId === 'escola_telhado_battle' ||
    input.mapId === 'telhado_noturno_ch4'
  ) {
    return true;
  }
  if (
    input.classroomCompleted ||
    input.courtyardBentoDone ||
    input.darkPortalActive ||
    input.rooftopCompleted ||
    input.postRooftopActive ||
    input.crownMamoruMet ||
    input.crownSecretDoorOpen ||
    input.baseScanned
  ) {
    return true;
  }
  if (input.scene && POST_ZENITH_SCENES.has(input.scene)) {
    return true;
  }
  return false;
}

/**
 * Resolves the permanent `juubanTeacherCutsceneDone` flag, auto-migrating
 * legacy saves that are already post-Zênite (Scene 4B+) or Chapter 4+.
 */
export function resolveJuubanTeacherCutsceneDone(
  input: JuubanCutsceneProgressInput | null | undefined
): boolean {
  if (!input) return false;
  return Boolean(input.juubanTeacherCutsceneDone) || isPostZenithProgress(input);
}

/**
 * Returns true only when entering Juuban School / Classroom 3A should still play
 * the initial teacher scolding cutscene.
 */
export function shouldPlayJuubanTeacherCutscene(
  input: JuubanCutsceneProgressInput | null | undefined
): boolean {
  return !resolveJuubanTeacherCutsceneDone(input);
}

/**
 * Determines where walking through the Juuban School front gate (`2e_escola`) leads:
 * once the teacher cutscene is done or progress is post-Zênite, go straight to the
 * free-roam school hall (`3b_hall`) so the player can talk to Makoto and reach the Rooftop.
 */
export function resolveSchoolGateDestination(
  input: JuubanCutsceneProgressInput | null | undefined
): '3b_hall' | '3a_sala' {
  return resolveJuubanTeacherCutsceneDone(input) ? '3b_hall' : '3a_sala';
}

/**
 * Builds the normalized `juubanTeacherCutsceneDone` value from a full saved game record.
 */
export function deriveJuubanTeacherCutsceneDoneFromSave(
  save: Pick<
    SavedGameState,
    | 'juubanTeacherCutsceneDone'
    | 'isZenithBattle'
    | 'isRooftopBattle'
    | 'isCh4Scene1Battle'
    | 'ch4Scene1Completed'
    | 'mapId'
  >,
  exploration: Partial<SavedExplorationSnapshot> | null | undefined
): boolean {
  return resolveJuubanTeacherCutsceneDone({
    juubanTeacherCutsceneDone:
      Boolean(save.juubanTeacherCutsceneDone) || Boolean(exploration?.juubanTeacherCutsceneDone),
    isZenithBattle: save.isZenithBattle,
    isRooftopBattle: save.isRooftopBattle,
    isCh4Scene1Battle: save.isCh4Scene1Battle,
    ch4Scene1Completed: save.ch4Scene1Completed,
    mapId: save.mapId,
    scene: exploration?.scene,
    classroomCompleted: exploration?.classroomCompleted,
    courtyardBentoDone: exploration?.courtyardBentoDone,
    darkPortalActive: exploration?.darkPortalActive,
    rooftopCompleted: exploration?.rooftopCompleted,
    postRooftopActive: exploration?.postRooftopActive,
    crownMamoruMet: exploration?.crownMamoruMet,
    crownSecretDoorOpen: exploration?.crownSecretDoorOpen,
    baseScanned: exploration?.baseScanned,
    ch4Act1Done: exploration?.ch4Act1Done,
  });
}
