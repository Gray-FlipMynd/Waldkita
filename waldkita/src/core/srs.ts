import { getPacingProfile } from './adaptive';
import { gcd } from './mathEval';
import { isChapterDone } from './progression';
import type { ChapterId, SaveState, SrsCard, SrsSkillId, SrsState, TaskDef } from '../types';

export const DAY_MS = 86_400_000;

export interface SrsSkillMeta {
  id: SrsSkillId;
  chapterGroup: 1 | 2 | 3 | 4 | 5 | 6;
  chapterLabel: string;
  ico: string;
  title: string;
  subtitle: string;
}

export const SRS_SKILLS: readonly SrsSkillMeta[] = [
  // Kapitel 1 · Bruchrechnung
  { id: 'frac_reduce', chapterGroup: 1, chapterLabel: 'Kap. 1 · Brüche', ico: '🥧', title: 'Brüche kürzen (ggT)', subtitle: 'Vollständig kürzen & Erweitern' },
  { id: 'frac_add_sub', chapterGroup: 1, chapterLabel: 'Kap. 1 · Brüche', ico: '🧃', title: 'Brüche + & − (ungleichnamig)', subtitle: 'Gemeinsamer Nenner bilden' },
  { id: 'frac_mixed', chapterGroup: 1, chapterLabel: 'Kap. 1 · Brüche', ico: '🍞', title: 'Gemischte Zahlen & Brüche', subtitle: 'Ganze + Rest umrechnen' },
  { id: 'frac_mul_div', chapterGroup: 1, chapterLabel: 'Kap. 1B · Brüche ×/÷', ico: '📖', title: 'Brüche × & ÷ (Kehrwert)', subtitle: 'Multiplizieren & Dividieren' },
  // Kapitel 2 · Geometrie & Maßstab
  { id: 'geo_rect', chapterGroup: 2, chapterLabel: 'Kap. 2 · Geometrie', ico: '🌳', title: 'Rechteck: Fläche & Umfang', subtitle: 'A = a · b und u = 2a + 2b' },
  { id: 'geo_compound', chapterGroup: 2, chapterLabel: 'Kap. 2 · Geometrie', ico: '📐', title: 'Zusammengesetzte Flächen', subtitle: 'L-Flächen zerlegen & addieren' },
  { id: 'geo_triangle', chapterGroup: 2, chapterLabel: 'Kap. 2 · Geometrie', ico: '⛺', title: 'Dreiecksfläche', subtitle: 'A = (g · h) ÷ 2 mit senkrechter Höhe' },
  { id: 'geo_scale', chapterGroup: 2, chapterLabel: 'Kap. 2 · Geometrie', ico: '📏', title: 'Maßstab 1 : n', subtitle: 'Plan ↔ Wirklichkeit (cm ↔ m)' },
  { id: 'geo_square', chapterGroup: 2, chapterLabel: 'Kap. 2B · Formen', ico: '🟦', title: 'Quadrat: Fläche & Umfang', subtitle: 'A = a² und u = 4a (auch rückwärts)' },
  { id: 'geo_para', chapterGroup: 2, chapterLabel: 'Kap. 2B · Formen', ico: '▱', title: 'Parallelogramm: Fläche & Umfang', subtitle: 'A = g · h mit senkrechter Höhe' },
  { id: 'geo_trapez', chapterGroup: 2, chapterLabel: 'Kap. 2B · Formen', ico: '📐', title: 'Trapezfläche', subtitle: 'A = ((a + c) ÷ 2) · h' },
  { id: 'geo_kite', chapterGroup: 2, chapterLabel: 'Kap. 2B · Formen', ico: '🪁', title: 'Drachenviereck: Fläche & Umfang', subtitle: 'A = (e · f) ÷ 2 über Diagonalen' },
  { id: 'geo_rhombus', chapterGroup: 2, chapterLabel: 'Kap. 2B · Formen', ico: '🔶', title: 'Raute: Fläche & Umfang', subtitle: '4 gleiche Seiten (u = 4a) & A = (e · f) ÷ 2' },
  { id: 'geo_circle', chapterGroup: 2, chapterLabel: 'Kap. 2B · Formen', ico: '⭕', title: 'Kreis: Umfang & Fläche (π = 3,14)', subtitle: 'u = π · d = 2πr und A = π · r²' },
  // Kapitel 3 · Prozent & Dreisatz
  { id: 'pct_conv', chapterGroup: 3, chapterLabel: 'Kap. 3 · Prozent', ico: '🪧', title: 'Prozentwert & Bruch ↔ %', subtitle: 'Anteile von 100 sicher bestimmen' },
  { id: 'pct_rabatt', chapterGroup: 3, chapterLabel: 'Kap. 3 · Prozent', ico: '🏷️', title: 'Rabatt & neuer Preis', subtitle: 'Prozentabzug vom Grundwert' },
  { id: 'pct_prop', chapterGroup: 3, chapterLabel: 'Kap. 3 · Dreisatz', ico: '🍯', title: 'Proportionaler Dreisatz', subtitle: 'Über die 1: je mehr, desto mehr' },
  { id: 'pct_anti', chapterGroup: 3, chapterLabel: 'Kap. 3 · Dreisatz', ico: '🧺', title: 'Antiproportionaler Dreisatz', subtitle: 'Mehr Helfer → weniger Zeit' },
  // Kapitel 4 · Statistik & Wahrscheinlichkeit
  { id: 'stat_mean', chapterGroup: 4, chapterLabel: 'Kap. 4 · Statistik', ico: '🔥', title: 'Durchschnitt (Mittelwert)', subtitle: 'Summe geteilt durch Anzahl' },
  { id: 'stat_median', chapterGroup: 4, chapterLabel: 'Kap. 4 · Statistik', ico: '📊', title: 'Median & Spannweite', subtitle: 'Erst ordnen, dann Mitte ablesen' },
  { id: 'stat_prob', chapterGroup: 4, chapterLabel: 'Kap. 4 · Zufall', ico: '🌰', title: 'Laplace-Wahrscheinlichkeit', subtitle: 'Günstige ÷ Mögliche (gekürzt)' },
  { id: 'stat_tree', chapterGroup: 4, chapterLabel: 'Kap. 4 · Zufall', ico: '🎲', title: 'Baumdiagramm (Pfadregel)', subtitle: 'Zwei Züge entlang des Pfades ×' },
  // Kapitel 5 · Lineare & Quadratische Funktionen
  { id: 'lin_eval', chapterGroup: 5, chapterLabel: 'Kap. 5A · Linear', ico: '🪵', title: 'Funktionswert y = m·x + b', subtitle: 'Vorwärts & rückwärts rechnen' },
  { id: 'lin_slope', chapterGroup: 5, chapterLabel: 'Kap. 5A · Linear', ico: '📐', title: 'Steigung m aus 2 Punkten', subtitle: 'm = (y₂ − y₁) ÷ (x₂ − x₁)' },
  { id: 'lin_zero', chapterGroup: 5, chapterLabel: 'Kap. 5A · Linear', ico: '📉', title: 'Nullstelle & negative Steigung', subtitle: 'Wann gilt y = 0?' },
  { id: 'lin_inter', chapterGroup: 5, chapterLabel: 'Kap. 5A · Linear', ico: '⚖️', title: 'Schnittpunkt zweier Tarife', subtitle: 'Gleichsetzen & vergleichen' },
  { id: 'quad_binom', chapterGroup: 5, chapterLabel: 'Kap. 5B · Binome', ico: '🧩', title: 'Binomische Formeln (vor & zurück)', subtitle: '(a ± b)² & 3. Binomische Formel' },
  { id: 'quad_factor', chapterGroup: 5, chapterLabel: 'Kap. 5B · Nullprodukt', ico: '✂️', title: 'Ausklammern (x² + p·x = 0)', subtitle: 'x ausklammern → beide Nullstellen' },
  { id: 'quad_pq', chapterGroup: 5, chapterLabel: 'Kap. 5B · p-q-Formel', ico: '🧮', title: 'p-q-Formel & Quadratische Ergänzung', subtitle: 'Normieren, Diskriminante & x₁,₂' },
  { id: 'quad_vertex', chapterGroup: 5, chapterLabel: 'Kap. 5B · Parabeln', ico: '🏹', title: 'Scheitelpunktform & Parabeln', subtitle: 'y = (x − d)² + e & Normalform' },
  // Kapitel 6 · Volumen, Körper & Einheiten
  { id: 'vol_units', chapterGroup: 6, chapterLabel: 'Kap. 6 · Volumen', ico: '💧', title: 'Liter, ml, cm³ & dm³', subtitle: '1 dm³ = 1 Liter = 1.000 ml' },
  { id: 'vol_cuboid', chapterGroup: 6, chapterLabel: 'Kap. 6 · Volumen', ico: '🧱', title: 'Würfel & Quader (V = a·b·c)', subtitle: 'Volumen & Füllhöhe rückwärts' },
  { id: 'vol_surface', chapterGroup: 6, chapterLabel: 'Kap. 6 · Körper', ico: '📦', title: 'Oberfläche O & offener Trog', subtitle: '6 Flächen bzw. 5 ohne Deckel' },
  { id: 'vol_cyl', chapterGroup: 6, chapterLabel: 'Kap. 6 · Zylinder', ico: '🛢️', title: 'Zylinder-Volumen (π · r² · h)', subtitle: 'Regenfass & Radius-Quadrat' }
];

export const SRS_SKILL_MAP: Record<SrsSkillId, SrsSkillMeta> = Object.fromEntries(
  SRS_SKILLS.map(s => [s.id, s])
) as Record<SrsSkillId, SrsSkillMeta>;

export function createDefaultSrsState(): SrsState {
  return {
    cards: {},
    totalReviews: 0,
    masteryStreak: 0,
    timeOffsetDays: 0
  };
}

/** Current effective timestamp (supports teacher "+N days" time-travel testing). */
export function getSrsNow(st: SaveState, baseNow: number = Date.now()): number {
  const offset = typeof st.srs?.timeOffsetDays === 'number' ? st.srs.timeOffsetDays : 0;
  return baseNow + offset * DAY_MS;
}

/** Map any chapter task ID to one of the 34 core Grade-10 MBA skills. */
export function mapTaskToSkillId(chapterId: ChapterId, taskId: string): SrsSkillId {
  const id = taskId.toLowerCase();
  if (chapterId === 'ch01b') return 'frac_mul_div';
  if (chapterId === 'ch01') {
    if (id.includes('mixed') || id.includes('tray')) return 'frac_mixed';
    if (id.includes('add') || id.includes('sub') || id.includes('diff') || id.includes('error') || id.includes('cmp')) return 'frac_add_sub';
    return 'frac_reduce';
  }
  if (chapterId === 'ch02') {
    if (id.includes('scale') || id.includes('ruler')) return 'geo_scale';
    if (id.includes('tri')) return 'geo_triangle';
    if (id.includes('lshape') || id.includes('compound') || id.includes('cut')) return 'geo_compound';
    return 'geo_rect';
  }
  if (chapterId === 'ch02b') {
    if (id.includes('circle')) return 'geo_circle';
    if (id.includes('rhombus')) return 'geo_rhombus';
    if (id.includes('kite')) return 'geo_kite';
    if (id.includes('trapez')) return 'geo_trapez';
    if (id.includes('para')) return 'geo_para';
    return 'geo_square';
  }
  if (chapterId === 'ch03') {
    if (id.includes('anti')) return 'pct_anti';
    if (id.includes('dreisatz') || id.includes('prop')) return 'pct_prop';
    if (id.includes('rabatt') || id.includes('disc') || id.includes('trap') || id.includes('sale')) return 'pct_rabatt';
    return 'pct_conv';
  }
  if (chapterId === 'ch04') {
    if (id.includes('tree') || id.includes('dice')) return 'stat_tree';
    if (id.includes('prob') || id.includes('urn') || id.includes('wheel')) return 'stat_prob';
    if (id.includes('med') || id.includes('span') || id.includes('sort') || id.includes('outlier')) return 'stat_median';
    return 'stat_mean';
  }
  if (chapterId === 'ch05') {
    if (id.includes('inter') || id.includes('tariff') || id.includes('parallel')) return 'lin_inter';
    if (id.includes('neg') || id.includes('zero') || id.includes('zip')) return 'lin_zero';
    if (id.includes('slope') || id.includes('two_points')) return 'lin_slope';
    return 'lin_eval';
  }
  if (chapterId === 'ch05b') {
    if (id.includes('binom')) return 'quad_binom';
    if (id.includes('factor')) return 'quad_factor';
    if (id.includes('pq') || id.includes('complete') || id.includes('toss') || id.includes('ex5b_app')) return 'quad_pq';
    return 'quad_vertex';
  }
  // ch06
  if (id.includes('cyl') || id.includes('spring') || id.includes('barrel')) return 'vol_cyl';
  if (id.includes('surface') || id.includes('open')) return 'vol_surface';
  if (id.includes('unit') || id.includes('liter')) return 'vol_units';
  return 'vol_cuboid';
}

/**
 * Record an outcome from solving a chapter task or exam task.
 * ANTI-EXPLOIT:
 * - If a card already exists and is NOT yet due, solving another task in the chapter
 *   NEVER pushes `dueAt` forward or inflates `intervalDays`/`reps`.
 * - Friction (errors / hints / exam miss) pulls `dueAt` earlier to at most +1 day so
 *   spaced retrieval happens soon.
 */
export function recordChapterOutcome(
  st: SaveState,
  skillId: SrsSkillId,
  hadFriction: boolean,
  nowMs: number = getSrsNow(st)
): SrsCard {
  const existing = st.srs.cards[skillId];
  const meta = SRS_SKILL_MAP[skillId];

  if (!existing) {
    const scale = getPacingProfile(st, meta.chapterGroup).srsScale;
    const initialDays = hadFriction ? 1 : Math.max(2, Math.round(3 * scale));
    const card: SrsCard = {
      skillId,
      chapterGroup: meta.chapterGroup,
      intervalDays: initialDays,
      stability: initialDays,
      ease: hadFriction ? 2.0 : 2.4,
      reps: hadFriction ? 0 : 1,
      lapses: hadFriction ? 1 : 0,
      dueAt: nowMs + initialDays * DAY_MS,
      lastReviewedAt: nowMs,
      variantIndex: 0
    };
    st.srs.cards[skillId] = card;
    return card;
  }

  // Already scheduled card: never allow immediate chapter tasks to cheat/extend a future due date!
  if (hadFriction) {
    existing.lapses += 1;
    existing.reps = 0;
    existing.intervalDays = 1;
    existing.stability = Math.max(0.9, Number((existing.stability * 0.65).toFixed(2)));
    existing.ease = Math.max(1.5, Number((existing.ease - 0.15).toFixed(2)));
    existing.dueAt = Math.min(existing.dueAt, nowMs + DAY_MS);
    existing.lastReviewedAt = nowMs;
  }
  return existing;
}

/**
 * Seamlessly seed skill cards for chapters already completed in earlier saves
 * before SRS tracking existed. Never overwrites existing cards.
 */
export function syncCardsFromCompletedChapters(st: SaveState, nowMs: number = getSrsNow(st)): void {
  const completedGroups: Array<[1 | 2 | 3 | 4 | 5 | 6, number | null, ((id: SrsSkillId) => boolean)?]> = [
    [1, st.ch01.completedAt ?? st.ch01b.completedAt],
    [2, st.ch02.completedAt, id => id === 'geo_rect' || id === 'geo_compound' || id === 'geo_triangle' || id === 'geo_scale'],
    [2, st.ch02b.completedAt, id => id === 'geo_square' || id === 'geo_para' || id === 'geo_trapez' || id === 'geo_kite' || id === 'geo_rhombus' || id === 'geo_circle'],
    [3, st.ch03.completedAt],
    [4, st.ch04.completedAt],
    [5, st.ch05.completedAt, id => id === 'lin_eval' || id === 'lin_slope' || id === 'lin_zero' || id === 'lin_inter'],
    [5, st.ch05b.completedAt, id => id === 'quad_binom' || id === 'quad_factor' || id === 'quad_pq' || id === 'quad_vertex'],
    [6, st.ch06.completedAt]
  ];
  for (const [grp, completedAt, filterFn] of completedGroups) {
    if (!completedAt) continue;
    const baseTs = Math.min(nowMs, completedAt);
    for (const sk of SRS_SKILLS) {
      if (sk.chapterGroup !== grp) continue;
      if (filterFn && !filterFn(sk.id)) continue;
      if (st.srs.cards[sk.id]) continue;
      st.srs.cards[sk.id] = {
        skillId: sk.id,
        chapterGroup: grp,
        intervalDays: 3,
        stability: 3,
        ease: 2.4,
        reps: 1,
        lapses: 0,
        dueAt: baseTs + 3 * DAY_MS,
        lastReviewedAt: baseTs,
        variantIndex: 0
      };
    }
  }
}

export type ReviewOutcome = 'again' | 'hard' | 'good';

export interface ReviewResult {
  card: SrsCard;
  wasDue: boolean;
  nextIntervalDays: number;
}

/**
 * Grade a spaced-repetition review card.
 * - Genuine spaced schedule (`1d -> 3d -> 7d -> 14d -> 30d` or ease-scaled up to 45d)
 *   ONLY advances when the card was actually due (`nowMs >= card.dueAt`).
 * - Voluntary early practice (`nowMs < card.dueAt`) updates `variantIndex` for fresh numbers
 *   and allows lapse correction if missed, but does NOT farm streak or cheat the future timer!
 */
export function reviewMemoryCard(
  st: SaveState,
  skillId: SrsSkillId,
  outcome: ReviewOutcome,
  nowMs: number = getSrsNow(st)
): ReviewResult {
  const existing = st.srs.cards[skillId] ?? recordChapterOutcome(st, skillId, false, nowMs - DAY_MS);
  const wasDue = nowMs >= existing.dueAt;

  // Always rotate to fresh numbers on next visit
  existing.variantIndex = (existing.variantIndex + 1) % 60;

  if (outcome === 'again') {
    existing.lapses += 1;
    existing.reps = 0;
    existing.intervalDays = 1;
    existing.stability = Math.max(0.8, Number((existing.stability * 0.5).toFixed(2)));
    existing.ease = Math.max(1.5, Number((existing.ease - 0.25).toFixed(2)));
    existing.dueAt = nowMs + DAY_MS;
    existing.lastReviewedAt = nowMs;
    st.srs.masteryStreak = 0;
    return { card: existing, wasDue, nextIntervalDays: 1 };
  }

  if (!wasDue) {
    // Voluntary early drill: zero timer-cheating! Keep original dueAt intact.
    const remDays = Math.max(1, Math.ceil((existing.dueAt - nowMs) / DAY_MS));
    return { card: existing, wasDue: false, nextIntervalDays: remDays };
  }

  // Genuine due spaced-repetition recall!
  let nextDays: number;
  if (outcome === 'hard') {
    nextDays = Math.max(2, Math.min(21, Math.round(existing.intervalDays * 1.25)));
    existing.ease = Math.max(1.6, Number((existing.ease - 0.08).toFixed(2)));
    existing.stability = Number((existing.stability * 1.25).toFixed(2));
    existing.reps += 1;
  } else {
    // Clean independent recall: FSRS-inspired expanding ladder 1 -> 3 -> 7 -> 14 -> 30 -> 45
    const ladder = [1, 3, 7, 14, 30, 45];
    const nextIdx = Math.min(ladder.length - 1, existing.reps + 1);
    const ladderDays = ladder[nextIdx];
    const scaledDays = Math.round(existing.intervalDays * existing.ease);
    nextDays = Math.min(45, Math.max(ladderDays, scaledDays));
    if (existing.intervalDays <= 1) nextDays = 3;
    else if (existing.intervalDays <= 3) nextDays = 7;
    else if (existing.intervalDays <= 7) nextDays = 14;
    else if (existing.intervalDays <= 14) nextDays = 30;
    existing.ease = Math.min(2.8, Number((existing.ease + 0.1).toFixed(2)));
    existing.stability = Number((existing.stability * 1.85).toFixed(2));
    existing.reps += 1;
  }

  const srsScale = getPacingProfile(st, existing.chapterGroup).srsScale;
  if (srsScale < 0.99) {
    const minStep = existing.intervalDays <= 1 ? 2 : Math.max(2, existing.intervalDays + 1);
    nextDays = Math.max(minStep, Math.round(nextDays * srsScale));
  }

  existing.intervalDays = nextDays;
  existing.dueAt = nowMs + nextDays * DAY_MS;
  existing.lastReviewedAt = nowMs;
  st.srs.totalReviews += 1;
  st.srs.masteryStreak += 1;
  return { card: existing, wasDue: true, nextIntervalDays: nextDays };
}

export function getAllUnlockedCards(st: SaveState): SrsCard[] {
  return SRS_SKILLS
    .map(s => st.srs.cards[s.id])
    .filter((c): c is SrsCard => Boolean(c));
}

export function getDueCards(st: SaveState, nowMs: number = getSrsNow(st)): SrsCard[] {
  return getAllUnlockedCards(st)
    .filter(c => nowMs >= c.dueAt)
    .sort((a, b) => a.dueAt - b.dueAt);
}

/** Exponential FSRS-style retrievability (0..1) for a single card at `nowMs`. */
export function cardRetrievability(card: SrsCard, nowMs: number): number {
  const elapsedDays = Math.max(0, (nowMs - card.lastReviewedAt) / DAY_MS);
  const decayDen = Math.max(1.4, card.stability * 2.2);
  let r = Math.exp(-elapsedDays / decayDen);
  // Bonus stability for cards reviewed cleanly multiple times and not overdue
  if (nowMs < card.dueAt) {
    const repBonus = Math.min(0.14, card.reps * 0.045);
    r = Math.min(1, r + repBonus);
  } else {
    // Extra sharpness penalty once genuinely overdue
    const overdueDays = (nowMs - card.dueAt) / DAY_MS;
    r = Math.max(0.12, r * Math.exp(-overdueDays / Math.max(3, card.stability * 1.6)));
  }
  return Math.max(0, Math.min(1, r));
}

export interface ChapterReadiness {
  group: 1 | 2 | 3 | 4 | 5 | 6;
  title: string;
  ico: string;
  chapterDone: boolean;
  unlocked: number;
  total: number;
  due: number;
  readinessPct: number;
}

export interface ExamReadinessSummary {
  /** Overall MBA exam readiness across all 34 skills (0..100). */
  overallPct: number;
  /** Freshness among unlocked cards only (0..100). */
  activeFreshnessPct: number;
  unlockedCount: number;
  totalSkills: number;
  dueCount: number;
  masteredCount: number;
  chapters: ChapterReadiness[];
}

export function computeExamReadiness(st: SaveState, nowMs: number = getSrsNow(st)): ExamReadinessSummary {
  const groupMeta: Array<{ group: 1 | 2 | 3 | 4 | 5 | 6; title: string; ico: string; done: boolean }> = [
    { group: 1, title: 'Kap. 1 · Bruchrechnung', ico: '🚐', done: isChapterDone(st, 'ch01') && isChapterDone(st, 'ch01b') },
    { group: 2, title: 'Kap. 2 · Geometrie', ico: '🌳', done: isChapterDone(st, 'ch02') && isChapterDone(st, 'ch02b') },
    { group: 3, title: 'Kap. 3 · Prozent & Dreisatz', ico: '🪧', done: isChapterDone(st, 'ch03') },
    { group: 4, title: 'Kap. 4 · Statistik & Zufall', ico: '🔥', done: isChapterDone(st, 'ch04') },
    { group: 5, title: 'Kap. 5 · Funktionen (Lin. & Quadr.)', ico: '🪵', done: isChapterDone(st, 'ch05') && isChapterDone(st, 'ch05b') },
    { group: 6, title: 'Kap. 6 · Volumen & Körper', ico: '💧', done: isChapterDone(st, 'ch06') }
  ];

  let totalScore = 0;
  let unlockedScore = 0;
  let unlockedCount = 0;
  let dueCount = 0;
  let masteredCount = 0;

  const chapters: ChapterReadiness[] = groupMeta.map(gm => {
    const skills = SRS_SKILLS.filter(s => s.chapterGroup === gm.group);
    let grpSum = 0;
    let grpUnlocked = 0;
    let grpDue = 0;
    for (const sk of skills) {
      const card = st.srs.cards[sk.id];
      if (card) {
        const r = cardRetrievability(card, nowMs);
        grpSum += r;
        totalScore += r;
        unlockedScore += r;
        grpUnlocked += 1;
        unlockedCount += 1;
        if (nowMs >= card.dueAt) {
          grpDue += 1;
          dueCount += 1;
        } else if (card.intervalDays >= 7) {
          masteredCount += 1;
        }
      }
    }
    return {
      group: gm.group,
      title: gm.title,
      ico: gm.ico,
      chapterDone: gm.done,
      unlocked: grpUnlocked,
      total: skills.length,
      due: grpDue,
      readinessPct: Math.round((grpSum / skills.length) * 100)
    };
  });

  return {
    overallPct: Math.round((totalScore / SRS_SKILLS.length) * 100),
    activeFreshnessPct: unlockedCount > 0 ? Math.round((unlockedScore / unlockedCount) * 100) : 0,
    unlockedCount,
    totalSkills: SRS_SKILLS.length,
    dueCount,
    masteredCount,
    chapters
  };
}

/** Helper to format reduced fraction string a/b (or integer if denominator is 1). */
function fmtReduced(n: number, d: number): string {
  const g = gcd(n, d);
  const rn = n / g;
  const rd = d / g;
  return rd === 1 ? `${rn}` : `${rn}/${rd}`;
}

/**
 * Generate a fresh-number MBA recall task variant for any of the 20 skills!
 * Deterministic by `seed`, strictly ZERO spoilers in placeholders or prompts.
 */
export function generateRecallVariant(skillId: SrsSkillId, seed: number): TaskDef {
  const idx = Math.abs(Math.floor(seed));
  const pick = <T>(arr: readonly T[]): T => arr[idx % arr.length];

  switch (skillId) {
    case 'frac_reduce': {
      const cases: Array<[number, number, number]> = [
        [2, 3, 4], [3, 4, 3], [2, 5, 6], [3, 5, 4], [4, 7, 3], [5, 6, 3]
      ];
      const [rn, rd, k] = pick(cases);
      const num = rn * k;
      const den = rd * k;
      return {
        id: `srs_${skillId}_${idx}`,
        phase: 1,
        title: 'Erinnerungskarte · Brüche kürzen',
        prompt: `Kürze den Bruch <b>${num}/${den}</b> so weit wie möglich (vollständig gekürzt)!`,
        fields: [{ kind: 'fraction', label: 'Gekürzter Bruch', requireReduced: true, placeholder: 'a/b' }],
        solution: [`${rn}/${rd}`],
        hints: [
          `Suche den größten gemeinsamen Teiler von ${num} und ${den}.`,
          `Teile Zähler und Nenner durch ${k}.`,
          `${num}/${den} gekürzt durch ${k} ergibt ${rn}/${rd}!`
        ],
        meta: { requireReduced: true }
      };
    }

    case 'frac_add_sub': {
      const cases: Array<[number, number, number, number, '+' | '-']> = [
        [1, 3, 1, 6, '+'],
        [3, 4, 1, 8, '-'],
        [2, 5, 3, 10, '+'],
        [5, 6, 1, 3, '-'],
        [1, 4, 5, 12, '+'],
        [7, 10, 1, 5, '-']
      ];
      const [aN, aD, bN, bD, op] = pick(cases);
      const rawN = op === '+' ? aN * bD + bN * aD : aN * bD - bN * aD;
      const rawD = aD * bD;
      const ans = fmtReduced(rawN, rawD);
      const common = (aD * bD) / gcd(aD, bD);
      return {
        id: `srs_${skillId}_${idx}`,
        phase: 1,
        title: 'Erinnerungskarte · Brüche + & −',
        prompt: `Berechne <b>${aN}/${aD} ${op === '+' ? '+' : '−'} ${bN}/${bD}</b> und gib das Ergebnis vollständig gekürzt an!`,
        fields: [{ kind: 'fraction', label: 'Ergebnis (gekürzt)', requireReduced: true, placeholder: 'a/b' }],
        solution: [ans],
        hints: [
          `Bringe zuerst beide Brüche auf den gemeinsamen Nenner ${common}!`,
          `Verrechne nur die Zähler (${aN * (common / aD)} ${op === '+' ? '+' : '−'} ${bN * (common / bD)}) und behalte den Nenner ${common}.`,
          `Vollständig gekürzt ergibt sich ${ans}!`
        ],
        meta: { requireReduced: true }
      };
    }

    case 'frac_mixed': {
      const cases: Array<[number, number, number]> = [
        [2, 1, 4], [1, 5, 6], [3, 2, 5], [2, 3, 8], [1, 4, 5], [3, 1, 3]
      ];
      const [whole, rem, den] = pick(cases);
      const imp = whole * den + rem;
      return {
        id: `srs_${skillId}_${idx}`,
        phase: 1,
        title: 'Erinnerungskarte · Gemischte Zahl',
        prompt: `Wandle den unechten Bruch <b>${imp}/${den}</b> in eine gemischte Zahl um: Wie viele <b>Ganze</b> sind es, und wie groß ist der <b>Rest-Zähler</b> (in ${den}teln)?`,
        fields: [
          { kind: 'number', label: 'Anzahl Ganze', placeholder: '?' },
          { kind: 'number', label: `Rest-Zähler (über ${den})`, placeholder: '?' }
        ],
        solution: [whole, rem],
        hints: [
          `Wie oft passt der Nenner ${den} vollständig in ${imp}?`,
          `${whole} · ${den} = ${whole * den}. Wie viel bleibt bis ${imp} übrig?`,
          `${imp}/${den} = ${whole} Ganze und ${rem}/${den}!`
        ]
      };
    }

    case 'frac_mul_div': {
      const isDiv = idx % 2 === 1;
      if (isDiv) {
        const cases: Array<[number, number, number, number]> = [
          [3, 4, 9, 8], [2, 3, 4, 9], [5, 6, 5, 12], [4, 5, 8, 15]
        ];
        const [aN, aD, bN, bD] = pick(cases);
        const ans = fmtReduced(aN * bD, aD * bN);
        return {
          id: `srs_${skillId}_${idx}`,
          phase: 1,
          title: 'Erinnerungskarte · Brüche dividieren',
          prompt: `Berechne <b>${aN}/${aD} ÷ ${bN}/${bD}</b> mit der Kehrwert-Regel (Ergebnis vollständig gekürzt)!`,
          fields: [{ kind: 'fraction', label: 'Ergebnis', requireReduced: true, placeholder: 'a/b' }],
          solution: [ans],
          hints: [
            `Durch einen Bruch teilen heißt: mit dem Kehrwert (${bD}/${bN}) malnehmen!`,
            `Rechne (${aN} · ${bD}) / (${aD} · ${bN}) und kürze so weit wie möglich.`,
            `${aN}/${aD} · ${bD}/${bN} = ${ans}!`
          ],
          meta: { requireReduced: true }
        };
      }
      const cases: Array<[number, number, number, number]> = [
        [2, 3, 3, 5], [3, 4, 2, 9], [4, 5, 5, 8], [5, 6, 3, 10]
      ];
      const [aN, aD, bN, bD] = pick(cases);
      const ans = fmtReduced(aN * bN, aD * bD);
      return {
        id: `srs_${skillId}_${idx}`,
        phase: 1,
        title: 'Erinnerungskarte · Brüche multiplizieren',
        prompt: `Berechne <b>${aN}/${aD} × ${bN}/${bD}</b> und kürze das Ergebnis vollständig!`,
        fields: [{ kind: 'fraction', label: 'Ergebnis (gekürzt)', requireReduced: true, placeholder: 'a/b' }],
        solution: [ans],
        hints: [
          'Multipliziere Zähler × Zähler und Nenner × Nenner.',
          `(${aN} · ${bN}) / (${aD} · ${bD}) = ${aN * bN}/${aD * bD} — jetzt noch kürzen!`,
          `Vollständig gekürzt ist das Ergebnis ${ans}!`
        ],
        meta: { requireReduced: true }
      };
    }

    case 'geo_rect': {
      const cases: Array<[number, number]> = [[6, 4], [7, 3], [8, 5], [9, 4], [5, 3], [11, 4]];
      const [a, b] = pick(cases);
      return {
        id: `srs_${skillId}_${idx}`,
        phase: 2,
        title: 'Erinnerungskarte · Rechteck',
        prompt: `Ein rechteckiges Waldkita-Beet ist <b>${a} m</b> lang und <b>${b} m</b> breit. Berechne zuerst den <b>Flächeninhalt A</b> (in m²) und den <b>Umfang u</b> (in m)!`,
        fields: [
          { kind: 'number', label: 'Fläche A (m²)', placeholder: '?' },
          { kind: 'number', label: 'Umfang u (m)', placeholder: '?' }
        ],
        solution: [a * b, 2 * (a + b)],
        hints: [
          'Fläche A = Länge × Breite; Umfang u = alle vier Seiten addieren.',
          `A = ${a} · ${b} und u = 2 · ${a} + 2 · ${b}.`,
          `A = ${a * b} m² und Umfang u = ${2 * (a + b)} m!`
        ]
      };
    }

    case 'geo_compound': {
      const cases: Array<[number, number, number, number]> = [
        [8, 6, 3, 2], [9, 5, 4, 2], [7, 6, 2, 3], [10, 5, 4, 2], [8, 7, 3, 3]
      ];
      const [W, H, cw, ch] = pick(cases);
      const area = W * H - cw * ch;
      return {
        id: `srs_${skillId}_${idx}`,
        phase: 2,
        title: 'Erinnerungskarte · L-Fläche',
        prompt: `Aus einer rechteckigen Holzplattform (<b>${W} m × ${H} m</b>) wird in einer Ecke ein kleineres Rechteck (<b>${cw} m × ${ch} m</b>) für den Baumstamm ausgeschnitten. Wie groß ist die übrige <b>Fläche in m²</b>?`,
        fields: [{ kind: 'number', label: 'Übrige Fläche (m²)', placeholder: '?' }],
        solution: [area],
        hints: [
          `Berechne das große Rechteck (${W} · ${H}) und ziehe den Ausschnitt (${cw} · ${ch}) ab!`,
          `${W * H} m² − ${cw * ch} m².`,
          `Die übrige L-Fläche beträgt ${area} m²!`
        ]
      };
    }

    case 'geo_triangle': {
      const cases: Array<[number, number, number]> = [
        [8, 5, 6], [10, 4, 6], [6, 7, 8], [12, 5, 7], [8, 6, 9]
      ];
      const [g, h, slant] = pick(cases);
      const area = (g * h) / 2;
      return {
        id: `srs_${skillId}_${idx}`,
        phase: 2,
        title: 'Erinnerungskarte · Dreiecksfläche',
        prompt: `Ein dreieckiges Sonnensegel hat die Grundseite <b>g = ${g} m</b>, die <b>senkrechte Höhe h = ${h} m</b> und eine schräge Kante von ${slant} m. Berechne die <b>Fläche A</b> in m²!`,
        fields: [{ kind: 'number', label: 'Fläche A (m²)', placeholder: '?' }],
        solution: [area],
        hints: [
          'Formel für jedes Dreieck: A = (g · h) ÷ 2. Die schräge Kante brauchst du dafür nicht!',
          `Rechne (${g} · ${h}) ÷ 2 = ${g * h} ÷ 2.`,
          `Die Dreiecksfläche beträgt ${area} m²!`
        ]
      };
    }

    case 'geo_scale': {
      const cases: Array<[number, number]> = [
        [100, 6], [200, 4], [50, 8], [100, 12], [200, 7]
      ];
      const [scale, cm] = pick(cases);
      const realM = (cm * scale) / 100;
      return {
        id: `srs_${skillId}_${idx}`,
        phase: 2,
        title: 'Erinnerungskarte · Maßstab 1 : n',
        prompt: `Auf dem Lageplan im <b>Maßstab 1 : ${scale}</b> ist ein Waldweg genau <b>${cm} cm</b> lang. Wie viele <b>Meter (m)</b> lang ist der Weg in Wirklichkeit?`,
        fields: [{ kind: 'number', label: 'Echte Länge (m)', placeholder: '?' }],
        solution: [realM],
        hints: [
          `1 cm auf dem Plan sind ${scale} cm in Wirklichkeit (100 cm = 1 m).`,
          `${cm} · ${scale} cm = ${cm * scale} cm → durch 100 teilen für Meter.`,
          `Der Waldweg ist in Wirklichkeit ${realM} m lang!`
        ]
      };
    }

    case 'geo_square': {
      if (idx % 2 === 0) {
        const sides = [5, 7, 9] as const;
        const a = sides[Math.floor(idx / 2) % sides.length];
        return {
          id: `srs_${skillId}_${idx}`,
          phase: 2,
          title: 'Erinnerungskarte · Quadrat',
          prompt: `Ein quadratisches Spiel- &amp; Bewegungsfeld hat die Seitenlänge <b>a = ${a} m</b>. Berechne zuerst den <b>Flächeninhalt A</b> (m²) und den <b>Umfang u</b> (m)!`,
          fields: [
            { kind: 'number', label: 'Flächeninhalt A (m²)', placeholder: '?' },
            { kind: 'number', label: 'Umfang u (m)', placeholder: '?' }
          ],
          solution: [a * a, 4 * a],
          hints: [
            'Beim Quadrat sind alle 4 Seiten gleich lang: A = a · a und u = 4 · a.',
            `A = ${a} · ${a} und u = 4 · ${a}.`,
            `Fläche A = ${a * a} m² und Umfang u = ${4 * a} m!`
          ]
        };
      }
      const perims = [24, 32, 40] as const;
      const u = perims[Math.floor(idx / 2) % perims.length];
      const a = u / 4;
      return {
        id: `srs_${skillId}_${idx}`,
        phase: 2,
        title: 'Erinnerungskarte · Quadrat (rückwärts)',
        prompt: `Um ein quadratisches Gartengelände verläuft ein Zaun mit genau <b>u = ${u} m</b> Umfang. Wie lang ist eine <b>Seite a</b> und wie groß ist die <b>Fläche A</b>?`,
        fields: [
          { kind: 'number', label: 'Seitenlänge a (m)', placeholder: '?' },
          { kind: 'number', label: 'Fläche A (m²)', placeholder: '?' }
        ],
        solution: [a, a * a],
        hints: [
          'Zuerst a = u ÷ 4 berechnen, danach die Fläche A = a · a.',
          `a = ${u} ÷ 4 = ${a} m → A = ${a} · ${a}.`,
          `Seitenlänge a = ${a} m und Fläche A = ${a * a} m²!`
        ]
      };
    }

    case 'geo_para': {
      const cases: Array<[number, number, number]> = [
        [7, 5, 4], [9, 6, 4], [8, 6, 5], [10, 6, 4], [6, 5, 4], [11, 5, 4]
      ];
      const [a, b, h] = pick(cases);
      return {
        id: `srs_${skillId}_${idx}`,
        phase: 2,
        title: 'Erinnerungskarte · Parallelogramm',
        prompt: `Ein Parallelogramm hat die Grundseite <b>a = ${a} m</b>, die schräge Seite <b>b = ${b} m</b> und die <b>senkrechte Höhe h = ${h} m</b>. Berechne <b>Fläche A</b> und <b>Umfang u</b>!`,
        fields: [
          { kind: 'number', label: 'Fläche A (m²)', placeholder: '?' },
          { kind: 'number', label: 'Umfang u (m)', placeholder: '?' }
        ],
        solution: [a * h, 2 * (a + b)],
        hints: [
          'Für die Fläche nimmt man immer Grundseite × senkrechte Höhe (A = a · h); für den Umfang alle 4 Außenkanten (u = 2a + 2b).',
          `A = ${a} · ${h} und u = 2 · ${a} + 2 · ${b}.`,
          `Fläche A = ${a * h} m² und Umfang u = ${2 * (a + b)} m!`
        ]
      };
    }

    case 'geo_trapez': {
      const cases: Array<[number, number, number]> = [
        [10, 6, 4], [12, 4, 5], [9, 5, 4], [14, 6, 3], [11, 7, 5], [13, 5, 4]
      ];
      const [a, c, h] = pick(cases);
      const mid = (a + c) / 2;
      const area = mid * h;
      return {
        id: `srs_${skillId}_${idx}`,
        phase: 2,
        title: 'Erinnerungskarte · Trapezfläche',
        prompt: `Ein trapezförmiges Dach hat die parallelen Seiten <b>a = ${a} m</b> und <b>c = ${c} m</b> sowie die Höhe <b>h = ${h} m</b>. Berechne die <b>Fläche A</b> in m²!`,
        fields: [{ kind: 'number', label: 'Fläche A (m²)', placeholder: '?' }],
        solution: [area],
        hints: [
          'Trapez-Formel: A = ((a + c) ÷ 2) · h.',
          `Mittlere Länge: (${a} + ${c}) ÷ 2 = ${mid} m, dann × ${h}.`,
          `Die Trapezfläche beträgt ${area} m²!`
        ]
      };
    }

    case 'geo_kite': {
      const cases: Array<[number, number]> = [
        [10, 6], [12, 8], [14, 6], [9, 8], [16, 10], [15, 8]
      ];
      const [e, f] = pick(cases);
      const area = (e * f) / 2;
      return {
        id: `srs_${skillId}_${idx}`,
        phase: 2,
        title: 'Erinnerungskarte · Drachenviereck',
        prompt: `Ein Winddrachen (Drachenviereck) hat die beiden senkrechten Diagonalen <b>e = ${e} dm</b> und <b>f = ${f} dm</b>. Berechne den <b>Flächeninhalt A</b> in dm²!`,
        fields: [{ kind: 'number', label: 'Fläche A (dm²)', placeholder: '?' }],
        solution: [area],
        hints: [
          'Drachen-Formel über die gekreuzten Diagonalen: A = (e · f) ÷ 2.',
          `Rechne (${e} · ${f}) ÷ 2 = ${e * f} ÷ 2.`,
          `Die Drachenfläche beträgt ${area} dm²!`
        ]
      };
    }

    case 'geo_rhombus': {
      if (idx % 2 === 0) {
        const diagCases: Array<[number, number, number]> = [
          [8, 6, 5], [16, 12, 10], [24, 10, 13]
        ];
        const [e, f, a] = diagCases[Math.floor(idx / 2) % diagCases.length];
        const area = (e * f) / 2;
        return {
          id: `srs_${skillId}_${idx}`,
          phase: 2,
          title: 'Erinnerungskarte · Raute',
          prompt: `Eine Raute hat die Seitenlänge <b>a = ${a} dm</b> und die Diagonalen <b>e = ${e} dm</b> sowie <b>f = ${f} dm</b>. Berechne <b>Fläche A</b> und <b>Umfang u</b>!`,
          fields: [
            { kind: 'number', label: 'Fläche A (dm²)', placeholder: '?' },
            { kind: 'number', label: 'Umfang u (dm)', placeholder: '?' }
          ],
          solution: [area, 4 * a],
          hints: [
            'Bei der Raute gilt A = (e · f) ÷ 2 und wegen der 4 gleich langen Seiten u = 4 · a.',
            `A = (${e} · ${f}) ÷ 2 = ${area} dm² und u = 4 · ${a}.`,
            `Fläche A = ${area} dm² und Umfang u = ${4 * a} dm!`
          ]
        };
      }
      const baseCases: Array<[number, number]> = [[7, 5], [9, 6], [6, 5]];
      const [a, h] = baseCases[Math.floor(idx / 2) % baseCases.length];
      return {
        id: `srs_${skillId}_${idx}`,
        phase: 2,
        title: 'Erinnerungskarte · Raute (a & h)',
        prompt: `Eine Raute hat die Seitenlänge <b>a = ${a} m</b> und die senkrechte Höhe <b>h = ${h} m</b>. Berechne <b>Fläche A</b> (wie beim Parallelogramm) und <b>Umfang u</b>!`,
        fields: [
          { kind: 'number', label: 'Fläche A (m²)', placeholder: '?' },
          { kind: 'number', label: 'Umfang u (m)', placeholder: '?' }
        ],
        solution: [a * h, 4 * a],
        hints: [
          'Jede Raute ist auch ein Parallelogramm mit 4 gleichen Seiten: A = a · h und u = 4 · a.',
          `A = ${a} · ${h} und u = 4 · ${a}.`,
          `Fläche A = ${a * h} m² und Umfang u = ${4 * a} m!`
        ]
      };
    }

    case 'geo_circle': {
      if (idx % 2 === 0) {
        const rCases: Array<[number, string]> = [[5, 'm'], [4, 'm'], [6, 'dm']];
        const [r, unit] = rCases[Math.floor(idx / 2) % rCases.length];
        const u = Math.round(2 * 3.14 * r * 100) / 100;
        const area = Math.round(3.14 * r * r * 100) / 100;
        return {
          id: `srs_${skillId}_${idx}`,
          phase: 2,
          title: 'Erinnerungskarte · Kreis (π = 3,14)',
          prompt: `Ein Kreis hat den <b>Radius r = ${r} ${unit}</b>. Berechne zuerst den <b>Umfang u</b> und dann die <b>Fläche A</b> (mit <b>π = 3,14</b>)!`,
          fields: [
            { kind: 'number', label: `Umfang u (${unit})`, placeholder: '?' },
            { kind: 'number', label: `Fläche A (${unit}²)`, placeholder: '?' }
          ],
          solution: [u, area],
          hints: [
            'Umfang: u = 2 · π · r. Fläche: A = π · r² = π · r · r.',
            `u = 2 · 3,14 · ${r} und A = 3,14 · ${r} · ${r}.`,
            `Umfang u = ${String(u).replace('.', ',')} ${unit} und Fläche A = ${String(area).replace('.', ',')} ${unit}²!`
          ]
        };
      }
      const dCases: Array<[number, string]> = [[6, 'm'], [20, 'cm'], [10, 'dm']];
      const [d, unit] = dCases[Math.floor(idx / 2) % dCases.length];
      const r = d / 2;
      const u = Math.round(3.14 * d * 100) / 100;
      const area = Math.round(3.14 * r * r * 100) / 100;
      return {
        id: `srs_${skillId}_${idx}`,
        phase: 2,
        title: 'Erinnerungskarte · Kreis (Durchmesser d)',
        prompt: `Ein Kreis hat den <b>Durchmesser d = ${d} ${unit}</b>. Berechne zuerst den <b>Umfang u</b> und dann die <b>Fläche A</b> (mit <b>π = 3,14</b>)!`,
        fields: [
          { kind: 'number', label: `Umfang u (${unit})`, placeholder: '?' },
          { kind: 'number', label: `Fläche A (${unit}²)`, placeholder: '?' }
        ],
        solution: [u, area],
        hints: [
          'Umfang u = π · d. Für die Fläche zuerst den Radius halbieren: r = d ÷ 2, dann A = π · r².',
          `r = ${r} ${unit} → u = 3,14 · ${d} und A = 3,14 · ${r} · ${r}.`,
          `Umfang u = ${String(u).replace('.', ',')} ${unit} und Fläche A = ${String(area).replace('.', ',')} ${unit}²!`
        ]
      };
    }

    case 'pct_conv': {
      const cases: Array<[number, number]> = [
        [20, 150], [25, 80], [15, 200], [30, 90], [10, 240], [40, 50]
      ];
      const [pct, base] = pick(cases);
      const val = (base * pct) / 100;
      return {
        id: `srs_${skillId}_${idx}`,
        phase: 3,
        title: 'Erinnerungskarte · Prozentwert',
        prompt: `Von <b>${base} €</b> aus der Waldkita-Kasse werden <b>${pct} %</b> für frisches Obst ausgegeben. Wie viel Euro sind das?`,
        fields: [{ kind: 'number', label: 'Betrag (€)', placeholder: '?' }],
        solution: [val],
        hints: [
          `Rechne zuerst 1 % (= ${base} ÷ 100) oder 10 % (= ${base} ÷ 10).`,
          `${base} · ${pct} ÷ 100.`,
          `${pct} % von ${base} € sind genau ${val} €!`
        ]
      };
    }

    case 'pct_rabatt': {
      const cases: Array<[number, number]> = [
        [60, 20], [80, 25], [50, 30], [120, 15], [40, 25], [90, 10]
      ];
      const [price, disc] = pick(cases);
      const finalP = price - (price * disc) / 100;
      return {
        id: `srs_${skillId}_${idx}`,
        phase: 3,
        title: 'Erinnerungskarte · Rabatt',
        prompt: `Ein Werkzeuggürtel kostet <b>${price} €</b>. Am Waldkita-Basar gibt es <b>${disc} % Rabatt</b>. Wie hoch ist der <b>neue Preis</b> in Euro?`,
        fields: [{ kind: 'number', label: 'Neuer Preis (€)', placeholder: '?' }],
        solution: [finalP],
        hints: [
          `Berechne zuerst den Rabatt: ${disc} % von ${price} €.`,
          `Ziehe die Ersparnis (${(price * disc) / 100} €) vom Startpreis ${price} € ab!`,
          `Nach ${disc} % Rabatt kostet der Gürtel noch ${finalP} €!`
        ]
      };
    }

    case 'pct_prop': {
      const cases: Array<[number, number, number]> = [
        [3, 12, 5], [4, 20, 7], [5, 15, 8], [6, 18, 4], [4, 28, 6]
      ];
      const [a, costA, b] = pick(cases);
      const unit = costA / a;
      const ans = unit * b;
      return {
        id: `srs_${skillId}_${idx}`,
        phase: 3,
        title: 'Erinnerungskarte · Proportionaler Dreisatz',
        prompt: `<b>${a} Gläser</b> Waldhonig kosten zusammen <b>${costA} €</b>. Wie viel kosten <b>${b} Gläser</b> desselben Honigs?`,
        fields: [{ kind: 'number', label: `Preis für ${b} Gläser (€)`, placeholder: '?' }],
        solution: [ans],
        hints: [
          `Rechne im Dreisatz zuerst über 1 Glas: ${costA} € ÷ ${a}.`,
          `1 Glas kostet ${unit} € → jetzt mal ${b} nehmen!`,
          `${b} Gläser Waldhonig kosten ${ans} €!`
        ]
      };
    }

    case 'pct_anti': {
      const cases: Array<[number, number, number]> = [
        [3, 20, 6], [4, 15, 6], [2, 30, 5], [6, 12, 4], [3, 16, 4]
      ];
      const [h1, t1, h2] = pick(cases);
      const ans = (h1 * t1) / h2;
      return {
        id: `srs_${skillId}_${idx}`,
        phase: 3,
        title: 'Erinnerungskarte · Antiproportionaler Dreisatz',
        prompt: `<b>${h1} Helfer</b> bauen die Lichtungs-Bänke in <b>${t1} Minuten</b> auf. Wie viele Minuten brauchen <b>${h2} Helfer</b> bei gleichem Tempo?`,
        fields: [{ kind: 'number', label: `Zeit für ${h2} Helfer (Min.)`, placeholder: '?' }],
        solution: [ans],
        hints: [
          'Achtung, antiproportional! Mehr Helfer brauchen weniger Zeit — erst für 1 Helfer malnehmen!',
          `1 Helfer allein bräuchte ${h1} · ${t1} = ${h1 * t1} Min. Teile jetzt durch ${h2} Helfer.`,
          `${h2} Helfer schaffen es in ${ans} Minuten!`
        ]
      };
    }

    case 'stat_mean': {
      const cases: Array<number[]> = [
        [4, 6, 8, 10], [5, 7, 9, 11], [3, 6, 9, 14], [6, 8, 10, 12], [2, 5, 9, 12]
      ];
      const vals = pick(cases);
      const sum = vals.reduce((a, b) => a + b, 0);
      const mean = sum / vals.length;
      return {
        id: `srs_${skillId}_${idx}`,
        phase: 4,
        title: 'Erinnerungskarte · Durchschnitt',
        prompt: `Vier Kinder sammeln im Wald <b>${vals.join(', ')}</b> Kastanien. Berechne das <b>arithmetische Mittel</b> (Durchschnitt)!`,
        fields: [{ kind: 'number', label: 'Durchschnitt', placeholder: '?' }],
        solution: [mean],
        hints: [
          'Addiere alle 4 Werte und teile die Summe durch 4.',
          `Summe: ${vals.join(' + ')} = ${sum}. Jetzt ${sum} ÷ ${vals.length}.`,
          `Der Durchschnitt liegt bei ${mean} Kastanien!`
        ]
      };
    }

    case 'stat_median': {
      const cases: Array<number[]> = [
        [14, 5, 9, 21, 7],
        [18, 4, 11, 8, 25],
        [12, 3, 19, 6, 10],
        [20, 7, 13, 5, 9],
        [16, 2, 11, 22, 8]
      ];
      const vals = pick(cases);
      const sorted = [...vals].sort((a, b) => a - b);
      const med = sorted[2];
      const span = sorted[4] - sorted[0];
      return {
        id: `srs_${skillId}_${idx}`,
        phase: 4,
        title: 'Erinnerungskarte · Median & Spannweite',
        prompt: `Gegeben ist die ungeordnete Messreihe: <b>${vals.join(' · ')}</b>. Bestimme zuerst den <b>Median</b> (erst ordnen!) und die <b>Spannweite</b>!`,
        fields: [
          { kind: 'number', label: 'Median', placeholder: '?' },
          { kind: 'number', label: 'Spannweite (Max − Min)', placeholder: '?' }
        ],
        solution: [med, span],
        hints: [
          'Wichtig: Immer zuerst der Größe nach ordnen, bevor du die Mitte abliest!',
          `Geordnet: ${sorted.join(' · ')}. Mitte = 3. Wert; Spannweite = ${sorted[4]} − ${sorted[0]}.`,
          `Median = ${med} und Spannweite = ${span}!`
        ]
      };
    }

    case 'stat_prob': {
      const cases: Array<[number, number]> = [
        [3, 9], [4, 12], [2, 8], [6, 10], [4, 10], [3, 12]
      ];
      const [fav, tot] = pick(cases);
      const ans = fmtReduced(fav, tot);
      return {
        id: `srs_${skillId}_${idx}`,
        phase: 4,
        title: 'Erinnerungskarte · Wahrscheinlichkeit',
        prompt: `In einem Stoffbeutel liegen <b>${tot} Kastanien</b>, davon sind <b>${fav} gold angemalt</b>. Wie groß ist die Wahrscheinlichkeit für eine goldene Kastanie als <b>vollständig gekürzter Bruch</b>?`,
        fields: [{ kind: 'fraction', label: 'Wahrscheinlichkeit (gekürzt)', requireReduced: true, placeholder: 'a/b' }],
        solution: [ans],
        hints: [
          'Laplace-Regel: günstige Fälle geteilt durch alle möglichen Fälle.',
          `Schreibe ${fav}/${tot} und kürze so weit wie möglich!`,
          `${fav}/${tot} vollständig gekürzt ergibt ${ans}!`
        ],
        meta: { requireReduced: true }
      };
    }

    case 'stat_tree': {
      const cases: Array<[number, number]> = [
        [1, 3], [1, 4], [2, 3], [2, 5], [3, 4]
      ];
      const [pN, pD] = pick(cases);
      const ans = fmtReduced(pN * pN, pD * pD);
      return {
        id: `srs_${skillId}_${idx}`,
        phase: 4,
        title: 'Erinnerungskarte · Pfadregel (2 Züge)',
        prompt: `Beim Waldkita-Glücksrad ist die Wahrscheinlichkeit für „Fuchs“ genau <b>${pN}/${pD}</b>. Wir drehen <b>zweimal nacheinander</b> (mit gleichen Chancen). Wie groß ist die Wahrscheinlichkeit für <b>zweimal „Fuchs“</b>?`,
        fields: [{ kind: 'fraction', label: 'Wahrscheinlichkeit (gekürzt)', requireReduced: true, placeholder: 'a/b' }],
        solution: [ans],
        hints: [
          'Pfadregel: Entlang eines Pfades im Baumdiagramm werden die Brüche multipliziert (×)!',
          `Rechne ${pN}/${pD} × ${pN}/${pD}.`,
          `Zweimal „Fuchs“ hat die Wahrscheinlichkeit ${ans}!`
        ],
        meta: { requireReduced: true }
      };
    }

    case 'lin_eval': {
      const cases: Array<[number, number, number]> = [
        [3, 4, 5], [2, 7, 6], [4, 3, 4], [5, 2, 3], [3, 6, 4]
      ];
      const [m, b, x] = pick(cases);
      const y = m * x + b;
      return {
        id: `srs_${skillId}_${idx}`,
        phase: 5,
        title: 'Erinnerungskarte · Funktionswert',
        prompt: `Für eine lineare Funktion gilt <b>y = ${m} · x + ${b}</b>. Berechne den Funktionswert <b>y für x = ${x}</b>!`,
        fields: [{ kind: 'number', label: 'Funktionswert y', placeholder: '?' }],
        solution: [y],
        hints: [
          `Setze x = ${x} in die Gleichung ein: ${m} · ${x} + ${b}.`,
          `Punkt- vor Strichrechnung: ${m} · ${x} = ${m * x}, dann + ${b}.`,
          `Der Funktionswert ist y = ${y}!`
        ]
      };
    }

    case 'lin_slope': {
      const cases: Array<[number, number, number, number]> = [
        [1, 3, 4, 12], [2, 5, 5, 11], [1, 2, 3, 10], [0, 4, 3, 16], [2, 7, 6, 15]
      ];
      const [x1, y1, x2, y2] = pick(cases);
      const m = (y2 - y1) / (x2 - x1);
      return {
        id: `srs_${skillId}_${idx}`,
        phase: 5,
        title: 'Erinnerungskarte · Steigung m',
        prompt: `Eine Gerade geht durch die beiden Punkte <b>A(${x1} | ${y1})</b> und <b>B(${x2} | ${y2})</b>. Berechne die <b>Steigung m</b>!`,
        fields: [{ kind: 'number', label: 'Steigung m', placeholder: '?' }],
        solution: [m],
        hints: [
          'Steigungsformel: m = (y₂ − y₁) ÷ (x₂ − x₁).',
          `Rechne (${y2} − ${y1}) ÷ (${x2} − ${x1}) = ${y2 - y1} ÷ ${x2 - x1}.`,
          `Die Steigung der Geraden beträgt m = ${m}!`
        ]
      };
    }

    case 'lin_zero': {
      const cases: Array<[number, number]> = [
        [12, 3], [15, 5], [16, 4], [18, 3], [20, 4]
      ];
      const [b, drop] = pick(cases);
      const zeroX = b / drop;
      return {
        id: `srs_${skillId}_${idx}`,
        phase: 5,
        title: 'Erinnerungskarte · Negative Steigung & Nullstelle',
        prompt: `Für ein ablaufendes Regenfass gilt <b>y = −${drop} · x + ${b}</b>. Gib die <b>Steigung m</b> (mit Minuszeichen!) und die <b>Nullstelle x</b> (wann y = 0) an!`,
        fields: [
          { kind: 'number', label: 'Steigung m (mit Minuszeichen)', placeholder: '?', allowNegative: true },
          { kind: 'number', label: 'Nullstelle x', placeholder: '?' }
        ],
        solution: [-drop, zeroX],
        hints: [
          `Die Zahl direkt vor x (mit Vorzeichen!) ist die Steigung m. Für die Nullstelle setze 0 = −${drop} · x + ${b}.`,
          `${drop} · x = ${b} → teile ${b} durch ${drop}.`,
          `Steigung m = −${drop} und Nullstelle bei x = ${zeroX}!`
        ]
      };
    }

    case 'lin_inter': {
      const cases: Array<[number, number, number, number]> = [
        [3, 4, 1, 12], [4, 2, 2, 10], [5, 5, 2, 17], [3, 6, 1, 16], [4, 3, 1, 15]
      ];
      const [mA, bA, mB, bB] = pick(cases);
      const xHit = (bB - bA) / (mA - mB);
      return {
        id: `srs_${skillId}_${idx}`,
        phase: 5,
        title: 'Erinnerungskarte · Schnittpunkt zweier Tarife',
        prompt: `Zwei Angebote haben die Gleichungen <b>y = ${mA} · x + ${bA}</b> und <b>y = ${mB} · x + ${bB}</b>. Bei welchem <b>x-Wert</b> sind beide Angebote genau gleich teuer?`,
        fields: [{ kind: 'number', label: 'Schnittstelle x', placeholder: '?' }],
        solution: [xHit],
        hints: [
          `Setze beide Terme gleich: ${mA} · x + ${bA} = ${mB} · x + ${bB}.`,
          `Bringe x auf eine Seite (${mA - mB} · x = ${bB - bA}) und teile durch ${mA - mB}.`,
          `Beide Angebote schneiden sich genau bei x = ${xHit}!`
        ]
      };
    }

    case 'quad_binom': {
      if (idx % 2 === 0) {
        const fwdCases: Array<[string, string, number, number]> = [
          ['(x + 4)²', 'x² + ?·x + ?', 8, 16],
          ['(x − 6)²', 'x² − ?·x + ?', 12, 36],
          ['(x + 7)²', 'x² + ?·x + ?', 14, 49]
        ];
        const [lhs, rhs, mid, sq] = fwdCases[Math.floor(idx / 2) % fwdCases.length];
        const bVal = Math.round(Math.sqrt(sq));
        return {
          id: `srs_${skillId}_${idx}`,
          phase: 5,
          title: 'Erinnerungskarte · Binomische Formel',
          prompt: `Wende die Binomische Formel an: <b>${lhs} = ${rhs}</b>. Bestimme die Zahl vor x (<b>2·a·b</b>) und das Endglied (<b>b²</b>)!`,
          fields: [
            { kind: 'number', label: 'Faktor vor x (2·a·b)', placeholder: '?' },
            { kind: 'number', label: 'Endglied (b²)', placeholder: '?' }
          ],
          solution: [mid, sq],
          hints: [
            `Achte auf das Mittelglied 2 · x · ${bVal}!`,
            `2 · ${bVal} = ${mid} und ${bVal}² = ${sq}.`,
            `${lhs} = ${rhs.replace('?', String(mid)).replace('?', String(sq))}!`
          ]
        };
      }
      const revCases: Array<[number, number]> = [[25, 5], [64, 8], [81, 9]];
      const [sq, root] = revCases[Math.floor(idx / 2) % revCases.length];
      return {
        id: `srs_${skillId}_${idx}`,
        phase: 5,
        title: 'Erinnerungskarte · 3. Binomische Formel rückwärts',
        prompt: `Faktorisiere mit der 3. Binomischen Formel rückwärts: <b>x² − ${sq} = (x + ?) · (x − ?)</b>. Welche positive Zahl steht in beiden Klammern?`,
        fields: [{ kind: 'number', label: 'Zahl in beiden Klammern', placeholder: '?' }],
        solution: [root],
        hints: [
          '3. Binomische Formel: a² − b² = (a + b) · (a − b).',
          `Ziehe die Wurzel aus ${sq}: √${sq}.`,
          `x² − ${sq} = (x + ${root}) · (x − ${root})!`
        ]
      };
    }

    case 'quad_factor': {
      const cases: Array<[string, number, number]> = [
        ['x² − 6·x = 0', 0, 6],
        ['x² + 4·x = 0', -4, 0],
        ['x² − 10·x = 0', 0, 10],
        ['x² + 8·x = 0', -8, 0],
        ['x² − 12·x = 0', 0, 12],
        ['x² + 5·x = 0', -5, 0]
      ];
      const [eq, x1, x2] = pick(cases);
      return {
        id: `srs_${skillId}_${idx}`,
        phase: 5,
        title: 'Erinnerungskarte · Ausklammern (Nullprodukt)',
        prompt: `Löse die quadratische Gleichung <b>${eq}</b> durch <b>Ausklammern von x</b> und ordne beide Lösungen von klein nach groß (<b>x₁ &lt; x₂</b>)!`,
        fields: [
          { kind: 'number', label: 'Kleinere Lösung x₁', placeholder: '?', allowNegative: true },
          { kind: 'number', label: 'Größere Lösung x₂', placeholder: '?', allowNegative: true }
        ],
        solution: [x1, x2],
        hints: [
          'Klammere x aus: x · (x ± k) = 0. Wann ist der erste Faktor x gleich 0?',
          'Eine Lösung ist immer x = 0; die zweite macht die Klammer zu 0.',
          `Die Lösungen sind x₁ = ${x1} und x₂ = ${x2}!`
        ]
      };
    }

    case 'quad_pq': {
      const cases: Array<[string, number, number, number, number]> = [
        ['x² − 6·x + 5 = 0', -6, 5, 1, 5],
        ['x² + 4·x − 5 = 0', 4, -5, -5, 1],
        ['x² − 8·x + 12 = 0', -8, 12, 2, 6],
        ['x² + 2·x − 8 = 0', 2, -8, -4, 2],
        ['x² − 4·x − 12 = 0', -4, -12, -2, 6],
        ['x² + 6·x + 8 = 0', 6, 8, -4, -2]
      ];
      const [eq, p, q, x1, x2] = pick(cases);
      const halfNeg = -p / 2;
      const disc = halfNeg * halfNeg - q;
      const root = Math.sqrt(disc);
      return {
        id: `srs_${skillId}_${idx}`,
        phase: 5,
        title: 'Erinnerungskarte · p-q-Formel',
        prompt: `Löse <b>${eq}</b> mit der p-q-Formel (<b>x₁,₂ = −p/2 ± √((p/2)² − q)</b>) und ordne <b>x₁ &lt; x₂</b>!`,
        fields: [
          { kind: 'number', label: 'Kleinere Lösung x₁', placeholder: '?', allowNegative: true },
          { kind: 'number', label: 'Größere Lösung x₂', placeholder: '?', allowNegative: true }
        ],
        solution: [x1, x2],
        hints: [
          `p = ${p} und q = ${q} → −p/2 = ${halfNeg}. Achte bei negativem q auf −(−q) = +q!`,
          `Unter der Wurzel: ${halfNeg * halfNeg} − (${q}) = ${disc} → √${disc} = ${root}.`,
          `x₁ = ${x1} und x₂ = ${x2}!`
        ]
      };
    }

    case 'quad_vertex': {
      const cases: Array<[string, number, number, string]> = [
        ['y = x² − 4·x + 6', 2, 2, '(x − 2)² + 2'],
        ['y = x² + 6·x + 10', -3, 1, '(x + 3)² + 1'],
        ['y = x² − 8·x + 15', 4, -1, '(x − 4)² − 1'],
        ['y = x² + 2·x − 3', -1, -4, '(x + 1)² − 4'],
        ['y = x² − 6·x + 12', 3, 3, '(x − 3)² + 3'],
        ['y = x² + 4·x + 7', -2, 3, '(x + 2)² + 3']
      ];
      const [expr, d, e, hintForm] = pick(cases);
      return {
        id: `srs_${skillId}_${idx}`,
        phase: 5,
        title: 'Erinnerungskarte · Scheitelpunkt S(d | e)',
        prompt: `Bringe die Parabel <b>${expr}</b> per quadratischer Ergänzung in die Scheitelpunktform und lies den <b>Scheitelpunkt S(d | e)</b> ab!`,
        fields: [
          { kind: 'number', label: 'Scheitel x-Wert d', placeholder: '?', allowNegative: true },
          { kind: 'number', label: 'Scheitel y-Wert e', placeholder: '?', allowNegative: true }
        ],
        solution: [d, e],
        hints: [
          'Halbiere die Zahl vor x und quadriere sie für die quadratische Ergänzung!',
          `Scheitelpunktform: y = ${hintForm} (Achtung Vorzeichen bei d!).`,
          `Der Scheitelpunkt liegt bei S(${d} | ${e})!`
        ]
      };
    }

    case 'vol_units': {
      const cases: Array<[number, number]> = [
        [2500, 1.5], [1500, 2.5], [3200, 0.8], [4500, 1.5], [1750, 1.25], [2400, 1.6]
      ];
      const [ml, dm3] = pick(cases);
      const totalL = Number((ml / 1000 + dm3).toFixed(2));
      return {
        id: `srs_${skillId}_${idx}`,
        phase: 6,
        title: 'Erinnerungskarte · Liter, ml & dm³',
        prompt: `An der Waldquelle schütten wir <b>${ml} ml</b> und <b>${String(dm3).replace('.', ',')} dm³</b> Quellwasser zusammen. Wie viele <b>Liter</b> sind das insgesamt?`,
        fields: [{ kind: 'number', label: 'Gesamtmenge (Liter)', placeholder: '?' }],
        solution: [totalL],
        hints: [
          'Merke: 1.000 ml = 1 Liter und 1 dm³ = exakt 1 Liter!',
          `${ml} ml = ${String(ml / 1000).replace('.', ',')} l → jetzt + ${String(dm3).replace('.', ',')} l rechnen!`,
          `Zusammen sind es genau ${String(totalL).replace('.', ',')} Liter!`
        ]
      };
    }

    case 'vol_cuboid': {
      const cases: Array<[number, number, number]> = [
        [5, 3, 4], [6, 2, 4], [4, 3, 5], [7, 2, 3], [5, 4, 3], [8, 2, 3]
      ];
      const [a, b, c] = pick(cases);
      const vol = a * b * c;
      if (idx % 2 === 1) {
        return {
          id: `srs_${skillId}_${idx}`,
          phase: 6,
          title: 'Erinnerungskarte · Quader-Höhe rückwärts',
          prompt: `In einen rechteckigen Wassertrog (<b>a = ${a} dm</b>, <b>b = ${b} dm</b>) passen genau <b>${vol} Liter</b> (dm³). Wie hoch ist der Trog (<b>c in dm</b>)?`,
          fields: [{ kind: 'number', label: 'Höhe c (dm)', placeholder: '?' }],
          solution: [c],
          hints: [
            `Berechne zuerst die Grundfläche G = ${a} · ${b} = ${a * b} dm².`,
            `Teile das Volumen durch die Grundfläche: ${vol} ÷ ${a * b}.`,
            `Die Höhe beträgt c = ${c} dm!`
          ]
        };
      }
      return {
        id: `srs_${skillId}_${idx}`,
        phase: 6,
        title: 'Erinnerungskarte · Quader-Volumen',
        prompt: `Ein hölzerner Wassertrog ist <b>${a} dm</b> lang, <b>${b} dm</b> breit und <b>${c} dm</b> hoch. Berechne sein <b>Volumen V in Litern</b> (dm³)!`,
        fields: [{ kind: 'number', label: 'Volumen V (Liter)', placeholder: '?' }],
        solution: [vol],
        hints: [
          'Quader-Formel: V = a · b · c.',
          `${a} · ${b} = ${a * b}, dann mal ${c}.`,
          `Das Volumen beträgt ${vol} Liter (dm³)!`
        ]
      };
    }

    case 'vol_surface': {
      const cases: Array<[number, number, number]> = [
        [4, 3, 2], [5, 3, 2], [6, 2, 2], [4, 4, 3], [5, 2, 3], [3, 3, 3]
      ];
      const [a, b, c] = pick(cases);
      const surf = 2 * (a * b + a * c + b * c);
      return {
        id: `srs_${skillId}_${idx}`,
        phase: 6,
        title: 'Erinnerungskarte · Oberfläche O',
        prompt: `Eine geschlossene Holzkiste hat die Maße <b>${a} dm × ${b} dm × ${c} dm</b>. Berechne ihren gesamten <b>Oberflächeninhalt O</b> (alle 6 Flächen) in dm²!`,
        fields: [{ kind: 'number', label: 'Oberfläche O (dm²)', placeholder: '?' }],
        solution: [surf],
        hints: [
          'Jede Seitenfläche kommt zweimal vor: O = 2·(a·b) + 2·(a·c) + 2·(b·c).',
          `${2 * a * b} + ${2 * a * c} + ${2 * b * c}.`,
          `Die gesamte Oberfläche beträgt O = ${surf} dm²!`
        ]
      };
    }

    case 'vol_cyl': {
      const cases: Array<[number, number]> = [
        [2, 5], [2, 10], [5, 4], [1, 10], [5, 2], [3, 10]
      ];
      const [r, h] = pick(cases);
      const vol = Number((3.14 * r * r * h).toFixed(2));
      return {
        id: `srs_${skillId}_${idx}`,
        phase: 6,
        title: 'Erinnerungskarte · Zylinder-Volumen',
        prompt: `Ein rundes Regenfass hat den Radius <b>r = ${r} dm</b> und die Höhe <b>h = ${h} dm</b>. Berechne das <b>Volumen V in Litern</b> (rechne mit <b>π = 3,14</b>)!`,
        fields: [{ kind: 'number', label: 'Volumen V (Liter)', placeholder: '?' }],
        solution: [vol],
        hints: [
          'Zylinder-Formel: V = π · r² · h = 3,14 · r · r · h.',
          `3,14 · ${r * r} · ${h} = 3,14 · ${r * r * h}.`,
          `In das Regenfass passen genau ${String(vol).replace('.', ',')} Liter!`
        ]
      };
    }
  }
}
