import type { AdaptiveState, ChapterProgress, SaveState, SrsState } from '../types';
import { createDefaultAdaptiveState } from './adaptive';
import { createDefaultSrsState } from './srs';

const STORAGE_KEY = 'matholia-waldkita-v4';

function createEmptyChapter(): ChapterProgress {
  return {
    step: 0,
    clearingStage: 0,
    awningTheme: 'sage',
    draft: null,
    activeExtra: null,
    extraQueue: [],
    examMarks: [],
    reviewQueue: [],
    revising: false,
    completedAt: null
  };
}

export function createDefaultState(): SaveState {
  return {
    version: 1,
    activeChapter: 'ch01',
    player: { x: 612, y: 486 },
    daylight: 'day',
    autoDaylight: true,
    windEnabled: true,
    soundVol: 0.38,
    musicVol: 0,
    studentLabel: '',
    ch01: createEmptyChapter(),
    ch01b: createEmptyChapter(),
    ch02: createEmptyChapter(),
    ch02b: createEmptyChapter(),
    ch03: createEmptyChapter(),
    ch04: createEmptyChapter(),
    ch05: createEmptyChapter(),
    ch05b: createEmptyChapter(),
    ch06: createEmptyChapter(),
    srs: createDefaultSrsState(),
    adaptive: createDefaultAdaptiveState(),
    mockExams: [],
    attempts: [],
    polaroids: [],
    festivalSeen: false,
    festivalMode: false
  };
}

let storageBlocked = false;

export function isStorageBlocked(): boolean {
  return storageBlocked;
}

function mergeChapter(base: ChapterProgress, incoming?: Partial<ChapterProgress>): ChapterProgress {
  return {
    ...base,
    ...(incoming || {}),
    extraQueue: Array.isArray(incoming?.extraQueue) ? incoming.extraQueue : [],
    examMarks: Array.isArray(incoming?.examMarks) ? incoming.examMarks : [],
    reviewQueue: Array.isArray(incoming?.reviewQueue) ? incoming.reviewQueue : []
  };
}

function mergeSrs(incoming?: Partial<SrsState>): SrsState {
  const base = createDefaultSrsState();
  if (!incoming || typeof incoming !== 'object') return base;
  return {
    cards: incoming.cards && typeof incoming.cards === 'object' ? { ...incoming.cards } : {},
    totalReviews: typeof incoming.totalReviews === 'number' ? incoming.totalReviews : 0,
    masteryStreak: typeof incoming.masteryStreak === 'number' ? incoming.masteryStreak : 0,
    timeOffsetDays: typeof incoming.timeOffsetDays === 'number' ? incoming.timeOffsetDays : 0
  };
}

function mergeAdaptive(incoming?: Partial<AdaptiveState>): AdaptiveState {
  const base = createDefaultAdaptiveState();
  if (!incoming || typeof incoming !== 'object') return base;
  return {
    mode: incoming.mode === 'compact' || incoming.mode === 'intensive' ? incoming.mode : 'auto',
    globalLoad: typeof incoming.globalLoad === 'number' ? Math.max(0, Math.min(1, incoming.globalLoad)) : base.globalLoad,
    chapterLoad: incoming.chapterLoad && typeof incoming.chapterLoad === 'object' ? { ...incoming.chapterLoad } : {},
    cleanStreak: typeof incoming.cleanStreak === 'number' ? Math.max(0, incoming.cleanStreak) : 0,
    extraSolved: typeof incoming.extraSolved === 'number' ? Math.max(0, incoming.extraSolved) : 0,
    drillSeed: typeof incoming.drillSeed === 'number' ? Math.max(0, incoming.drillSeed) : 0
  };
}

export function loadState(): SaveState {
  const base = createDefaultState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<SaveState>;
    if (!parsed || typeof parsed !== 'object') return base;
    const merged: SaveState = {
      ...base,
      ...parsed,
      studentLabel: typeof parsed.studentLabel === 'string' ? parsed.studentLabel.slice(0, 48) : '',
      activeChapter:
        parsed.activeChapter === 'ch01b' ||
        parsed.activeChapter === 'ch02' ||
        parsed.activeChapter === 'ch02b' ||
        parsed.activeChapter === 'ch03' ||
        parsed.activeChapter === 'ch04' ||
        parsed.activeChapter === 'ch05' ||
        parsed.activeChapter === 'ch05b' ||
        parsed.activeChapter === 'ch06'
          ? parsed.activeChapter
          : 'ch01',
      player: {
        x: typeof parsed.player?.x === 'number' ? parsed.player.x : base.player.x,
        y: typeof parsed.player?.y === 'number' ? parsed.player.y : base.player.y
      },
      ch01: mergeChapter(base.ch01, parsed.ch01),
      ch01b: mergeChapter(base.ch01b, parsed.ch01b),
      ch02: mergeChapter(base.ch02, parsed.ch02),
      ch02b: mergeChapter(base.ch02b, parsed.ch02b),
      ch03: mergeChapter(base.ch03, parsed.ch03),
      ch04: mergeChapter(base.ch04, parsed.ch04),
      ch05: mergeChapter(base.ch05, parsed.ch05),
      ch05b: mergeChapter(base.ch05b, parsed.ch05b),
      ch06: mergeChapter(base.ch06, parsed.ch06),
      srs: mergeSrs(parsed.srs),
      adaptive: mergeAdaptive(parsed.adaptive),
      mockExams: Array.isArray(parsed.mockExams) ? parsed.mockExams.slice(-15) : [],
      attempts: Array.isArray(parsed.attempts) ? parsed.attempts.slice(-200) : [],
      polaroids: Array.isArray(parsed.polaroids) ? parsed.polaroids : [],
      festivalSeen: Boolean(parsed.festivalSeen),
      festivalMode: Boolean(parsed.festivalMode)
    };
    return merged;
  } catch {
    storageBlocked = true;
    return base;
  }
}

export function saveState(st: SaveState): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(st));
    storageBlocked = false;
    return true;
  } catch {
    storageBlocked = true;
    return false;
  }
}

export function resetState(): SaveState {
  const fresh = createDefaultState();
  saveState(fresh);
  return fresh;
}
