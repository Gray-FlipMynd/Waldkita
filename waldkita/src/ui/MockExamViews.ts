import { playSfx } from '../core/audio';
import {
  MOCK_CHAPTERS,
  type MockExamEvaluation,
  buildMockExam,
  buildTeacherReportCsv,
  buildTeacherReportText,
  formatDuration,
  getBestMockExam,
  gradeMockExam
} from '../core/mockExam';
import { getFestStamps } from '../core/progression';
import { getSrsNow } from '../core/srs';
import type { MockExamMode } from '../types';
import { type DialogHost, type ShellAction, escHtml } from './DialogHost';
import { isFestivalUnlocked } from './FestivalViews';

export function openMockExamHubView(host: DialogHost, backFn?: () => void): void {
  host.clearExamTimer();
  const st = host.getState();
  const exams = st.mockExams || [];
  const best = getBestMockExam(st);
  const fest = getFestStamps(st);
  let selectedMode: MockExamMode = 'full12';
  let selectedMinutes = 0;

  const renderHub = () => {
    const historyHtml = exams.length === 0
      ? `<div class="nb-note-box" style="margin-top:10px">
           <b>Noch keine Mini-MBA-Probeprüfung absolviert.</b><br>
           <small>Alle 6 Themenfelder gemischt · echte MBA-Note (1–6) · keine Tipps während der Prüfung · Lücken landen danach automatisch in deinen Erinnerungskarten!</small>
         </div>`
      : `<div class="exam-hist-list">
           ${exams.slice().reverse().slice(0, 5).map(ex => {
             const dt = new Date(ex.ts).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' });
             const mLbl = ex.mode === 'full12' ? 'Vollprüfung (12)' : 'Kurz-Check (6)';
             return `
               <div class="exam-hist-row">
                 <span class="eh-grade g${ex.grade}">Note ${ex.grade}</span>
                 <span class="eh-copy">
                   <strong>${ex.score} / ${ex.total} Punkte (${ex.pct} %)</strong>
                   <small>${dt} · ${mLbl} · ${formatDuration(ex.durationSec)}${ex.timedOut ? ' · Zeit abgelaufen' : ''}</small>
                 </span>
               </div>
             `;
           }).join('')}
         </div>`;

    host.renderShell({
      tag: 'MINI-MBA-PROBEPRÜFUNG · ALLE 6 KAPITEL',
      title: 'Bereit für den echten MBA-Check?',
      crop: { x: 460, y: 150, w: 680, h: 430 },
      html: `
        <div class="srs-split-grid">
          <div class="srs-stat-card">
            <small>🏅 DEIN STAND</small>
            <strong>${fest.earned} / ${fest.total} Kapitel</strong>
            <span>${exams.length === 0 ? 'Jederzeit als Testlauf startbar' : `${exams.length} Probeprüfung${exams.length === 1 ? '' : 'en'} absolviert`}</span>
          </div>
          <div class="srs-stat-card accent">
            <small>🏆 BESTWERT</small>
            <strong>${best ? `Note ${best.grade} · ${best.pct} %` : 'Noch offen'}</strong>
            <span>${best ? `${best.score}/${best.total} Punkte (${best.mode === 'full12' ? '12 Aufg.' : '6 Aufg.'})` : 'Hol dir deine 1. MBA-Note!'}</span>
          </div>
        </div>

        <div class="nb-field" style="margin-top:12px">
          <span>Prüfungsumfang wählen</span>
          <div class="exam-mode-grid">
            <button type="button" class="exam-mode-btn ${selectedMode === 'quick6' ? 'on' : ''}" data-ex-mode="quick6">
              <strong>⚡ Kurz-Check (6 Aufgaben)</strong>
              <small>1 frische Aufgabe pro Kapitel · ideal für 10 Min</small>
            </button>
            <button type="button" class="exam-mode-btn ${selectedMode === 'full12' ? 'on' : ''}" data-ex-mode="full12">
              <strong>🏆 Vollprüfung (12 Aufgaben)</strong>
              <small>2 Aufgaben pro Kapitel · realistischer MBA-Querschnitt</small>
            </button>
          </div>
        </div>

        <div class="nb-field" style="margin-top:10px">
          <span>⏱️ Optionaler Prüfungs-Timer</span>
          <div class="mode-strip">
            <button type="button" class="mode-pill ${selectedMinutes === 0 ? 'on' : ''}" data-ex-min="0">Ohne Zeitdruck</button>
            <button type="button" class="mode-pill ${selectedMinutes === 15 ? 'on' : ''}" data-ex-min="15">15 Min</button>
            <button type="button" class="mode-pill ${selectedMinutes === 25 ? 'on' : ''}" data-ex-min="25">25 Min</button>
          </div>
        </div>

        <p class="nb-small" style="margin-top:10px">
          🔒 <b>Echte Prüfungsregeln:</b> Keine Tipps &amp; kein Merkblatt während der Prüfung. Du kannst frei zwischen den Aufgaben springen und gibst am Ende geschlossen ab.
        </p>

        <h3 class="nb-subhead">📜 Letzte Ergebnisse</h3>
        ${historyHtml}
      `,
      actions: [
        {
          label: selectedMode === 'full12' ? 'Vollprüfung starten (12)' : 'Kurz-Check starten (6)',
          ico: '🏆',
          style: 'primary',
          onClick: () => startMockExamView(host, selectedMode, selectedMinutes, backFn)
        },
        {
          label: 'Lernstand exportieren',
          ico: '📋',
          style: 'soft',
          onClick: () => host.openTeacherExport(() => openMockExamHubView(host, backFn))
        },
        {
          label: backFn ? 'Zurück' : 'Schließen',
          style: 'soft',
          onClick: () => backFn ? backFn() : host.close()
        }
      ]
    });

    host.body.querySelectorAll<HTMLButtonElement>('[data-ex-mode]').forEach(btn => {
      btn.addEventListener('click', () => {
        playSfx('tap');
        selectedMode = btn.dataset.exMode as MockExamMode;
        renderHub();
      });
    });
    host.body.querySelectorAll<HTMLButtonElement>('[data-ex-min]').forEach(btn => {
      btn.addEventListener('click', () => {
        playSfx('tap');
        selectedMinutes = Number(btn.dataset.exMin) || 0;
        renderHub();
      });
    });
  };

  renderHub();
}

function startMockExamView(
  host: DialogHost,
  mode: MockExamMode,
  timedMinutes: number,
  backFn?: () => void
): void {
  host.clearExamTimer();
  const st = host.getState();
  const attemptSeed = (st.mockExams?.length || 0);
  const items = buildMockExam(mode, attemptSeed);
  const answers: (number | string)[][] = items.map(it => it.task.fields.map(() => ''));
  let cur = 0;
  const startedAt = Date.now();
  let remainingSec = timedMinutes > 0 ? timedMinutes * 60 : 0;
  let submitted = false;

  const fmtClock = (s: number): string => {
    const m = Math.floor(Math.max(0, s) / 60);
    const r = Math.max(0, s) % 60;
    return `${m}:${String(r).padStart(2, '0')}`;
  };

  const submitExam = (timedOut: boolean) => {
    if (submitted) return;
    submitted = true;
    host.clearExamTimer();
    const elapsedSec = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
    const evaluation = gradeMockExam(st, mode, items, answers, elapsedSec, timedMinutes, timedOut, getSrsNow(st));
    host.onSave();
    host.onUpdateHud();
    renderMockExamResultView(host, evaluation, backFn);
  };

  if (timedMinutes > 0) {
    const tid = window.setInterval(() => {
      remainingSec -= 1;
      const badge = host.body.querySelector<HTMLElement>('#examTimerBadge');
      if (badge) {
        badge.textContent = `⏱️ ${fmtClock(remainingSec)}`;
        badge.classList.toggle('low', remainingSec <= 120);
      }
      if (remainingSec <= 0) {
        host.onToast('⏱️ Prüfungszeit abgelaufen – deine Antworten werden jetzt ausgewertet!');
        submitExam(true);
      }
    }, 1000);
    host.setExamTimer(tid);
  }

  const isItemAnswered = (idx: number): boolean =>
    answers[idx].every(v => String(v).trim().length > 0);

  const renderQuestion = () => {
    const item = items[cur];
    const task = item.task;
    const answeredCount = items.filter((_, i) => isItemAnswered(i)).length;
    const openCount = items.length - answeredCount;
    const isLast = cur === items.length - 1;

    const navPillsHtml = `
      <div class="exam-nav-row">
        <div class="exam-nav-pills" role="navigation" aria-label="Prüfungsaufgaben">
          ${items.map((it, i) => `
            <button type="button" class="exam-pill ${i === cur ? 'cur' : ''} ${isItemAnswered(i) ? 'done' : ''}" data-ex-jump="${i}" title="${escHtml(it.chapterTitle)}">
              ${i + 1}
            </button>
          `).join('')}
        </div>
        ${timedMinutes > 0
          ? `<span id="examTimerBadge" class="exam-timer-pill ${remainingSec <= 120 ? 'low' : ''}">⏱️ ${fmtClock(remainingSec)}</span>`
          : `<span class="exam-timer-pill calm">${answeredCount}/${items.length} beantwortet</span>`}
      </div>
    `;

    const fieldsHtml = task.fields.map((f, i) => {
      if (f.kind === 'fraction') {
        return `
          <label class="nb-field">
            <span>${escHtml(f.label)}</span>
            <input type="text" class="nb-input" id="mbaIn${i}" data-mba-f="${i}" value="${escHtml(String(answers[cur][i] ?? ''))}" placeholder="${escHtml(f.placeholder || 'a/b')}" inputmode="text" autocomplete="off">
          </label>
        `;
      }
      if (f.kind === 'number') {
        return `
          <label class="nb-field">
            <span>${escHtml(f.label)}${f.unit ? ` (${escHtml(f.unit)})` : ''}</span>
            <div class="nb-unit-row">
              <input type="text" class="nb-input" id="mbaIn${i}" data-mba-f="${i}" value="${escHtml(String(answers[cur][i] ?? ''))}" placeholder="${escHtml(f.placeholder || '?')}" inputmode="${f.allowNegative ? 'text' : 'decimal'}" autocomplete="off">
              ${f.unit ? `<span class="nb-unit">${escHtml(f.unit)}</span>` : ''}
            </div>
          </label>
        `;
      }
      return '';
    }).join('');

    const actions: ShellAction[] = [];
    if (cur > 0) {
      actions.push({
        label: 'Zurück',
        ico: '←',
        style: 'soft',
        onClick: () => { cur -= 1; renderQuestion(); }
      });
    }
    if (!isLast) {
      actions.push({
        label: isItemAnswered(cur) ? 'Nächste Aufgabe' : 'Überspringen',
        ico: '→',
        style: 'primary',
        onClick: () => { cur += 1; renderQuestion(); }
      });
    }
    actions.push({
      label: openCount === 0 ? 'Prüfung abgeben' : `Abgeben (${openCount} offen)`,
      ico: '✓',
      style: isLast || openCount === 0 ? 'primary' : 'soft',
      onClick: () => submitExam(false)
    });

    host.renderShell({
      tag: `MINI-MBA · AUFGABE ${cur + 1} / ${items.length} · ${item.chapterTitle.toUpperCase()}`,
      title: `${item.ico} ${item.skillTitle}`,
      html: `
        ${navPillsHtml}
        <p class="nb-prompt">${task.prompt}</p>
        <div class="nb-fields">${fieldsHtml}</div>
        <p class="nb-small" style="margin-top:8px">🔒 Prüfungsmodus: Tipps &amp; Lösung erscheinen erst nach der Abgabe.</p>
      `,
      actions
    });

    host.body.querySelectorAll<HTMLButtonElement>('[data-ex-jump]').forEach(btn => {
      btn.addEventListener('click', () => {
        playSfx('tap');
        cur = Number(btn.dataset.exJump) || 0;
        renderQuestion();
      });
    });

    host.body.querySelectorAll<HTMLInputElement>('[data-mba-f]').forEach(inp => {
      const fi = Number(inp.dataset.mbaF);
      inp.addEventListener('input', () => {
        answers[cur][fi] = inp.value;
        const pill = host.body.querySelector<HTMLElement>(`[data-ex-jump="${cur}"]`);
        if (pill) pill.classList.toggle('done', isItemAnswered(cur));
      });
      inp.addEventListener('keydown', e => {
        if (e.key === 'Enter') {
          e.preventDefault();
          if (!isLast) {
            cur += 1;
            renderQuestion();
          } else {
            submitExam(false);
          }
        }
      });
    });

    window.setTimeout(() => {
      host.body.querySelector<HTMLInputElement>('#mbaIn0')?.focus();
    }, 40);
  };

  renderQuestion();
}

function renderMockExamResultView(
  host: DialogHost,
  evaluation: MockExamEvaluation,
  backFn?: () => void
): void {
  const st = host.getState();
  const { record, results, gradeLabel, weakestGroups } = evaluation;
  if (record.grade <= 2) {
    playSfx('milestone');
    host.engine.celebrate();
  } else if (record.grade <= 4) {
    playSfx('correct');
  } else {
    playSfx('tap');
  }

  const festivalReady = isFestivalUnlocked(st);

  const barsHtml = `
    <div class="srs-ch-bars">
      ${MOCK_CHAPTERS.map(ch => {
        const cs = record.chapters.find(c => c.chapterGroup === ch.group) || { correct: 0, total: 0 };
        const pct = cs.total > 0 ? Math.round((cs.correct / cs.total) * 100) : 0;
        return `
          <div class="srs-ch-row">
            <div class="srs-ch-lbl">
              <span>${ch.ico} ${escHtml(ch.title)}</span>
              <strong>${cs.correct} / ${cs.total} (${pct} %)</strong>
            </div>
            <div class="srs-meter"><i style="width:${pct}%"></i></div>
          </div>
        `;
      }).join('')}
    </div>
  `;

  const reviewHtml = `
    <div class="exam-review-list">
      ${results.map((r, idx) => `
        <div class="exam-rev-item ${r.ok ? 'ok' : 'bad'}">
          <div class="er-head">
            <span class="er-ico">${r.ok ? '✓' : '✕'}</span>
            <strong>${idx + 1}. ${r.item.ico} ${escHtml(r.item.skillTitle)}</strong>
            <span class="er-ch">${escHtml(MOCK_CHAPTERS[r.item.chapterGroup - 1].shortTitle)}</span>
          </div>
          <div class="er-vals">
            <span>Deine Antwort: <b>${escHtml(r.givenDisplay)}</b></span>
            <span>Lösung: <b>${escHtml(r.expectedDisplay)}</b></span>
          </div>
          <small class="er-note">${escHtml(r.note)}</small>
        </div>
      `).join('')}
    </div>
  `;

  const srsHint = weakestGroups.length > 0
    ? `<div class="nb-note-box" style="margin-top:10px">
         <b>🧠 Automatisch im Langzeitgedächtnis vermerkt:</b> Alle verpassten Themen (${weakestGroups.map(g => g.shortTitle).join(', ')}) stehen jetzt für <b>morgen (1 Tag)</b> in deinen Erinnerungskarten bereit!
       </div>`
    : `<div class="nb-success" style="margin-top:10px">
         <span class="nb-ok-ico">★</span>
         <div><strong>Alle 6 MBA-Themenfelder fehlerfrei gemeistert!</strong><div>Du bist bestens gerüstet für die Abschlussprüfung.</div></div>
       </div>`;

  const actions: ShellAction[] = [];
  if (festivalReady) {
    actions.push({
      label: 'Zum großen Lampionfest!',
      ico: '🏮',
      style: 'primary',
      onClick: () => host.openFestivalStory(() => openMockExamHubView(host, backFn), false)
    });
  } else if (weakestGroups.length > 0) {
    actions.push({
      label: 'Lücken in Karten ansehen',
      ico: '🧠',
      style: 'primary',
      onClick: () => host.openRecallDeck(() => openMockExamHubView(host, backFn))
    });
  } else {
    actions.push({
      label: 'Neue Probeprüfung',
      ico: '🏆',
      style: 'primary',
      onClick: () => openMockExamHubView(host, backFn)
    });
  }
  actions.push({
    label: 'Für Lehrkraft exportieren',
    ico: '📋',
    style: 'soft',
    onClick: () => host.openTeacherExport(() => openMockExamHubView(host, backFn))
  });
  actions.push({
    label: 'Zur Lichtung',
    style: 'soft',
    onClick: () => host.close()
  });

  host.renderShell({
    tag: `MINI-MBA AUSWERTUNG · ${record.mode === 'full12' ? 'VOLLPRÜFUNG (12)' : 'KURZ-CHECK (6)'}`,
    title: `Note ${record.grade} · ${record.pct} %`,
    html: `
      <div class="exam-grade-hero g${record.grade}">
        <div class="eg-badge">${record.grade}</div>
        <div class="eg-copy">
          <strong>${escHtml(gradeLabel)}</strong>
          <div>${record.score} von ${record.total} Punkten · Zeit: ${formatDuration(record.durationSec)}${record.timedOut ? ' (Zeit abgelaufen)' : ''}</div>
        </div>
      </div>
      ${srsHint}
      <h3 class="nb-subhead">📊 Auswertung nach Themenfeld</h3>
      ${barsHtml}
      <h3 class="nb-subhead">🔎 Aufgaben-Durchsicht &amp; Rechenwege</h3>
      ${reviewHtml}
    `,
    actions
  });
}

export function openTeacherExportView(host: DialogHost, backFn?: () => void): void {
  const st = host.getState();
  const reportText = buildTeacherReportText(st, getSrsNow(st));

  host.renderShell({
    tag: 'LEHRKRAFT-LERNSTANDS-EXPORT · 100 % OFFLINE',
    title: 'Lernstand teilen oder speichern',
    html: `
      <label class="nb-field">
        <span>Optionales Kürzel / Klasse (bleibt nur lokal auf diesem Gerät)</span>
        <input type="text" class="nb-input" id="studentLabelInput" value="${escHtml(st.studentLabel || '')}" placeholder="z. B. Mia K. · 10b" maxlength="48" autocomplete="off">
      </label>
      <p class="nb-small" style="margin-top:6px">
        🔒 DSGVO-sicher: Keine Cloud, keine Übertragung – du entscheidest selbst, ob du den Bericht kopierst oder als Datei abgibst.
      </p>
      <pre class="report-preview" id="reportPreviewBox">${escHtml(reportText)}</pre>
      <div class="export-btn-row">
        <button type="button" class="flip-btn on" id="copyReportBtn">📋 Text kopieren</button>
        <button type="button" class="flip-btn" id="dlTxtReportBtn">📄 Als .txt speichern</button>
        <button type="button" class="flip-btn" id="dlCsvReportBtn">📊 Excel-.csv speichern</button>
      </div>
      <div id="exportStatusNote" class="nb-small" style="margin-top:8px;font-weight:800;color:#275838" hidden></div>
    `,
    actions: [
      {
        label: 'MBA-Urkunde',
        ico: '📜',
        style: 'soft',
        onClick: () => host.openCertificate(() => openTeacherExportView(host, backFn))
      },
      {
        label: backFn ? 'Zurück' : 'Schließen',
        style: 'primary',
        onClick: () => backFn ? backFn() : host.close()
      }
    ]
  });

  const showExportStatus = (msg: string) => {
    const el = host.body.querySelector<HTMLElement>('#exportStatusNote');
    if (el) {
      el.textContent = `✓ ${msg}`;
      el.hidden = false;
    }
    host.onToast(msg);
  };

  const downloadFile = (content: string, filename: string, mime: string) => {
    try {
      const blob = new Blob([content], { type: mime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      showExportStatus(`Datei „${filename}“ gespeichert!`);
    } catch {
      showExportStatus('Download nicht möglich – bitte „Text kopieren“ nutzen.');
    }
  };

  const slug = () => ((st.studentLabel || 'waldkita').trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'waldkita');

  const labelInp = host.body.querySelector<HTMLInputElement>('#studentLabelInput');
  labelInp?.addEventListener('input', () => {
    st.studentLabel = labelInp.value.slice(0, 48);
    host.onSave();
    const box = host.body.querySelector<HTMLElement>('#reportPreviewBox');
    if (box) box.textContent = buildTeacherReportText(st, getSrsNow(st));
  });

  host.body.querySelector<HTMLButtonElement>('#copyReportBtn')?.addEventListener('click', async () => {
    playSfx('tap');
    const txt = buildTeacherReportText(st, getSrsNow(st));
    try {
      await navigator.clipboard.writeText(txt);
      showExportStatus('Lernstandsbericht in die Zwischenablage kopiert!');
    } catch {
      const ta = document.createElement('textarea');
      ta.value = txt;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch { /* noop */ }
      ta.remove();
      showExportStatus('Lernstandsbericht kopiert!');
    }
  });

  host.body.querySelector<HTMLButtonElement>('#dlTxtReportBtn')?.addEventListener('click', () => {
    playSfx('tap');
    downloadFile(buildTeacherReportText(st, getSrsNow(st)), `matholia-lernstand-${slug()}.txt`, 'text/plain;charset=utf-8');
  });

  host.body.querySelector<HTMLButtonElement>('#dlCsvReportBtn')?.addEventListener('click', () => {
    playSfx('tap');
    downloadFile(buildTeacherReportCsv(st, getSrsNow(st)), `matholia-lernstand-${slug()}.csv`, 'text/csv;charset=utf-8');
  });
}
