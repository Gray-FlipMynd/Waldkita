import { getPacingProfile, recordAdaptiveOutcome } from '../core/adaptive';
import { playSfx } from '../core/audio';
import { evaluateFractionInput, evaluateNumberInput } from '../core/mathEval';
import { getFestStamps, getRecommendedNext } from '../core/progression';
import {
  DAY_MS,
  SRS_SKILL_MAP,
  computeExamReadiness,
  generateRecallVariant,
  getAllUnlockedCards,
  getDueCards,
  getSrsNow,
  reviewMemoryCard
} from '../core/srs';
import type { SrsSkillId } from '../types';
import { type DialogHost, type ShellAction, escHtml } from './DialogHost';

export function openRecallDeckView(host: DialogHost, backFn?: () => void): void {
  const st = host.getState();
  const now = getSrsNow(st);
  const fest = getFestStamps(st);
  const readiness = computeExamReadiness(st, now);
  const pacing = getPacingProfile(st);
  const unlocked = getAllUnlockedCards(st);
  const due = getDueCards(st, now);
  const sortedCards = [...unlocked].sort((a, b) => a.dueAt - b.dueAt);

  const fmtDue = (dueAt: number): { label: string; cls: string } => {
    if (now >= dueAt) {
      const over = Math.floor((now - dueAt) / DAY_MS);
      return { label: over >= 1 ? `Überfällig (${over} T)` : 'Heute fällig', cls: 'due' };
    }
    const left = Math.max(1, Math.ceil((dueAt - now) / DAY_MS));
    return { label: `in ${left} ${left === 1 ? 'Tag' : 'Tagen'}`, cls: left >= 7 ? 'solid' : 'fresh' };
  };

  const splitHtml = `
    <div class="srs-split-grid">
      <div class="srs-stat-card">
        <small>🏅 LERNFORTSCHRITT</small>
        <strong>${fest.earned} / ${fest.total} Kapitel</strong>
        <span>${readiness.unlockedCount} von ${readiness.totalSkills} MBA-Kompetenzen freigeschaltet</span>
      </div>
      <div class="srs-stat-card accent">
        <small>🧠 PRÜFUNGSREIFE</small>
        <strong>${readiness.overallPct} %</strong>
        <span>${readiness.dueCount > 0 ? `${readiness.dueCount} Karten heute fällig` : (readiness.unlockedCount > 0 ? `Frische aktiver Karten: ${readiness.activeFreshnessPct} %` : 'Startet nach der 1. Aufgabe')}</span>
      </div>
    </div>
    <div class="compass-pill-bar ${pacing.tier}">
      <span class="cpb-ico">${pacing.ico}</span>
      <div class="cpb-copy">
        <strong>Übungs-Kompass: ${escHtml(pacing.label)} (${pacing.loadPct} %)</strong>
        <small>${escHtml(pacing.shortDesc)}</small>
      </div>
    </div>
  `;

  const chBarsHtml = `
    <div class="srs-ch-bars">
      ${readiness.chapters.map(c => `
        <div class="srs-ch-row">
          <div class="srs-ch-lbl">
            <span>${c.ico} ${escHtml(c.title)} ${c.chapterDone ? '<em class="srs-done-tag">Kapitel ✓</em>' : ''}</span>
            <strong>${c.readinessPct} %${c.due > 0 ? ` · <i class="srs-due-inline">${c.due} fällig</i>` : ''}</strong>
          </div>
          <div class="srs-meter"><i style="width:${c.readinessPct}%"></i></div>
        </div>
      `).join('')}
    </div>
  `;

  const listHtml = sortedCards.length === 0
    ? `<div class="nb-note-box" style="margin-top:10px">
         <b>Noch keine Erinnerungskarten im Deck!</b><br>
         <small>Sobald du Aufgaben in einem der 6 Kapitel löst, landen die passenden MBA-Kompetenzen automatisch hier – und melden sich nach <b>1 T → 3 T → 7 T → 14 T → 30 T</b> mit frischen Zahlen zurück.</small>
       </div>`
    : `<div class="srs-card-list">
         ${sortedCards.map(c => {
           const meta = SRS_SKILL_MAP[c.skillId];
           const badge = fmtDue(c.dueAt);
           return `
             <button type="button" class="srs-card-item ${badge.cls}" data-srs-review="${c.skillId}">
               <span class="srs-ci-ico">${meta.ico}</span>
               <span class="srs-ci-copy">
                 <strong>${escHtml(meta.title)}</strong>
                 <small>${escHtml(meta.chapterLabel)} · Intervall ${c.intervalDays} T · ${c.reps}× sicher</small>
               </span>
               <span class="srs-ci-badge ${badge.cls}">${badge.label}</span>
             </button>
           `;
         }).join('')}
       </div>`;

  const offsetNote = st.srs.timeOffsetDays > 0
    ? `Aktiv: <b>+${st.srs.timeOffsetDays} Tage</b> simuliert`
    : 'Echtzeit-Kalender aktiv';

  const teacherSimHtml = unlocked.length > 0
    ? `<div class="srs-sim-bar">
         <small>🧪 Lehrkraft-Test (${offsetNote})</small>
         <div class="srs-sim-btns">
           <button type="button" class="mode-pill" data-srs-shift="2">+2 Tage vorspulen</button>
           ${st.srs.timeOffsetDays > 0 ? '<button type="button" class="mode-pill" data-srs-shift="0">Heute</button>' : ''}
         </div>
       </div>`
    : '';

  const actions: ShellAction[] = [];
  if (due.length > 0) {
    actions.push({
      label: `Fällige starten (${due.length})`,
      ico: '🧠',
      style: 'primary',
      onClick: () => openRecallReviewView(host, due[0].skillId, backFn)
    });
  } else if (sortedCards.length > 0) {
    actions.push({
      label: 'Freiwillig üben',
      ico: '✨',
      style: 'primary',
      onClick: () => openRecallReviewView(host, sortedCards[0].skillId, backFn)
    });
  } else {
    const rec = getRecommendedNext(st);
    actions.push({
      label: rec ? rec.walkTitle : 'Zur Lichtung',
      ico: rec ? rec.ico : '🦊',
      style: 'primary',
      onClick: () => {
        host.close();
        if (rec) host.engine.walkToChapter(rec.chapterId, false);
      }
    });
  }
  actions.push({
    label: 'Mini-MBA',
    ico: '🏆',
    style: 'soft',
    onClick: () => host.openMockExamHub(() => openRecallDeckView(host, backFn))
  });
  actions.push({
    label: backFn ? 'Zurück' : 'Schließen',
    style: 'soft',
    onClick: () => backFn ? backFn() : host.close()
  });

  host.renderShell({
    tag: 'ERINNERUNGSKARTEN · SPACED REPETITION',
    title: 'Dein MBA-Langzeitgedächtnis',
    html: `
      ${splitHtml}
      <h3 class="nb-subhead">📊 Prüfungsreife nach Themengebiet</h3>
      ${chBarsHtml}
      <h3 class="nb-subhead">🗂️ Aktive Erinnerungskarten (${sortedCards.length} / ${readiness.totalSkills})</h3>
      ${listHtml}
      ${teacherSimHtml}
    `,
    actions
  });

  host.body.querySelectorAll<HTMLButtonElement>('[data-srs-review]').forEach(btn => {
    btn.addEventListener('click', () => {
      playSfx('tap');
      const sid = btn.dataset.srsReview as SrsSkillId;
      openRecallReviewView(host, sid, backFn);
    });
  });

  host.body.querySelectorAll<HTMLButtonElement>('[data-srs-shift]').forEach(btn => {
    btn.addEventListener('click', () => {
      playSfx('tap');
      const delta = Number(btn.dataset.srsShift);
      if (delta === 0) st.srs.timeOffsetDays = 0;
      else st.srs.timeOffsetDays += delta;
      host.onSave();
      host.onUpdateHud();
      openRecallDeckView(host, backFn);
    });
  });
}

export function openRecallReviewView(host: DialogHost, skillId: SrsSkillId, backFn?: () => void): void {
  const st = host.getState();
  const meta = SRS_SKILL_MAP[skillId];
  const now = getSrsNow(st);
  const card = st.srs.cards[skillId];
  const seed = card ? card.variantIndex : 0;
  const isDue = card ? now >= card.dueAt : true;
  const task = generateRecallVariant(skillId, seed);

  let hintsUsed = 0;
  let errors = 0;
  const values: (number | string)[] = task.fields.map(() => '');

  const clearFeedback = () => {
    const fb = host.body.querySelector<HTMLElement>('#nbFeedback');
    if (fb) fb.innerHTML = '';
  };

  const renderCardView = () => {
    const fieldsHtml = task.fields.map((f, i) => {
      if (f.kind === 'fraction') {
        return `<label class="nb-input-row">
          <span>${escHtml(f.label)}</span>
          <input type="text" id="srsIn${i}" class="nb-text-in" autocomplete="off" placeholder="${escHtml(f.placeholder || 'a/b')}" value="${escHtml(String(values[i] ?? ''))}">
        </label>`;
      }
      return `<label class="nb-input-row">
        <span>${escHtml(f.kind === 'number' ? f.label : 'Antwort')}</span>
        <input type="text" inputmode="${f.kind === 'number' && f.allowNegative ? 'text' : 'decimal'}" id="srsIn${i}" class="nb-text-in" autocomplete="off" placeholder="${escHtml(f.kind === 'number' && f.placeholder ? f.placeholder : '?')}" value="${escHtml(String(values[i] ?? ''))}">
      </label>`;
    }).join('');

    const statusBanner = isDue
      ? '<div class="srs-mode-banner due">⏰ Fällige Erinnerung · Frische Zahlenvariante — schaffst du sie ohne Tipp?</div>'
      : '<div class="srs-mode-banner voluntary">🌿 Freiwilliges Training · Fälligkeit bleibt unverändert (kein Timer-Überspringen)</div>';

    const hintHtml = hintsUsed > 0
      ? `<div class="nb-hints">${task.hints.slice(0, hintsUsed).map((h, k) => `<div class="nb-hint"><b>Tipp ${k + 1}:</b> ${escHtml(h)}</div>`).join('')}</div>`
      : '';

    host.renderShell({
      tag: `ERINNERUNGSKARTE · ${meta.chapterLabel.toUpperCase()}`,
      title: `${meta.ico} ${meta.title}`,
      html: `
        ${statusBanner}
        <div class="nb-prompt">${task.prompt}</div>
        ${fieldsHtml}
        <div id="nbFeedback"></div>
        <div id="nbHintBox">${hintHtml}</div>
      `,
      actions: [
        {
          label: 'Prüfen',
          ico: '✓',
          style: 'primary',
          onClick: () => checkRecall()
        },
        {
          label: 'Tipp',
          ico: '🌰',
          style: 'soft',
          onClick: () => {
            hintsUsed = Math.min(2, hintsUsed + 1);
            renderCardView();
          }
        },
        {
          label: 'Übersicht',
          style: 'soft',
          onClick: () => openRecallDeckView(host, backFn)
        }
      ]
    });

    task.fields.forEach((_f, i) => {
      const el = host.body.querySelector<HTMLInputElement>(`#srsIn${i}`);
      if (!el) return;
      el.addEventListener('input', () => {
        values[i] = el.value;
        clearFeedback();
      });
      el.addEventListener('keydown', e => {
        if (e.key === 'Enter') {
          e.preventDefault();
          const nextEl = host.body.querySelector<HTMLElement>(`#srsIn${i + 1}`);
          if (nextEl) nextEl.focus();
          else checkRecall();
        }
      });
    });
  };

  const checkRecall = () => {
    for (let i = 0; i < task.fields.length; i++) {
      if (String(values[i] ?? '').trim() === '') {
        host.showFeedback('Bitte trage zuerst deine Lösung ein.', true);
        return;
      }
    }

    let allOk = true;
    let gentleMsg: string | null = null;
    let firstBad = -1;

    for (let i = 0; i < task.fields.length; i++) {
      const f = task.fields[i];
      const exp = task.solution[i];
      const val = values[i];
      if (f.kind === 'fraction') {
        const res = evaluateFractionInput(String(val), String(exp), f.requireReduced ?? true);
        if (!res.ok) {
          allOk = false;
          if (firstBad === -1) firstBad = i;
          if ((res.status === 'unreduced' || res.status === 'wrong_format') && res.feedback) {
            gentleMsg = res.feedback;
          }
        }
      } else if (f.kind === 'number') {
        if (!evaluateNumberInput(val, Number(exp))) {
          allOk = false;
          if (firstBad === -1) firstBad = i;
        }
      }
    }

    if (!allOk && gentleMsg) {
      playSfx('wrong');
      host.showFeedback(gentleMsg, true);
      return;
    }

    if (!allOk) {
      errors += 1;
      playSfx('wrong');
      host.showFeedback(task.hints[Math.min(1, errors - 1)], false);
      host.body.querySelector<HTMLElement>(`#srsIn${firstBad}`)?.focus();
      return;
    }

    const outcome = errors > 0 ? 'again' : hintsUsed > 0 ? 'hard' : 'good';
    recordAdaptiveOutcome(st, meta.chapterGroup, errors, hintsUsed, false);
    const reviewRes = reviewMemoryCard(st, skillId, outcome, getSrsNow(st));
    host.onSave();
    host.onUpdateHud();

    if (reviewRes.wasDue && outcome === 'good') {
      playSfx('milestone');
      host.engine.celebrate();
    } else {
      playSfx('correct');
    }

    const nextDueList = getDueCards(st);
    const updatedReadiness = computeExamReadiness(st);

    const schedMsg = !reviewRes.wasDue
      ? `Freiwilliges Training erledigt! Deine reguläre Fälligkeit bleibt in <b>${reviewRes.nextIntervalDays} ${reviewRes.nextIntervalDays === 1 ? 'Tag' : 'Tagen'}</b>.`
      : outcome === 'again'
        ? 'Gut korrigiert! Weil du zwischendurch gestolpert bist, kommt diese Karte <b>morgen (in 1 Tag)</b> mit neuen Zahlen nochmal zurück.'
        : outcome === 'hard'
          ? `Stark mit Tipp gelöst! Nächste Auffrischung in <b>${reviewRes.nextIntervalDays} Tagen</b>.`
          : `Selbstständig im 1. Versuch! Gedächtnis-Stabilität erhöht → nächste Erinnerung erst in <b>${reviewRes.nextIntervalDays} Tagen</b>!`;

    const nextActions: ShellAction[] = [];
    if (nextDueList.length > 0) {
      nextActions.push({
        label: `Nächste fällige Karte (${nextDueList.length})`,
        ico: '→',
        style: 'primary',
        onClick: () => openRecallReviewView(host, nextDueList[0].skillId, backFn)
      });
    }
    nextActions.push({
      label: 'Zur Karten-Übersicht',
      ico: '🧠',
      style: nextDueList.length > 0 ? 'soft' : 'primary',
      onClick: () => openRecallDeckView(host, backFn)
    });

    host.renderShell({
      tag: `ERINNERUNGSKARTE · ${meta.chapterLabel.toUpperCase()}`,
      title: outcome === 'good' ? 'Erinnerung aufgefrischt!' : 'Gut nachgeschärft!',
      html: `
        <div class="nb-success">
          <span class="nb-ok-ico">✓</span>
          <div>
            <strong>${escHtml(task.hints[2])}</strong>
            <div>${schedMsg}</div>
          </div>
        </div>
        <div class="nb-note-box" style="margin-top:10px">
          <b>Aktuelle MBA-Prüfungsreife:</b> ${updatedReadiness.overallPct} % · <b>${updatedReadiness.dueCount}</b> Karten noch fällig
        </div>
      `,
      actions: nextActions
    });
  };

  renderCardView();
}
