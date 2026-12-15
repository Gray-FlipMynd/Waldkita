import './styles.css';
import type { ChapterId, DaylightMode, SaveState } from './types';
import { CH01_PHASES, CH01_TASKS } from './chapters/ch01_bauwagen';
import { CH01B_PHASES, CH01B_TASKS } from './chapters/ch01b_rezeptbuch';
import { CH02_PHASES, CH02_TASKS } from './chapters/ch02_baumhaus';
import { CH02B_PHASES, CH02B_TASKS } from './chapters/ch02b_formen';
import { CH03_PHASES, CH03_TASKS } from './chapters/ch03_waldrand';
import { CH04_PHASES, CH04_TASKS } from './chapters/ch04_morgenkreis';
import { CH05_PHASES, CH05_TASKS } from './chapters/ch05_werkstatt';
import { CH05B_PHASES, CH05B_TASKS } from './chapters/ch05b_parabeln';
import { CH06_PHASES, CH06_TASKS } from './chapters/ch06_quelle';
import { initAudio, playSfx } from './core/audio';
import { getBestMockExam } from './core/mockExam';
import { getFestStamps, getRecommendedNext, isChapterDone } from './core/progression';
import { getDueCards, syncCardsFromCompletedChapters } from './core/srs';
import { isStorageBlocked, loadState, resetState, saveState } from './core/state';
import { isFestivalUnlocked } from './ui/FestivalViews';
import { NotebookDialog } from './ui/NotebookDialog';
import { WorldEngine } from './world/WorldEngine';

declare global {
  interface Window {
    __WALDKITA_ASSETS__?: {
      world?: string;
      actors?: string;
      props?: string;
      kids?: string;
      ch02_props?: string;
      ch03_props?: string;
      ch04_props?: string;
      ch05_props?: string;
      ch06_props?: string;
      fest_page1?: string;
      fest_page2?: string;
      fest_page3?: string;
    };
    __WALDKITA__?: {
      engine: WorldEngine;
      notebook: NotebookDialog;
      getState: () => SaveState;
    };
  }
}

const canvas = document.getElementById('world') as HTMLCanvasElement;
const modal = document.getElementById('notebookModal') as HTMLDialogElement;
const body = document.getElementById('notebookBody') as HTMLElement;
const toastEl = document.getElementById('toast') as HTMLElement;
const panBannerEl = document.getElementById('panBanner') as HTMLElement;

let st: SaveState = loadState();
syncCardsFromCompletedChapters(st);
let toastTimer = 0;

function showToast(msg: string): void {
  window.clearTimeout(toastTimer);
  toastEl.textContent = msg;
  toastEl.hidden = false;
  toastTimer = window.setTimeout(() => { toastEl.hidden = true; }, 3400);
}

function showPanBanner(msg: string | null): void {
  if (!panBannerEl) return;
  if (!msg) {
    panBannerEl.hidden = true;
    panBannerEl.textContent = '';
  } else {
    panBannerEl.textContent = msg;
    panBannerEl.hidden = false;
  }
}

const engine = new WorldEngine(canvas, st, {
  onZoneArrived: (zone, preferredChapter?: ChapterId) => {
    if (preferredChapter) notebook.openChapter(preferredChapter);
    else notebook.openZonePreview(zone);
  },
  onSaveRequested: () => {
    if (!saveState(st) && isStorageBlocked()) {
      showToast('Speichern ist in diesem Browser gesperrt.');
    }
  },
  isModalOpen: () => modal.open,
  onPanBanner: showPanBanner
});

const notebook = new NotebookDialog(modal, body, st, engine, {
  onSave: () => saveState(st),
  onUpdateHud: updateHud,
  onResetGame: () => {
    st = resetState();
    engine.setState(st);
    notebook.setState(st);
    updateHud();
    showToast('Waldkita-Lichtung wurde zurückgesetzt.');
  },
  onToast: showToast
});

initAudio(() => st, () => modal.open);

function getInProgressChapter(): ChapterId | null {
  const id = st.activeChapter;
  const ch = st[id];
  const total =
    id === 'ch06' ? CH06_TASKS.length
      : id === 'ch05b' ? CH05B_TASKS.length
        : id === 'ch05' ? CH05_TASKS.length
          : id === 'ch04' ? CH04_TASKS.length
            : id === 'ch03' ? CH03_TASKS.length
              : id === 'ch02b' ? CH02B_TASKS.length
                : id === 'ch02' ? CH02_TASKS.length
                  : id === 'ch01b' ? CH01B_TASKS.length
                    : CH01_TASKS.length;
  if ((ch.step >= 1 && ch.step <= total) || ch.reviewQueue.length > 0) return id;
  return null;
}

function updateHud(): void {
  const dayIco = document.getElementById('daylightIco');
  if (dayIco) {
    dayIco.textContent = st.daylight === 'evening' ? '🏮' : (st.daylight === 'golden' ? '🌅' : '☀️');
  }

  const dueCards = getDueCards(st);
  const recallBadge = document.getElementById('recallBadge');
  const recallBtn = document.getElementById('recallBtn');
  if (recallBadge) {
    if (dueCards.length > 0) {
      recallBadge.textContent = String(dueCards.length);
      recallBadge.hidden = false;
    } else {
      recallBadge.hidden = true;
    }
  }
  if (recallBtn) {
    recallBtn.classList.toggle('has-due', dueCards.length > 0);
  }

  const fest = getFestStamps(st);
  const rec = getRecommendedNext(st);
  const inProg = getInProgressChapter();

  const placeSub = document.getElementById('placeSub');
  if (placeSub) {
    if (fest.earned >= fest.total) {
      placeSub.textContent = `Waldkita-Festwoche · ${fest.earned}/${fest.total} Stempel ✨`;
    } else if (st.activeChapter === 'ch06' && st.ch06.clearingStage > 0) {
      placeSub.textContent = st.ch06.clearingStage >= 5 ? 'Waldquelle & Laternen aktiv ✨' : `Kapitel 6 · Stufe ${st.ch06.clearingStage}/5`;
    } else if (st.activeChapter === 'ch05b' && st.ch05b.clearingStage > 0) {
      placeSub.textContent = st.ch05b.clearingStage >= 4 ? 'Parabel-Werkstatt fertig ✨' : `Kapitel 5B · Stufe ${st.ch05b.clearingStage}/4`;
    } else if (st.activeChapter === 'ch05' && st.ch05.clearingStage > 0) {
      placeSub.textContent = st.ch05.clearingStage >= 5 ? 'Seilbahn & Werkstatt aktiv ✨' : `Kapitel 5A · Stufe ${st.ch05.clearingStage}/5`;
    } else if (st.activeChapter === 'ch04' && st.ch04.clearingStage >= 5 && isChapterDone(st, 'ch04')) {
      placeSub.textContent = `Festwoche · ${fest.earned}/${fest.total} Stempel ✨`;
    } else if (st.activeChapter === 'ch04' && st.ch04.clearingStage > 0) {
      placeSub.textContent = st.ch04.clearingStage >= 5 ? 'Morgenkreis leuchtet ✨' : `Kapitel 4 · Stufe ${st.ch04.clearingStage}/5`;
    } else if (st.activeChapter === 'ch03' && st.ch03.clearingStage >= 5 && isChapterDone(st, 'ch03')) {
      placeSub.textContent = `Festwoche · ${fest.earned}/${fest.total} Stempel ✨`;
    } else if (st.activeChapter === 'ch03' && st.ch03.clearingStage > 0) {
      placeSub.textContent = st.ch03.clearingStage >= 5 ? 'Waldkita-Basar aktiv ✨' : `Kapitel 3 · Stufe ${st.ch03.clearingStage}/5`;
    } else if (st.activeChapter === 'ch02b' && st.ch02b.clearingStage > 0) {
      placeSub.textContent = st.ch02b.clearingStage >= 4 ? 'Formen-Atelier fertig ✨' : `Kapitel 2B · Stufe ${st.ch02b.clearingStage}/4`;
    } else if (st.activeChapter === 'ch02' && st.ch02.clearingStage > 0) {
      placeSub.textContent = st.ch02.clearingStage >= 5 ? 'Baumhaus-Atelier fertig ✨' : `Kapitel 2A · Stufe ${st.ch02.clearingStage}/5`;
    } else if (st.activeChapter === 'ch01b' && st.ch01b.clearingStage > 0) {
      placeSub.textContent = st.ch01b.clearingStage >= 2 ? 'Rezeptbuch gemeistert ✨' : `Kapitel 1B · Stufe ${st.ch01b.clearingStage}/2`;
    } else if (st.ch01.clearingStage > 0) {
      placeSub.textContent = st.ch01.clearingStage >= 8 ? `Festwoche · ${fest.earned}/${fest.total} Stempel ✨` : `Kapitel 1A · Stufe ${st.ch01.clearingStage}/8`;
    } else {
      placeSub.textContent = `Festwoche · ${fest.earned}/${fest.total} Stempel`;
    }
  }

  const qTitle = document.getElementById('questTitle');
  const qKicker = document.getElementById('questKicker');
  const qIco = document.getElementById('questIco');
  if (qTitle && qKicker && qIco) {
    if (inProg) {
      const ch = st[inProg];
      if (ch.reviewQueue.length > 0) {
        qIco.textContent = '↻';
        qKicker.textContent = `Kapitel ${inProg === 'ch06' ? '6' : inProg === 'ch05b' ? '5B' : inProg === 'ch05' ? '5A' : inProg === 'ch04' ? '4' : inProg === 'ch03' ? '3' : inProg === 'ch02b' ? '2B' : inProg === 'ch02' ? '2A' : inProg === 'ch01b' ? '1B' : '1A'} · Nacharbeiten`;
        qTitle.textContent = `Offene Fragen (${ch.reviewQueue.length})`;
      } else {
        const task = notebook.getActiveTask(inProg);
        const phaseIdx = task?.phase ?? 1;
        if (inProg === 'ch06') {
          qIco.textContent = phaseIdx === 5 ? '⭐' : '💧';
          qKicker.textContent = `Kapitel 6 · Phase ${phaseIdx}/5`;
          qTitle.textContent = CH06_PHASES[phaseIdx] || 'Waldquelle & Bambusbahn';
        } else if (inProg === 'ch05b') {
          qIco.textContent = phaseIdx === 5 ? '⭐' : '🏹';
          qKicker.textContent = `Kapitel 5B · Phase ${phaseIdx}/5`;
          qTitle.textContent = CH05B_PHASES[phaseIdx] || 'Parabel-Werkstatt';
        } else if (inProg === 'ch05') {
          qIco.textContent = phaseIdx === 5 ? '⭐' : '🪵';
          qKicker.textContent = `Kapitel 5A · Phase ${phaseIdx}/5`;
          qTitle.textContent = CH05_PHASES[phaseIdx] || 'Holz-Werkstatt';
        } else if (inProg === 'ch04') {
          qIco.textContent = phaseIdx === 5 ? '⭐' : '🔥';
          qKicker.textContent = `Kapitel 4 · Phase ${phaseIdx}/5`;
          qTitle.textContent = CH04_PHASES[phaseIdx] || 'Morgenkreis & Tipi';
        } else if (inProg === 'ch03') {
          qIco.textContent = phaseIdx === 5 ? '⭐' : '🪧';
          qKicker.textContent = `Kapitel 3 · Phase ${phaseIdx}/5`;
          qTitle.textContent = CH03_PHASES[phaseIdx] || 'Waldrand & Tausch-Tisch';
        } else if (inProg === 'ch02b') {
          qIco.textContent = phaseIdx === 5 ? '⭐' : '🪁';
          qKicker.textContent = `Kapitel 2B · Phase ${phaseIdx}/5`;
          qTitle.textContent = CH02B_PHASES[phaseIdx] || 'Formen- & Drachenatelier';
        } else if (inProg === 'ch02') {
          qIco.textContent = phaseIdx === 5 ? '⭐' : '📐';
          qKicker.textContent = `Kapitel 2A · Phase ${phaseIdx}/5`;
          qTitle.textContent = CH02_PHASES[phaseIdx] || 'Baumhaus-Atelier';
        } else if (inProg === 'ch01b') {
          qIco.textContent = phaseIdx === 3 ? '⭐' : '📖';
          qKicker.textContent = `Kapitel 1B · Phase ${phaseIdx}/3`;
          qTitle.textContent = CH01B_PHASES[phaseIdx] || 'Bauwagen-Rezeptbuch';
        } else {
          qIco.textContent = phaseIdx === 6 ? '⭐' : (phaseIdx >= 4 ? '🧃' : '🥧');
          qKicker.textContent = `Kapitel 1A · Phase ${phaseIdx}/6`;
          qTitle.textContent = CH01_PHASES[phaseIdx] || 'Bauwagen-Backstube';
        }
      }
    } else if (rec) {
      qIco.textContent = rec.ico;
      qKicker.textContent = rec.kicker;
      qTitle.textContent = rec.walkTitle;
    } else if (dueCards.length > 0) {
      qIco.textContent = '🧠';
      qKicker.textContent = `Erinnerungskarten · ${dueCards.length} fällig`;
      qTitle.textContent = 'Jetzt auffrischen & Prüfungsreife sichern';
    } else if (isFestivalUnlocked(st) && !st.festivalSeen) {
      qIco.textContent = '🏮';
      qKicker.textContent = 'FINALE FREIGESCHALTET · 6/6 STEMPEL + MINI-MBA';
      qTitle.textContent = 'Das große Lampionfest & MBA-Urkunde';
    } else {
      const best = getBestMockExam(st);
      qIco.textContent = isFestivalUnlocked(st) ? '🏮' : '🏆';
      qKicker.textContent = `Waldkita-Festwoche · ${fest.earned}/${fest.total} Stempel`;
      qTitle.textContent = isFestivalUnlocked(st)
        ? `Lampionfest & Urkunde (Note ${best?.grade ?? '✓'})`
        : (best ? `Mini-MBA (Bestnote ${best.grade} · ${best.pct} %)` : 'Mini-MBA-Probeprüfung starten');
    }
  }
}

// Wire top & bottom HUD buttons
document.getElementById('placesBtn')?.addEventListener('click', () => {
  playSfx('tap');
  notebook.openPlacesMenu();
});
document.getElementById('daylightBtn')?.addEventListener('click', () => {
  playSfx('tap');
  const order: DaylightMode[] = ['day', 'golden', 'evening'];
  const next = order[(order.indexOf(st.daylight) + 1) % order.length];
  st.daylight = next;
  st.autoDaylight = false;
  saveState(st);
  updateHud();
  const labels: Record<DaylightMode, string> = {
    day: '☀️ Waldmorgen mit Sonnenstrahlen',
    golden: '🌅 Goldene Nachmittagssonne',
    evening: '🏮 Lampion-Abendlicht & Glühwürmchen'
  };
  showToast(labels[next]);
});
document.getElementById('recallBtn')?.addEventListener('click', () => {
  playSfx('tap');
  notebook.openRecallDeck();
});
document.getElementById('albumBtn')?.addEventListener('click', () => {
  playSfx('tap');
  notebook.openAlbum();
});
document.getElementById('settingsBtn')?.addEventListener('click', () => {
  playSfx('tap');
  notebook.openSettings();
});
document.getElementById('questBtn')?.addEventListener('click', () => {
  playSfx('tap');
  if (!engine.ready) return;
  const inProg = getInProgressChapter();
  if (inProg) {
    engine.walkToChapter(inProg, false);
    return;
  }
  const rec = getRecommendedNext(st);
  if (rec) {
    engine.walkToChapter(rec.chapterId, true);
    updateHud();
    return;
  }
  if (getDueCards(st).length > 0) {
    notebook.openRecallDeck();
    return;
  }
  if (isFestivalUnlocked(st)) {
    notebook.openFestivalStory(undefined, false);
    return;
  }
  notebook.openMockExamHub();
});
document.getElementById('closeModalBtn')?.addEventListener('click', () => {
  playSfx('tap');
  notebook.close();
});

window.addEventListener('pagehide', () => saveState(st));

// Expose clean hook for automated Playwright tests
window.__WALDKITA__ = {
  engine,
  notebook,
  getState: () => st
};

// Register offline PWA Service Worker when served over HTTP(S)
if (location.protocol.startsWith('http') && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).catch(() => {});
  });
}

updateHud();
engine.loadAssets(window.__WALDKITA_ASSETS__).catch(() => {
  showToast('Die Waldkita-Grafiken konnten nicht geladen werden.');
});
