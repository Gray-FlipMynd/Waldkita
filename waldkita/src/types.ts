export type DaylightMode = 'day' | 'golden' | 'evening';
export type AwningTheme = 'sage' | 'honey' | 'berry';

export interface SpriteRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface WorldZone {
  id: string;
  name: string;
  ico: string;
  chapterId: string;
  chapterLabel: string;
  topic: string;
  active: boolean;
  hit: { x: number; y: number; w: number; h: number };
  stand: { x: number; y: number };
  face: 0 | 1 | 2;
  flip: boolean;
  crop: { x: number; y: number; w: number; h: number };
  teaser: string;
}

export type ChapterId = 'ch01' | 'ch01b' | 'ch02' | 'ch02b' | 'ch03' | 'ch04' | 'ch05' | 'ch05b' | 'ch06';

export type FieldDef =
  | { kind: 'refine_cake'; baseNum: number; baseDen: number; maxFactor: number; targetFactor: number; mode?: 'bars' | 'cake' }
  | { kind: 'merge_bars'; startNum: number; startDen: number; divisors: number[]; targetDivisor: number }
  | { kind: 'dual_trays'; trays: number; slicesPerTray: number; targetSlices: number }
  | { kind: 'repeat_bars'; baseNum: number; baseDen: number; maxCount: number; targetCount: number; unitLabel?: string }
  | { kind: 'area_mul'; aNum: number; aDen: number; bNum: number; bDen: number }
  | { kind: 'pour_cups'; totalNum: number; totalDen: number; cupNum: number; cupDen: number; targetCups: number }
  | { kind: 'div_flip'; aNum: number; aDen: number; bNum: number; bDen: number }
  | { kind: 'rect_grid'; w: number; h: number; mode: 'area' | 'perimeter' }
  | { kind: 'lshape_cut'; totalW: number; totalH: number; cutW: number; cutH: number }
  | { kind: 'tri_fold'; base: number; height: number }
  | { kind: 'para_shear'; base: number; height: number }
  | { kind: 'kite_box'; e: number; f: number }
  | { kind: 'scale_ruler'; maxCm: number; targetCm: number; scale: number; objectLabel: string }
  | { kind: 'pct_grid'; litCount: number; fracLabel: string }
  | { kind: 'pct_bar'; totalLabel: string; targetPct: number }
  | { kind: 'discount_bar'; baseLabel: string; discountPct: number }
  | { kind: 'dreisatz_table'; fromCount: number; fromVal: string; toCount: number; unitLeft: string }
  | { kind: 'bar_chart_build'; bars: Array<{ label: string; value: number; color: string }> }
  | { kind: 'mean_stacks'; counts: number[]; labels: string[] }
  | { kind: 'median_sorter'; values: number[]; unit?: string }
  | { kind: 'prob_urn'; gold: number; brown: number; goldLabel: string; brownLabel: string }
  | { kind: 'prob_tree'; aLabel: string; aFrac: string; bLabel: string; bFrac: string }
  | { kind: 'func_table'; m: number; b: number; revealXs: number[]; askXs: number[]; unitX: string; unitY: string }
  | { kind: 'slope_tri'; m: number; b: number; xMax: number; yMax: number; dx: number }
  | { kind: 'neg_slope'; startY: number; dropPerStep: number; maxX: number }
  | { kind: 'intersect_slider'; mA: number; bA: number; mB: number; bB: number; maxX: number; targetX: number }
  | { kind: 'zipline_span'; xStart: number; yStart: number; xEnd: number; yEnd: number }
  | { kind: 'binom_square'; aLabel: string; b: number }
  | { kind: 'quad_complete'; p: number; q: number }
  | { kind: 'parabola_vertex'; targetD: number; targetE: number }
  | { kind: 'parabola_fence'; halfPerim: number; optX: number }
  | { kind: 'liter_pour'; cupMl: number; targetCups: number }
  | { kind: 'cuboid_layers'; a: number; b: number; c: number }
  | { kind: 'surface_net'; a: number; b: number; c: number }
  | { kind: 'step_trough'; a1: number; b1: number; c1: number; a2: number; b2: number; c2: number }
  | { kind: 'cyl_fill'; radiusDm: number; maxH: number; targetH: number }
  | { kind: 'barrel_compare'; rA: number; hA: number; rB: number; hB: number }
  | { kind: 'choices'; options: string[]; html?: boolean }
  | { kind: 'number'; label: string; unit?: string; placeholder?: string; allowNegative?: boolean }
  | { kind: 'fraction'; label: string; requireReduced?: boolean; placeholder?: string };

export type TaskVisual =
  | { type: 'cake_overlay'; cols: number; rows: number; lit: number }
  | { type: 'expand_bridge'; fromNum: number; fromDen: number; factor: number; hideTargetNum?: boolean }
  | { type: 'reduce_bridge'; fromNum: number; fromDen: number; divisor: number; hideTarget?: boolean }
  | { type: 'mul_bridge'; aNum: number; aDen: number; bNum: number; bDen: number }
  | { type: 'div_bridge'; aNum: number; aDen: number; bNum: number; bDen: number }
  | { type: 'compare_bars'; left: [number, number, string]; right: [number, number, string]; commonDen?: number }
  | { type: 'pitcher_add'; aNum: number; aDen: number; bNum: number; bDen: number; op: '+' | '-' }
  | { type: 'error_bar'; aNum: number; aDen: number; bNum: number; bDen: number; wrongNum: number; wrongDen: number }
  | { type: 'rect_blueprint'; aLabel: string; bLabel: string; title: string }
  | { type: 'lshape_blueprint'; totalW: number; totalH: number; topW: number; rightH: number; askMissing: 'left' | 'innerH' }
  | { type: 'tri_blueprint'; baseLabel: string; heightLabel: string; slantLabel?: string }
  | { type: 'square_blueprint'; aLabel: string; title: string }
  | { type: 'para_blueprint'; baseLabel: string; slantLabel: string; heightLabel: string }
  | { type: 'trapez_blueprint'; aLabel: string; cLabel: string; hLabel: string; sideLabel?: string }
  | { type: 'rhombus_blueprint'; eLabel: string; fLabel: string; aLabel: string }
  | { type: 'circle_blueprint'; rLabel?: string; dLabel?: string; mode: 'circumference' | 'area' | 'both' }
  | { type: 'scale_bridge'; scale: number; planLabel: string; realLabel: string; direction: 'toReal' | 'toPlan' }
  | { type: 'double_compare'; sideA: number; sideB: number }
  | { type: 'pct_bridge'; fromNum: number; fromDen: number; factor: number }
  | { type: 'pct_ratio_bar'; part: number; whole: number; label: string }
  | { type: 'pct_quarter_bar'; quarterLabel: string }
  | { type: 'pct_trap_bars'; startLabel: string; step1Label: string; pct: number }
  | { type: 'dreisatz_bridge'; fromCount: number; fromVal: string; toCount: number; unitLeft: string }
  | { type: 'anti_bars'; helpersA: number; timeA: string; helpersB: number }
  | { type: 'freq_bar'; part: number; whole: number; label: string }
  | { type: 'outlier_strip'; values: number[]; maxVal: number; unit: string }
  | { type: 'sorted_cards'; values: number[]; unit: string }
  | { type: 'mean_missing_bar'; known: number[]; targetMean: number; unit: string }
  | { type: 'prob_wheel'; slices: Array<{ label: string; count: number; color: string }> }
  | { type: 'dice_strip'; lioNums: number[]; miaNums: number[] }
  | { type: 'func_machine'; formula: string; op1: string; op2: string }
  | { type: 'graph_line'; m: number; b: number; xMax: number; yMax: number; p1: [number, number]; p2: [number, number]; showDelta?: boolean }
  | { type: 'two_points_bridge'; x1: number; y1: number; x2: number; y2: number }
  | { type: 'point_check_box'; formula: string; px: number; py: number }
  | { type: 'parallel_graph'; m: number; b1: number; b2: number; xMax: number; yMax: number }
  | { type: 'tariff_compare_bars'; xVal: number; eqA: string; eqB: string; valA: number; valB: number }
  | { type: 'binom_reverse'; eqA: string; eqB: string }
  | { type: 'factor_box'; expr: string; factored: string }
  | { type: 'pq_bridge'; eq: string; pLabel: string; qLabel: string }
  | { type: 'pq_norm_box'; rawEq: string; divisor: number }
  | { type: 'parabola_graph'; a: number; d: number; e: number; xMin: number; xMax: number; yMin: number; yMax: number; title: string }
  | { type: 'parabola_arch'; span: number; peakH: number; askX: number; eqLabel: string }
  | { type: 'parabola_toss'; startH: number; peakX: number; peakH: number; landX: number; eqLabel: string }
  | { type: 'unit_ladder' }
  | { type: 'cube_box'; edgeLabel: string }
  | { type: 'cuboid_blueprint'; aLabel: string; bLabel: string; cLabel: string; note?: string }
  | { type: 'cyl_blueprint'; rLabel: string; hLabel: string }
  | { type: 'strip'; num: number; den: number };

export interface TaskDef {
  id: string;
  phase: number;
  title: string;
  prompt: string;
  fields: FieldDef[];
  solution: (number | string)[];
  hints: [string, string, string];
  visual?: TaskVisual;
  meta?: {
    requireReduced?: boolean;
    adaptiveKind?:
      | 'reduce' | 'add' | 'sub' | 'mixed' | 'mul' | 'div'
      | 'rect' | 'compound' | 'triangle' | 'scale'
      | 'square' | 'para' | 'trapez' | 'kite_rhombus' | 'circle'
      | 'pct_conv' | 'pct_val' | 'rabatt' | 'dreisatz'
      | 'freq' | 'mean_med' | 'prob' | 'tree'
      | 'func_val' | 'slope_b' | 'two_points' | 'intersect'
      | 'binom' | 'pq_formula' | 'vertex_form' | 'quad_app'
      | 'vol_units' | 'vol_cuboid' | 'vol_surface' | 'vol_cyl';
    customCheck?: (vals: (number | string)[]) => string | null;
  };
  clearingStage?: number;
  isExam?: boolean;
  examLabel?: string;
}

export interface AttemptRecord {
  ts: number;
  chapterId: string;
  taskId: string;
  correct: boolean;
  hintsUsed: number;
  usedNotebook: boolean;
  isExam: boolean;
  isExtra: boolean;
}

export interface TaskDraft {
  values: (number | string)[];
  picked: number[];
  refineFactor: number;
  hintsUsed: number;
  usedNotebook: boolean;
  errors: number;
  solved?: boolean;
  explain?: string;
  extraTask?: TaskDef | null;
  extraQueue?: TaskDef[];
  pacingNote?: string;
}

export interface ChapterProgress {
  step: number;
  clearingStage: number;
  awningTheme: AwningTheme;
  draft: TaskDraft | null;
  activeExtra: TaskDef | null;
  extraQueue?: TaskDef[];
  examMarks: boolean[];
  reviewQueue: number[];
  revising: boolean;
  completedAt: number | null;
}

export type SrsSkillId =
  | 'frac_reduce' | 'frac_add_sub' | 'frac_mixed' | 'frac_mul_div'
  | 'geo_rect' | 'geo_compound' | 'geo_triangle' | 'geo_scale'
  | 'geo_square' | 'geo_para' | 'geo_trapez' | 'geo_kite' | 'geo_rhombus' | 'geo_circle'
  | 'pct_conv' | 'pct_rabatt' | 'pct_prop' | 'pct_anti'
  | 'stat_mean' | 'stat_median' | 'stat_prob' | 'stat_tree'
  | 'lin_eval' | 'lin_slope' | 'lin_zero' | 'lin_inter'
  | 'quad_binom' | 'quad_factor' | 'quad_pq' | 'quad_vertex'
  | 'vol_units' | 'vol_cuboid' | 'vol_surface' | 'vol_cyl';

export interface SrsCard {
  skillId: SrsSkillId;
  chapterGroup: 1 | 2 | 3 | 4 | 5 | 6;
  intervalDays: number;
  stability: number;
  ease: number;
  reps: number;
  lapses: number;
  dueAt: number;
  lastReviewedAt: number;
  variantIndex: number;
}

export interface SrsState {
  cards: Partial<Record<SrsSkillId, SrsCard>>;
  totalReviews: number;
  masteryStreak: number;
  timeOffsetDays: number;
}

export type MockExamMode = 'quick6' | 'full12';

export interface MockExamChapterScore {
  chapterGroup: 1 | 2 | 3 | 4 | 5 | 6;
  correct: number;
  total: number;
}

export interface MockExamRecord {
  ts: number;
  mode: MockExamMode;
  score: number;
  total: number;
  pct: number;
  grade: number;
  durationSec: number;
  timedMinutes: number;
  timedOut: boolean;
  chapters: MockExamChapterScore[];
}

export type PacingMode = 'auto' | 'compact' | 'intensive';
export type PacingTier = 'flott' | 'festigend' | 'intensiv';

export interface AdaptiveState {
  mode: PacingMode;
  globalLoad: number;
  chapterLoad: Partial<Record<1 | 2 | 3 | 4 | 5 | 6, number>>;
  cleanStreak: number;
  extraSolved: number;
  drillSeed: number;
}

export interface SaveState {
  version: 1;
  activeChapter: ChapterId;
  player: { x: number; y: number };
  daylight: DaylightMode;
  autoDaylight: boolean;
  windEnabled: boolean;
  soundVol: number;
  musicVol: number;
  studentLabel?: string;
  ch01: ChapterProgress;
  ch01b: ChapterProgress;
  ch02: ChapterProgress;
  ch02b: ChapterProgress;
  ch03: ChapterProgress;
  ch04: ChapterProgress;
  ch05: ChapterProgress;
  ch05b: ChapterProgress;
  ch06: ChapterProgress;
  srs: SrsState;
  adaptive: AdaptiveState;
  mockExams: MockExamRecord[];
  attempts: AttemptRecord[];
  polaroids: number[];
  festivalSeen?: boolean;
  festivalMode?: boolean;
}
