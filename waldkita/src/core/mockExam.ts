import { getPacingProfile, recordAdaptiveOutcome } from './adaptive';
import { evaluateFractionInput, evaluateNumberInput } from './mathEval';
import { getFestStamps } from './progression';
import {
  SRS_SKILLS,
  SRS_SKILL_MAP,
  computeExamReadiness,
  generateRecallVariant,
  getSrsNow,
  recordChapterOutcome
} from './srs';
import type {
  MockExamChapterScore,
  MockExamMode,
  MockExamRecord,
  SaveState,
  SrsSkillId,
  TaskDef
} from '../types';

export interface MockExamChapterInfo {
  group: 1 | 2 | 3 | 4 | 5 | 6;
  ico: string;
  shortTitle: string;
  title: string;
}

export const MOCK_CHAPTERS: readonly MockExamChapterInfo[] = [
  { group: 1, ico: '🥧', shortTitle: 'Brüche', title: 'Kap. 1 · Bruchrechnung' },
  { group: 2, ico: '📐', shortTitle: 'Geometrie', title: 'Kap. 2 · Geometrie & Maßstab' },
  { group: 3, ico: '🪧', shortTitle: 'Prozent', title: 'Kap. 3 · Prozent & Dreisatz' },
  { group: 4, ico: '📊', shortTitle: 'Statistik', title: 'Kap. 4 · Statistik & Zufall' },
  { group: 5, ico: '📈', shortTitle: 'Funktionen', title: 'Kap. 5 · Lineare & Quadr. Funktionen' },
  { group: 6, ico: '💧', shortTitle: 'Volumen', title: 'Kap. 6 · Volumen & Körper' }
];

export interface MockExamItem {
  index: number;
  skillId: SrsSkillId;
  chapterGroup: 1 | 2 | 3 | 4 | 5 | 6;
  chapterTitle: string;
  ico: string;
  skillTitle: string;
  task: TaskDef;
}

export interface MockExamItemResult {
  item: MockExamItem;
  ok: boolean;
  givenDisplay: string;
  expectedDisplay: string;
  note: string;
}

export interface MockExamEvaluation {
  record: MockExamRecord;
  results: MockExamItemResult[];
  gradeLabel: string;
  weakestGroups: MockExamChapterInfo[];
  strongestGroups: MockExamChapterInfo[];
}

const SKILLS_BY_GROUP: Record<1 | 2 | 3 | 4 | 5 | 6, SrsSkillId[]> = {
  1: SRS_SKILLS.filter(s => s.chapterGroup === 1).map(s => s.id),
  2: SRS_SKILLS.filter(s => s.chapterGroup === 2).map(s => s.id),
  3: SRS_SKILLS.filter(s => s.chapterGroup === 3).map(s => s.id),
  4: SRS_SKILLS.filter(s => s.chapterGroup === 4).map(s => s.id),
  5: SRS_SKILLS.filter(s => s.chapterGroup === 5).map(s => s.id),
  6: SRS_SKILLS.filter(s => s.chapterGroup === 6).map(s => s.id)
};

/**
 * Standard German MBA / Realschul-Notenschlüssel (IHK / KMK-orientiert).
 */
export function computeMbaGrade(pct: number): { grade: number; label: string } {
  if (pct >= 92) return { grade: 1, label: 'Sehr gut (Prüfungsreif!)' };
  if (pct >= 81) return { grade: 2, label: 'Gut (Sicher auf MBA-Kurs)' };
  if (pct >= 67) return { grade: 3, label: 'Befriedigend (Solide Basis)' };
  if (pct >= 50) return { grade: 4, label: 'Ausreichend (Bestanden – gezielt festigen)' };
  if (pct >= 30) return { grade: 5, label: 'Mangelhaft (Noch Lücken schließen)' };
  return { grade: 6, label: 'Ungenügend (Erst Kapitel & Karten üben)' };
}

/**
 * Build a balanced, spoiler-free Mini-MBA mock exam across all 6 chapters.
 * - `quick6`: 6 tasks (1 per chapter)
 * - `full12`: 12 tasks (2 distinct skills per chapter)
 * Each attempt rotates cleanly through the 24 skills and 6 number variants per skill (144 total).
 */
export function buildMockExam(mode: MockExamMode, attemptIndex: number = 0): MockExamItem[] {
  const perChapter = mode === 'full12' ? 2 : 1;
  const items: MockExamItem[] = [];
  const seed = Math.max(0, Math.floor(attemptIndex));

  for (const ch of MOCK_CHAPTERS) {
    const pool = SKILLS_BY_GROUP[ch.group];
    for (let slot = 0; slot < perChapter; slot++) {
      // Spread selection cleanly across all skills in each chapter across successive runs
      const skillOffset = (seed * perChapter + slot + (ch.group % 2)) % pool.length;
      const skillId = pool[skillOffset];
      const variantIndex = (seed + slot * 3 + ch.group) % 6;
      const task = generateRecallVariant(skillId, variantIndex);
      const meta = SRS_SKILL_MAP[skillId];

      items.push({
        index: items.length,
        skillId,
        chapterGroup: ch.group,
        chapterTitle: ch.title,
        ico: meta.ico,
        skillTitle: meta.title,
        task
      });
    }
  }

  return items;
}

function formatExpectedValue(val: number | string, unit?: string): string {
  const base = typeof val === 'number' ? String(val).replace('.', ',') : String(val);
  return unit ? `${base} ${unit}` : base;
}

export function evaluateMockExamItem(
  item: MockExamItem,
  rawValues: (number | string)[]
): MockExamItemResult {
  const { task } = item;
  let allOk = true;
  const givenParts: string[] = [];
  const expectedParts: string[] = [];
  let note = '';

  for (let i = 0; i < task.fields.length; i++) {
    const f = task.fields[i];
    const exp = task.solution[i];
    const raw = rawValues[i] ?? '';
    const trimmed = String(raw).trim();

    if (f.kind === 'fraction') {
      givenParts.push(trimmed || '–');
      expectedParts.push(String(exp));
      const res = evaluateFractionInput(trimmed, String(exp), f.requireReduced ?? true);
      if (!res.ok) {
        allOk = false;
        if (!note && res.feedback) note = res.feedback;
      }
    } else if (f.kind === 'number') {
      givenParts.push(trimmed ? (f.unit ? `${trimmed} ${f.unit}` : trimmed) : '–');
      expectedParts.push(formatExpectedValue(exp, f.unit));
      if (!trimmed || !evaluateNumberInput(trimmed, Number(exp))) {
        allOk = false;
      }
    }
  }

  if (!note) {
    note = allOk
      ? task.hints[2]
      : (givenParts.every(g => g === '–') ? `Übersprungen. ${task.hints[2]}` : task.hints[2]);
  }

  return {
    item,
    ok: allOk,
    givenDisplay: givenParts.join(' · '),
    expectedDisplay: expectedParts.join(' · '),
    note
  };
}

/**
 * Grade a completed Mini-MBA mock exam, record it persistently in `st.mockExams`,
 * and sync results honestly into `st.srs` (missed skills become due in 1 day!).
 */
export function gradeMockExam(
  st: SaveState,
  mode: MockExamMode,
  items: MockExamItem[],
  answersByItem: (number | string)[][],
  durationSec: number,
  timedMinutes: number,
  timedOut: boolean,
  nowMs: number = getSrsNow(st)
): MockExamEvaluation {
  const results: MockExamItemResult[] = items.map((item, idx) =>
    evaluateMockExamItem(item, answersByItem[idx] || [])
  );

  const chapterScores: MockExamChapterScore[] = MOCK_CHAPTERS.map(ch => {
    const groupRes = results.filter(r => r.item.chapterGroup === ch.group);
    return {
      chapterGroup: ch.group,
      correct: groupRes.filter(r => r.ok).length,
      total: groupRes.length
    };
  });

  const score = results.filter(r => r.ok).length;
  const total = results.length;
  const pct = total > 0 ? Math.round((score / total) * 100) : 0;
  const { grade, label: gradeLabel } = computeMbaGrade(pct);

  const record: MockExamRecord = {
    ts: Date.now(),
    mode,
    score,
    total,
    pct,
    grade,
    durationSec: Math.max(1, Math.round(durationSec)),
    timedMinutes,
    timedOut,
    chapters: chapterScores
  };

  // Sync each exam item honestly into Spaced Repetition & Adaptive Pacing!
  for (const res of results) {
    recordChapterOutcome(st, res.item.skillId, !res.ok, nowMs);
    recordAdaptiveOutcome(st, res.item.chapterGroup, res.ok ? 0 : 1, 0, false);
  }

  st.mockExams = [...(st.mockExams || []), record].slice(-15);

  const weakestGroups = MOCK_CHAPTERS.filter(ch => {
    const cs = chapterScores.find(c => c.chapterGroup === ch.group);
    return cs && cs.total > 0 && cs.correct < cs.total;
  });

  const strongestGroups = MOCK_CHAPTERS.filter(ch => {
    const cs = chapterScores.find(c => c.chapterGroup === ch.group);
    return cs && cs.total > 0 && cs.correct === cs.total;
  });

  return { record, results, gradeLabel, weakestGroups, strongestGroups };
}

export function getBestMockExam(st: SaveState): MockExamRecord | null {
  const list = st.mockExams || [];
  if (list.length === 0) return null;
  return list.reduce((best, cur) => (cur.pct > best.pct || (cur.pct === best.pct && cur.total > best.total) ? cur : best), list[0]);
}

export function formatDuration(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, '0')} Min`;
}

function fmtDateDe(ts: number): string {
  try {
    return new Date(ts).toLocaleString('de-DE', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch {
    return new Date(ts).toISOString().slice(0, 16).replace('T', ' ');
  }
}

/**
 * Generate a 100% offline, DSGVO-compliant plain-text learning report for teachers & students.
 */
export function buildTeacherReportText(st: SaveState, nowMs: number = getSrsNow(st)): string {
  const fest = getFestStamps(st);
  const readiness = computeExamReadiness(st, nowMs);
  const pacing = getPacingProfile(st);
  const modeLabel = pacing.mode === 'compact' ? 'Kompakt' : pacing.mode === 'intensive' ? 'Intensiv' : 'Auto (Adaptiv)';
  const exams = st.mockExams || [];
  const name = (st.studentLabel || '').trim() || 'Anonym (kein Kürzel eingetragen)';
  const lines: string[] = [
    '====================================================',
    'MATHOLIA · WALDKITA FUCHSBAU — MBA-LERNSTANDSBERICHT',
    '====================================================',
    `Schüler/in / Kürzel : ${name}`,
    `Erstellt am         : ${fmtDateDe(Date.now())}`,
    `Festwochen-Stempel  : ${fest.earned} / ${fest.total} Kapitel abgeschlossen`,
    `MBA-Prüfungsreife   : ${readiness.overallPct} % (${readiness.unlockedCount} / ${readiness.totalSkills} Kompetenzen aktiv, ${readiness.dueCount} Karten fällig)`,
    `Übungs-Kompass      : ${pacing.label} (${pacing.loadPct} % Bedarf · Modus: ${modeLabel} · ${st.adaptive?.extraSolved || 0} Festigungs-Runden)`,
    `Erinnerungskarten   : ${st.srs.totalReviews} Wiederholungen absolviert`,
    '',
    '--- 1. PRÜFUNGSREIFE NACH THEMENFELD ---'
  ];

  for (const ch of readiness.chapters) {
    const status = ch.chapterDone ? 'Kapitel ✓' : 'in Arbeit';
    lines.push(
      `• ${ch.title.padEnd(32, ' ')} : ${String(ch.readinessPct).padStart(3, ' ')} %  (${ch.unlocked}/${ch.total} Kompetenzen, ${ch.due} fällig · ${status})`
    );
  }

  lines.push('', '--- 2. MINI-MBA-PROBEPRÜFUNGEN ---');
  if (exams.length === 0) {
    lines.push('Noch keine Mini-MBA-Probeprüfung abgegeben.');
  } else {
    exams.slice().reverse().forEach((ex, idx) => {
      const modeLbl = ex.mode === 'full12' ? 'Vollprüfung (12 Aufg.)' : 'Kurz-Check (6 Aufg.)';
      const chSummary = ex.chapters.map(c => `K${c.chapterGroup}:${c.correct}/${c.total}`).join(' | ');
      lines.push(
        `${idx + 1}. ${fmtDateDe(ex.ts)} · ${modeLbl} · ${ex.score}/${ex.total} (${ex.pct} %, Note ${ex.grade}) · ${formatDuration(ex.durationSec)}${ex.timedOut ? ' [Zeit abgelaufen]' : ''}`
      );
      lines.push(`   Themen: ${chSummary}`);
    });
  }

  lines.push(
    '',
    'Hinweis: 100 % offline auf dem Schülergerät erzeugt (keine Serverübertragung).'
  );
  return lines.join('\n');
}

/**
 * Generate a German Excel-friendly semicolon CSV (with UTF-8 BOM) for class spreadsheets.
 */
export function buildTeacherReportCsv(st: SaveState, nowMs: number = getSrsNow(st)): string {
  const fest = getFestStamps(st);
  const readiness = computeExamReadiness(st, nowMs);
  const pacing = getPacingProfile(st);
  const best = getBestMockExam(st);
  const latest = (st.mockExams || []).slice(-1)[0] || null;
  const escCsv = (v: string | number): string => `"${String(v).replace(/"/g, '""')}"`;

  const headers = [
    'Datum',
    'Kuerzel',
    'Kapitel_Stempel',
    'Pruefungsreife_Prozent',
    'Kompetenzen_Aktiv',
    'Karten_Faellig',
    'Kompass_Stufe',
    'Kompass_Bedarf_Pct',
    'Festigungs_Runden',
    'K1_Brueche_Pct',
    'K2_Geometrie_Pct',
    'K3_Prozent_Pct',
    'K4_Statistik_Pct',
    'K5_Funktionen_Pct',
    'K6_Volumen_Pct',
    'Anzahl_MiniMBA',
    'Letzte_MiniMBA_Punkte',
    'Letzte_MiniMBA_Prozent',
    'Letzte_MiniMBA_Note',
    'Beste_MiniMBA_Prozent',
    'Beste_MiniMBA_Note'
  ];

  const row = [
    fmtDateDe(Date.now()),
    (st.studentLabel || '').trim() || 'Anonym',
    `${fest.earned}/${fest.total}`,
    readiness.overallPct,
    `${readiness.unlockedCount}/${readiness.totalSkills}`,
    readiness.dueCount,
    pacing.label,
    pacing.loadPct,
    st.adaptive?.extraSolved || 0,
    ...readiness.chapters.map(c => c.readinessPct),
    (st.mockExams || []).length,
    latest ? `${latest.score}/${latest.total}` : '-',
    latest ? latest.pct : '-',
    latest ? latest.grade : '-',
    best ? best.pct : '-',
    best ? best.grade : '-'
  ];

  return '\uFEFF' + headers.map(escCsv).join(';') + '\n' + row.map(escCsv).join(';') + '\n';
}
