import type {
  AdaptiveState,
  ChapterId,
  PacingMode,
  PacingTier,
  SaveState,
  SrsSkillId,
  TaskDef
} from '../types';

export type ChapterGroup = 1 | 2 | 3 | 4 | 5 | 6;

export interface PacingProfile {
  mode: PacingMode;
  tier: PacingTier;
  /** 0..100 integer representing current support intensity */
  loadPct: number;
  ico: string;
  label: string;
  shortDesc: string;
  /** Additional fresh drills appended after a task with errors/friction (0..2, plus chapter follow-up -> max 3 total) */
  extraAfterFriction: number;
  /** In forced 'intensive' mode, sprinkle an extra drill even on clean milestone tasks */
  extraOnCleanMilestone: number;
  /** Multiplier applied to SRS review intervals (1.0 = standard, 0.72 = tighter, 0.52 = intensive) */
  srsScale: number;
}

export interface AdaptiveUpdateResult {
  prevTier: PacingTier;
  nextTier: PacingTier;
  tierChanged: boolean;
  improved: boolean;
  loadPct: number;
  banner: string | null;
}

export function createDefaultAdaptiveState(): AdaptiveState {
  return {
    mode: 'auto',
    globalLoad: 0.12,
    chapterLoad: {},
    cleanStreak: 0,
    extraSolved: 0,
    drillSeed: 0
  };
}

export function chapterIdToGroup(id: ChapterId): ChapterGroup {
  if (id === 'ch02' || id === 'ch02b') return 2;
  if (id === 'ch03') return 3;
  if (id === 'ch04') return 4;
  if (id === 'ch05' || id === 'ch05b') return 5;
  if (id === 'ch06') return 6;
  return 1;
}

function clamp01(x: number): number {
  return Math.max(0, Math.min(1, Math.round(x * 1000) / 1000));
}

/**
 * Compute effective support load (0..1) for a specific chapter group or globally.
 * Topic independence: if a student struggles in Chapter 1 (fractions) but performs
 * well in Chapter 2 (geometry), Chapter 2 stays fast instead of being penalized!
 */
export function getEffectiveLoad(st: SaveState, group?: ChapterGroup): number {
  const ad = st.adaptive || createDefaultAdaptiveState();
  if (ad.mode === 'compact') return 0.05;

  const gLoad = clamp01(typeof ad.globalLoad === 'number' ? ad.globalLoad : 0.12);
  let blended = gLoad;
  if (group !== undefined) {
    const chVal = ad.chapterLoad?.[group];
    if (typeof chVal === 'number') {
      // 70% chapter-specific signal + 30% global signal
      blended = clamp01(chVal * 0.70 + gLoad * 0.30);
    } else {
      // Fresh chapter starts gently aware (40% of global load), never stuck in intensive
      blended = clamp01(gLoad * 0.40);
    }
  }

  if (ad.mode === 'intensive') {
    return Math.max(0.75, blended);
  }
  return blended;
}

export function getPacingProfile(st: SaveState, group?: ChapterGroup): PacingProfile {
  const ad = st.adaptive || createDefaultAdaptiveState();
  const load = getEffectiveLoad(st, group);
  const loadPct = Math.round(load * 100);

  if (load > 0.60) {
    return {
      mode: ad.mode,
      tier: 'intensiv',
      loadPct,
      ico: '🔥',
      label: 'Intensiv-Training',
      shortDesc: 'Bis zu +3 gezielte Festigungs-Aufgaben & engere Erinnerungskarten (1→2→3→6 T)',
      extraAfterFriction: 2,
      extraOnCleanMilestone: ad.mode === 'intensive' ? 1 : 0,
      srsScale: 0.52
    };
  }
  if (load > 0.25) {
    return {
      mode: ad.mode,
      tier: 'festigend',
      loadPct,
      ico: '🌱',
      label: 'Sicher festigen',
      shortDesc: '+1 bis +2 frische Übungsrunden nach Fehlern & kompaktere Erinnerungskarten',
      extraAfterFriction: 1,
      extraOnCleanMilestone: 0,
      srsScale: 0.72
    };
  }
  return {
    mode: ad.mode,
    tier: 'flott',
    loadPct,
    ico: '🌿',
    label: 'Flott & sicher',
    shortDesc: 'Kompakter Standard-Pfad ohne Extra-Schleifen & volle Gedächtnis-Intervalle (1→3→7→14→30 T)',
    extraAfterFriction: 0,
    extraOnCleanMilestone: 0,
    srsScale: 1.0
  };
}

/**
 * Proportionally raise pacing load on errors/hints and intelligently decay it
 * faster when the learner solves tasks cleanly in a row!
 */
export function recordAdaptiveOutcome(
  st: SaveState,
  group: ChapterGroup,
  errors: number,
  hintsUsed: number,
  wasExtraDrill: boolean = false
): AdaptiveUpdateResult {
  if (!st.adaptive) st.adaptive = createDefaultAdaptiveState();
  const ad = st.adaptive;
  const prevProfile = getPacingProfile(st, group);
  const prevLoad = getEffectiveLoad(st, group);

  const curChapter = typeof ad.chapterLoad[group] === 'number'
    ? ad.chapterLoad[group]!
    : clamp01(ad.globalLoad * 0.40);

  if (wasExtraDrill) {
    ad.extraSolved = (ad.extraSolved || 0) + 1;
  }

  if (errors > 0 || hintsUsed >= 2) {
    // Proportional rise based on mistakes & hint reliance
    const errDelta = Math.min(0.36, errors * 0.18);
    const hintDelta = Math.min(0.14, hintsUsed * 0.06);
    const rise = errDelta + hintDelta;

    ad.cleanStreak = 0;
    ad.chapterLoad[group] = clamp01(curChapter + rise);
    ad.globalLoad = clamp01(ad.globalLoad + rise * 0.62);
  } else if (hintsUsed === 1) {
    // Mild progress with 1 gentle hint: small steady improvement
    ad.chapterLoad[group] = clamp01(curChapter - 0.04);
    ad.globalLoad = clamp01(ad.globalLoad - 0.025);
  } else {
    // Clean independent solve: intelligent accelerating recovery!
    ad.cleanStreak = (ad.cleanStreak || 0) + 1;
    const baseDrop = ad.cleanStreak >= 3 ? 0.17 : ad.cleanStreak === 2 ? 0.14 : 0.11;
    ad.chapterLoad[group] = clamp01(curChapter - baseDrop * 1.15);
    ad.globalLoad = clamp01(ad.globalLoad - baseDrop * 0.75);
  }

  const nextProfile = getPacingProfile(st, group);
  const nextLoad = getEffectiveLoad(st, group);
  const tierChanged = prevProfile.tier !== nextProfile.tier;
  const improved = nextLoad < prevLoad;

  let banner: string | null = null;
  if (ad.mode === 'auto' && tierChanged) {
    if (nextProfile.tier === 'flott' && prevProfile.tier !== 'flott') {
      banner = '✨ Du bist richtig sicher geworden — der Übungs-Kompass zieht das Tempo wieder auf „Flott“ an!';
    } else if (nextProfile.tier === 'festigend' && prevProfile.tier === 'intensiv') {
      banner = '🌿 Starke Serie! Dein Tempo lockert sich wieder auf „Sicher festigen“.';
    } else if (nextProfile.tier === 'intensiv') {
      banner = '🔥 Der Übungs-Kompass schaltet kurz auf „Intensiv-Training“ – kleine Festigungs-Runden machen dich sicher!';
    } else if (nextProfile.tier === 'festigend' && prevProfile.tier === 'flott') {
      banner = '🌱 Der Übungs-Kompass schaltet auf „Sicher festigen“ – wir üben den Trick mit frischen Zahlen!';
    }
  }

  return {
    prevTier: prevProfile.tier,
    nextTier: nextProfile.tier,
    tierChanged,
    improved,
    loadPct: nextProfile.loadPct,
    banner
  };
}

/**
 * Build up to MAX_EXTRA_PER_TASK (3) fresh, non-repeating reinforcement drills
 * combining an optional chapter-specific follow-up with fresh SRS skill variants.
 */
export const MAX_EXTRA_PER_TASK = 3;

export function buildReinforcementTasks(
  st: SaveState,
  chapterId: ChapterId,
  skillId: SrsSkillId,
  phase: number,
  primaryFollowUp: TaskDef | null,
  hadFriction: boolean,
  isMilestoneTask: boolean,
  generateVariant: (sid: SrsSkillId, seed: number) => TaskDef
): TaskDef[] {
  if (!st.adaptive) st.adaptive = createDefaultAdaptiveState();
  const group = chapterIdToGroup(chapterId);
  const profile = getPacingProfile(st, group);

  // Compact mode keeps the chapter strictly lean (at most 1 follow-up on genuine errors, 0 extras otherwise)
  if (profile.mode === 'compact') {
    return hadFriction && primaryFollowUp ? [primaryFollowUp] : [];
  }

  const queue: TaskDef[] = [];

  if (hadFriction) {
    if (primaryFollowUp) queue.push(primaryFollowUp);
    const extraTarget = profile.extraAfterFriction + (primaryFollowUp ? 0 : (profile.tier !== 'flott' ? 1 : 0));
    for (let i = 0; i < extraTarget && queue.length < MAX_EXTRA_PER_TASK; i++) {
      const seed = st.adaptive.drillSeed % 6;
      st.adaptive.drillSeed += 1;
      const v = generateVariant(skillId, seed);
      queue.push({
        ...v,
        id: `drill_${chapterId}_${skillId}_${st.adaptive.drillSeed}`,
        phase,
        title: `🌱 Festigungs-Runde · ${v.title}`
      });
    }
  } else if (isMilestoneTask && profile.extraOnCleanMilestone > 0) {
    // Forced teacher 'intensive' mode adds 1 extra mastery check on milestone tasks
    const seed = st.adaptive.drillSeed % 6;
    st.adaptive.drillSeed += 1;
    const v = generateVariant(skillId, seed);
    queue.push({
      ...v,
      id: `drill_${chapterId}_${skillId}_${st.adaptive.drillSeed}`,
      phase,
      title: `🔥 Intensiv-Training · ${v.title}`
    });
  }

  return queue.slice(0, MAX_EXTRA_PER_TASK);
}
