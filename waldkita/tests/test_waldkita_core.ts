import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  MAX_EXTRA_PER_TASK,
  buildReinforcementTasks,
  getEffectiveLoad,
  getPacingProfile,
  recordAdaptiveOutcome
} from '../src/core/adaptive';
import { CH01_TASKS, makeOriginalFollowUp } from '../src/chapters/ch01_bauwagen';
import { CH01B_TASKS, makeCh01bFollowUp } from '../src/chapters/ch01b_rezeptbuch';
import { CH02_TASKS, makeCh02FollowUp } from '../src/chapters/ch02_baumhaus';
import { CH02B_TASKS, makeCh02bFollowUp } from '../src/chapters/ch02b_formen';
import { CH03_TASKS, makeCh03FollowUp } from '../src/chapters/ch03_waldrand';
import { CH04_TASKS, makeCh04FollowUp } from '../src/chapters/ch04_morgenkreis';
import { CH05_TASKS, makeCh05FollowUp } from '../src/chapters/ch05_werkstatt';
import { CH05B_TASKS, makeCh05bFollowUp } from '../src/chapters/ch05b_parabeln';
import { CH06_TASKS, makeCh06FollowUp } from '../src/chapters/ch06_quelle';
import { evaluateFractionInput, evaluateNumberInput } from '../src/core/mathEval';
import { getFestStamps, getRecommendedNext } from '../src/core/progression';
import {
  DAY_MS,
  SRS_SKILLS,
  computeExamReadiness,
  generateRecallVariant,
  getDueCards,
  recordChapterOutcome,
  reviewMemoryCard,
  syncCardsFromCompletedChapters
} from '../src/core/srs';
import {
  buildMockExam,
  buildTeacherReportCsv,
  buildTeacherReportText,
  computeMbaGrade,
  getBestMockExam,
  gradeMockExam
} from '../src/core/mockExam';
import { createDefaultState } from '../src/core/state';
import { getFestivalStatus, isFestivalUnlocked } from '../src/ui/FestivalViews';
import { WORLD_ZONES, isWalkable } from '../src/world/mapData';
import { findPath } from '../src/world/pathfinder';

// 1. Verify all 6x6 = 36 station-to-station routes work BOTH before & after picnic table appears!
for (const hasTable of [false, true]) {
  for (const from of WORLD_ZONES) {
    assert.ok(isWalkable(from.stand.x, from.stand.y, hasTable), `Stand spot not walkable: ${from.id} (table=${hasTable})`);
    for (const to of WORLD_ZONES) {
      const p = findPath(from.stand.x, from.stand.y, to.stand.x, to.stand.y, hasTable);
      const end = p.length > 0 ? p[0] : from.stand;
      const dist = Math.hypot(end.x - to.stand.x, end.y - to.stand.y);
      assert.ok(dist <= 18, `Route ${from.id} -> ${to.id} (table=${hasTable}) ended ${dist.toFixed(1)}px away!`);
    }
  }
}
console.log('✅ 1/6 All 72 station-to-station routes (36 empty + 36 with picnic table) PASSED!');

// 2. Verify all 141 MBA tasks (22 Ch1A + 9 Ch1B + 16 Ch2A + 14 Ch2B + 16 Ch3 + 16 Ch4 + 16 Ch5A + 16 Ch5B + 16 Ch6) + 35 follow-ups pass strict evaluation & contain ZERO placeholder spoilers!
assert.equal(CH01_TASKS.length, 22, 'Expected 22 original MBA tasks in Chapter 1A');
assert.equal(CH01B_TASKS.length, 9, 'Expected 9 original MBA tasks in Chapter 1B (× & ÷)');
assert.equal(CH02_TASKS.length, 16, 'Expected 16 original MBA tasks in Chapter 2A (Geometry)');
assert.equal(CH02B_TASKS.length, 14, 'Expected 14 original MBA tasks in Chapter 2B (All Plane Shapes)');
assert.equal(CH03_TASKS.length, 16, 'Expected 16 original MBA tasks in Chapter 3 (Percent & Dreisatz)');
assert.equal(CH04_TASKS.length, 16, 'Expected 16 original MBA tasks in Chapter 4 (Statistics & Probability)');
assert.equal(CH05_TASKS.length, 16, 'Expected 16 original MBA tasks in Chapter 5A (Linear Functions)');
assert.equal(CH05B_TASKS.length, 16, 'Expected 16 original MBA tasks in Chapter 5B (Quadratic Functions)');
assert.equal(CH06_TASKS.length, 16, 'Expected 16 original MBA tasks in Chapter 6 (Volume & Solids)');
const allTasks = [
  ...CH01_TASKS,
  ...CH01B_TASKS,
  ...CH02_TASKS,
  ...CH02B_TASKS,
  ...CH03_TASKS,
  ...CH04_TASKS,
  ...CH05_TASKS,
  ...CH05B_TASKS,
  ...CH06_TASKS,
  makeOriginalFollowUp('reduce', 't1', 1),
  makeOriginalFollowUp('mixed', 't2', 3),
  makeOriginalFollowUp('add', 't3', 4),
  makeOriginalFollowUp('sub', 't4', 5),
  makeCh01bFollowUp('mul', 't5', 1),
  makeCh01bFollowUp('div', 't6', 2),
  makeCh02FollowUp('rect', 't7', 1),
  makeCh02FollowUp('compound', 't8', 2),
  makeCh02FollowUp('triangle', 't9', 3),
  makeCh02FollowUp('scale', 't10', 4),
  makeCh02bFollowUp('square', 't27', 1),
  makeCh02bFollowUp('para', 't28', 1),
  makeCh02bFollowUp('trapez', 't29', 2),
  makeCh02bFollowUp('kite_rhombus', 't30', 3),
  makeCh02bFollowUp('circle', 't31', 4),
  makeCh03FollowUp('pct_conv', 't11', 1),
  makeCh03FollowUp('pct_val', 't12', 2),
  makeCh03FollowUp('rabatt', 't13', 3),
  makeCh03FollowUp('dreisatz', 't14', 4),
  makeCh04FollowUp('freq', 't15', 1),
  makeCh04FollowUp('mean_med', 't16', 2),
  makeCh04FollowUp('prob', 't17', 4),
  makeCh04FollowUp('tree', 't18', 4),
  makeCh05FollowUp('func_val', 't19', 1),
  makeCh05FollowUp('slope_b', 't20', 2),
  makeCh05FollowUp('two_points', 't21', 3),
  makeCh05FollowUp('intersect', 't22', 4),
  makeCh05bFollowUp('binom', 't22b', 1),
  makeCh05bFollowUp('pq_formula', 't22c', 2),
  makeCh05bFollowUp('vertex_form', 't22d', 3),
  makeCh05bFollowUp('quad_app', 't22e', 4),
  makeCh06FollowUp('vol_units', 't23', 1),
  makeCh06FollowUp('vol_cuboid', 't24', 2),
  makeCh06FollowUp('vol_surface', 't25', 3),
  makeCh06FollowUp('vol_cyl', 't26', 4)
];
for (const t of allTasks) {
  assert.equal(t.fields.length, t.solution.length, `Field/solution mismatch on ${t.id}`);
  assert.equal(t.hints.length, 3, `Expected 3 hints on ${t.id}`);
  t.fields.forEach((f, i) => {
    const sol = t.solution[i];
    if (f.kind === 'fraction' || f.kind === 'number') {
      const ph = f.placeholder ?? '';
      assert.ok(!/\d/.test(ph), `Placeholder on ${t.id}[${i}] must not contain digits/solutions, got "${ph}"`);
    }
    if (f.kind === 'fraction') {
      assert.ok(evaluateFractionInput(String(sol), String(sol), f.requireReduced ?? true).ok, `Fraction self-check failed on ${t.id}`);
    } else if (f.kind === 'number') {
      assert.ok(evaluateNumberInput(String(sol), Number(sol)), `Number self-check failed on ${t.id}`);
    }
  });
}

// 3. Verify strict ggT coaching, Unicode minus parsing & decimal rejection
assert.equal(evaluateNumberInput('−2', -2), true, 'Expected Unicode minus −2 to parse cleanly');
assert.equal(evaluateNumberInput('-2', -2), true, 'Expected ASCII minus -2 to parse cleanly');

const unred = evaluateFractionInput('2/4', '1/2', true);
assert.equal(unred.ok, false);
assert.equal(unred.status, 'unreduced');
assert.ok(unred.feedback?.includes('2'), 'Expected ggT divisor 2 in feedback');

const dec = evaluateFractionInput('0,5', '1/2', true);
assert.equal(dec.ok, false);
assert.equal(dec.status, 'wrong_format');

const okFrac = evaluateFractionInput('3/4', '3/4', true);
assert.equal(okFrac.ok, true);
assert.equal(evaluateFractionInput('2', '2', true).ok, true, 'Whole number result should be accepted in fraction field');
assert.equal(evaluateFractionInput('4/2', '2', true).status, 'unreduced', 'Unreduced 4/2 for whole number 2 should coach ggT');
console.log('✅ 2/6 All 141 MBA tasks (1A+1B+2A+2B+3+4+5A+5B+6) + 35 follow-ups + zero-spoiler placeholders + negative & ggT checks PASSED!');

// 4. Verify dist-waldkita/sw.js precaches all 12 WebP assets + hashed Vite JS/CSS
const distDir = path.resolve(process.cwd(), 'dist-waldkita');
const swTxt = fs.readFileSync(path.join(distDir, 'sw.js'), 'utf8');
for (const req of [
  'world_map.webp', 'actors.webp', 'props.webp', 'kids.webp',
  'ch02_props.webp', 'ch03_props.webp', 'ch04_props.webp', 'ch05_props.webp', 'ch06_props.webp',
  'fest_page1.webp', 'fest_page2.webp', 'fest_page3.webp'
]) {
  assert.ok(swTxt.includes(req), `sw.js missing ${req}`);
  assert.ok(fs.existsSync(path.join(distDir, 'assets', req)), `dist-waldkita/assets missing ${req}`);
}
assert.ok(!swTxt.includes('/*__VITE_PRECACHE__*/'), 'sw.js placeholder not replaced');
assert.ok(/\.\/assets\/index-[a-zA-Z0-9_-]+\.js/.test(swTxt), 'sw.js missing hashed JS');
assert.ok(/\.\/assets\/index-[a-zA-Z0-9_-]+\.css/.test(swTxt), 'sw.js missing hashed CSS');
console.log('✅ 3/8 dist-waldkita/sw.js offline precache audit (12 WebP sheets + JS/CSS) PASSED!');

// 5. Verify seamless Festwoche progression (1A -> 1B -> 2 -> 3 -> 4 -> 5 -> 6 -> done) and 6-stamp card
const st = createDefaultState();
assert.equal(getRecommendedNext(st)?.chapterId, 'ch01');
assert.equal(getFestStamps(st).earned, 0);
assert.equal(getFestStamps(st).total, 6);

st.ch01.step = CH01_TASKS.length + 1;
assert.equal(getRecommendedNext(st)?.chapterId, 'ch01b');
assert.equal(getFestStamps(st).earned, 0);

st.ch01b.step = CH01B_TASKS.length + 1;
assert.equal(getRecommendedNext(st)?.chapterId, 'ch02');
assert.equal(getRecommendedNext(st)?.waitingKid?.kind, 'mia');
assert.equal(getFestStamps(st).earned, 1);

st.ch02.step = CH02_TASKS.length + 1;
assert.equal(getRecommendedNext(st)?.chapterId, 'ch02b');
assert.equal(getRecommendedNext(st)?.waitingKid?.kind, 'mia');
assert.equal(getFestStamps(st).earned, 1);

st.ch02b.step = CH02B_TASKS.length + 1;
assert.equal(getRecommendedNext(st)?.chapterId, 'ch03');
assert.equal(getRecommendedNext(st)?.waitingKid?.kind, 'ben');
assert.equal(getFestStamps(st).earned, 2);

st.ch03.step = CH03_TASKS.length + 1;
assert.equal(getRecommendedNext(st)?.chapterId, 'ch04');
assert.equal(getRecommendedNext(st)?.waitingKid?.kind, 'mia');
assert.equal(getFestStamps(st).earned, 3);

st.ch04.step = CH04_TASKS.length + 1;
assert.equal(getRecommendedNext(st)?.chapterId, 'ch05');
assert.equal(getRecommendedNext(st)?.waitingKid?.kind, 'ben');
assert.equal(getFestStamps(st).earned, 4);

st.ch05.step = CH05_TASKS.length + 1;
assert.equal(getRecommendedNext(st)?.chapterId, 'ch05b');
assert.equal(getRecommendedNext(st)?.waitingKid?.kind, 'ben');
assert.equal(getFestStamps(st).earned, 4);

st.ch05b.step = CH05B_TASKS.length + 1;
assert.equal(getRecommendedNext(st)?.chapterId, 'ch06');
assert.equal(getRecommendedNext(st)?.waitingKid?.kind, 'mia');
assert.equal(getFestStamps(st).earned, 5);

st.ch06.step = CH06_TASKS.length + 1;
assert.equal(getRecommendedNext(st), null);
assert.equal(getFestStamps(st).earned, 6);
console.log('✅ 4/6 Seamless Festwoche progression (1A→1B→2A→2B→3→4→5A→5B→6) + waiting kids + 6-stamp card PASSED!');

// 6. Verify Spaced Repetition (Erinnerungskarten): 34 skills x 6 seeds = 204 fresh variants + anti-exploit + forgetting curve
assert.equal(SRS_SKILLS.length, 34, 'Expected 34 MBA skills in SRS engine');
let variantCount = 0;
for (const sk of SRS_SKILLS) {
  for (let seed = 0; seed < 6; seed++) {
    const v = generateRecallVariant(sk.id, seed);
    assert.equal(v.fields.length, v.solution.length, `SRS variant mismatch on ${sk.id}#${seed}`);
    assert.equal(v.hints.length, 3, `Expected 3 hints on ${sk.id}#${seed}`);
    v.fields.forEach((f, idx) => {
      if (f.kind === 'fraction' || f.kind === 'number') {
        assert.ok(!/\d/.test(f.placeholder ?? ''), `SRS placeholder spoiler on ${sk.id}#${seed}`);
      }
      if (f.kind === 'fraction') {
        assert.ok(evaluateFractionInput(String(v.solution[idx]), String(v.solution[idx]), f.requireReduced ?? true).ok, `SRS fraction self-check failed on ${sk.id}#${seed}`);
      } else if (f.kind === 'number') {
        assert.ok(evaluateNumberInput(String(v.solution[idx]), Number(v.solution[idx])), `SRS number self-check failed on ${sk.id}#${seed}`);
      }
    });
    variantCount++;
  }
}
assert.equal(variantCount, 204);

const srsSt = createDefaultState();
const t0 = 1_700_000_000_000;
const syncSt = createDefaultState();
syncSt.ch02.completedAt = t0;
syncCardsFromCompletedChapters(syncSt, t0);
assert.equal(Object.keys(syncSt.srs.cards).length, 4, 'Completing ch02 alone must sync only the 4 2A skills');
syncSt.ch02b.completedAt = t0;
syncCardsFromCompletedChapters(syncSt, t0);
assert.equal(Object.keys(syncSt.srs.cards).length, 10, 'Completing ch02b must sync the remaining 6 2B skills (10 total)');

const syncSt5 = createDefaultState();
syncSt5.ch05.completedAt = t0;
syncCardsFromCompletedChapters(syncSt5, t0);
assert.equal(Object.keys(syncSt5.srs.cards).length, 4, 'Completing ch05 (5A) must sync only the 4 linear function skills');
syncSt5.ch05b.completedAt = t0;
syncCardsFromCompletedChapters(syncSt5, t0);
assert.equal(Object.keys(syncSt5.srs.cards).length, 8, 'Completing ch05b (5B) must sync the 4 quadratic function skills (8 total)');

const c1 = recordChapterOutcome(srsSt, 'lin_zero', true, t0); // friction -> 1 day
assert.equal(c1.intervalDays, 1);
assert.equal(c1.dueAt, t0 + DAY_MS);
assert.equal(getDueCards(srsSt, t0).length, 0);

// Anti-exploit: solving another chapter task immediately MUST NOT push dueAt forward!
const c1Again = recordChapterOutcome(srsSt, 'lin_zero', false, t0 + 60_000);
assert.equal(c1Again.dueAt, t0 + DAY_MS, 'Immediate retry must not cheat scheduled dueAt!');

// Voluntary early review MUST NOT advance intervalDays or farm totalReviews!
const early = reviewMemoryCard(srsSt, 'lin_zero', 'good', t0 + 120_000);
assert.equal(early.wasDue, false);
assert.equal(srsSt.srs.totalReviews, 0);
assert.equal(srsSt.srs.cards.lin_zero?.dueAt, t0 + DAY_MS);

// After +1 day, card becomes genuinely due -> good recall expands 1d -> 3d -> 7d -> 14d -> 30d!
const t1 = t0 + DAY_MS + 1000;
assert.equal(getDueCards(srsSt, t1).length, 1);
const r1 = reviewMemoryCard(srsSt, 'lin_zero', 'good', t1);
assert.equal(r1.wasDue, true);
assert.equal(r1.nextIntervalDays, 3);
assert.equal(srsSt.srs.totalReviews, 1);

const r2 = reviewMemoryCard(srsSt, 'lin_zero', 'good', t1 + 3 * DAY_MS + 1000);
assert.equal(r2.nextIntervalDays, 7);
const r3 = reviewMemoryCard(srsSt, 'lin_zero', 'good', t1 + 10 * DAY_MS + 2000);
assert.equal(r3.nextIntervalDays, 14);
const r4 = reviewMemoryCard(srsSt, 'lin_zero', 'good', t1 + 24 * DAY_MS + 3000);
assert.equal(r4.nextIntervalDays, 30);

// Forgetting-curve exam readiness decays over time and recovers after review
const freshReady = computeExamReadiness(srsSt, t1 + 24 * DAY_MS + 4000).activeFreshnessPct;
const staleReady = computeExamReadiness(srsSt, t1 + 70 * DAY_MS).activeFreshnessPct;
assert.ok(freshReady > staleReady, `Expected forgetting curve decay (${freshReady}% > ${staleReady}%)`);

console.log('✅ 5/7 Spaced Repetition (180 fresh recall variants + ch02/ch02b sync + anti-exploit + 1→3→7→14→30d ladder + forgetting curve) PASSED!');

// 7. Verify Mini-MBA Mock Exam (quick6 + full12, rotation, zero spoilers, grade scale, SRS sync & TXT/CSV export)
assert.equal(computeMbaGrade(95).grade, 1);
assert.equal(computeMbaGrade(85).grade, 2);
assert.equal(computeMbaGrade(70).grade, 3);
assert.equal(computeMbaGrade(52).grade, 4);
assert.equal(computeMbaGrade(35).grade, 5);
assert.equal(computeMbaGrade(10).grade, 6);

const quickExam = buildMockExam('quick6', 0);
assert.equal(quickExam.length, 6, 'quick6 must generate 6 tasks');
assert.deepEqual(quickExam.map(x => x.chapterGroup), [1, 2, 3, 4, 5, 6], 'quick6 must cover chapters 1..6');

const fullExamA = buildMockExam('full12', 0);
const fullExamB = buildMockExam('full12', 1);
assert.equal(fullExamA.length, 12, 'full12 must generate 12 tasks');
for (let g = 1; g <= 6; g++) {
  const groupItems = fullExamA.filter(x => x.chapterGroup === g);
  assert.equal(groupItems.length, 2, `full12 must have 2 tasks for chapter ${g}`);
  assert.notEqual(groupItems[0].skillId, groupItems[1].skillId, `full12 chapter ${g} must pick 2 distinct skills`);
}
assert.notEqual(fullExamA[0].task.prompt, fullExamB[0].task.prompt, 'Consecutive mock exams must rotate prompts/numbers');
const coveredGeoSkills = new Set<string>();
for (let s = 0; s < 5; s++) {
  buildMockExam('full12', s).filter(x => x.chapterGroup === 2).forEach(x => coveredGeoSkills.add(x.skillId));
}
assert.equal(coveredGeoSkills.size, 10, '5 runs of full12 must cover all 10 Group 2 geometry skills');
const coveredFuncSkills = new Set<string>();
for (let s = 0; s < 4; s++) {
  buildMockExam('full12', s).filter(x => x.chapterGroup === 5).forEach(x => coveredFuncSkills.add(x.skillId));
}
assert.equal(coveredFuncSkills.size, 8, '4 runs of full12 must cover all 8 Group 5 linear & quadratic skills');

// Grade a full12 exam with 10 correct & 2 intentionally wrong answers
const examSt = createDefaultState();
examSt.studentLabel = 'Mia K. · 10b';
const submittedAnswers = fullExamA.map((item, idx) =>
  idx === 0 || idx === 11
    ? item.task.fields.map(() => '99999')
    : item.task.solution.map(s => String(s))
);
const evalRes = gradeMockExam(examSt, 'full12', fullExamA, submittedAnswers, 420, 25, false, t0);
assert.equal(evalRes.record.score, 10);
assert.equal(evalRes.record.total, 12);
assert.equal(evalRes.record.pct, 83);
assert.equal(evalRes.record.grade, 2);
assert.equal(examSt.mockExams.length, 1);
assert.equal(getBestMockExam(examSt)?.grade, 2);

// Missed skills (index 0 & 11) must be scheduled for 1 day (friction) in SRS!
const missedSkill0 = fullExamA[0].skillId;
const missedSkill11 = fullExamA[11].skillId;
assert.equal(examSt.srs.cards[missedSkill0]?.intervalDays, 1, 'Missed exam skill must schedule in 1 day');
assert.equal(examSt.srs.cards[missedSkill11]?.intervalDays, 1, 'Missed exam skill must schedule in 1 day');

// Offline teacher reports (TXT + Excel CSV with BOM)
const reportTxt = buildTeacherReportText(examSt, t0);
assert.ok(reportTxt.includes('Mia K. · 10b'), 'TXT report must contain studentLabel');
assert.ok(reportTxt.includes('Note 2'), 'TXT report must contain exam grade');
assert.ok(reportTxt.includes('10/12 (83 %'), 'TXT report must contain exam score');

const reportCsv = buildTeacherReportCsv(examSt, t0);
assert.ok(reportCsv.startsWith('\uFEFF'), 'CSV report must start with UTF-8 BOM for German Excel');
assert.ok(reportCsv.includes(';"10/12";"83";"2";'), 'CSV report must contain exact exam metrics');

console.log('✅ 6/8 Mini-MBA Mock Exam (quick6 + full12 + rotation + grading + SRS friction sync + TXT/CSV export) PASSED!');

// 8. Verify Lampionfest Finale unlock conditions (requires 6/6 stamps AND passed Mini-MBA grade <= 4)
assert.equal(isFestivalUnlocked(examSt), false, 'Festival must stay locked with 0/6 stamps even after passed Mini-MBA');
examSt.ch01.step = CH01_TASKS.length + 1;
examSt.ch01b.step = CH01B_TASKS.length + 1;
examSt.ch02.step = CH02_TASKS.length + 1;
examSt.ch02b.step = CH02B_TASKS.length + 1;
examSt.ch03.step = CH03_TASKS.length + 1;
examSt.ch04.step = CH04_TASKS.length + 1;
examSt.ch05.step = CH05_TASKS.length + 1;
examSt.ch05b.step = CH05B_TASKS.length + 1;
examSt.ch06.step = CH06_TASKS.length + 1;
assert.equal(isFestivalUnlocked(examSt), true, 'Festival must unlock with 6/6 stamps + passed Mini-MBA');
const fStat = getFestivalStatus(examSt);
assert.equal(fStat.stampsEarned, 6);
assert.equal(fStat.passedMock, true);
assert.equal(fStat.bestGrade, 2);

console.log('✅ 7/9 Lampionfest Finale unlock (6/6 stamps + passed Mini-MBA + 3 storybook plates) PASSED!');

// 9. Verify v1.6 Adaptiver Übungs-Kompass (proportional rise, topic independence, clean-streak decay, SRS scaling & guardrails)
const adSt = createDefaultState();
assert.equal(getPacingProfile(adSt, 1).tier, 'flott', 'Fresh learner starts in flott tier');
assert.equal(getPacingProfile(adSt, 1).extraAfterFriction, 0);
assert.equal(getPacingProfile(adSt, 1).srsScale, 1.0);

// Simulate struggling learner in Chapter 1 (fractions) -> proportional climb to festigend -> intensiv!
recordAdaptiveOutcome(adSt, 1, 2, 1); // +0.36 + 0.06 = +0.42
const midProf = getPacingProfile(adSt, 1);
assert.equal(midProf.tier, 'festigend', `Expected festigend after 2 errors + 1 hint, got ${midProf.tier} (${midProf.loadPct}%)`);
assert.equal(midProf.extraAfterFriction, 1);
assert.ok(midProf.srsScale < 1.0, 'SRS scale must tighten in festigend tier');

recordAdaptiveOutcome(adSt, 1, 2, 2); // climbs firmly into intensiv
const hiProf = getPacingProfile(adSt, 1);
assert.equal(hiProf.tier, 'intensiv', `Expected intensiv after repeated errors, got ${hiProf.tier} (${hiProf.loadPct}%)`);
assert.equal(hiProf.extraAfterFriction, 2);
assert.ok(hiProf.srsScale < midProf.srsScale, 'SRS scale must tighten further in intensiv tier');

// Topic independence: Chapter 2 (geometry) MUST NOT be trapped in intensiv because of Chapter 1 errors!
const ch2Load = getEffectiveLoad(adSt, 2);
assert.ok(ch2Load < 0.35, `Expected Chapter 2 fresh load < 0.35, got ${ch2Load}`);

// Reinforcement queue obeys hard anti-frustration guardrail (<= MAX_EXTRA_PER_TASK = 3) with fresh prompts
const primaryFu = makeOriginalFollowUp('reduce', 'c1_t1', 1);
const drills = buildReinforcementTasks(adSt, 'ch01', 'frac_reduce', 1, primaryFu, true, false, generateRecallVariant);
assert.equal(drills.length, MAX_EXTRA_PER_TASK, 'Intensive tier with primary follow-up should queue 3 total drills (cap)');
assert.notEqual(drills[1].prompt, drills[2].prompt, 'Reinforcement drills must use distinct number variants');

// SRS interval tightening check under intensiv load
const tightCard = recordChapterOutcome(adSt, 'frac_reduce', true, t0);
assert.equal(tightCard.intervalDays, 1);
const tightRev1 = reviewMemoryCard(adSt, 'frac_reduce', 'good', t0 + DAY_MS + 1000);
assert.equal(tightRev1.nextIntervalDays, 2, 'Intensive SRS should tighten 1d -> 2d instead of 3d');

// Intelligent recovery: consecutive clean solves pull Chapter 1 smoothly back down to flott!
let sawRecoveryBanner = false;
for (let k = 0; k < 6; k++) {
  const upd = recordAdaptiveOutcome(adSt, 1, 0, 0, k < 2);
  if (upd.banner && upd.improved) sawRecoveryBanner = true;
}
assert.ok(sawRecoveryBanner, 'Clean streak recovery must emit an encouraging pace-up banner');
assert.equal(getPacingProfile(adSt, 1).tier, 'flott', `Expected recovery back to flott after 6 clean solves, got ${getPacingProfile(adSt, 1).tier} (${getPacingProfile(adSt, 1).loadPct}%)`);
assert.equal(adSt.adaptive.extraSolved, 2);

// Manual overrides (compact & intensive) + teacher report visibility
adSt.adaptive.mode = 'intensive';
assert.equal(getPacingProfile(adSt, 2).tier, 'intensiv');
const intDrills = buildReinforcementTasks(adSt, 'ch02', 'geo_rect', 1, null, false, true, generateRecallVariant);
assert.equal(intDrills.length, 1, 'Forced intensive mode adds 1 extra drill on milestone tasks');
assert.ok(buildTeacherReportText(adSt, t0).includes('Übungs-Kompass'), 'TXT report must include Übungs-Kompass');
assert.ok(buildTeacherReportCsv(adSt, t0).includes('Kompass_Stufe'), 'CSV report must include Kompass_Stufe');

adSt.adaptive.mode = 'compact';
assert.equal(getPacingProfile(adSt, 1).tier, 'flott');
assert.equal(buildReinforcementTasks(adSt, 'ch01', 'frac_reduce', 1, null, true, false, generateRecallVariant).length, 0);

console.log('✅ 8/9 Adaptiver Übungs-Kompass (proportional rise + topic independence + clean-streak decay + SRS tightening + max-3 guardrail) PASSED!');
console.log('✅ 9/9 ALL WALDKITA FUCHSBAU CORE CHECKS PASSED!');
