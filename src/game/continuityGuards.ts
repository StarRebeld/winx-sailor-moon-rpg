import type { SavedExplorationSnapshot } from './types';

export interface StoryContinuityFlags {
  classroomCompleted: boolean;
  courtyardBentoDone: boolean;
  darkPortalActive: boolean;
  rooftopCompleted: boolean;
}

/**
 * Fliperama Crown interior only unlocks after completing the Juuban School Rooftop arc.
 */
export function canEnterCrownArcade(flags: Pick<StoryContinuityFlags, 'rooftopCompleted'>): boolean {
  return Boolean(flags.rooftopCompleted);
}

/**
 * The Rooftop confrontation (Scene 5C) requires:
 * classroom concluded + talked to Makoto in the courtyard + dark portal active + rooftop not yet completed.
 */
export function shouldTriggerRooftopBattle(flags: StoryContinuityFlags): boolean {
  return Boolean(
    flags.classroomCompleted &&
      flags.courtyardBentoDone &&
      flags.darkPortalActive &&
      !flags.rooftopCompleted
  );
}

/**
 * Makoto stays in the courtyard only until the Rooftop arc is finished.
 */
export function shouldShowCourtyardMakoto(
  flags: Pick<StoryContinuityFlags, 'rooftopCompleted'>
): boolean {
  return !flags.rooftopCompleted;
}

/**
 * The dark portal inside the school only renders when the full narrative prerequisite is met
 * and the rooftop battle hasn't been completed yet.
 */
export function shouldShowSchoolDarkPortal(flags: StoryContinuityFlags): boolean {
  return Boolean(
    flags.classroomCompleted &&
      flags.courtyardBentoDone &&
      flags.darkPortalActive &&
      !flags.rooftopCompleted
  );
}

/**
 * Backwards-compatible derivation of continuity flags from old or new saves.
 * Legacy saves already past the classroom (school halls, courtyard, rooftop, Crown arc)
 * infer classroomCompleted = true so players are never soft-locked.
 */
export function normalizeContinuityFlagsFromSave(
  snap: Partial<SavedExplorationSnapshot> | null | undefined
): StoryContinuityFlags {
  if (!snap) {
    return {
      classroomCompleted: false,
      courtyardBentoDone: false,
      darkPortalActive: false,
      rooftopCompleted: false,
    };
  }
  const scene = snap.scene;
  const inCrownArc = scene === '5a_centro' || scene === '5b_crown' || scene === '5c_base';
  const rooftopCompleted = Boolean(
    snap.rooftopCompleted ?? snap.postRooftopActive ?? false
  );
  const courtyardBentoDone = Boolean(snap.courtyardBentoDone);
  const pastClassroomScene =
    scene === '3b_hall' ||
    scene === '3b_corredor_1f' ||
    scene === '3b_corredor_2f' ||
    scene === '3c_patio' ||
    scene === '3d_telhado' ||
    inCrownArc;
  const classroomCompleted = Boolean(
    snap.classroomCompleted ?? (pastClassroomScene || courtyardBentoDone || rooftopCompleted)
  );
  const darkPortalActive = Boolean(snap.darkPortalActive) && !rooftopCompleted;
  return {
    classroomCompleted,
    courtyardBentoDone,
    darkPortalActive,
    rooftopCompleted,
  };
}
