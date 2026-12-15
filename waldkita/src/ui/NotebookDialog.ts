import type { AwningTheme, ChapterId, DaylightMode, PacingMode, SaveState, SrsSkillId, TaskDef, TaskDraft, TaskVisual, WorldZone } from '../types';
import { CH01_PHASES, CH01_TASKS, CLEARING_STAGES, EXAM_START_INDEX, makeOriginalFollowUp } from '../chapters/ch01_bauwagen';
import { CH01B_EXAM_START, CH01B_PHASES, CH01B_STAGES, CH01B_TASKS, makeCh01bFollowUp } from '../chapters/ch01b_rezeptbuch';
import { CH02_EXAM_START, CH02_PHASES, CH02_STAGES, CH02_TASKS, makeCh02FollowUp } from '../chapters/ch02_baumhaus';
import { CH02B_EXAM_START, CH02B_PHASES, CH02B_STAGES, CH02B_TASKS, makeCh02bFollowUp } from '../chapters/ch02b_formen';
import { CH03_EXAM_START, CH03_PHASES, CH03_STAGES, CH03_TASKS, makeCh03FollowUp } from '../chapters/ch03_waldrand';
import { CH04_EXAM_START, CH04_PHASES, CH04_STAGES, CH04_TASKS, makeCh04FollowUp } from '../chapters/ch04_morgenkreis';
import { CH05_EXAM_START, CH05_PHASES, CH05_STAGES, CH05_TASKS, makeCh05FollowUp } from '../chapters/ch05_werkstatt';
import { CH05B_EXAM_START, CH05B_PHASES, CH05B_STAGES, CH05B_TASKS, makeCh05bFollowUp } from '../chapters/ch05b_parabeln';
import { CH06_EXAM_START, CH06_PHASES, CH06_STAGES, CH06_TASKS, makeCh06FollowUp } from '../chapters/ch06_quelle';
import { buildReinforcementTasks, chapterIdToGroup, getPacingProfile, recordAdaptiveOutcome } from '../core/adaptive';
import { playSfx } from '../core/audio';
import { evaluateFractionInput, evaluateNumberInput } from '../core/mathEval';
import { getBestMockExam } from '../core/mockExam';
import { CHAPTER_GUIDES, getFestStamps, getNextChapterInStory, getRecommendedNext } from '../core/progression';
import { computeExamReadiness, generateRecallVariant, getDueCards, getSrsNow, mapTaskToSkillId, recordChapterOutcome } from '../core/srs';
import { isStorageBlocked } from '../core/state';
import { WORLD_ZONES } from '../world/mapData';
import type { WorldEngine } from '../world/WorldEngine';
import type { DialogHost } from './DialogHost';
import { getFestivalStatus, openCertificateView, openFestivalStorybookView } from './FestivalViews';
import { openMockExamHubView, openTeacherExportView } from './MockExamViews';
import { openRecallDeckView, openRecallReviewView } from './RecallViews';

export interface NotebookCallbacks {
  onSave: () => void;
  onUpdateHud: () => void;
  onResetGame: () => void;
  onToast: (msg: string) => void;
}

function esc(s: string): string {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
}

function buildStripHtml(num: number, den: number): string {
  const cells = Array.from({ length: den }, (_, i) => `<i class="${i < num ? 'lit' : ''}"></i>`).join('');
  return `<div class="frac-strip" aria-label="${num} von ${den} Teilen">${cells}</div>`;
}

export class NotebookDialog {
  private modal: HTMLDialogElement;
  private body: HTMLElement;
  private st: SaveState;
  private engine: WorldEngine;
  private cb: NotebookCallbacks;
  private examTimerId = 0;

  constructor(modal: HTMLDialogElement, body: HTMLElement, st: SaveState, engine: WorldEngine, cb: NotebookCallbacks) {
    this.modal = modal;
    this.body = body;
    this.st = st;
    this.engine = engine;
    this.cb = cb;

    modal.addEventListener('close', () => {
      this.clearExamTimer();
      this.cb.onSave();
      this.cb.onUpdateHud();
    });
  }

  private clearExamTimer(): void {
    if (this.examTimerId) {
      window.clearInterval(this.examTimerId);
      this.examTimerId = 0;
    }
  }

  private getHost(): DialogHost {
    return {
      body: this.body,
      getState: () => this.st,
      engine: this.engine,
      renderShell: cfg => this.renderShell(cfg),
      showFeedback: (msg, gentle) => this.showFeedback(msg, gentle),
      close: () => this.close(),
      onSave: () => this.cb.onSave(),
      onUpdateHud: () => this.cb.onUpdateHud(),
      onToast: msg => this.cb.onToast(msg),
      clearExamTimer: () => this.clearExamTimer(),
      setExamTimer: id => { this.examTimerId = id; },
      openAlbum: backFn => this.openAlbum(backFn),
      openRecallDeck: backFn => this.openRecallDeck(backFn),
      openMockExamHub: backFn => this.openMockExamHub(backFn),
      openTeacherExport: backFn => this.openTeacherExport(backFn),
      openFestivalStory: (backFn, isPreview) => this.openFestivalStory(backFn, isPreview),
      openCertificate: backFn => this.openCertificate(backFn),
      openChapter: id => this.openChapter(id)
    };
  }

  public setState(st: SaveState): void {
    this.st = st;
  }

  public isOpen(): boolean {
    return this.modal.open;
  }

  public close(): void {
    this.clearExamTimer();
    if (this.modal.open) this.modal.close();
  }

  private getChapterConfig(id: ChapterId) {
    if (id === 'ch06') {
      return {
        id: 'ch06' as ChapterId,
        state: this.st.ch06,
        tasks: CH06_TASKS,
        phases: CH06_PHASES,
        stages: CH06_STAGES,
        examStart: CH06_EXAM_START,
        examTotal: CH06_TASKS.length - CH06_EXAM_START,
        totalPhases: 5,
        finaleStage: 5
      };
    }
    if (id === 'ch05b') {
      return {
        id: 'ch05b' as ChapterId,
        state: this.st.ch05b,
        tasks: CH05B_TASKS,
        phases: CH05B_PHASES,
        stages: CH05B_STAGES,
        examStart: CH05B_EXAM_START,
        examTotal: CH05B_TASKS.length - CH05B_EXAM_START,
        totalPhases: 5,
        finaleStage: 4
      };
    }
    if (id === 'ch05') {
      return {
        id: 'ch05' as ChapterId,
        state: this.st.ch05,
        tasks: CH05_TASKS,
        phases: CH05_PHASES,
        stages: CH05_STAGES,
        examStart: CH05_EXAM_START,
        examTotal: CH05_TASKS.length - CH05_EXAM_START,
        totalPhases: 5,
        finaleStage: 5
      };
    }
    if (id === 'ch04') {
      return {
        id: 'ch04' as ChapterId,
        state: this.st.ch04,
        tasks: CH04_TASKS,
        phases: CH04_PHASES,
        stages: CH04_STAGES,
        examStart: CH04_EXAM_START,
        examTotal: CH04_TASKS.length - CH04_EXAM_START,
        totalPhases: 5,
        finaleStage: 5
      };
    }
    if (id === 'ch03') {
      return {
        id: 'ch03' as ChapterId,
        state: this.st.ch03,
        tasks: CH03_TASKS,
        phases: CH03_PHASES,
        stages: CH03_STAGES,
        examStart: CH03_EXAM_START,
        examTotal: CH03_TASKS.length - CH03_EXAM_START,
        totalPhases: 5,
        finaleStage: 5
      };
    }
    if (id === 'ch02b') {
      return {
        id: 'ch02b' as ChapterId,
        state: this.st.ch02b,
        tasks: CH02B_TASKS,
        phases: CH02B_PHASES,
        stages: CH02B_STAGES,
        examStart: CH02B_EXAM_START,
        examTotal: CH02B_TASKS.length - CH02B_EXAM_START,
        totalPhases: 5,
        finaleStage: 4
      };
    }
    if (id === 'ch02') {
      return {
        id: 'ch02' as ChapterId,
        state: this.st.ch02,
        tasks: CH02_TASKS,
        phases: CH02_PHASES,
        stages: CH02_STAGES,
        examStart: CH02_EXAM_START,
        examTotal: CH02_TASKS.length - CH02_EXAM_START,
        totalPhases: 5,
        finaleStage: 5
      };
    }
    if (id === 'ch01b') {
      return {
        id: 'ch01b' as ChapterId,
        state: this.st.ch01b,
        tasks: CH01B_TASKS,
        phases: CH01B_PHASES,
        stages: CH01B_STAGES,
        examStart: CH01B_EXAM_START,
        examTotal: CH01B_TASKS.length - CH01B_EXAM_START,
        totalPhases: 3,
        finaleStage: 2
      };
    }
    return {
      id: 'ch01' as ChapterId,
      state: this.st.ch01,
      tasks: CH01_TASKS,
      phases: CH01_PHASES,
      stages: CLEARING_STAGES,
      examStart: EXAM_START_INDEX,
      examTotal: CH01_TASKS.length - EXAM_START_INDEX,
      totalPhases: 6,
      finaleStage: 8
    };
  }

  private renderShell(opts: {
    tag: string;
    title: string;
    html: string;
    crop?: { x: number; y: number; w: number; h: number };
    actions: Array<{ label: string; style?: 'primary' | 'soft' | 'danger'; ico?: string; onClick: () => void }>;
  }): void {
    this.engine.stopWalking();
    const polaroidHtml = opts.crop
      ? `<div class="nb-polaroid-wrap">
           <div class="washi-tape" aria-hidden="true"></div>
           <div class="nb-polaroid">
             <canvas id="nbPolaroidCanvas" width="380" height="170"></canvas>
           </div>
           <span class="pressed-leaf" aria-hidden="true">🍂</span>
         </div>`
      : '';

    this.body.innerHTML = `
      ${polaroidHtml}
      <div class="nb-ribbon">${esc(opts.tag)}</div>
      <h2 class="nb-title">${esc(opts.title)}</h2>
      <div class="nb-content">${opts.html}</div>
      <div class="nb-feedback" id="nbFeedback" role="status"></div>
      <div class="nb-actions" id="nbActions"></div>
    `;

    if (opts.crop) {
      const cv = this.body.querySelector<HTMLCanvasElement>('#nbPolaroidCanvas');
      if (cv) this.engine.drawPolaroid(cv, opts.crop);
    }

    const actBox = this.body.querySelector('#nbActions')!;
    for (const a of opts.actions) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `nb-btn ${a.style || 'primary'}`;
      btn.innerHTML = `${a.ico ? `<span>${a.ico}</span>` : ''}<span>${esc(a.label)}</span>`;
      btn.addEventListener('click', () => {
        playSfx('tap');
        a.onClick();
      });
      actBox.appendChild(btn);
    }

    if (!this.modal.open) this.modal.showModal();
    this.modal.scrollTop = 0;
  }

  /** Render real hand-painted watercolor visuals inside the notebook (ZERO emojis in math workbenches!) */
  private renderVisualHtml(v: TaskVisual): string {
    if (v.type === 'cake_overlay') {
      const cakeSrc = this.engine.getPropImage('cake_board');
      const total = v.cols * v.rows;
      const cells = Array.from({ length: total }, (_, idx) =>
        `<span class="wc-cake-cell ${idx < v.lit ? 'lit' : ''}"></span>`
      ).join('');
      return `
        <div class="nb-visual wc-cake-stage">
          ${cakeSrc ? `<img src="${cakeSrc}" alt="Apfelblechkuchen" class="wc-cake-img">` : ''}
          <div class="wc-cake-grid" style="grid-template-columns:repeat(${v.cols},1fr);grid-template-rows:repeat(${v.rows},1fr)">${cells}</div>
          <div class="wc-caption">${v.lit} von ${total} gleich großen Stücken markiert</div>
        </div>
      `;
    }

    if (v.type === 'expand_bridge') {
      const toNum = v.fromNum * v.factor;
      const toDen = v.fromDen * v.factor;
      return `
        <div class="nb-visual bridge-box">
          <div class="bridge-eq">
            <span class="frac"><span>${v.fromNum}</span><span>${v.fromDen}</span></span>
            <div class="bridge-arrows">
              <span class="ba-top">× ${v.factor} ⟶</span>
              <span class="ba-eq">=</span>
              <span class="ba-bot">× ${v.factor} ⟶</span>
            </div>
            <span class="frac"><span>${v.hideTargetNum ? '?' : toNum}</span><span>${toDen}</span></span>
          </div>
          <div class="cmp-box" style="margin-top:10px">
            <div class="cmp-row">
              <div class="cmp-lbl">Vorher (${v.fromNum}/${v.fromDen})</div>
              <div class="cmp-bar">${Array.from({ length: v.fromDen }, (_, i) => `<i class="${i < v.fromNum ? 'lit' : ''}"></i>`).join('')}</div>
            </div>
            <div class="cmp-row">
              <div class="cmp-lbl">Nachher (${toDen} gleich große Stücke)</div>
              <div class="cmp-bar">${Array.from({ length: toDen }, (_, i) => `<i class="${i < toNum ? 'lit' : ''}"></i>`).join('')}</div>
            </div>
          </div>
        </div>
      `;
    }

    if (v.type === 'reduce_bridge') {
      const toNum = v.fromNum / v.divisor;
      const toDen = v.fromDen / v.divisor;
      return `
        <div class="nb-visual bridge-box">
          <div class="bridge-eq">
            <span class="frac"><span>${v.fromNum}</span><span>${v.fromDen}</span></span>
            <div class="bridge-arrows">
              <span class="ba-top">÷ ${v.divisor} ⟶</span>
              <span class="ba-eq">=</span>
              <span class="ba-bot">÷ ${v.divisor} ⟶</span>
            </div>
            <span class="frac"><span>${v.hideTarget ? '?' : toNum}</span><span>${v.hideTarget ? '?' : toDen}</span></span>
          </div>
          <div class="cmp-box" style="margin-top:10px">
            <div class="cmp-row">
              <div class="cmp-lbl">Vorher (${v.fromNum}/${v.fromDen})</div>
              <div class="cmp-bar">${Array.from({ length: v.fromDen }, (_, i) => `<i class="${i < v.fromNum ? 'lit' : ''}"></i>`).join('')}</div>
            </div>
            <div class="cmp-row">
              <div class="cmp-lbl">Zusammengefasst (÷ ${v.divisor})</div>
              <div class="cmp-bar">${Array.from({ length: toDen }, (_, i) => `<i class="${i < toNum ? 'lit' : ''}"></i>`).join('')}</div>
            </div>
          </div>
        </div>
      `;
    }

    if (v.type === 'mul_bridge') {
      const cells: string[] = [];
      for (let r = 0; r < v.aDen; r++) {
        for (let c = 0; c < v.bDen; c++) {
          const inR = r < v.aNum;
          const inC = c < v.bNum;
          const cls = inR && inC ? 'both' : inC ? 'col' : inR ? 'row' : '';
          cells.push(`<span class="mul-cell ${cls}"></span>`);
        }
      }
      return `
        <div class="nb-visual bridge-box">
          <div class="bridge-eq">
            <span class="frac"><span>${v.aNum}</span><span>${v.aDen}</span></span>
            <span class="ba-eq">×</span>
            <span class="frac"><span>${v.bNum}</span><span>${v.bDen}</span></span>
            <div class="bridge-arrows">
              <span class="ba-top">Zähler × Zähler</span>
              <span class="ba-eq">=</span>
              <span class="ba-bot">Nenner × Nenner</span>
            </div>
            <span class="frac"><span>?</span><span>?</span></span>
          </div>
          <div class="mul-grid" style="grid-template-columns:repeat(${v.bDen},1fr);grid-template-rows:repeat(${v.aDen},1fr);margin-top:10px">
            ${cells.join('')}
          </div>
          <div class="wc-caption" style="margin-top:6px">Zähle im Gitter: doppelt grüne Felder von allen Feldern – und kürze vollständig!</div>
        </div>
      `;
    }

    if (v.type === 'div_bridge') {
      return `
        <div class="nb-visual bridge-box">
          <div class="bridge-eq">
            <span class="frac"><span>${v.aNum}</span><span>${v.aDen}</span></span>
            <span class="ba-eq">÷</span>
            <span class="frac"><span>${v.bNum}</span><span>${v.bDen}</span></span>
            <div class="bridge-arrows">
              <span class="ba-top">Kehrwert ↻</span>
              <span class="ba-eq">=</span>
            </div>
            <span class="frac"><span>${v.aNum}</span><span>${v.aDen}</span></span>
            <span class="ba-eq">×</span>
            <span class="frac"><span>${v.bDen}</span><span>${v.bNum}</span></span>
          </div>
          <div class="cmp-box" style="margin-top:10px">
            <div class="cmp-row">
              <div class="cmp-lbl">Vorhanden: ${v.aNum}/${v.aDen}</div>
              <div class="cmp-bar">${Array.from({ length: v.aDen }, (_, i) => `<i class="${i < v.aNum ? 'lit' : ''}"></i>`).join('')}</div>
            </div>
            <div class="cmp-row">
              <div class="cmp-lbl">Eine Portion: ${v.bNum}/${v.bDen}</div>
              <div class="cmp-bar">${Array.from({ length: v.bDen }, (_, i) => `<i class="${i < v.bNum ? 'amber' : ''}"></i>`).join('')}</div>
            </div>
          </div>
        </div>
      `;
    }

    if (v.type === 'compare_bars') {
      const [ln, ld, lLbl] = v.left;
      const [rn, rd, rLbl] = v.right;
      const buildRow = (n: number, d: number, lbl: string) => `
        <div class="cmp-row">
          <div class="cmp-lbl"><span>${esc(lbl)}</span></div>
          <div class="cmp-bar">
            ${Array.from({ length: d }, (_, i) => `<i class="${i < n ? 'lit' : ''}"></i>`).join('')}
          </div>
        </div>`;
      return `
        <div class="nb-visual cmp-box">
          ${buildRow(ln, ld, lLbl)}
          ${buildRow(rn, rd, rLbl)}
          ${v.commonDen ? `<div class="wc-caption">Gemeinsamer Nenner: ${v.commonDen}</div>` : ''}
        </div>
      `;
    }

    if (v.type === 'pitcher_add') {
      const pitcherSrc = this.engine.getPropImage('pitcher');
      const aPct = Math.round((v.aNum / v.aDen) * 100);
      const bPct = Math.round((v.bNum / v.bDen) * 100);
      return `
        <div class="nb-visual pitcher-wb">
          ${pitcherSrc ? `<img src="${pitcherSrc}" alt="Emaillekrug" class="wc-pitcher-img">` : ''}
          <div class="pitcher-meter-col">
            <div class="pm-eq">
              <span class="frac"><span>${v.aNum}</span><span>${v.aDen}</span></span>
              <b>${v.op === '+' ? '+' : '−'}</b>
              <span class="frac"><span>${v.bNum}</span><span>${v.bDen}</span></span>
              <b>= ?</b>
            </div>
            <div class="pm-bars">
              <div class="pm-track"><i style="width:${aPct}%;background:#e09a32"></i><span>${v.aNum}/${v.aDen}</span></div>
              <div class="pm-track"><i style="width:${bPct}%;background:${v.op === '+' ? '#4f855e' : '#c95645'}"></i><span>${v.op}${v.bNum}/${v.bDen}</span></div>
            </div>
          </div>
        </div>
      `;
    }

    if (v.type === 'error_bar') {
      const aPct = ((v.aNum / v.aDen) * 100).toFixed(1);
      const wPct = ((v.wrongNum / v.wrongDen) * 100).toFixed(1);
      return `
        <div class="nb-visual cmp-box">
          <div class="cmp-row">
            <div class="cmp-lbl"><span>Start: ${v.aNum}/${v.aDen} (allein)</span></div>
            <div class="err-track"><i style="width:${aPct}%;background:#4f855e"></i></div>
          </div>
          <div class="cmp-row">
            <div class="cmp-lbl"><span>Behauptung: ${v.wrongNum}/${v.wrongDen}</span></div>
            <div class="err-track"><i style="width:${wPct}%;background:#c95645"></i></div>
          </div>
        </div>
      `;
    }

    if (v.type === 'rect_blueprint') {
      return `
        <div class="nb-visual bridge-box">
          <svg viewBox="0 0 310 122" class="geo-svg" aria-label="${esc(v.title)}">
            <rect x="34" y="20" width="186" height="76" rx="5" fill="#e6f0e4" stroke="#3c6f4d" stroke-width="2.5"/>
            <text x="127" y="14" text-anchor="middle" font-size="13" font-weight="800" fill="#3a2617">${esc(v.aLabel)}</text>
            <text x="127" y="114" text-anchor="middle" font-size="12" font-weight="700" fill="#6b5034">${esc(v.title)}</text>
            <text x="230" y="62" text-anchor="start" font-size="13" font-weight="800" fill="#3a2617">${esc(v.bLabel)}</text>
          </svg>
        </div>
      `;
    }

    if (v.type === 'lshape_blueprint') {
      // L-shape: totalW x totalH, top-left width=topW, right leg height=rightH
      return `
        <div class="nb-visual bridge-box">
          <svg viewBox="0 0 290 156" class="geo-svg" aria-label="L-förmige Plattform">
            <path d="M 48 22 H 126 V 86 H 230 V 130 H 48 Z" fill="#efe3c4" stroke="#6c4b2b" stroke-width="2.5"/>
            <text x="87" y="15" text-anchor="middle" font-size="12.5" font-weight="800" fill="#3a2617">${v.topW} m</text>
            <text x="38" y="78" text-anchor="end" font-size="12.5" font-weight="800" fill="#3a2617">${v.totalH} m</text>
            <text x="139" y="148" text-anchor="middle" font-size="12.5" font-weight="800" fill="#3a2617">${v.totalW} m</text>
            <text x="240" y="112" text-anchor="start" font-size="12.5" font-weight="800" fill="#3a2617">${v.rightH} m</text>
            <text x="178" y="78" text-anchor="middle" font-size="14" font-weight="800" fill="#b84a27">? m</text>
          </svg>
          <div class="wc-caption">Nutze die Gegenkanten, um die fehlende Breite (?) herauszufinden!</div>
        </div>
      `;
    }

    if (v.type === 'tri_blueprint') {
      return `
        <div class="nb-visual bridge-box">
          <svg viewBox="0 0 320 132" class="geo-svg" aria-label="Dreieckiges Sonnensegel">
            <polygon points="28,104 238,104 176,24" fill="#dcecd9" stroke="#3c6f4d" stroke-width="2.5"/>
            <line x1="176" y1="24" x2="176" y2="104" stroke="#c0522b" stroke-width="2.2" stroke-dasharray="5,4"/>
            <rect x="164" y="92" width="12" height="12" fill="none" stroke="#c0522b" stroke-width="1.8"/>
            <text x="133" y="122" text-anchor="middle" font-size="12.5" font-weight="800" fill="#3a2617">${esc(v.baseLabel)}</text>
            <text x="168" y="66" text-anchor="end" font-size="12.5" font-weight="800" fill="#b84a27">${esc(v.heightLabel)}</text>
            ${v.slantLabel ? `<text x="214" y="62" text-anchor="start" font-size="11.5" font-weight="700" fill="#6b5034">${esc(v.slantLabel)}</text>` : ''}
          </svg>
        </div>
      `;
    }

    if (v.type === 'square_blueprint') {
      return `
        <div class="nb-visual bridge-box">
          <svg viewBox="0 0 280 132" class="geo-svg" aria-label="${esc(v.title)}">
            <rect x="92" y="16" width="96" height="96" rx="4" fill="#dcecd9" stroke="#3c6f4d" stroke-width="2.5"/>
            <rect x="92" y="100" width="11" height="12" fill="none" stroke="#3c6f4d" stroke-width="1.6"/>
            <text x="140" y="68" text-anchor="middle" font-size="12" font-weight="800" fill="#234d30">${esc(v.title)}</text>
            <text x="140" y="126" text-anchor="middle" font-size="12.5" font-weight="800" fill="#3a2617">${esc(v.aLabel)}</text>
            <text x="84" y="68" text-anchor="end" font-size="12.5" font-weight="800" fill="#3a2617">${esc(v.aLabel)}</text>
          </svg>
        </div>
      `;
    }

    if (v.type === 'para_blueprint') {
      return `
        <div class="nb-visual bridge-box">
          <svg viewBox="0 0 320 134" class="geo-svg" aria-label="Parallelogramm-Skizze">
            <polygon points="48,104 222,104 266,24 92,24" fill="#dcecd9" stroke="#3c6f4d" stroke-width="2.5"/>
            <line x1="92" y1="24" x2="92" y2="104" stroke="#c0522b" stroke-width="2.2" stroke-dasharray="5,4"/>
            <rect x="92" y="92" width="12" height="12" fill="none" stroke="#c0522b" stroke-width="1.8"/>
            <text x="135" y="122" text-anchor="middle" font-size="12.5" font-weight="800" fill="#3a2617">${esc(v.baseLabel)}</text>
            <text x="98" y="68" text-anchor="start" font-size="12.5" font-weight="800" fill="#b84a27">${esc(v.heightLabel)}</text>
            <text x="252" y="68" text-anchor="start" font-size="11.5" font-weight="700" fill="#6b5034">${esc(v.slantLabel)}</text>
          </svg>
        </div>
      `;
    }

    if (v.type === 'trapez_blueprint') {
      return `
        <div class="nb-visual bridge-box">
          <svg viewBox="0 0 320 134" class="geo-svg" aria-label="Trapez-Skizze">
            <polygon points="48,104 252,104 212,26 88,26" fill="#efe3c4" stroke="#6c4b2b" stroke-width="2.5"/>
            <line x1="112" y1="26" x2="112" y2="104" stroke="#c0522b" stroke-width="2.2" stroke-dasharray="5,4"/>
            <rect x="112" y="92" width="12" height="12" fill="none" stroke="#c0522b" stroke-width="1.8"/>
            <text x="150" y="18" text-anchor="middle" font-size="12.5" font-weight="800" fill="#3a2617">${esc(v.cLabel)}</text>
            <text x="150" y="122" text-anchor="middle" font-size="12.5" font-weight="800" fill="#3a2617">${esc(v.aLabel)}</text>
            <text x="118" y="68" text-anchor="start" font-size="12.5" font-weight="800" fill="#b84a27">${esc(v.hLabel)}</text>
            ${v.sideLabel ? `<text x="242" y="64" text-anchor="start" font-size="11.5" font-weight="700" fill="#6b5034">${esc(v.sideLabel)}</text>` : ''}
          </svg>
        </div>
      `;
    }

    if (v.type === 'rhombus_blueprint') {
      return `
        <div class="nb-visual bridge-box">
          <svg viewBox="0 0 320 134" class="geo-svg" aria-label="Rauten-Skizze">
            <polygon points="160,16 244,66 160,116 76,66" fill="#dcecd9" stroke="#3c6f4d" stroke-width="2.5"/>
            <line x1="160" y1="16" x2="160" y2="116" stroke="#c0522b" stroke-width="2" stroke-dasharray="5,4"/>
            <line x1="76" y1="66" x2="244" y2="66" stroke="#c0522b" stroke-width="2" stroke-dasharray="5,4"/>
            <rect x="160" y="54" width="11" height="12" fill="none" stroke="#c0522b" stroke-width="1.6"/>
            <text x="166" y="42" text-anchor="start" font-size="11.5" font-weight="800" fill="#b84a27">${esc(v.fLabel)}</text>
            <text x="114" y="60" text-anchor="middle" font-size="11.5" font-weight="800" fill="#b84a27">${esc(v.eLabel)}</text>
            <text x="218" y="34" text-anchor="start" font-size="12" font-weight="800" fill="#3a2617">${esc(v.aLabel)}</text>
          </svg>
        </div>
      `;
    }

    if (v.type === 'circle_blueprint') {
      const hasD = Boolean(v.dLabel);
      return `
        <div class="nb-visual bridge-box">
          <svg viewBox="0 0 280 132" class="geo-svg" aria-label="Kreis-Skizze">
            <circle cx="140" cy="66" r="46" fill="${v.mode === 'circumference' ? '#f9f2df' : '#dcecd9'}" stroke="#3c6f4d" stroke-width="3"/>
            <circle cx="140" cy="66" r="3.2" fill="#c0522b"/>
            ${hasD
              ? `<line x1="94" y1="66" x2="186" y2="66" stroke="#c0522b" stroke-width="2.2" stroke-dasharray="5,4"/>
                 <text x="140" y="57" text-anchor="middle" font-size="12.5" font-weight="800" fill="#b84a27">${esc(v.dLabel!)}</text>`
              : `<line x1="140" y1="66" x2="186" y2="66" stroke="#c0522b" stroke-width="2.2" stroke-dasharray="5,4"/>
                 <text x="163" y="57" text-anchor="middle" font-size="12.5" font-weight="800" fill="#b84a27">${esc(v.rLabel || 'r')}</text>`}
            <text x="140" y="125" text-anchor="middle" font-size="11.5" font-weight="700" fill="#6b5034">Rechne mit π = 3,14</text>
          </svg>
        </div>
      `;
    }

    if (v.type === 'scale_bridge') {
      const op = v.direction === 'toReal' ? `× ${v.scale} ⟶` : `÷ ${v.scale} ⟶`;
      return `
        <div class="nb-visual bridge-box">
          <div class="bridge-eq">
            <div style="text-align:center">
              <div style="font-size:11px;font-weight:800;color:#6b5034">${v.direction === 'toReal' ? 'Im Plan' : 'In echt'}</div>
              <strong style="font-size:16px">${esc(v.direction === 'toReal' ? v.planLabel : v.realLabel)}</strong>
            </div>
            <div class="bridge-arrows">
              <span class="ba-top">1 : ${v.scale}</span>
              <span class="ba-bot">${op}</span>
            </div>
            <div style="text-align:center">
              <div style="font-size:11px;font-weight:800;color:#6b5034">${v.direction === 'toReal' ? 'In echt' : 'Im Plan'}</div>
              <strong style="font-size:16px">${esc(v.direction === 'toReal' ? v.realLabel : v.planLabel)}</strong>
            </div>
          </div>
          <div class="wc-caption" style="margin-top:6px">Merke: 100 cm = 1 m</div>
        </div>
      `;
    }

    if (v.type === 'double_compare') {
      return `
        <div class="nb-visual bridge-box">
          <svg viewBox="0 0 290 124" class="geo-svg" aria-label="Flächenvergleich bei Seitenverdopplung">
            <rect x="24" y="48" width="44" height="44" rx="4" fill="#629b6e" stroke="#274e33" stroke-width="2"/>
            <text x="46" y="75" text-anchor="middle" font-size="11.5" font-weight="800" fill="#fffbe8">${v.sideA}×${v.sideA}</text>
            <text x="46" y="108" text-anchor="middle" font-size="11.5" font-weight="800" fill="#3a2617">Alt (${v.sideA} m × ${v.sideA} m)</text>
            <text x="108" y="74" text-anchor="middle" font-size="18" font-weight="800" fill="#6b5034">⟶</text>
            <g transform="translate(150,12)">
              <rect x="0" y="0" width="44" height="44" rx="3" fill="#629b6e" stroke="#274e33" stroke-width="2"/>
              <rect x="46" y="0" width="44" height="44" rx="3" fill="#e6b85a" stroke="#7d5620" stroke-width="2"/>
              <rect x="0" y="46" width="44" height="44" rx="3" fill="#e6b85a" stroke="#7d5620" stroke-width="2"/>
              <rect x="46" y="46" width="44" height="44" rx="3" fill="#e6b85a" stroke="#7d5620" stroke-width="2"/>
              <text x="22" y="26" text-anchor="middle" font-size="11" font-weight="800" fill="#fffbe8">${v.sideA}×${v.sideA}</text>
            </g>
            <text x="195" y="116" text-anchor="middle" font-size="11.5" font-weight="800" fill="#3a2617">Neu (${v.sideB} m × ${v.sideB} m)</text>
          </svg>
        </div>
      `;
    }

    if (v.type === 'pct_bridge') {
      return `
        <div class="nb-visual bridge-box">
          <div class="bridge-eq">
            <span class="frac"><span>${v.fromNum}</span><span>${v.fromDen}</span></span>
            <div class="bridge-arrows">
              <span class="ba-top">× ${v.factor} ⟶</span>
              <span class="ba-eq">=</span>
              <span class="ba-bot">× ${v.factor} ⟶</span>
            </div>
            <span class="frac"><span>?</span><span>100</span></span>
            <span class="ba-eq">=</span>
            <strong style="font-size:16px">? %</strong>
          </div>
          <div class="wc-caption" style="margin-top:6px">Erweitere Zähler und Nenner mit ${v.factor} auf Hundertstel!</div>
        </div>
      `;
    }

    if (v.type === 'pct_ratio_bar') {
      const pctW = Math.round((v.part / v.whole) * 100);
      return `
        <div class="nb-visual cmp-box">
          <div class="cmp-row">
            <div class="cmp-lbl"><span>${esc(v.label)}</span></div>
            <div class="err-track"><i style="width:${pctW}%;background:linear-gradient(90deg,#528c63,#6fa87a)"></i></div>
          </div>
          <div class="wc-caption">Schreibe zuerst ${v.part}/${v.whole} vollständig gekürzt und wandle dann in Prozent um!</div>
        </div>
      `;
    }

    if (v.type === 'pct_quarter_bar') {
      return `
        <div class="nb-visual bridge-box">
          <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:4px;margin:4px 0 6px">
            <div style="padding:8px 4px;border-radius:7px;background:linear-gradient(180deg,#629b6e,#3f734e);color:#fffbe8;font-size:11.5px;font-weight:800;text-align:center">${esc(v.quarterLabel)}</div>
            <div style="padding:8px 4px;border-radius:7px;background:#fff9ec;border:1.5px dashed #b99361;color:#6b5034;font-size:11.5px;font-weight:800;text-align:center">25 % = ?</div>
            <div style="padding:8px 4px;border-radius:7px;background:#fff9ec;border:1.5px dashed #b99361;color:#6b5034;font-size:11.5px;font-weight:800;text-align:center">25 % = ?</div>
            <div style="padding:8px 4px;border-radius:7px;background:#fff9ec;border:1.5px dashed #b99361;color:#6b5034;font-size:11.5px;font-weight:800;text-align:center">25 % = ?</div>
          </div>
          <div class="wc-caption">4 Viertel ergeben zusammen das ganze Ziel (100 %)!</div>
        </div>
      `;
    }

    if (v.type === 'pct_trap_bars') {
      const startW = (100 / 120) * 100;
      const addW = (20 / 120) * 100;
      const keepAfterCutW = (96 / 120) * 100;
      const cutW = (24 / 120) * 100;
      return `
        <div class="nb-visual cmp-box">
          <div class="cmp-row">
            <div class="cmp-lbl"><span>${esc(v.startLabel)}</span></div>
            <div class="disc-bar" style="height:24px;margin:2px 0">
              <span class="disc-keep" style="width:${startW.toFixed(1)}%">100 %</span>
            </div>
          </div>
          <div class="cmp-row">
            <div class="cmp-lbl"><span>${esc(v.step1Label)}</span></div>
            <div class="disc-bar" style="height:24px;margin:2px 0">
              <span class="disc-keep" style="width:${startW.toFixed(1)}%">100 €</span>
              <span class="disc-cut" style="width:${addW.toFixed(1)}%;background:linear-gradient(180deg,#e7b952,#c98f28)">+${v.pct} %</span>
            </div>
          </div>
          <div class="cmp-row">
            <div class="cmp-lbl"><span>Danach −${v.pct} % vom neuen Preis (120 €)</span></div>
            <div class="disc-bar" style="height:24px;margin:2px 0">
              <span class="disc-keep" style="width:${keepAfterCutW.toFixed(1)}%">? €</span>
              <span class="disc-cut" style="width:${cutW.toFixed(1)}%">−${v.pct} %</span>
            </div>
          </div>
          <div class="wc-caption">Siehst du? Der rote Abzug (−20 % von 120 €) ist breiter als der gelbe Aufschlag (+20 % von 100 €)!</div>
        </div>
      `;
    }

    if (v.type === 'dreisatz_bridge') {
      return `
        <div class="nb-visual bridge-box">
          <div class="ds-table">
            <div class="ds-row"><span>${v.fromCount} ${esc(v.unitLeft)}</span><span>⟶</span><span>${esc(v.fromVal)}</span></div>
            <div class="ds-step-arrows"><span>↓ ÷ ${v.fromCount}</span><span>↓ ÷ ${v.fromCount}</span></div>
            <div class="ds-row mid"><span>1 Einheit</span><span>⟶</span><span>? €</span></div>
            <div class="ds-step-arrows"><span>↓ × ${v.toCount}</span><span>↓ × ${v.toCount}</span></div>
            <div class="ds-row"><span>${v.toCount} ${esc(v.unitLeft)}</span><span>⟶</span><span>? €</span></div>
          </div>
        </div>
      `;
    }

    if (v.type === 'anti_bars') {
      const ratioW = Math.max(25, Math.round((v.helpersA / v.helpersB) * 100));
      return `
        <div class="nb-visual cmp-box">
          <div class="cmp-row">
            <div class="cmp-lbl"><span>${v.helpersA} Helferinnen ⟶ ${esc(v.timeA)}</span></div>
            <div class="err-track"><i style="width:100%;background:linear-gradient(90deg,#528c63,#6fa87a)"></i></div>
          </div>
          <div class="cmp-row">
            <div class="cmp-lbl"><span>${v.helpersB} Helferinnen ⟶ ? min</span></div>
            <div class="err-track"><i style="width:${ratioW}%;background:linear-gradient(90deg,#e09a32,#ebb958)"></i></div>
          </div>
          <div class="wc-caption">Je mehr Hände gleichzeitig helfen, desto kürzer wird der Zeit-Balken!</div>
        </div>
      `;
    }

    if (v.type === 'freq_bar') {
      const pctW = Math.round((v.part / v.whole) * 100);
      return `
        <div class="nb-visual cmp-box">
          <div class="cmp-row">
            <div class="cmp-lbl"><span>${esc(v.label)}</span></div>
            <div class="err-track"><i style="width:${pctW}%;background:linear-gradient(90deg,#e0a534,#f0c358)"></i></div>
          </div>
          <div class="wc-caption">Teile ${v.part} durch ${v.whole} (erst kürzen, dann auf Hundertstel für Prozent)!</div>
        </div>
      `;
    }

    if (v.type === 'outlier_strip') {
      const dots = v.values.map(val => {
        const cx = 24 + (val / v.maxVal) * 252;
        const isOut = val > v.maxVal * 0.6;
        return `
          <circle cx="${cx.toFixed(1)}" cy="30" r="${isOut ? 7 : 5.5}" fill="${isOut ? '#c84f36' : '#4a8158'}" stroke="#fff9ea" stroke-width="1.6"/>
          <text x="${cx.toFixed(1)}" y="${isOut ? 17 : 52}" text-anchor="middle" font-size="10.5" font-weight="800" fill="${isOut ? '#9c2d18' : '#3a2617'}">${val}</text>
        `;
      }).join('');
      return `
        <div class="nb-visual bridge-box">
          <svg viewBox="0 0 300 64" class="geo-svg" aria-label="Zahlenstrahl mit Ausreißer">
            <line x1="20" y1="30" x2="282" y2="30" stroke="#9c7a4d" stroke-width="2.2" stroke-linecap="round"/>
            ${dots}
          </svg>
          <div class="wc-caption">Vergleiche auf dem Zahlenstrahl: 4 Kinder liegen dicht zusammen – ein Wert ist ein starker Ausreißer!</div>
        </div>
      `;
    }

    if (v.type === 'sorted_cards') {
      const n = v.values.length;
      const cards = v.values.map((val, idx) => {
        const isEdge = idx === 0 || idx === n - 1;
        const isMid = n % 2 === 0 ? (idx === n / 2 - 1 || idx === n / 2) : idx === Math.floor(n / 2);
        return `<span class="stat-card ${isMid ? 'mid' : isEdge ? 'edge' : ''}">${val} ${esc(v.unit)}<small>${idx === 0 ? 'Min' : idx === n - 1 ? 'Max' : isMid ? 'Mitte' : ''}</small></span>`;
      }).join('');
      return `
        <div class="nb-visual bridge-box">
          <div class="stat-card-row">${cards}</div>
          <div class="wc-caption">Spannweite = Max − Min · Bei gerader Anzahl liegt der Median genau zwischen den beiden mittleren Karten!</div>
        </div>
      `;
    }

    if (v.type === 'mean_missing_bar') {
      const cells = [
        ...v.known.map((val, idx) => `<div class="stat-day-box"><small>Tag ${idx + 1}</small><strong>${val} ${esc(v.unit)}</strong></div>`),
        `<div class="stat-day-box mystery"><small>Tag ${v.known.length + 1}</small><strong>? ${esc(v.unit)}</strong></div>`
      ].join('');
      return `
        <div class="nb-visual bridge-box">
          <div class="stat-day-row">${cells}</div>
          <div class="wc-caption" style="margin-top:6px">Ziel-Durchschnitt über alle ${v.known.length + 1} Tage: <b>${v.targetMean} ${esc(v.unit)}</b> pro Tag!</div>
        </div>
      `;
    }

    if (v.type === 'prob_wheel') {
      const total = v.slices.reduce((acc, s) => acc + s.count, 0);
      let angle = -Math.PI / 2;
      const r = 48;
      const cx = 66;
      const cy = 62;
      const paths: string[] = [];
      for (const s of v.slices) {
        for (let k = 0; k < s.count; k++) {
          const nextA = angle + (Math.PI * 2) / total;
          const x1 = cx + Math.cos(angle) * r;
          const y1 = cy + Math.sin(angle) * r;
          const x2 = cx + Math.cos(nextA) * r;
          const y2 = cy + Math.sin(nextA) * r;
          paths.push(`<path d="M ${cx} ${cy} L ${x1.toFixed(1)} ${y1.toFixed(1)} A ${r} ${r} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)} Z" fill="${s.color}" stroke="#fff8e6" stroke-width="1.6"/>`);
          angle = nextA;
        }
      }
      const legend = v.slices.map((s, idx) => `
        <rect x="136" y="${26 + idx * 28}" width="14" height="14" rx="4" fill="${s.color}" stroke="#5b3e20" stroke-width="1.2"/>
        <text x="158" y="${38 + idx * 28}" font-size="12.5" font-weight="800" fill="#3a2617">${esc(s.label)} Felder</text>
      `).join('');
      return `
        <div class="nb-visual bridge-box">
          <svg viewBox="0 0 284 124" class="geo-svg" aria-label="Waldkita-Glücksrad mit 10 Feldern">
            ${paths.join('')}
            <circle cx="${cx}" cy="${cy}" r="7" fill="#fff9ea" stroke="#5b3e20" stroke-width="2"/>
            ${legend}
          </svg>
        </div>
      `;
    }

    if (v.type === 'dice_strip') {
      const faces = [1, 2, 3, 4, 5, 6].map(num => {
        const lio = v.lioNums.includes(num);
        const mia = v.miaNums.includes(num);
        return `
          <div class="dice-cell">
            <span class="dice-face">${num}</span>
            <div class="dice-tags">
              ${lio ? '<i class="dt-lio">Lio</i>' : ''}
              ${mia ? '<i class="dt-mia">Mia</i>' : ''}
            </div>
          </div>
        `;
      }).join('');
      return `
        <div class="nb-visual bridge-box">
          <div class="dice-row">${faces}</div>
          <div class="wc-caption" style="margin-top:6px">Vergleiche die markierten Gewinnzahlen für Lio und Mia von allen 6 Würfelseiten!</div>
        </div>
      `;
    }

    if (v.type === 'func_machine') {
      return `
        <div class="nb-visual bridge-box func-machine">
          <div class="fm-eq-pill">${esc(v.formula)}</div>
          <div class="fm-flow">
            <span class="fm-node io">Eingang x</span>
            <span class="fm-arr">→</span>
            <span class="fm-node op">${esc(v.op1)}</span>
            <span class="fm-arr">→</span>
            <span class="fm-node op">${esc(v.op2)}</span>
            <span class="fm-arr">→</span>
            <span class="fm-node io">Ausgang y</span>
          </div>
          <div class="wc-caption">Für rückwärts (y → x) einfach von rechts nach links die Umkehr-Schritte rechnen!</div>
        </div>
      `;
    }

    if (v.type === 'graph_line') {
      const toX = (vx: number) => 40 + (vx / v.xMax) * 246;
      const toY = (vy: number) => 130 - (vy / v.yMax) * 114;
      const yStep = v.yMax > 8 ? 3 : 1;
      let grid = '';
      for (let gx = 0; gx <= v.xMax; gx++) {
        const px = toX(gx).toFixed(1);
        grid += `<line x1="${px}" y1="16" x2="${px}" y2="130" stroke="#e6d6b5" stroke-width="1"/>`;
        grid += `<text x="${px}" y="144" text-anchor="middle" font-size="10.5" font-weight="800" fill="#6b4e2e">${gx}</text>`;
      }
      for (let gy = 0; gy <= v.yMax; gy += yStep) {
        const py = toY(gy).toFixed(1);
        grid += `<line x1="40" y1="${py}" x2="286" y2="${py}" stroke="#e6d6b5" stroke-width="1"/>`;
        grid += `<text x="33" y="${(Number(py) + 3.5).toFixed(1)}" text-anchor="end" font-size="10.5" font-weight="800" fill="#6b4e2e">${gy}</text>`;
      }
      const xEnd = Math.min(v.xMax, v.m > 0 ? (v.yMax - v.b) / v.m : v.xMax);
      const yEnd = v.m * xEnd + v.b;
      const [px1, py1] = v.p1;
      const [px2, py2] = v.p2;
      const cx1 = toX(px1).toFixed(1);
      const cy1 = toY(py1).toFixed(1);
      const cx2 = toX(px2).toFixed(1);
      const cy2 = toY(py2).toFixed(1);
      const deltaSvg = v.showDelta
        ? `
          <line x1="${cx1}" y1="${cy1}" x2="${cx2}" y2="${cy1}" stroke="#2f6b47" stroke-width="2" stroke-dasharray="4 3"/>
          <line x1="${cx2}" y1="${cy1}" x2="${cx2}" y2="${cy2}" stroke="#2f6b47" stroke-width="2" stroke-dasharray="4 3"/>
          <text x="${((Number(cx1) + Number(cx2)) / 2).toFixed(1)}" y="${Math.min(126, Number(cy1) + 13).toFixed(1)}" text-anchor="middle" font-size="10.5" font-weight="900" fill="#215435">Δx →</text>
          <text x="${Math.min(272, Number(cx2) + 6).toFixed(1)}" y="${((Number(cy1) + Number(cy2)) / 2 + 3).toFixed(1)}" font-size="10.5" font-weight="900" fill="#215435">↑ Δy</text>
        `
        : '';
      return `
        <div class="nb-visual bridge-box">
          <svg viewBox="0 0 304 156" class="geo-svg" aria-label="Koordinatensystem mit Gerade">
            ${grid}
            <line x1="40" y1="130" x2="290" y2="130" stroke="#5b3e20" stroke-width="2"/>
            <line x1="40" y1="14" x2="40" y2="130" stroke="#5b3e20" stroke-width="2"/>
            ${deltaSvg}
            <line x1="${toX(0).toFixed(1)}" y1="${toY(v.b).toFixed(1)}" x2="${toX(xEnd).toFixed(1)}" y2="${toY(yEnd).toFixed(1)}" stroke="#c84f36" stroke-width="3" stroke-linecap="round"/>
            <circle cx="${cx1}" cy="${cy1}" r="5" fill="#c84f36" stroke="#fff9ea" stroke-width="1.8"/>
            <circle cx="${cx2}" cy="${cy2}" r="5" fill="#c84f36" stroke="#fff9ea" stroke-width="1.8"/>
          </svg>
          <div class="wc-caption">Lies Δy (nach oben) und Δx (nach rechts) ab – Steigung m = Δy ÷ Δx!</div>
        </div>
      `;
    }

    if (v.type === 'two_points_bridge') {
      return `
        <div class="nb-visual bridge-box">
          <svg viewBox="0 0 304 120" class="geo-svg" aria-label="Zwei Punkte auf einer Geraden">
            <line x1="56" y1="74" x2="218" y2="34" stroke="#c84f36" stroke-width="3" stroke-linecap="round"/>
            <line x1="56" y1="74" x2="218" y2="74" stroke="#4f855e" stroke-width="2" stroke-dasharray="4 3"/>
            <line x1="218" y1="74" x2="218" y2="34" stroke="#4f855e" stroke-width="2" stroke-dasharray="4 3"/>
            <text x="137" y="92" text-anchor="middle" font-size="11" font-weight="800" fill="#215435">Δx = ${v.x2} − ${v.x1}</text>
            <text x="225" y="57" font-size="11" font-weight="800" fill="#215435">Δy = ${v.y2} − ${v.y1}</text>
            <rect x="14" y="76" width="84" height="24" rx="7" fill="#fbe4dc" stroke="#c84f36" stroke-width="1.6"/>
            <text x="56" y="92" text-anchor="middle" font-size="11.5" font-weight="900" fill="#7d2512">A(${v.x1} | ${v.y1})</text>
            <rect x="174" y="8" width="88" height="24" rx="7" fill="#fbe4dc" stroke="#c84f36" stroke-width="1.6"/>
            <text x="218" y="24" text-anchor="middle" font-size="11.5" font-weight="900" fill="#7d2512">B(${v.x2} | ${v.y2})</text>
            <circle cx="56" cy="74" r="5" fill="#c84f36" stroke="#fff9ea" stroke-width="1.5"/>
            <circle cx="218" cy="34" r="5" fill="#c84f36" stroke="#fff9ea" stroke-width="1.5"/>
          </svg>
          <div class="wc-caption">Steigung m = Δy ÷ Δx · Danach einen Punkt in y = m · x + b einsetzen, um b zu finden!</div>
        </div>
      `;
    }

    if (v.type === 'point_check_box') {
      return `
        <div class="nb-visual bridge-box">
          <div class="fm-eq-pill" style="display:inline-block;margin-bottom:8px">${esc(v.formula)} · Prüfe P(${v.px} | ${v.py})</div>
          <div class="pt-check-box">
            <div class="pt-card">
              <small>Rechnung bei x = ${v.px}</small>
              <strong>y = ?</strong>
            </div>
            <div class="pt-card">
              <small>Koordinate des Punktes</small>
              <strong>y<sub>P</sub> = ${v.py}</strong>
            </div>
          </div>
          <div class="wc-caption" style="margin-top:6px">Vergleiche den echten Geradenwert mit y<sub>P</sub> = ${v.py}!</div>
        </div>
      `;
    }

    if (v.type === 'parallel_graph') {
      const toX = (vx: number) => 40 + (vx / v.xMax) * 246;
      const toY = (vy: number) => 130 - (vy / v.yMax) * 114;
      let grid = '';
      for (let gx = 0; gx <= v.xMax; gx++) {
        const px = toX(gx).toFixed(1);
        grid += `<line x1="${px}" y1="16" x2="${px}" y2="130" stroke="#e6d6b5" stroke-width="1"/>`;
        grid += `<text x="${px}" y="144" text-anchor="middle" font-size="10.5" font-weight="800" fill="#6b4e2e">${gx}</text>`;
      }
      for (let gy = 0; gy <= v.yMax; gy += 2) {
        const py = toY(gy).toFixed(1);
        grid += `<line x1="40" y1="${py}" x2="286" y2="${py}" stroke="#e6d6b5" stroke-width="1"/>`;
        grid += `<text x="33" y="${(Number(py) + 3.5).toFixed(1)}" text-anchor="end" font-size="10.5" font-weight="800" fill="#6b4e2e">${gy}</text>`;
      }
      const x1End = Math.min(v.xMax, (v.yMax - v.b1) / v.m);
      const x2End = Math.min(v.xMax, (v.yMax - v.b2) / v.m);
      return `
        <div class="nb-visual bridge-box">
          <svg viewBox="0 0 304 156" class="geo-svg" aria-label="Zwei parallele Geraden">
            ${grid}
            <line x1="40" y1="130" x2="290" y2="130" stroke="#5b3e20" stroke-width="2"/>
            <line x1="40" y1="14" x2="40" y2="130" stroke="#5b3e20" stroke-width="2"/>
            <line x1="${toX(0).toFixed(1)}" y1="${toY(v.b1).toFixed(1)}" x2="${toX(x1End).toFixed(1)}" y2="${toY(v.m * x1End + v.b1).toFixed(1)}" stroke="#438458" stroke-width="3" stroke-linecap="round"/>
            <line x1="${toX(0).toFixed(1)}" y1="${toY(v.b2).toFixed(1)}" x2="${toX(x2End).toFixed(1)}" y2="${toY(v.m * x2End + v.b2).toFixed(1)}" stroke="#c84f36" stroke-width="3" stroke-linecap="round"/>
            <circle cx="${toX(0).toFixed(1)}" cy="${toY(v.b1).toFixed(1)}" r="4.5" fill="#438458" stroke="#fff9ea" stroke-width="1.5"/>
            <circle cx="${toX(0).toFixed(1)}" cy="${toY(v.b2).toFixed(1)}" r="4.5" fill="#c84f36" stroke="#fff9ea" stroke-width="1.5"/>
          </svg>
          <div class="wc-caption">Beide Geraden steigen exakt gleich steil und berühren sich nie!</div>
        </div>
      `;
    }

    if (v.type === 'tariff_compare_bars') {
      const top = Math.max(v.valA, v.valB) * 1.15;
      const pctA = Math.round((v.valA / top) * 100);
      const pctB = Math.round((v.valB / top) * 100);
      return `
        <div class="nb-visual bridge-box">
          <div class="tariff-bars">
            <div class="tb-row">
              <div class="tb-lbl"><span>Tarif A (x = ${v.xVal})</span><span>${esc(v.eqA)} = ? €</span></div>
              <div class="tb-track"><i class="tb-fill a" style="width:${pctA}%"></i></div>
            </div>
            <div class="tb-row">
              <div class="tb-lbl"><span>Tarif B (x = ${v.xVal})</span><span>${esc(v.eqB)} = ? €</span></div>
              <div class="tb-track"><i class="tb-fill b" style="width:${pctB}%"></i></div>
            </div>
          </div>
          <div class="wc-caption" style="margin-top:6px">Berechne beide Terme für x = ${v.xVal} und vergleiche die Gesamtkosten!</div>
        </div>
      `;
    }

    if (v.type === 'binom_reverse') {
      return `
        <div class="nb-visual bridge-box">
          <div class="pt-check-box">
            <div class="pt-card">
              <small>2. Binomische Formel rückwärts</small>
              <strong>${esc(v.eqA)}</strong>
            </div>
            <div class="pt-card">
              <small>3. Binomische Formel rückwärts</small>
              <strong>${esc(v.eqB)}</strong>
            </div>
          </div>
          <div class="wc-caption" style="margin-top:6px">Welche positive Zahl ergibt quadriert das Endglied (und doppelt genommen beim Mittelglied)?</div>
        </div>
      `;
    }

    if (v.type === 'factor_box') {
      return `
        <div class="nb-visual bridge-box func-machine">
          <div class="fm-flow" style="margin-bottom:6px">
            <span class="fm-node io">${esc(v.expr)}</span>
            <span class="fm-arr">⟶ Ausklammern ⟶</span>
            <span class="fm-node op">${esc(v.factored)}</span>
          </div>
          <div class="wc-caption">Satz vom Nullprodukt: Ein Produkt wird genau dann 0, wenn einer der Faktoren 0 ist!</div>
        </div>
      `;
    }

    if (v.type === 'pq_bridge') {
      return `
        <div class="nb-visual bridge-box func-machine">
          <div class="fm-eq-pill" style="display:inline-block;margin-bottom:7px">${esc(v.eq)}</div>
          <div class="fm-flow" style="margin-bottom:6px">
            <span class="fm-node io">${esc(v.pLabel)}</span>
            <span class="fm-node op">${esc(v.qLabel)}</span>
            <span class="fm-node">x₁,₂ = −p/2 ± √((p/2)² − q)</span>
          </div>
          <div class="wc-caption">Achte genau auf die Vorzeichen bei −p/2 und unter der Wurzel!</div>
        </div>
      `;
    }

    if (v.type === 'pq_norm_box') {
      return `
        <div class="nb-visual bridge-box func-machine">
          <div class="fm-flow" style="margin-bottom:6px">
            <span class="fm-node io">${esc(v.rawEq)}</span>
            <span class="fm-arr">÷ ${v.divisor} ⟶</span>
            <span class="fm-node op">x² + p·x + q = 0</span>
          </div>
          <div class="wc-caption">Erst vor x² normieren! Danach entscheidet Diskriminante D = (p/2)² − q (2 / 1 / 0 Lösungen).</div>
        </div>
      `;
    }

    if (v.type === 'parabola_graph') {
      const toX = (vx: number) => 38 + ((vx - v.xMin) / (v.xMax - v.xMin)) * 246;
      const toY = (vy: number) => 132 - ((vy - v.yMin) / (v.yMax - v.yMin)) * 114;
      let grid = '';
      for (let gx = Math.ceil(v.xMin); gx <= Math.floor(v.xMax); gx++) {
        const px = toX(gx).toFixed(1);
        grid += `<line x1="${px}" y1="18" x2="${px}" y2="132" stroke="#e6d6b5" stroke-width="1"/>`;
        grid += `<text x="${px}" y="145" text-anchor="middle" font-size="10" font-weight="800" fill="#6b4e2e">${gx}</text>`;
      }
      for (let gy = Math.ceil(v.yMin); gy <= Math.floor(v.yMax); gy++) {
        const py = toY(gy).toFixed(1);
        grid += `<line x1="38" y1="${py}" x2="284" y2="${py}" stroke="#e6d6b5" stroke-width="1"/>`;
        grid += `<text x="31" y="${(Number(py) + 3.5).toFixed(1)}" text-anchor="end" font-size="10" font-weight="800" fill="#6b4e2e">${gy}</text>`;
      }
      const pts: string[] = [];
      for (let k = 0; k <= 40; k++) {
        const vx = v.xMin + (k / 40) * (v.xMax - v.xMin);
        const vy = v.a * (vx - v.d) * (vx - v.d) + v.e;
        pts.push(`${toX(vx).toFixed(1)},${toY(vy).toFixed(1)}`);
      }
      const xAxisY = toY(0).toFixed(1);
      const yAxisX = toX(0).toFixed(1);
      return `
        <div class="nb-visual bridge-box">
          <svg viewBox="0 0 304 156" class="geo-svg" aria-label="${esc(v.title)}">
            <defs><clipPath id="paraGraphClip"><rect x="38" y="18" width="246" height="114"/></clipPath></defs>
            ${grid}
            ${v.yMin <= 0 && v.yMax >= 0 ? `<line x1="38" y1="${xAxisY}" x2="288" y2="${xAxisY}" stroke="#5b3e20" stroke-width="2"/>` : ''}
            ${v.xMin <= 0 && v.xMax >= 0 ? `<line x1="${yAxisX}" y1="14" x2="${yAxisX}" y2="132" stroke="#5b3e20" stroke-width="2"/>` : ''}
            <polyline points="${pts.join(' ')}" fill="none" stroke="#c84f36" stroke-width="3" stroke-linecap="round" clip-path="url(#paraGraphClip)"/>
            <circle cx="${toX(v.d).toFixed(1)}" cy="${toY(v.e).toFixed(1)}" r="5" fill="#2f6b47" stroke="#fff9ea" stroke-width="1.6"/>
            <text x="${toX(v.d).toFixed(1)}" y="${(toY(v.e) - 8).toFixed(1)}" text-anchor="middle" font-size="10" font-weight="900" fill="#215435">S(${v.d}|${v.e})</text>
          </svg>
          <div class="wc-caption">${esc(v.title)}</div>
        </div>
      `;
    }

    if (v.type === 'parabola_arch') {
      return `
        <div class="nb-visual bridge-box">
          <svg viewBox="0 0 304 148" class="geo-svg" aria-label="Birkenholz-Parabelbogen">
            <line x1="24" y1="122" x2="280" y2="122" stroke="#7d5d39" stroke-width="2.5" stroke-linecap="round"/>
            <path d="M 46 122 Q 152 -54 258 122" fill="none" stroke="#4f3a28" stroke-width="8" stroke-linecap="round"/>
            <path d="M 46 122 Q 152 -54 258 122" fill="none" stroke="#efe6d5" stroke-width="5" stroke-linecap="round"/>
            <line x1="152" y1="34" x2="152" y2="122" stroke="#2f6b47" stroke-width="2" stroke-dasharray="4 3"/>
            <line x1="99" y1="56" x2="99" y2="122" stroke="#c84f36" stroke-width="2" stroke-dasharray="4 3"/>
            <circle cx="46" cy="122" r="4.5" fill="#6b4228"/>
            <circle cx="258" cy="122" r="4.5" fill="#c84f36"/>
            <circle cx="152" cy="34" r="4.5" fill="#2f6b47"/>
            <text x="46" y="138" text-anchor="middle" font-size="10.5" font-weight="800" fill="#3a2617">0 m</text>
            <text x="99" y="138" text-anchor="middle" font-size="10.5" font-weight="900" fill="#9c2d18">x = ${v.askX} m</text>
            <text x="152" y="138" text-anchor="middle" font-size="10.5" font-weight="800" fill="#215435">Mitte (x = 2)</text>
            <text x="258" y="138" text-anchor="middle" font-size="10.5" font-weight="900" fill="#9c2d18">? m</text>
            <text x="158" y="76" font-size="11" font-weight="900" fill="#215435">Scheitel ?</text>
            <text x="93" y="92" text-anchor="end" font-size="10.5" font-weight="900" fill="#9c2d18">Höhe ?</text>
            <rect x="86" y="6" width="132" height="19" rx="6" fill="#fffaf0" stroke="#a07d4c" stroke-width="1.4"/>
            <text x="152" y="19" text-anchor="middle" font-size="10.5" font-weight="900" fill="#3a2617">${esc(v.eqLabel)}</text>
          </svg>
        </div>
      `;
    }

    if (v.type === 'parabola_toss') {
      const toX = (vx: number) => 46 + (vx / v.landX) * 202;
      const toY = (vy: number) => 122 - (vy / 2.2) * 88;
      const pts: string[] = [];
      for (let k = 0; k <= 30; k++) {
        const vx = (k / 30) * v.landX;
        const vy = -0.2 * vx * vx + 0.8 * vx + v.startH;
        pts.push(`${toX(vx).toFixed(1)},${toY(vy).toFixed(1)}`);
      }
      const peakPx = toX(v.peakX).toFixed(1);
      const peakPy = toY(v.peakH).toFixed(1);
      return `
        <div class="nb-visual bridge-box">
          <svg viewBox="0 0 304 148" class="geo-svg" aria-label="Zapfen-Zielwurf Parabel">
            <line x1="22" y1="122" x2="282" y2="122" stroke="#7d5d39" stroke-width="2.5" stroke-linecap="round"/>
            <line x1="46" y1="82" x2="46" y2="122" stroke="#8b5a2b" stroke-width="3"/>
            <polyline points="${pts.join(' ')}" fill="none" stroke="#c84f36" stroke-width="2.8" stroke-dasharray="5 3" stroke-linecap="round"/>
            <line x1="${peakPx}" y1="${peakPy}" x2="${peakPx}" y2="122" stroke="#2f6b47" stroke-width="1.8" stroke-dasharray="4 3"/>
            <circle cx="46" cy="82" r="4.5" fill="#8b5a2b" stroke="#fff9ea" stroke-width="1.4"/>
            <circle cx="${peakPx}" cy="${peakPy}" r="5" fill="#2f6b47" stroke="#fff9ea" stroke-width="1.5"/>
            <polygon points="238,108 258,108 255,122 241,122" fill="#c88d4e" stroke="#5b391d" stroke-width="1.6"/>
            <text x="53" y="80" font-size="10" font-weight="800" fill="#5b3e20">Abwurf (${String(v.startH).replace('.', ',')} m)</text>
            <text x="${peakPx}" y="${(Number(peakPy) - 8).toFixed(1)}" text-anchor="middle" font-size="10.5" font-weight="900" fill="#215435">Max. Höhe ? m</text>
            <text x="${peakPx}" y="138" text-anchor="middle" font-size="10" font-weight="800" fill="#215435">x = ${v.peakX} m</text>
            <text x="248" y="138" text-anchor="middle" font-size="10.5" font-weight="900" fill="#9c2d18">Weite ? m</text>
            <rect x="64" y="6" width="176" height="19" rx="6" fill="#fffaf0" stroke="#a07d4c" stroke-width="1.4"/>
            <text x="152" y="19" text-anchor="middle" font-size="10.5" font-weight="900" fill="#3a2617">${esc(v.eqLabel)}</text>
          </svg>
        </div>
      `;
    }

    if (v.type === 'unit_ladder') {
      return `
        <div class="nb-visual bridge-box">
          <div class="fm-flow" style="margin-bottom:6px">
            <span class="fm-node io">1 dm³</span>
            <span class="fm-arr">=</span>
            <span class="fm-node op">1 Liter</span>
            <span class="fm-arr">=</span>
            <span class="fm-node">1.000 ml</span>
            <span class="fm-arr">=</span>
            <span class="fm-node">1.000 cm³</span>
          </div>
          <div class="wc-caption">Merke: Von cm³/ml zu Litern (dm³) immer durch <b>1.000</b> teilen — umgekehrt mal <b>1.000</b>!</div>
        </div>
      `;
    }

    if (v.type === 'cube_box') {
      return `
        <div class="nb-visual bridge-box">
          <svg viewBox="0 0 304 134" class="geo-svg" aria-label="Würfel mit Kantenlänge a">
            <polygon points="104,44 176,44 206,22 134,22" fill="#d9edf7" stroke="#3c6e85" stroke-width="2"/>
            <polygon points="104,44 176,44 176,112 104,112" fill="#eef6ea" stroke="#4f6d4c" stroke-width="2"/>
            <polygon points="176,44 206,22 206,90 176,112" fill="#d6e7cf" stroke="#4f6d4c" stroke-width="2"/>
            <text x="140" y="126" text-anchor="middle" font-size="11.5" font-weight="900" fill="#3a2617">a = ${esc(v.edgeLabel)}</text>
            <text x="214" y="64" font-size="11.5" font-weight="900" fill="#3a2617">a = ${esc(v.edgeLabel)}</text>
            <text x="97" y="82" text-anchor="end" font-size="11.5" font-weight="900" fill="#3a2617">a = ${esc(v.edgeLabel)}</text>
          </svg>
          <div class="wc-caption">Alle 3 Kanten sind beim Würfel gleich lang: V = a · a · a!</div>
        </div>
      `;
    }

    if (v.type === 'cuboid_blueprint') {
      return `
        <div class="nb-visual bridge-box">
          <svg viewBox="0 0 304 138" class="geo-svg" aria-label="Quader Bauplan">
            <polygon points="74,48 194,48 228,24 108,24" fill="#cfe9f5" stroke="#3c6e85" stroke-width="2"/>
            <polygon points="74,48 194,48 194,108 74,108" fill="#f5e6c8" stroke="#6f4e2a" stroke-width="2"/>
            <polygon points="194,48 228,24 228,84 194,108" fill="#e5cf9f" stroke="#6f4e2a" stroke-width="2"/>
            <text x="134" y="124" text-anchor="middle" font-size="11.5" font-weight="900" fill="#3a2617">a = ${esc(v.aLabel)}</text>
            <text x="220" y="106" font-size="11.5" font-weight="900" fill="#3a2617">b = ${esc(v.bLabel)}</text>
            <text x="67" y="82" text-anchor="end" font-size="11.5" font-weight="900" fill="#9c2d18">c = ${esc(v.cLabel)}</text>
            ${v.note ? `<rect x="106" y="66" width="84" height="22" rx="6" fill="#fffaf0" stroke="#9c7a4d" stroke-width="1.3"/><text x="148" y="81" text-anchor="middle" font-size="10.5" font-weight="900" fill="#215435">${esc(v.note)}</text>` : ''}
          </svg>
        </div>
      `;
    }

    if (v.type === 'cyl_blueprint') {
      return `
        <div class="nb-visual bridge-box">
          <svg viewBox="0 0 304 138" class="geo-svg" aria-label="Zylinder Regenfass">
            <path d="M 104 34 L 104 104 A 48 15 0 0 0 200 104 L 200 34 Z" fill="#dfbe8b" stroke="#6b4423" stroke-width="2"/>
            <ellipse cx="152" cy="34" rx="48" ry="15" fill="#bfe3f4" stroke="#3c6e85" stroke-width="2"/>
            <line x1="104" y1="34" x2="200" y2="34" stroke="#9c2d18" stroke-width="2" stroke-dasharray="4 3"/>
            <circle cx="152" cy="34" r="3" fill="#9c2d18"/>
            <text x="152" y="15" text-anchor="middle" font-size="11.5" font-weight="900" fill="#9c2d18">${esc(v.rLabel)}</text>
            <line x1="214" y1="34" x2="214" y2="104" stroke="#2f6b47" stroke-width="2"/>
            <text x="222" y="73" font-size="11.5" font-weight="900" fill="#215435">${esc(v.hLabel)}</text>
          </svg>
          <div class="wc-caption">Kreis-Grundfläche G = π · r² (mit π ≈ 3,14) · Zylinder-Volumen V = G · h!</div>
        </div>
      `;
    }

    return `<div class="nb-visual">${buildStripHtml(v.num, v.den)}</div>`;
  }

  public openPlacesMenu(): void {
    const ch1Done = this.st.ch01.step > CH01_TASKS.length;
    const ch1bDone = this.st.ch01b.step > CH01B_TASKS.length;
    const ch2Done = this.st.ch02.step > CH02_TASKS.length;
    const ch2bDone = this.st.ch02b.step > CH02B_TASKS.length;
    const ch3Done = this.st.ch03.step > CH03_TASKS.length;
    const ch4Done = this.st.ch04.step > CH04_TASKS.length;
    const ch5Done = this.st.ch05.step > CH05_TASKS.length;
    const ch5bDone = this.st.ch05b.step > CH05B_TASKS.length;
    const ch6Done = this.st.ch06.step > CH06_TASKS.length;
    const recId = getRecommendedNext(this.st)?.chapterId;
    const recTag = (cid: ChapterId) => recId === cid ? '<span class="zc-rec">Empfohlen · Weiter geht’s</span>' : '';
    const itemsHtml = `<div class="zone-list">
      <button type="button" class="zone-card active ${recId === 'ch01' ? 'recommended' : ''}" data-open-ch="ch01">
        <span class="zc-ico">🚐</span>
        <span class="zc-copy">
          <strong>Bauwagen-Backstube (1A) ${recTag('ch01')}</strong>
          <small>${ch1Done ? 'Abgeschlossen ✓' : `Stufe ${this.st.ch01.clearingStage}/8`} · Erweitern, Kürzen, Vergleichen, + &amp; −</small>
        </span>
        <span class="zc-go">Los ›</span>
      </button>
      <button type="button" class="zone-card active ${recId === 'ch01b' ? 'recommended' : ''}" data-open-ch="ch01b">
        <span class="zc-ico">📖</span>
        <span class="zc-copy">
          <strong>Bauwagen-Rezeptbuch (1B) ${recTag('ch01b')}</strong>
          <small>${ch1bDone ? 'Abgeschlossen ✓' : `Stufe ${this.st.ch01b.clearingStage}/2`} · Brüche multiplizieren &amp; dividieren (× &amp; ÷)</small>
        </span>
        <span class="zc-go">Los ›</span>
      </button>
      <button type="button" class="zone-card active ${recId === 'ch02' ? 'recommended' : ''}" data-open-ch="ch02">
        <span class="zc-ico">🌳</span>
        <span class="zc-copy">
          <strong>Baumhaus-Atelier (2A) ${recTag('ch02')}</strong>
          <small>${ch2Done ? 'Abgeschlossen ✓' : `Stufe ${this.st.ch02.clearingStage}/5`} · Rechteck, L-Flächen, Dreiecke &amp; Maßstab</small>
        </span>
        <span class="zc-go">Los ›</span>
      </button>
      <button type="button" class="zone-card active ${recId === 'ch02b' ? 'recommended' : ''}" data-open-ch="ch02b">
        <span class="zc-ico">🪁</span>
        <span class="zc-copy">
          <strong>Formen- &amp; Drachenatelier (2B) ${recTag('ch02b')}</strong>
          <small>${ch2bDone ? 'Abgeschlossen ✓' : `Stufe ${this.st.ch02b.clearingStage}/4`} · Quadrat, Parallelogramm, Trapez, Drache, Raute &amp; Kreis</small>
        </span>
        <span class="zc-go">Los ›</span>
      </button>
      <button type="button" class="zone-card active ${recId === 'ch03' ? 'recommended' : ''}" data-open-ch="ch03">
        <span class="zc-ico">🪧</span>
        <span class="zc-copy">
          <strong>Waldrand &amp; Tausch-Tisch (Kap. 3) ${recTag('ch03')}</strong>
          <small>${ch3Done ? 'Abgeschlossen ✓' : `Stufe ${this.st.ch03.clearingStage}/5`} · Prozentrechnung, Rabatt &amp; Dreisatz</small>
        </span>
        <span class="zc-go">Los ›</span>
      </button>
      <button type="button" class="zone-card active ${recId === 'ch04' ? 'recommended' : ''}" data-open-ch="ch04">
        <span class="zc-ico">🔥</span>
        <span class="zc-copy">
          <strong>Morgenkreis &amp; Tipi (Kap. 4) ${recTag('ch04')}</strong>
          <small>${ch4Done ? 'Abgeschlossen ✓' : `Stufe ${this.st.ch04.clearingStage}/5`} · Statistik, Mittelwert, Median &amp; Wahrscheinlichkeit</small>
        </span>
        <span class="zc-go">Los ›</span>
      </button>
      <button type="button" class="zone-card active ${recId === 'ch05' ? 'recommended' : ''}" data-open-ch="ch05">
        <span class="zc-ico">🪵</span>
        <span class="zc-copy">
          <strong>Holz-Werkstatt (5A) ${recTag('ch05')}</strong>
          <small>${ch5Done ? 'Abgeschlossen ✓' : `Stufe ${this.st.ch05.clearingStage}/5`} · Lineare Funktionen, Steigung &amp; Tarife</small>
        </span>
        <span class="zc-go">Los ›</span>
      </button>
      <button type="button" class="zone-card active ${recId === 'ch05b' ? 'recommended' : ''}" data-open-ch="ch05b">
        <span class="zc-ico">🏹</span>
        <span class="zc-copy">
          <strong>Parabel-Werkstatt (5B) ${recTag('ch05b')}</strong>
          <small>${ch5bDone ? 'Abgeschlossen ✓' : `Stufe ${this.st.ch05b.clearingStage}/4`} · Binome, p-q-Formel, Parabelbogen &amp; Anwendungen</small>
        </span>
        <span class="zc-go">Los ›</span>
      </button>
      <button type="button" class="zone-card active ${recId === 'ch06' ? 'recommended' : ''}" data-open-ch="ch06">
        <span class="zc-ico">💧</span>
        <span class="zc-copy">
          <strong>Waldquelle &amp; Bambusbahn (Kap. 6) ${recTag('ch06')}</strong>
          <small>${ch6Done ? 'Abgeschlossen ✓' : `Stufe ${this.st.ch06.clearingStage}/5`} · Volumen, Körper, Oberfläche &amp; Zylinder</small>
        </span>
        <span class="zc-go">Los ›</span>
      </button>
      <button type="button" class="zone-card active exam-special" id="openMockExamFromPlaces">
        <span class="zc-ico">🏆</span>
        <span class="zc-copy">
          <strong>Mini-MBA-Probeprüfung <em class="rec-tag exam">Neu!</em></strong>
          <small>${(() => {
            const best = getBestMockExam(this.st);
            return best
              ? `Bestwert: ${best.pct} % (Note ${best.grade}) · 6 oder 12 gemischte Aufgaben aus allen 6 Kapiteln`
              : 'Gemischter Real-Check über alle 6 Kapitel · mit Note, Timer-Option & Auswertung';
          })()}</small>
        </span>
        <span class="zc-go">Prüfen ›</span>
      </button>
      ${WORLD_ZONES.filter(z => z.id !== 'bauwagen' && z.id !== 'baumhaus' && z.id !== 'waldrand' && z.id !== 'morgenkreis' && z.id !== 'werkstatt' && z.id !== 'quelle').map(z => `
        <button type="button" class="zone-card ${z.active ? 'active' : ''}" data-zone-go="${z.id}">
          <span class="zc-ico">${z.ico}</span>
          <span class="zc-copy">
            <strong>${esc(z.name)}</strong>
            <small>${esc(z.chapterLabel)} · ${esc(z.topic)}</small>
          </span>
          <span class="zc-go">${z.active ? 'Los ›' : 'Hin ›'}</span>
        </button>
      `).join('')}
    </div>`;

    this.renderShell({
      tag: 'WALDKITA FUCHSBAU · LERNORTE & KAPITEL',
      title: 'Wohin auf der Lichtung?',
      crop: { x: 460, y: 150, w: 680, h: 430 },
      html: `<p class="nb-lead">Folge dem roten Faden der <b>Waldkita-Festwoche</b> (markiert mit <i>Empfohlen</i>) – oder springe direkt in jedes Kapitel bzw. in die <b>Mini-MBA-Probeprüfung</b>:</p>${itemsHtml}`,
      actions: [
        { label: 'Festkarte', ico: '🏅', style: 'soft', onClick: () => this.openAlbum() },
        { label: 'Zur Lichtung', style: 'soft', onClick: () => this.close() }
      ]
    });

    this.body.querySelector<HTMLButtonElement>('#openMockExamFromPlaces')?.addEventListener('click', () => {
      playSfx('tap');
      this.openMockExamHub(() => this.openPlacesMenu());
    });
    this.body.querySelectorAll<HTMLButtonElement>('[data-open-ch]').forEach(btn => {
      btn.addEventListener('click', () => {
        const cid = btn.dataset.openCh as ChapterId;
        this.openChapter(cid);
      });
    });
    this.body.querySelectorAll<HTMLButtonElement>('[data-zone-go]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.zoneGo!;
        this.close();
        this.engine.walkToZone(id, true);
      });
    });
  }

  public openBauwagenHub(): void {
    const c1 = this.st.ch01;
    const c1b = this.st.ch01b;
    const c1Status = c1.step === 0 ? 'Noch nicht gestartet' : (c1.step > CH01_TASKS.length ? 'Abgeschlossen ✓' : `Aufgabe ${c1.step} / ${CH01_TASKS.length}`);
    const c1bStatus = c1b.step === 0 ? 'Bereit zum Start!' : (c1b.step > CH01B_TASKS.length ? 'Abgeschlossen ✓' : `Aufgabe ${c1b.step} / ${CH01B_TASKS.length}`);

    this.renderShell({
      tag: 'KAPITEL 1 · BAUWAGEN-BACKSTUBE & REZEPTBUCH',
      title: 'Was backen wir heute?',
      crop: { x: 495, y: 150, w: 430, h: 300 },
      html: `
        <p class="nb-lead"><b>Lio winkt vom Bauwagen:</b> „Wähle aus, ob wir am Waldfest-Picknick (1A) oder direkt im Rezeptbuch für <b>Multiplizieren &amp; Dividieren (1B)</b> weiterarbeiten!“</p>
        <div class="hub-cards">
          <button type="button" class="hub-card" data-hub-ch="ch01">
            <span class="hc-ico">🥧</span>
            <span class="hc-body">
              <strong>Kapitel 1A · Backstube (+ &amp; −)</strong>
              <small>Erweitern, Kürzen, Vergleichen, Gemischte Zahlen, Addition &amp; Subtraktion</small>
              <span class="hc-badge">${esc(c1Status)}</span>
            </span>
          </button>
          <button type="button" class="hub-card" data-hub-ch="ch01b">
            <span class="hc-ico">📖</span>
            <span class="hc-body">
              <strong>Kapitel 1B · Rezeptbuch (× &amp; ÷)</strong>
              <small>Vervielfachen, 2D-Flächengitter, Becher-Teilen &amp; Kehrwert-Trick</small>
              <span class="hc-badge new">${esc(c1bStatus)}</span>
            </span>
          </button>
        </div>
      `,
      actions: [{ label: 'Zur Lichtung', style: 'soft', onClick: () => this.close() }]
    });

    this.body.querySelectorAll<HTMLButtonElement>('[data-hub-ch]').forEach(btn => {
      btn.addEventListener('click', () => {
        playSfx('tap');
        this.openChapter(btn.dataset.hubCh as ChapterId);
      });
    });
  }

  public openBaumhausHub(): void {
    const c2 = this.st.ch02;
    const c2b = this.st.ch02b;
    const c2Status = c2.step === 0 ? 'Noch nicht gestartet' : (c2.step > CH02_TASKS.length ? 'Abgeschlossen ✓' : `Aufgabe ${c2.step} / ${CH02_TASKS.length}`);
    const c2bStatus = c2b.step === 0 ? 'Bereit zum Start!' : (c2b.step > CH02B_TASKS.length ? 'Abgeschlossen ✓' : `Aufgabe ${c2b.step} / ${CH02B_TASKS.length}`);

    this.renderShell({
      tag: 'KAPITEL 2 · BAUMHAUS-ATELIER & FORMENWERKSTATT',
      title: 'Welche Flächen bauen wir heute?',
      crop: { x: 1010, y: 80, w: 460, h: 355 },
      html: `
        <p class="nb-lead"><b>Mia winkt vom Baumhaus in der alten Eiche:</b> „Wähle aus, ob du am Grundbau &amp; Maßstab (2A) oder direkt im <b>Formen- &amp; Drachenatelier (2B)</b> für alle 8 MBA-Grundformen weiterarbeitest!“</p>
        <div class="hub-cards">
          <button type="button" class="hub-card" data-hub-ch="ch02">
            <span class="hc-ico">🌳</span>
            <span class="hc-body">
              <strong>Kapitel 2A · Baumhaus-Atelier</strong>
              <small>Rechteck, L-Flächen, Dreieck, Bauplan-Maßstab &amp; Verdopplungsfalle</small>
              <span class="hc-badge">${esc(c2Status)}</span>
            </span>
          </button>
          <button type="button" class="hub-card" data-hub-ch="ch02b">
            <span class="hc-ico">🪁</span>
            <span class="hc-body">
              <strong>Kapitel 2B · Formen- &amp; Drachenatelier</strong>
              <small>Quadrat, Parallelogramm, Trapez, Drache, Raute &amp; Kreis (Umfang + Fläche)</small>
              <span class="hc-badge new">${esc(c2bStatus)}</span>
            </span>
          </button>
        </div>
      `,
      actions: [{ label: 'Zur Lichtung', style: 'soft', onClick: () => this.close() }]
    });

    this.body.querySelectorAll<HTMLButtonElement>('[data-hub-ch]').forEach(btn => {
      btn.addEventListener('click', () => {
        playSfx('tap');
        this.openChapter(btn.dataset.hubCh as ChapterId);
      });
    });
  }

  public openWerkstattHub(): void {
    const c5 = this.st.ch05;
    const c5b = this.st.ch05b;
    const c5Status = c5.step === 0 ? 'Noch nicht gestartet' : (c5.step > CH05_TASKS.length ? 'Abgeschlossen ✓' : `Aufgabe ${c5.step} / ${CH05_TASKS.length}`);
    const c5bStatus = c5b.step === 0 ? 'Bereit zum Start!' : (c5b.step > CH05B_TASKS.length ? 'Abgeschlossen ✓' : `Aufgabe ${c5b.step} / ${CH05B_TASKS.length}`);

    this.renderShell({
      tag: 'KAPITEL 5 · HOLZ- & PARABEL-WERKSTATT',
      title: 'Welche Funktionen bauen wir heute?',
      crop: { x: 1165, y: 515, w: 430, h: 325 },
      html: `
        <p class="nb-lead"><b>Ben wartet an der Werkbank unter der Birke:</b> „Wähle aus, ob du an <b>linearen Funktionen &amp; Seilbahn (5A)</b> oder in unserer <b>Parabel-Werkstatt (5B)</b> mit Binomischen Formeln, p-q-Formel &amp; Parabeln weiterarbeitest!“</p>
        <div class="hub-cards">
          <button type="button" class="hub-card" data-hub-ch="ch05">
            <span class="hc-ico">🪵</span>
            <span class="hc-body">
              <strong>Kapitel 5A · Holz-Werkstatt (Linear)</strong>
              <small>Wertetabelle, Steigung m, 2 Punkte, Nullstelle, Tarife &amp; Seilbahn</small>
              <span class="hc-badge">${esc(c5Status)}</span>
            </span>
          </button>
          <button type="button" class="hub-card" data-hub-ch="ch05b">
            <span class="hc-ico">🏹</span>
            <span class="hc-body">
              <strong>Kapitel 5B · Parabel-Werkstatt (Quadratisch)</strong>
              <small>Binomische Formeln, Ausklammern, p-q-Herleitung, Scheitelpunkt &amp; Anwendungen</small>
              <span class="hc-badge new">${esc(c5bStatus)}</span>
            </span>
          </button>
        </div>
      `,
      actions: [{ label: 'Zur Lichtung', style: 'soft', onClick: () => this.close() }]
    });

    this.body.querySelectorAll<HTMLButtonElement>('[data-hub-ch]').forEach(btn => {
      btn.addEventListener('click', () => {
        playSfx('tap');
        this.openChapter(btn.dataset.hubCh as ChapterId);
      });
    });
  }

  public openZonePreview(zone: WorldZone): void {
    if (zone.id === 'bauwagen') {
      this.openBauwagenHub();
      return;
    }
    if (zone.id === 'baumhaus') {
      this.openBaumhausHub();
      return;
    }
    if (zone.id === 'waldrand') {
      this.openChapter('ch03');
      return;
    }
    if (zone.id === 'morgenkreis') {
      this.openChapter('ch04');
      return;
    }
    if (zone.id === 'werkstatt') {
      this.openWerkstattHub();
      return;
    }
    if (zone.id === 'quelle') {
      this.openChapter('ch06');
      return;
    }
    const rec = getRecommendedNext(this.st);
    this.renderShell({
      tag: `${zone.ico} ${zone.chapterLabel}`,
      title: zone.name,
      crop: zone.crop,
      html: `
        <p class="nb-lead">${esc(zone.teaser)}</p>
        <div class="nb-note-box">
          <b>Geplantes MBA-Thema:</b> ${esc(zone.topic)}<br>
          <small>Dieser Ort ist bereits fest auf deiner 6-Stempel-Festkarte verankert und wird als nächstes Kapitel freigeschaltet.</small>
        </div>
      `,
      actions: [
        { label: 'Weiter erkunden', style: 'soft', onClick: () => this.close() },
        ...(rec
          ? [{
              label: rec.walkTitle,
              ico: rec.ico,
              style: 'primary' as const,
              onClick: () => {
                this.close();
                this.engine.walkToChapter(rec.chapterId, true);
              }
            }]
          : [])
      ]
    });
  }

  public openAlbum(backFn?: () => void): void {
    const unlocked1 = this.st.ch01.clearingStage;
    const unlocked2 = this.st.ch02.clearingStage;
    const unlocked3 = this.st.ch03.clearingStage;
    const unlocked4 = this.st.ch04.clearingStage;
    const unlocked5 = Math.max(this.st.ch05.clearingStage, this.st.ch05b.clearingStage);
    const unlocked6 = this.st.ch06.clearingStage;
    const fest = getFestStamps(this.st);
    const festHtml = `
      <div class="fest-card">
        <div class="fest-head">
          <strong>🏅 Waldkita-Festwoche · Stempelkarte</strong>
          <span class="fest-count">${fest.earned} / ${fest.total} Stempel</span>
        </div>
        <div class="fest-steps">
          ${fest.stamps.map(s => `
            <button type="button" class="fest-step ${s.status}" ${s.chapterId ? `data-fest-ch="${s.chapterId}"` : 'disabled'}>
              <span class="fs-num">${s.status === 'done' ? '✓' : s.num}</span>
              <span class="fs-ico">${s.ico}</span>
              <span class="fs-copy">
                <strong>${esc(s.title)}</strong>
                <small>${esc(s.subtitle)}</small>
              </span>
              <span class="fs-badge">${s.status === 'done' ? 'Fertig' : s.status === 'next' ? 'Nächstes ›' : s.status === 'active' ? 'Aktiv ›' : 'Bald'}</span>
            </button>
          `).join('')}
        </div>
      </div>
    `;

    const pics = [
      { ok: unlocked1 >= 1, req: 'Kap. 1A Stufe 1', title: 'Das neue Sonnensegel', crop: { x: 640, y: 310, w: 460, h: 320 } },
      { ok: unlocked1 >= 4, req: 'Kap. 1A Stufe 4', title: 'Apfelkuchen auf der Tafel', crop: { x: 670, y: 390, w: 440, h: 290 } },
      { ok: unlocked1 >= 8, req: 'Kap. 1A Stufe 8', title: 'Unser großes Waldfest!', crop: { x: 650, y: 390, w: 480, h: 310 } },
      { ok: unlocked2 >= 3, req: 'Kap. 2 Stufe 3', title: 'Baumhaus-Atelier & Segel', crop: { x: 990, y: 95, w: 460, h: 360 } },
      { ok: unlocked3 >= 3, req: 'Kap. 3 Stufe 3', title: 'Waldkita-Basar am Waldrand', crop: { x: 205, y: 175, w: 390, h: 265 } },
      { ok: unlocked4 >= 3, req: 'Kap. 4 Stufe 3', title: 'Morgenkreis & Waldtee-Feuer', crop: { x: 55, y: 310, w: 420, h: 315 } },
      { ok: unlocked5 >= 3, req: 'Kap. 5 Stufe 3', title: 'Holz-Werkstatt & Seilbahn', crop: { x: 1165, y: 515, w: 430, h: 325 } },
      { ok: unlocked6 >= 3, req: 'Kap. 6 Stufe 3', title: 'Waldquelle & Wasserrad', crop: { x: 65, y: 585, w: 660, h: 310 } }
    ];

    const galleryHtml = `<div class="album-grid">
      ${pics.map((p, idx) => p.ok
        ? `<div class="album-shot"><canvas id="albCv${idx}" width="260" height="140"></canvas><span>${esc(p.title)}</span></div>`
        : `<div class="album-shot locked"><i>📷</i><span>Frei ab ${esc(p.req)}</span></div>`
      ).join('')}
    </div>`;

    const readiness = computeExamReadiness(this.st);
    const bestMock = getBestMockExam(this.st);
    const festStatus = getFestivalStatus(this.st);
    const festivalBannerHtml = `
      <div class="fest-finale-banner ${festStatus.unlocked ? 'unlocked' : ''}">
        <div class="ffb-top">
          <span class="ffb-ico">🏮</span>
          <div class="ffb-copy">
            <strong>Großes Lampionfest · Bildgeschichte &amp; MBA-Urkunde</strong>
            <small>${festStatus.unlocked
              ? 'Alle 6 Stempel &amp; Mini-MBA gemeistert – dein Lampionfest-Finale ist freigeschaltet! ✨'
              : `Frei ab 6/6 Stempeln (${festStatus.stampsEarned}/6) &amp; bestandener Mini-MBA (${festStatus.passedMock ? '✓' : 'noch offen'}) · Vorschau für Lehrkräfte jederzeit möglich`}</small>
          </div>
        </div>
        <div class="album-quick-row">
          <button type="button" class="flip-btn exam-btn" id="openFestivalFromAlbum">
            ${festStatus.unlocked ? '📖 Lampionfest erleben' : '👁️ Bildgeschichte (Vorschau)'}
          </button>
          <button type="button" class="flip-btn" id="openCertFromAlbum">
            📜 MBA-Urkunde ansehen
          </button>
        </div>
      </div>
    `;

    const readinessHtml = `
      <div class="srs-album-banner">
        <div class="srs-ab-top">
          <div>
            <strong>🧠 MBA-Prüfungsreife (Langzeit-Frische)</strong>
            <small>${readiness.unlockedCount}/${readiness.totalSkills} Kompetenzen aktiv · ${readiness.dueCount > 0 ? `${readiness.dueCount} Erinnerungskarte${readiness.dueCount === 1 ? '' : 'n'} fällig!` : 'Alle aktiven Karten frisch ✓'}</small>
          </div>
          <span class="srs-pct-pill">${readiness.overallPct} %</span>
        </div>
        <div class="srs-meter"><i style="width:${readiness.overallPct}%"></i></div>
        <div class="album-quick-row">
          <button type="button" class="flip-btn ${readiness.dueCount > 0 ? 'on' : ''}" id="openRecallFromAlbum">
            ${readiness.dueCount > 0 ? `🧠 Karten (${readiness.dueCount} fällig)` : '🧠 Erinnerungskarten'}
          </button>
          <button type="button" class="flip-btn exam-btn" id="openMockExamFromAlbum">
            ${bestMock ? `🏆 Mini-MBA (Note ${bestMock.grade})` : '🏆 Mini-MBA-Prüfung'}
          </button>
        </div>
      </div>
    `;

    this.renderShell({
      tag: 'SKIZZENBUCH, FESTKARTE & MERKBLATT',
      title: 'Deine Waldkita-Festwoche',
      html: `
        ${festHtml}
        ${festivalBannerHtml}
        ${readinessHtml}
        <h3 class="nb-subhead">📘 Formeln &amp; Regeln kompakt</h3>
        <div class="nb-note-box">
          <b>Kapitel 1 · Bruchrechnung</b>
          <ol class="nb-steps">
            <li><b>Erweitern / Kürzen:</b> Zähler &amp; Nenner mit derselben Zahl malnehmen bzw. durch den ggT teilen.</li>
            <li><b>Vergleichen, + &amp; −:</b> Immer zuerst auf einen <b>gemeinsamen Nenner</b> bringen – Nenner niemals addieren!</li>
            <li><b>Multiplizieren (×):</b> Zähler × Zähler und Nenner × Nenner; danach kürzen.</li>
            <li><b>Dividieren (÷):</b> Mit dem <b>Kehrwert</b> des zweiten Bruchs malnehmen.</li>
          </ol>
        </div>
        <div class="nb-note-box" style="margin-top:8px">
          <b>Kapitel 2 · Alle MBA-Flächen &amp; Maßstab (2A + 2B)</b>
          <ol class="nb-steps">
            <li><b>Rechteck &amp; Quadrat:</b> Rechteck A = a × b, u = 2a + 2b · <b>Quadrat:</b> A = a², u = 4a.</li>
            <li><b>Zusammengesetzte Flächen &amp; Maßstab:</b> L-Flächen zerlegen/abziehen · Plan ↔ Echt mit Maßstabszahl n × / ÷ (1 m = 100 cm).</li>
            <li><b>Dreieck &amp; Parallelogramm:</b> Dreieck A = (g × h) ÷ 2, u = a + b + c · <b>Parallelogramm:</b> A = g × h (immer senkrechte Höhe h!), u = 2a + 2b.</li>
            <li><b>Trapez, Drache &amp; Raute:</b> Trapez A = ((a + c) ÷ 2) × h · <b>Drache &amp; Raute:</b> A = (e × f) ÷ 2 (Raute auch A = a × h, u = 4a).</li>
            <li><b>Kreis (π ≈ 3,14):</b> Radius r = d ÷ 2 · Umfang u = π × d = 2 × π × r · Fläche A = π × r² (r × r!).</li>
          </ol>
        </div>
        <div class="nb-note-box" style="margin-top:8px">
          <b>Kapitel 3 · Prozentrechnung &amp; Dreisatz</b>
          <ol class="nb-steps">
            <li><b>Prozent = „von 100“:</b> 1 % = 1/100 = 0,01 · 10 % = ÷ 10 · 25 % = ÷ 4 · 50 % = ÷ 2.</li>
            <li><b>Rabatt &amp; Prozent-Falle:</b> Rabatt immer vom <b>aktuellen Grundwert</b> abziehen (+20 % und −20 % ergeben nie den Startpreis!).</li>
            <li><b>Proportionaler Dreisatz:</b> Je mehr, desto mehr — immer erst über die <b>1</b> (beide Seiten ÷ a, dann × b).</li>
            <li><b>Antiproportionaler Dreisatz:</b> Je mehr Helfer, desto weniger Zeit — auf der anderen Seite <b>umgekehrt</b> rechnen!</li>
          </ol>
        </div>
        <div class="nb-note-box" style="margin-top:8px">
          <b>Kapitel 4 · Statistik &amp; Wahrscheinlichkeit</b>
          <ol class="nb-steps">
            <li><b>Arithmetisches Mittel (Durchschnitt):</b> Alle Werte addieren und durch ihre Anzahl teilen.</li>
            <li><b>Median (Zentralwert):</b> Erst <b>der Größe nach ordnen</b>, dann den mittleren Wert (bzw. Durchschnitt der 2 mittleren) ablesen.</li>
            <li><b>Spannweite:</b> Maximum minus Minimum. <b>Relative Häufigkeit:</b> Anteil geteilt durch Gesamtanzahl.</li>
            <li><b>Wahrscheinlichkeit &amp; Pfadregel:</b> Günstige ÷ Mögliche; bei zwei Zügen entlang des Pfades <b>multiplizieren (×)</b>!</li>
          </ol>
        </div>
        <div class="nb-note-box" style="margin-top:8px">
          <b>Kapitel 5 · Lineare &amp; Quadratische Funktionen (5A + 5B)</b>
          <ol class="nb-steps">
            <li><b>Gerade y = m · x + b &amp; 2 Punkte:</b> Startwert b (bei x = 0), m = (y₂ − y₁) ÷ (x₂ − x₁); parallel = gleiches m; Nullstelle y = 0; Schnittpunkt = gleichsetzen.</li>
            <li><b>Binomische Formeln &amp; Ausklammern:</b> (a ± b)² = a² ± 2ab + b² · (a + b)(a − b) = a² − b² · Bei x² + p·x = 0 einfach <b>x ausklammern</b> (Nullprodukt)!</li>
            <li><b>p-q-Formel &amp; Quadratische Ergänzung:</b> Erst auf x² + p·x + q = 0 normieren (vor x² darf nur 1 stehen!) · x₁,₂ = −p/2 ± √((p/2)² − q) · Diskriminante D entscheidet (2 / 1 / 0 Lsg.).</li>
            <li><b>Parabeln &amp; Scheitelpunktform:</b> y = a·(x − d)² + e hat Scheitelpunkt <b>S(d | e)</b> (Gegenzahl bei d!); a &lt; 0 öffnet nach unten, |a| &lt; 1 macht breiter.</li>
          </ol>
        </div>
        <div class="nb-note-box" style="margin-top:8px">
          <b>Kapitel 6 · Volumen, Körper &amp; Einheiten</b>
          <ol class="nb-steps">
            <li><b>Eselsbrücke:</b> <b>1 dm³ = 1 Liter = 1.000 ml = 1.000 cm³</b> (Umrechnungszahl bei Volumen ist immer <b>1.000</b>!).</li>
            <li><b>Quader &amp; Würfel:</b> V = a · b · c (Würfel: V = a³; Kante verdoppeln = <b>8-faches</b> Volumen!).</li>
            <li><b>Oberfläche O:</b> Alle Außenflächen addieren: O = 2(ab + ac + bc) — bei <b>oben offenen</b> Trögen den Deckel weglassen!</li>
            <li><b>Zylinder (Regenfass):</b> Grundfläche G = π · r² (r = d ÷ 2!) und Volumen V = π · r² · h (mit π ≈ 3,14).</li>
          </ol>
        </div>
        <h3 class="nb-subhead">📸 Gesammelte Lichtungs-Polaroids</h3>
        ${galleryHtml}
      `,
      actions: [
        { label: 'Lernstand exportieren', ico: '📋', style: 'soft', onClick: () => this.openTeacherExport(() => this.openAlbum(backFn)) },
        { label: backFn ? 'Zurück zur Aufgabe' : 'Schließen', style: 'primary', onClick: () => backFn ? backFn() : this.close() }
      ]
    });

    this.body.querySelector<HTMLButtonElement>('#openFestivalFromAlbum')?.addEventListener('click', () => {
      playSfx('tap');
      this.openFestivalStory(() => this.openAlbum(backFn), !festStatus.unlocked);
    });
    this.body.querySelector<HTMLButtonElement>('#openCertFromAlbum')?.addEventListener('click', () => {
      playSfx('tap');
      this.openCertificate(() => this.openAlbum(backFn));
    });
    this.body.querySelector<HTMLButtonElement>('#openRecallFromAlbum')?.addEventListener('click', () => {
      playSfx('tap');
      this.openRecallDeck(() => this.openAlbum(backFn));
    });
    this.body.querySelector<HTMLButtonElement>('#openMockExamFromAlbum')?.addEventListener('click', () => {
      playSfx('tap');
      this.openMockExamHub(() => this.openAlbum(backFn));
    });

    this.body.querySelectorAll<HTMLButtonElement>('[data-fest-ch]').forEach(btn => {
      btn.addEventListener('click', () => {
        playSfx('tap');
        const cid = btn.dataset.festCh as ChapterId;
        this.close();
        this.engine.walkToChapter(cid, true);
      });
    });

    pics.forEach((p, idx) => {
      if (p.ok) {
        const cv = this.body.querySelector<HTMLCanvasElement>(`#albCv${idx}`);
        if (cv) this.engine.drawPolaroid(cv, p.crop);
      }
    });
  }

  public openRecallDeck(backFn?: () => void): void {
    openRecallDeckView(this.getHost(), backFn);
  }

  public openRecallReview(skillId: SrsSkillId, backFn?: () => void): void {
    openRecallReviewView(this.getHost(), skillId, backFn);
  }

  public openMockExamHub(backFn?: () => void): void {
    openMockExamHubView(this.getHost(), backFn);
  }

  public openTeacherExport(backFn?: () => void): void {
    openTeacherExportView(this.getHost(), backFn);
  }

  public openFestivalStory(backFn?: () => void, isPreview: boolean = false): void {
    openFestivalStorybookView(this.getHost(), backFn, isPreview);
  }

  public openCertificate(backFn?: () => void): void {
    openCertificateView(this.getHost(), backFn);
  }

  public openSettings(): void {
    const modeBtns: Array<[DaylightMode, string]> = [
      ['day', '☀️ Waldmorgen'],
      ['golden', '🌅 Goldene Stunde'],
      ['evening', '🏮 Lampion-Abend']
    ];
    const pacingBtns: Array<[PacingMode, string]> = [
      ['auto', '🧭 Auto (Adaptiv)'],
      ['compact', '⚡ Kompakt'],
      ['intensive', '🔥 Intensiv']
    ];
    const festStatus = getFestivalStatus(this.st);
    const pacing = getPacingProfile(this.st);

    this.renderShell({
      tag: 'WALDKITA FUCHSBAU v1.6 · EINSTELLUNGEN',
      title: 'Atmosphäre, Tempo & Spielstand',
      html: `
        <div class="nb-field">
          <span>🧭 Adaptiver Übungs-Kompass (Fehler- &amp; Wiederholungs-Regler)</span>
          <div class="mode-strip">
            ${pacingBtns.map(([pm, lbl]) =>
              `<button type="button" class="mode-pill ${this.st.adaptive.mode === pm ? 'on' : ''}" data-set-pacing="${pm}">${lbl}</button>`
            ).join('')}
          </div>
          <div class="compass-pill-bar ${pacing.tier}" style="margin-top:7px">
            <span class="cpb-ico">${pacing.ico}</span>
            <div class="cpb-copy">
              <strong>Aktuell: ${esc(pacing.label)} (${pacing.loadPct} % · ${this.st.adaptive.extraSolved} Festigungs-Runden)</strong>
              <small>${esc(pacing.shortDesc)}</small>
            </div>
          </div>
        </div>
        <div class="nb-field" style="margin-top:10px">
          <span>Tageslicht auf der Lichtung</span>
          <div class="mode-strip">
            ${modeBtns.map(([m, lbl]) =>
              `<button type="button" class="mode-pill ${this.st.daylight === m ? 'on' : ''}" data-set-day="${m}">${lbl}</button>`
            ).join('')}
          </div>
        </div>
        <label class="nb-toggle">
          <span>🌬️ Wind, Blätter, Wimpel &amp; Schatten</span>
          <input type="checkbox" id="optWind" ${this.st.windEnabled ? 'checked' : ''}>
        </label>
        <label class="nb-toggle">
          <span>🏮 Lampionfest-Himmelslaternen auf der Lichtung</span>
          <input type="checkbox" id="optFestival" ${this.st.festivalMode ? 'checked' : ''}>
        </label>
        <label class="nb-slider-row">
          <span>🔔 Effekte &amp; Holz-Klicks</span>
          <input type="range" id="optSound" min="0" max="100" value="${Math.round(this.st.soundVol * 100)}">
        </label>
        <label class="nb-slider-row">
          <span>🎵 Sanfte Wald-Melodie</span>
          <input type="range" id="optMusic" min="0" max="100" value="${Math.round(this.st.musicVol * 100)}">
        </label>
        <div class="nb-field" style="margin-top:10px">
          <span>🧪 Lehrkraft-Tools (Zeitreise · ${this.st.srs.timeOffsetDays > 0 ? `+${this.st.srs.timeOffsetDays} T` : 'Heute'})</span>
          <div class="mode-strip">
            <button type="button" class="mode-pill" data-time-shift="1">+1 Tag</button>
            <button type="button" class="mode-pill" data-time-shift="3">+3 Tage</button>
            <button type="button" class="mode-pill ${this.st.srs.timeOffsetDays === 0 ? 'on' : ''}" data-time-shift="0">Heute</button>
          </div>
          <div class="album-quick-row" style="margin-top:8px">
            <button type="button" class="flip-btn exam-btn" id="openMockExamFromSettings">🏆 Mini-MBA-Prüfung</button>
            <button type="button" class="flip-btn" id="openExportFromSettings">📋 Lernstand exportieren</button>
          </div>
          <div class="album-quick-row" style="margin-top:6px">
            <button type="button" class="flip-btn exam-btn" id="openFestivalFromSettings">📖 Lampionfest-Geschichte</button>
            <button type="button" class="flip-btn" id="openCertFromSettings">📜 MBA-Urkunde</button>
          </div>
        </div>
        <p class="nb-small">
          ${isStorageBlocked()
            ? '⚠️ Lokales Speichern ist in diesem Browser gerade gesperrt.'
            : '🔒 100 % offline & DSGVO-sicher – dein Spielstand bleibt nur auf deinem Gerät.'}
        </p>
      `,
      actions: [
        { label: 'Neu starten', style: 'danger', onClick: () => this.openResetConfirm() },
        { label: 'Fertig', style: 'primary', onClick: () => this.close() }
      ]
    });

    this.body.querySelectorAll<HTMLButtonElement>('[data-set-pacing]').forEach(btn => {
      btn.addEventListener('click', () => {
        playSfx('tap');
        this.st.adaptive.mode = btn.dataset.setPacing as PacingMode;
        this.cb.onSave();
        this.cb.onUpdateHud();
        this.openSettings();
      });
    });
    this.body.querySelector<HTMLInputElement>('#optFestival')?.addEventListener('change', e => {
      const checked = (e.target as HTMLInputElement).checked;
      this.st.festivalMode = checked;
      if (checked) {
        this.st.daylight = 'evening';
        this.st.autoDaylight = false;
        playSfx('milestone');
        this.cb.onToast('🏮 Lampionfest-Laternen schweben jetzt über deiner Lichtung!');
      } else {
        playSfx('tap');
      }
      this.cb.onSave();
      this.cb.onUpdateHud();
    });
    this.body.querySelector<HTMLButtonElement>('#openMockExamFromSettings')?.addEventListener('click', () => {
      playSfx('tap');
      this.openMockExamHub(() => this.openSettings());
    });
    this.body.querySelector<HTMLButtonElement>('#openExportFromSettings')?.addEventListener('click', () => {
      playSfx('tap');
      this.openTeacherExport(() => this.openSettings());
    });
    this.body.querySelector<HTMLButtonElement>('#openFestivalFromSettings')?.addEventListener('click', () => {
      playSfx('tap');
      this.openFestivalStory(() => this.openSettings(), !festStatus.unlocked);
    });
    this.body.querySelector<HTMLButtonElement>('#openCertFromSettings')?.addEventListener('click', () => {
      playSfx('tap');
      this.openCertificate(() => this.openSettings());
    });
    this.body.querySelectorAll<HTMLButtonElement>('[data-set-day]').forEach(btn => {
      btn.addEventListener('click', () => {
        this.st.daylight = btn.dataset.setDay as DaylightMode;
        this.st.autoDaylight = false;
        this.cb.onSave();
        this.cb.onUpdateHud();
        this.openSettings();
      });
    });
    this.body.querySelectorAll<HTMLButtonElement>('[data-time-shift]').forEach(btn => {
      btn.addEventListener('click', () => {
        playSfx('tap');
        const delta = Number(btn.dataset.timeShift);
        if (delta === 0) this.st.srs.timeOffsetDays = 0;
        else this.st.srs.timeOffsetDays += delta;
        this.cb.onSave();
        this.cb.onUpdateHud();
        const due = getDueCards(this.st).length;
        this.cb.onToast(
          this.st.srs.timeOffsetDays === 0
            ? '📅 Zeitreise zurückgesetzt (Heute)'
            : `🧪 Tag +${this.st.srs.timeOffsetDays} aktiv · ${due} Erinnerungskarte${due === 1 ? '' : 'n'} fällig`
        );
        this.openSettings();
      });
    });
    this.body.querySelector<HTMLInputElement>('#optWind')?.addEventListener('change', e => {
      this.st.windEnabled = (e.target as HTMLInputElement).checked;
      this.cb.onSave();
      this.cb.onToast(this.st.windEnabled ? '🌬️ Wind, Blätter & Wimpel an' : '🍃 Windstille aktiviert');
    });
    this.body.querySelector<HTMLInputElement>('#optSound')?.addEventListener('input', e => {
      this.st.soundVol = Number((e.target as HTMLInputElement).value) / 100;
      this.cb.onSave();
    });
    this.body.querySelector<HTMLInputElement>('#optMusic')?.addEventListener('input', e => {
      this.st.musicVol = Number((e.target as HTMLInputElement).value) / 100;
      this.cb.onSave();
    });
  }

  private openResetConfirm(): void {
    this.renderShell({
      tag: 'NEUSTART BESTÄTIGEN',
      title: 'Lichtung zurücksetzen?',
      html: '<p class="nb-lead">Alle gelösten Aufgaben (Kapitel 1 – 6), die Erinnerungskarten, die Lichtungs-Upgrades und dein Skizzenbuch-Fortschritt werden zurückgesetzt.</p>',
      actions: [
        { label: 'Abbrechen', style: 'soft', onClick: () => this.openSettings() },
        { label: 'Ja, neu starten', style: 'danger', onClick: () => { this.cb.onResetGame(); this.close(); } }
      ]
    });
  }

  /* =========================================================
     UNIFIED CHAPTER ENGINE (CHAPTERS 1A, 1B, 2, 3, 4, 5, 6)
     ========================================================= */
  public getActiveTask(chapterId: ChapterId = this.st.activeChapter): TaskDef | null {
    const cfg = this.getChapterConfig(chapterId);
    const ch = cfg.state;
    if (ch.activeExtra) return ch.activeExtra;
    if (ch.step >= 1 && ch.step <= cfg.tasks.length) return cfg.tasks[ch.step - 1];
    if (ch.step > cfg.tasks.length && ch.revising && ch.reviewQueue.length > 0) {
      return cfg.tasks[ch.reviewQueue[0]];
    }
    return null;
  }

  public openChapter1(): void {
    this.openChapter('ch01');
  }

  public openChapter(chapterId: ChapterId = this.st.activeChapter): void {
    this.st.activeChapter = chapterId;
    const cfg = this.getChapterConfig(chapterId);
    const ch = cfg.state;

    // Chapter intros when step === 0
    if (ch.step === 0) {
      if (chapterId === 'ch06') {
        this.renderShell({
          tag: 'KAPITEL 6 · WALDQUELLE & BAMBUSBAHN',
          title: 'Das große Wasser- & Volumen-Finale!',
          crop: { x: 65, y: 585, w: 660, h: 310 },
          html: `
            <p class="nb-lead"><b>Mia hält einen Bambus-Messbecher an der plätschernden Quelle bereit:</b> „Für unser letztes großes Festwochen-Projekt bauen wir an der Waldquelle ein <b>Holz-Wasserrad</b>, ein <b>Messbecher-Regal</b>, das große <b>Eichen-Regenfass</b> und einen <b>Seerosen-Steg</b>!“</p>
            <p class="nb-small">Du trainierst echte <b>MBA-Körperberechnung</b> (Liter/ml/dm³, Würfel, Quader, Oberfläche &amp; Zylinder) – und mit jedem Abschnitt blüht deine Waldquelle <b>live auf der Karte</b> auf!</p>
          `,
          actions: [
            {
              label: 'Waldquelle starten',
              ico: '💧',
              style: 'primary',
              onClick: () => {
                ch.step = 1;
                ch.draft = null;
                this.cb.onSave();
                this.cb.onUpdateHud();
                this.engine.celebrate(355, 730);
                playSfx('milestone');
                this.openChapter('ch06');
              }
            }
          ]
        });
        return;
      }
      if (chapterId === 'ch05b') {
        this.renderShell({
          tag: 'KAPITEL 5B · PARABEL-WERKSTATT',
          title: 'Binome, p-q-Formel & Parabelbogen!',
          crop: { x: 1165, y: 515, w: 430, h: 325 },
          html: `
            <p class="nb-lead"><b>Ben breitet Baupläne, Zirkel und bunte Holz-Quadrate auf der Werkbank aus:</b> „Hier in der Parabel-Werkstatt knacken wir den gesamten quadratischen MBA-Block: <b>Binomische Formeln</b> (vorwärts &amp; rückwärts), <b>Ausklammern</b>, die <b>Herleitung der p-q-Formel</b> per quadratischer Ergänzung, <b>Scheitelpunktform</b> – und echte Waldkita-Projekte vom <b>Birken-Parabelbogen</b> über Lios <b>Zapfen-Zielwurf</b> bis zum <b>Erdbeerbeet</b>!“</p>
            <p class="nb-small">Mit <b>11 anschaulichen Schritten</b> (Quadrat-Mosaik, p-q-Tafel, Parabel-Schieber &amp; Beet-Optimierer) und einem ehrlichen <b>5er-Parabelcheck</b> wächst deine Werkstatt live weiter!</p>
          `,
          actions: [
            {
              label: 'Parabel-Werkstatt starten',
              ico: '🏹',
              style: 'primary',
              onClick: () => {
                ch.step = 1;
                ch.draft = null;
                this.cb.onSave();
                this.cb.onUpdateHud();
                this.engine.celebrate(1345, 690);
                playSfx('milestone');
                this.openChapter('ch05b');
              }
            },
            { label: 'Zur Übersicht', style: 'soft', onClick: () => this.openWerkstattHub() }
          ]
        });
        return;
      }
      if (chapterId === 'ch05') {
        this.renderShell({
          tag: 'KAPITEL 5A · HOLZ-WERKSTATT',
          title: 'Die große Waldkita-Seilbahn!',
          crop: { x: 1165, y: 515, w: 430, h: 325 },
          html: `
            <p class="nb-lead"><b>Ben hält Brett, Maßstab und Bleistift bereit:</b> „Hier bauen wir an der Holz-Werkstatt Vogelhaus, Bauplan-Staffelei, Holztiere, Balkenregal – und spannen unsere große <b>Waldkita-Seilbahn</b> von der Eiche bis zur Birke!“</p>
            <p class="nb-small">Mit jedem Abschnitt wächst deine Werkstatt <b>live auf der Karte</b> (Vogelhaus-Pfosten, Klapp-Staffelei, geschnitzte Holztiere, Birkenholz-Regal und am Ende die leuchtende Seilbahn mit warmen Werkstatt-Lampions)!</p>
          `,
          actions: [
            {
              label: 'Holz-Werkstatt starten',
              ico: '🪵',
              style: 'primary',
              onClick: () => {
                ch.step = 1;
                ch.draft = null;
                this.cb.onSave();
                this.cb.onUpdateHud();
                this.engine.celebrate(1345, 690);
                playSfx('milestone');
                this.openChapter('ch05');
              }
            },
            { label: 'Zur Übersicht', style: 'soft', onClick: () => this.openWerkstattHub() }
          ]
        });
        return;
      }
      if (chapterId === 'ch04') {
        this.renderShell({
          tag: 'KAPITEL 4 · MORGENKREIS & TIPI',
          title: 'Abendrunde am Lagerfeuer!',
          crop: { x: 55, y: 300, w: 420, h: 310 },
          html: `
            <p class="nb-lead"><b>Mia winkt am warmen Feuerkreis:</b> „Hier im Morgenkreis werten wir unser Wetter-Tagebuch, die gesammelten Kastanien, die Ausreißer-Falle und das große Glücksspiel der Waldkita aus!“</p>
            <p class="nb-small">Mit jedem gelösten Abschnitt wächst dein Feuerkreis <b>live auf der Karte</b> (Holz-Wettertafel, Woll-Sitzkissen, Kastanien-Schale &amp; Würfel, Waldtee-Kessel am Dreibein und warme Abend-Lichterkette)!</p>
          `,
          actions: [
            {
              label: 'Morgenkreis starten',
              ico: '🔥',
              style: 'primary',
              onClick: () => {
                ch.step = 1;
                ch.draft = null;
                this.cb.onSave();
                this.cb.onUpdateHud();
                this.openChapter('ch04');
              }
            },
            { label: 'Zur Lichtung', style: 'soft', onClick: () => this.close() }
          ]
        });
        return;
      }

      if (chapterId === 'ch03') {
        this.renderShell({
          tag: 'KAPITEL 3 · WALDRAND & TAUSCH-TISCH',
          title: 'Wir eröffnen den Waldkita-Basar!',
          crop: { x: 200, y: 175, w: 390, h: 280 },
          html: `
            <p class="nb-lead"><b>Am Waldrand wartet der leere Holz-Tausch-Tisch:</b> „Mit Prozentrechnung, Rabatt-Aktionen, der berühmten +20-%/−20-%-Falle und proportionalem wie antiproportionalem Dreisatz planen wir den schönsten Herbst-Basar der Waldkita!“</p>
            <p class="nb-small">Mit jedem gelösten Abschnitt wächst dein Basar <b>live auf der Karte</b> (Kastanien-Körbe, Kreidetafel, gestreiftes Sonnendach, Honig &amp; Becher und warme Lichterkette)!</p>
          `,
          actions: [
            {
              label: 'Basar-Planung starten',
              ico: '🪧',
              style: 'primary',
              onClick: () => {
                ch.step = 1;
                ch.draft = null;
                this.cb.onSave();
                this.cb.onUpdateHud();
                this.openChapter('ch03');
              }
            },
            { label: 'Zur Lichtung', style: 'soft', onClick: () => this.close() }
          ]
        });
        return;
      }

      if (chapterId === 'ch02b') {
        this.renderShell({
          tag: 'KAPITEL 2B · FORMEN- & DRACHENATELIER',
          title: 'Alle MBA-Grundformen rund ums Baumhaus!',
          crop: { x: 1010, y: 80, w: 460, h: 355 },
          html: `
            <p class="nb-lead"><b>Mia rollt bunte Bastelbögen auf der Baumhaus-Plattform aus:</b> „Rund um unsere alte Eiche planen wir sechs spannende Grundformen: den quadratischen Sandkasten, schräge Sonnensegel &amp; Wimpel (<b>Parallelogramm</b>), <b>Trapez</b>-Maltisch &amp; Bücher-Überdachung, unseren <b>Winddrachen</b>, ein Filz-<b>Rauten</b>-Banner und den runden Fest-<b>Blütenkranz</b> (<b>Kreis</b>)!“</p>
            <p class="nb-small">Mit <b>9 anschaulichen Schritten</b> (Scherungs-Trick &amp; Drachen-Rechteck) und einem ehrlichen <b>5er-Formencheck</b> machst du alle 8 MBA-Grundformen 100 % sicher!</p>
          `,
          actions: [
            {
              label: 'Formen-Atelier starten',
              ico: '🪁',
              style: 'primary',
              onClick: () => {
                ch.step = 1;
                ch.draft = null;
                this.cb.onSave();
                this.cb.onUpdateHud();
                this.openChapter('ch02b');
              }
            },
            { label: 'Zur Übersicht', style: 'soft', onClick: () => this.openBaumhausHub() }
          ]
        });
        return;
      }

      if (chapterId === 'ch02') {
        this.renderShell({
          tag: 'KAPITEL 2A · BAUMHAUS-ATELIER',
          title: 'Wir bauen das Baumhaus-Atelier!',
          crop: { x: 1010, y: 80, w: 460, h: 355 },
          html: `
            <p class="nb-lead"><b>Oben in der alten Eiche wartet die leere Plattform:</b> „Mit Flächen, Umfang, zusammengesetzten Terrassen, einem dreieckigen Sonnensegel und echtem Bauplan-Maßstab richten wir das gemütlichste Baumhaus-Atelier des Waldes ein!“</p>
            <p class="nb-small">Mit jedem gelösten Abschnitt wächst dein Baumhaus <b>live auf der Karte</b> (Leseteppich, Hanfseil-Netz, Sonnensegel, Bücher-Seilzugkorb &amp; Lampions)!</p>
          `,
          actions: [
            {
              label: 'Atelier-Bau starten',
              ico: '🌳',
              style: 'primary',
              onClick: () => {
                ch.step = 1;
                ch.draft = null;
                this.cb.onSave();
                this.cb.onUpdateHud();
                this.openChapter('ch02');
              }
            },
            { label: 'Zur Übersicht', style: 'soft', onClick: () => this.openBaumhausHub() }
          ]
        });
        return;
      }

      if (chapterId === 'ch01b') {
        this.renderShell({
          tag: 'KAPITEL 1B · BAUWAGEN-REZEPTBUCH',
          title: 'Brüche multiplizieren & dividieren!',
          crop: { x: 495, y: 150, w: 430, h: 300 },
          html: `
            <p class="nb-lead"><b>Lio schlägt das große Bauwagen-Rezeptbuch auf:</b> „Manchmal brauchen wir das Dreifache eines Rezepts, die Hälfte von 3/4 Blech – oder wir wollen wissen, wie viele Becher in unseren Saftkrug passen!“</p>
            <p class="nb-small">In <b>6 anschaulichen Schritten</b> (Flächengitter, Becher-Abfüllen &amp; Kehrwert-Button) und einem ehrlichen <b>3er-Kompetenzcheck</b> machst du deine MBA-Bruchrechnung 100 % komplett!</p>
          `,
          actions: [
            {
              label: 'Rezeptbuch starten',
              ico: '📖',
              style: 'primary',
              onClick: () => {
                ch.step = 1;
                ch.draft = null;
                this.cb.onSave();
                this.cb.onUpdateHud();
                this.openChapter('ch01b');
              }
            },
            { label: 'Zur Übersicht', style: 'soft', onClick: () => this.openBauwagenHub() }
          ]
        });
        return;
      }

      this.renderShell({
        tag: 'KAPITEL 1A · BAUWAGEN-BACKSTUBE',
        title: 'Das Waldfest am Bauwagen!',
        crop: { x: 495, y: 150, w: 430, h: 300 },
        html: `
          <p class="nb-lead"><b>Lio winkt vom Bauwagen:</b> „Heute bereiten wir das große Waldfest vor! Hilfst du uns beim Schneiden, Vergleichen, Umrechnen und Mischen für die Fuchsgruppe?“</p>
          <p class="nb-small">Du trainierst echte <b>MBA-Bruchrechnung</b> (Erweitern, Kürzen, Vergleichen, Gemischte Zahlen, ungleichnamige Addition &amp; Subtraktion) – und mit jedem Schritt blüht deine Lichtung auf.</p>
          <p class="nb-lead" style="margin-bottom:4px"><b>Wähle zuerst die Farbe eures Sonnensegels:</b></p>
        `,
        actions: ([
          ['sage', '🌿 Salbei-Streifen'],
          ['honey', '🌻 Honig-Gold'],
          ['berry', '🍓 Waldbeere']
        ] as Array<[AwningTheme, string]>).map(([theme, label]) => ({
          label,
          style: theme === 'sage' ? 'primary' : 'soft',
          onClick: () => {
            ch.awningTheme = theme;
            ch.clearingStage = Math.max(ch.clearingStage, 1);
            ch.step = 1;
            ch.draft = null;
            this.cb.onSave();
            this.cb.onUpdateHud();
            this.engine.celebrate(892, 540);
            playSfx('milestone');
            this.openChapter('ch01');
          }
        }))
      });
      return;
    }

    const isReview = ch.step > cfg.tasks.length;
    if (isReview && (!ch.revising || ch.reviewQueue.length === 0)) {
      this.openSummary(chapterId);
      return;
    }

    const task = this.getActiveTask(chapterId);
    if (!task) {
      this.openSummary(chapterId);
      return;
    }

    const isExam = !isReview && Boolean(task.isExam);
    const examNum = ch.step - cfg.examStart;
    const chLabel = chapterId === 'ch06' ? '6' : chapterId === 'ch05b' ? '5B' : chapterId === 'ch05' ? '5A' : chapterId === 'ch04' ? '4' : chapterId === 'ch03' ? '3' : chapterId === 'ch02b' ? '2B' : chapterId === 'ch02' ? '2A' : (chapterId === 'ch01b' ? '1B' : '1A');
    const remExtras = ch.extraQueue?.length || 0;
    const tag = isReview
      ? `NACHARBEITEN · KOMPETENZCHECK ${chLabel}`
      : isExam
        ? `MBA-KOMPETENZCHECK ${chLabel} · ${examNum} / ${cfg.examTotal}`
        : ch.activeExtra
          ? (remExtras > 0 ? `FESTIGUNGS-RUNDE · NOCH ${remExtras} WEITERE` : 'FESTIGUNGS-RUNDE MIT NEUEN ZAHLEN')
          : `KAPITEL ${chLabel} · PHASE ${task.phase} / ${cfg.totalPhases} · ${cfg.phases[task.phase].toUpperCase()}`;

    if (!ch.draft) {
      ch.draft = {
        values: task.fields.map(f => {
          if (f.kind === 'refine_cake' || f.kind === 'merge_bars' || f.kind === 'repeat_bars' || f.kind === 'parabola_fence') return 1;
          if (
            f.kind === 'dual_trays' || f.kind === 'area_mul' || f.kind === 'pour_cups' || f.kind === 'div_flip' ||
            f.kind === 'rect_grid' || f.kind === 'lshape_cut' || f.kind === 'tri_fold' || f.kind === 'para_shear' || f.kind === 'kite_box' || f.kind === 'scale_ruler' ||
            f.kind === 'pct_grid' || f.kind === 'pct_bar' || f.kind === 'discount_bar' || f.kind === 'dreisatz_table' ||
            f.kind === 'bar_chart_build' || f.kind === 'mean_stacks' || f.kind === 'median_sorter' || f.kind === 'prob_urn' || f.kind === 'prob_tree' ||
            f.kind === 'func_table' || f.kind === 'slope_tri' || f.kind === 'neg_slope' || f.kind === 'intersect_slider' || f.kind === 'zipline_span' ||
            f.kind === 'binom_square' || f.kind === 'quad_complete' || f.kind === 'parabola_vertex' ||
            f.kind === 'liter_pour' || f.kind === 'cuboid_layers' || f.kind === 'surface_net' || f.kind === 'step_trough' || f.kind === 'cyl_fill' || f.kind === 'barrel_compare'
          ) return 0;
          return '';
        }),
        picked: [],
        refineFactor: 1,
        hintsUsed: 0,
        usedNotebook: false,
        errors: 0
      };
    }
    const d: TaskDraft = ch.draft;

    if (d.solved) {
      const stageUnlocked = task.clearingStage && task.clearingStage > 0 ? task.clearingStage : 0;
      const isFinale = stageUnlocked === cfg.finaleStage;
      const stageTitle = stageUnlocked ? cfg.stages[stageUnlocked] : 'Stark gelöst!';
      const queuedExtras = d.extraQueue && d.extraQueue.length > 0 ? d.extraQueue : (d.extraTask ? [d.extraTask] : []);
      const hasQueuedExtra = queuedExtras.length > 0;
      const milestoneCrop = chapterId === 'ch06'
        ? { x: 65, y: 585, w: 660, h: 310 }
        : (chapterId === 'ch05' || chapterId === 'ch05b')
          ? { x: 1165, y: 515, w: 430, h: 325 }
          : chapterId === 'ch04'
            ? { x: 55, y: 310, w: 420, h: 315 }
            : chapterId === 'ch03'
              ? { x: 210, y: 175, w: 390, h: 280 }
              : (chapterId === 'ch02' || chapterId === 'ch02b')
                ? { x: 985, y: 95, w: 480, h: 380 }
                : (chapterId === 'ch01b' ? { x: 495, y: 145, w: 420, h: 270 } : { x: 640, y: 370, w: 480, h: 310 });
      const pacingBannerHtml = d.pacingNote
        ? `<div class="compass-inline-note">${esc(d.pacingNote)}</div>`
        : (hasQueuedExtra
            ? `<div class="compass-inline-note">🌱 <b>Übungs-Kompass:</b> ${queuedExtras.length === 1 ? 'Noch 1 kurze Festigungs-Aufgabe mit neuen Zahlen, damit der Trick sicher sitzt!' : `${queuedExtras.length} kurze Festigungs-Runden mit frischen Zahlen — sobald 2× fehlerfrei sitzt, geht's direkt weiter!`}</div>`
            : '');
      const nextBtnLabel = hasQueuedExtra
        ? (queuedExtras.length > 1 ? `Festigungs-Runde (1/${queuedExtras.length})` : 'Kurz selbst festigen')
        : (ch.activeExtra && remExtras > 0 ? `Nächste Festigung (${remExtras})` : (isFinale ? 'Kompetenzcheck starten' : 'Weiter'));

      this.renderShell({
        tag,
        title: stageTitle,
        crop: stageUnlocked ? milestoneCrop : undefined,
        html: `
          <div class="nb-success">
            <span class="nb-ok-ico">✓</span>
            <div>
              <strong>${isFinale ? (chapterId === 'ch06' ? 'Die Waldquelle & Wasser-Laternen erstrahlen!' : chapterId === 'ch05b' ? 'Die Parabel-Werkstatt erstrahlt!' : chapterId === 'ch05' ? 'Die Holz-Werkstatt & Seilbahn erstrahlen!' : chapterId === 'ch04' ? 'Morgenkreis & Tipi erstrahlen!' : chapterId === 'ch03' ? 'Der Waldkita-Basar erstrahlt!' : chapterId === 'ch02b' ? 'Das Formen- & Drachenatelier glänzt!' : chapterId === 'ch02' ? 'Das Baumhaus-Atelier erstrahlt!' : chapterId === 'ch01b' ? 'Rezeptbuch gemeistert!' : 'Das ganze Waldfest ist gedeckt!') : 'Genau richtig!'}</strong>
              <div>${esc(d.explain || task.hints[2])}</div>
            </div>
          </div>
          ${pacingBannerHtml}
          ${isFinale
            ? (chapterId === 'ch06'
                ? '<p class="nb-lead">Wasserrad, Bambus-Messbecher, Eichen-Regenfass, Seerosen-Steg und alle leuchtenden Wasser-Laternen verwandeln deine Waldquelle! Starte jetzt den <b>5-teiligen MBA-Kompetenzcheck Volumen &amp; Körper ohne Hilfe</b>.</p>'
                : chapterId === 'ch05b'
                  ? '<p class="nb-lead">Holzmosaik, Parabel-Rechentafel, gebogener Birkenbogen, Zapfen-Zielkorb und leuchtende Lichter krönen deine Werkstatt! Starte jetzt den <b>5-teiligen MBA-Parabelcheck ohne Hilfe</b>.</p>'
                  : chapterId === 'ch05'
                    ? '<p class="nb-lead">Vogelhaus, Staffelei, geschnitzte Holztiere, Balkenregal und die leuchtende Seilbahn über der Lichtung sind fertig! Starte jetzt den <b>5-teiligen MBA-Kompetenzcheck Lineare Funktionen ohne Hilfe</b>.</p>'
                    : chapterId === 'ch04'
                      ? '<p class="nb-lead">Wettertafel, Woll-Sitzkissen, Kastanien-Schale, Waldtee-Kessel über dem Feuer und die warme Lichterkette verwandeln deinen Morgenkreis! Starte jetzt den <b>5-teiligen MBA-Kompetenzcheck Statistik &amp; Zufall ohne Hilfe</b>.</p>'
                      : chapterId === 'ch03'
                        ? '<p class="nb-lead">Kastanien-Körbe, Kreidetafel, Sonnendach, Honig-Tablett und warme Lichterkette verwandeln deinen Waldrand in einen echten Basar! Jetzt wartet der <b>5-teiligen MBA-Kompetenzcheck Prozent &amp; Dreisatz ohne Hilfe</b>.</p>'
                        : chapterId === 'ch02b'
                          ? '<p class="nb-lead">Formen-Wimpel, Trapez-Dach, Winddrachen, Filz-Raute und der runde Blütenkranz schmücken deine alte Eiche! Starte jetzt den <b>5-teiligen MBA-Formencheck ohne Hilfe</b>.</p>'
                          : chapterId === 'ch02'
                            ? '<p class="nb-lead">Leseteppich, Seilnetz, Sonnensegel, Bücherkorb und warme Lampions schmücken jetzt deine alte Eiche! Starte direkt den <b>5-teiligen MBA-Kompetenzcheck Geometrie ohne Hilfe</b>.</p>'
                            : chapterId === 'ch01b'
                              ? '<p class="nb-lead">Die goldenen Lampions leuchten am Bauwagen! Jetzt wartet nur noch der kurze <b>3-teilige 1B-Kompetenzcheck ohne Hilfe</b>.</p>'
                              : '<p class="nb-lead">Mia, Ben und Lio feiern an der gedeckten Tafel! Schau dir kurz die Lichtung an oder starte direkt den 5-teiligen <b>MBA-Kompetenzcheck ohne Hilfe</b>.</p>')
            : ''}
        `,
        actions: [
          {
            label: nextBtnLabel,
            ico: '→',
            style: 'primary',
            onClick: () => {
              if (hasQueuedExtra) {
                // Current main step is already solved: advance step cleanly before running reinforcement drills!
                ch.step += 1;
                ch.activeExtra = queuedExtras[0];
                ch.extraQueue = queuedExtras.slice(1);
                ch.draft = null;
                this.cb.onSave();
                this.cb.onUpdateHud();
                this.openChapter(chapterId);
              } else {
                this.advanceStep(chapterId);
              }
            }
          },
          ...(stageUnlocked
            ? [{
                label: 'Lichtung ansehen',
                ico: '🦊',
                style: 'soft' as const,
                onClick: () => {
                  this.engine.focusOnClearing(true);
                  this.close();
                }
              }]
            : [])
        ]
      });
      return;
    }

    const progressPct = Math.min(100, Math.round((Math.min(ch.step, cfg.tasks.length) / cfg.tasks.length) * 100));
    let html = `<div class="nb-progress"><i style="width:${progressPct}%"></i></div>`;
    html += `<div class="nb-prompt">${task.prompt}</div>`;

    if (task.visual) {
      html += this.renderVisualHtml(task.visual);
    }

    const cakeSrc = this.engine.getPropImage('cake_board');

    task.fields.forEach((f, i) => {
      if (f.kind === 'refine_cake') {
        if (f.mode === 'bars') {
          html += `
            <div class="nb-visual cmp-box" style="margin-bottom:10px">
              <div class="cmp-row">
                <div class="cmp-lbl">Start-Kuchen (${f.baseNum}/${f.baseDen})</div>
                <div class="cmp-bar">${Array.from({ length: f.baseDen }, (_, k) => `<i class="${k < f.baseNum ? 'lit' : ''}"></i>`).join('')}</div>
              </div>
              <div class="cmp-row">
                <div class="cmp-lbl" id="refineReadout">Feiner geschnitten</div>
                <div class="cmp-bar" id="refineGrid"></div>
              </div>
            </div>
            <label class="nb-slider-row">
              <span>Schnitt-Regler</span>
              <input type="range" id="nbRefineRange" min="1" max="${f.maxFactor}" step="1" value="${d.refineFactor}">
              <output id="nbRefineOut">× ${d.refineFactor}</output>
            </label>
          `;
        } else {
          html += `
            <div class="wc-cake-stage" style="margin-bottom:10px">
              ${cakeSrc ? `<img src="${cakeSrc}" alt="Apfelblechkuchen" class="wc-cake-img">` : ''}
              <div class="wc-cake-grid" id="refineGrid"></div>
              <div class="wc-caption" id="refineReadout"></div>
            </div>
            <label class="nb-slider-row">
              <span>Schnitt-Verfeinerung</span>
              <input type="range" id="nbRefineRange" min="1" max="${f.maxFactor}" step="1" value="${d.refineFactor}">
              <output id="nbRefineOut">× ${d.refineFactor}</output>
            </label>
          `;
        }
      } else if (f.kind === 'merge_bars') {
        const curDiv = Number(d.values[i]) || 1;
        const mNum = f.startNum / curDiv;
        const mDen = f.startDen / curDiv;
        html += `
          <div class="nb-visual cmp-box" style="margin-bottom:10px">
            <div class="cmp-row">
              <div class="cmp-lbl">Start-Kuchen (${f.startNum}/${f.startDen})</div>
              <div class="cmp-bar">${Array.from({ length: f.startDen }, (_, k) => `<i class="${k < f.startNum ? 'lit' : ''}"></i>`).join('')}</div>
            </div>
            <div class="cmp-row">
              <div class="cmp-lbl" id="mergeReadout">Zusammengefasst (÷ ${curDiv}) – lies den Bruch am Balken ab!</div>
              <div class="cmp-bar" id="mergeBar">${Array.from({ length: mDen }, (_, k) => `<i class="${k < mNum ? 'lit' : ''}"></i>`).join('')}</div>
            </div>
            <div class="merge-step-bar">
              ${f.divisors.map(dv => `<button type="button" class="merge-btn ${curDiv === dv ? 'on' : ''}" data-merge-f="${i}" data-merge-d="${dv}">${dv === 1 ? 'Original (÷ 1)' : `Kürzen ÷ ${dv}`}</button>`).join('')}
            </div>
          </div>
        `;
      } else if (f.kind === 'repeat_bars') {
        const cnt = Math.max(1, Number(d.values[i]) || 1);
        const unit = f.unitLabel || 'Blech';
        const rowsHtml = Array.from({ length: cnt }, (_, r) => `
          <div class="cmp-row">
            <div class="cmp-lbl">${esc(unit)} ${r + 1} (${f.baseNum}/${f.baseDen})</div>
            <div class="cmp-bar">${Array.from({ length: f.baseDen }, (_, k) => `<i class="${k < f.baseNum ? 'lit' : ''}"></i>`).join('')}</div>
          </div>
        `).join('');
        html += `
          <div class="nb-visual cmp-box" style="margin-bottom:10px">
            <div id="repeatStack" class="cmp-box">${rowsHtml}</div>
            <div class="wc-caption" id="repeatReadout">${cnt} × ${f.baseNum}/${f.baseDen} – zähle alle grünen Stücke zusammen!</div>
            <div class="repeat-controls">
              <button type="button" class="repeat-btn" data-rep-f="${i}" data-rep-delta="-1">− 1 ${esc(unit)}</button>
              <button type="button" class="repeat-btn primary" data-rep-f="${i}" data-rep-delta="1">+ 1 ${esc(unit)} (${f.baseNum}/${f.baseDen})</button>
            </div>
          </div>
        `;
      } else if (f.kind === 'area_mul') {
        const sliced = Number(d.values[i]) === 1;
        const rows = sliced ? f.aDen : 1;
        const cells: string[] = [];
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < f.bDen; c++) {
            const inC = c < f.bNum;
            const inR = sliced && r < f.aNum;
            const cls = inR && inC ? 'both' : inC ? 'col' : inR ? 'row' : '';
            cells.push(`<span class="mul-cell ${cls}"></span>`);
          }
        }
        html += `
          <div class="nb-visual bridge-box" style="margin-bottom:10px">
            <div class="cmp-lbl" style="margin-bottom:6px">Kuchenblech: Erst <b>${f.bNum}/${f.bDen}</b> (honiggelb)${sliced ? ` → davon <b>${f.aNum}/${f.aDen}</b> (doppelt grün)` : ''}</div>
            <div class="mul-grid" id="areaMulGrid" style="grid-template-columns:repeat(${f.bDen},1fr);grid-template-rows:repeat(${rows},1fr)">${cells.join('')}</div>
            <div class="wc-caption" id="areaMulReadout" style="margin:7px 0">${sliced ? 'Halbiert! Zähle die doppelt grünen Felder und alle Felder im Gitter.' : `${f.bNum} von ${f.bDen} Streifen markiert – noch nicht halbiert`}</div>
            <button type="button" class="flip-btn ${sliced ? 'on' : ''}" data-areamul-f="${i}">
              ${sliced ? '✓ Waagerecht halbiert (× 1/2 aktiv)' : '✂️ Waagerecht halbieren (× 1/2)'}
            </button>
          </div>
        `;
      } else if (f.kind === 'pour_cups') {
        const cups = Number(d.values[i]) || 0;
        const totalSlots = f.targetCups; // e.g., 6 quarter-liters inside 3/2 L
        const remaining = Math.max(0, totalSlots - cups);
        html += `
          <div class="nb-visual cmp-box" style="margin-bottom:10px">
            <div class="cmp-row">
              <div class="cmp-lbl" id="pourJugLbl">Im Krug (Start: ${f.totalNum}/${f.totalDen} L)${remaining === 0 ? ' – Krug ist leer!' : ''}</div>
              <div class="cmp-bar" id="pourJugBar">${Array.from({ length: totalSlots }, (_, k) => `<i class="${k < remaining ? 'amber' : ''}"></i>`).join('')}</div>
            </div>
            <div class="cmp-row">
              <div class="cmp-lbl" id="pourCupLbl">Abgefüllte Becher (je ${f.cupNum}/${f.cupDen} L) – zähle die vollen Becher!</div>
              <div class="cups-row" id="pourCupRow">
                ${Array.from({ length: totalSlots }, (_, k) => `<span class="cup-pill ${k < cups ? 'filled' : ''}">${k < cups ? `${f.cupNum}/${f.cupDen}` : '·'}</span>`).join('')}
              </div>
            </div>
            <div class="repeat-controls">
              <button type="button" class="repeat-btn" data-pour-f="${i}" data-pour-delta="-1">Zurück</button>
              <button type="button" class="repeat-btn primary" data-pour-f="${i}" data-pour-delta="1">+ 1 Becher (${f.cupNum}/${f.cupDen} L) abfüllen</button>
            </div>
          </div>
        `;
      } else if (f.kind === 'div_flip') {
        const flipped = Number(d.values[i]) === 1;
        html += `
          <div class="nb-visual bridge-box" style="margin-bottom:10px">
            <div class="bridge-eq" id="divFlipEq">
              <span class="frac"><span>${f.aNum}</span><span>${f.aDen}</span></span>
              <span class="ba-eq">${flipped ? '×' : '÷'}</span>
              <span class="frac ${flipped ? 'flipped-frac' : ''}"><span>${flipped ? f.bDen : f.bNum}</span><span>${flipped ? f.bNum : f.bDen}</span></span>
              ${flipped ? '<span class="ba-eq">=</span><span class="frac"><span>?</span><span>?</span></span>' : ''}
            </div>
            <div class="wc-caption" id="divFlipNote" style="margin:7px 0">
              ${flipped ? 'Kehrwert aktiv! Multipliziere jetzt Zähler × Zähler sowie Nenner × Nenner und kürze.' : 'Tippe unten auf den Button, um den 2. Bruch umzudrehen!'}
            </div>
            <button type="button" class="flip-btn ${flipped ? 'on' : ''}" data-divflip-f="${i}">
              ${flipped ? '✓ Kehrwert gebildet (÷ → × umgedreht)' : '↻ Kehrwert bilden (2. Bruch umdrehen)'}
            </button>
          </div>
        `;
      } else if (f.kind === 'rect_grid') {
        const active = Number(d.values[i]) === 1;
        const isArea = f.mode === 'area';
        const tiles = Array.from({ length: f.w * f.h }, () =>
          `<span class="rg-tile ${isArea && active ? 'filled' : ''}">${isArea && active ? '1 m²' : ''}</span>`
        ).join('');
        html += `
          <div class="nb-visual bridge-box" style="margin-bottom:10px">
            <div class="geo-dim-row"><span>Länge a = ${f.w} m</span><span>Breite b = ${f.h} m</span></div>
            <div class="rect-grid-stage ${!isArea && active ? 'rope-on' : ''}" id="rectGridStage" style="grid-template-columns:repeat(${f.w},1fr);grid-template-rows:repeat(${f.h},1fr)">
              ${tiles}
            </div>
            <div class="wc-caption" id="rectGridNote" style="margin-bottom:6px">
              ${active
                ? (isArea ? 'Matten liegen aus! Zähle oder rechne alle 1-m²-Felder innen.' : 'Sicherheitsseil gespannt! Rechne alle 4 Außenkanten zusammen.')
                : (isArea ? 'Tippe unten, um den Boden mit 1-m²-Matten auszulegen.' : 'Tippe unten, um das Seil rund um die Plattform zu spannen.')}
            </div>
            <button type="button" class="flip-btn ${active ? 'on' : ''}" data-rectgrid-f="${i}">
              ${active
                ? (isArea ? '✓ 1-m²-Matten ausgelegt' : '✓ Sicherheitsseil rundherum gespannt')
                : (isArea ? '🟩 1-m²-Matten auslegen' : '🪢 Seil rundherum spannen')}
            </button>
          </div>
        `;
      } else if (f.kind === 'lshape_cut') {
        const cutMode = Number(d.values[i]) || 0; // 0=none, 1=horizontal/vertical active (both accept as 1!)
        const svgInner = cutMode === 0
          ? `<path d="M 42 18 H 170 V 74 H 234 V 134 H 42 Z" fill="#efe3c4" stroke="#6c4b2b" stroke-width="2.5"/>`
          : `<rect x="42" y="18" width="128" height="56" fill="#d9ebd6" stroke="#376947" stroke-width="2.2"/>
             <rect x="42" y="74" width="192" height="60" fill="#f7e1ad" stroke="#8a5f26" stroke-width="2.2"/>
             <line x1="42" y1="74" x2="170" y2="74" stroke="#b84a27" stroke-width="2.4" stroke-dasharray="5,4"/>
             <text x="106" y="50" text-anchor="middle" font-size="11.5" font-weight="800" fill="#234d30">Teil A: ${f.totalW - f.cutW} m × ${f.cutH} m</text>
             <text x="138" y="108" text-anchor="middle" font-size="11.5" font-weight="800" fill="#5e3d12">Teil B: ${f.totalW} m × ${f.totalH - f.cutH} m</text>`;
        html += `
          <div class="nb-visual bridge-box" style="margin-bottom:10px">
            <svg viewBox="0 0 280 156" class="geo-svg" id="lshapeSvg">
              ${svgInner}
              <text x="106" y="13" text-anchor="middle" font-size="12" font-weight="800" fill="#3a2617">${f.totalW - f.cutW} m</text>
              <text x="34" y="78" text-anchor="end" font-size="12" font-weight="800" fill="#3a2617">${f.totalH} m</text>
              <text x="138" y="150" text-anchor="middle" font-size="12" font-weight="800" fill="#3a2617">${f.totalW} m</text>
              <text x="242" y="108" text-anchor="start" font-size="12" font-weight="800" fill="#3a2617">${f.totalH - f.cutH} m</text>
            </svg>
            <div class="wc-caption" id="lshapeNote" style="margin:6px 0">
              ${cutMode ? 'Jetzt siehst du Teil A und Teil B – berechne beide Flächen und addiere sie!' : 'Tippe unten, um das L in zwei einfache Rechtecke zu teilen!'}
            </div>
            <button type="button" class="flip-btn ${cutMode ? 'on' : ''}" data-lcut-f="${i}">
              ${cutMode ? '✓ L-Terrasse in Teil A & Teil B geteilt' : '✂️ L-Terrasse in 2 Rechtecke teilen'}
            </button>
          </div>
        `;
      } else if (f.kind === 'tri_fold') {
        const doubled = Number(d.values[i]) === 1;
        html += `
          <div class="nb-visual bridge-box" style="margin-bottom:10px">
            <svg viewBox="0 0 296 128" class="geo-svg" id="triFoldSvg">
              ${doubled ? `<polygon points="68,22 252,22 252,102" fill="rgba(232,184,90,0.48)" stroke="#9a6820" stroke-width="2" stroke-dasharray="5,4"/>` : ''}
              <polygon points="68,22 68,102 252,102" fill="#d8ebd5" stroke="#366b47" stroke-width="2.5"/>
              <rect x="68" y="90" width="12" height="12" fill="none" stroke="#366b47" stroke-width="1.8"/>
              <text x="160" y="119" text-anchor="middle" font-size="12.5" font-weight="800" fill="#3a2617">Grundseite g = ${f.base} m</text>
              <text x="58" y="66" text-anchor="end" font-size="12.5" font-weight="800" fill="#b84a27">h = ${f.height} m</text>
              ${doubled ? '<text x="198" y="54" text-anchor="middle" font-size="11" font-weight="800" fill="#7a4f12">2. Dreieck (Kopie)</text>' : ''}
            </svg>
            <div class="wc-caption" id="triFoldNote" style="margin:6px 0">
              ${doubled ? 'Zwei gleiche Dreiecke ergeben genau ein ganzes Rechteck – ein Dreieck ist genau die Hälfte!' : 'Tippe unten, um ein zweites gleiches Dreieck anzulegen!'}
            </div>
            <button type="button" class="flip-btn ${doubled ? 'on' : ''}" data-trifold-f="${i}">
              ${doubled ? '✓ Zum Rechteck verdoppelt (Dreieck = Hälfte)' : '↻ Zweites Dreieck anlegen (zum Rechteck)'}
            </button>
          </div>
        `;
      } else if (f.kind === 'para_shear') {
        const sheared = Number(d.values[i]) === 1;
        html += `
          <div class="nb-visual bridge-box" style="margin-bottom:10px">
            <svg viewBox="0 0 304 132" class="geo-svg" id="paraShearSvg">
              ${sheared
                ? `<polygon points="62,102 102,102 102,24" fill="none" stroke="#9e8767" stroke-width="1.5" stroke-dasharray="4,3"/>
                   <polygon points="102,24 262,24 222,102 102,102" fill="#d8ebd5" stroke="#366b47" stroke-width="2.5"/>
                   <polygon points="222,102 262,102 262,24" fill="rgba(232,184,90,0.58)" stroke="#9a6820" stroke-width="2" stroke-dasharray="5,4"/>
                   <rect x="102" y="90" width="12" height="12" fill="none" stroke="#366b47" stroke-width="1.8"/>
                   <text x="182" y="121" text-anchor="middle" font-size="12.5" font-weight="800" fill="#3a2617">Grundseite g = ${f.base} m</text>
                   <text x="94" y="66" text-anchor="end" font-size="12.5" font-weight="800" fill="#b84a27">h = ${f.height} m</text>`
                : `<polygon points="62,102 222,102 262,24 102,24" fill="#d8ebd5" stroke="#366b47" stroke-width="2.5"/>
                   <line x1="102" y1="24" x2="102" y2="102" stroke="#c0522b" stroke-width="2.2" stroke-dasharray="5,4"/>
                   <rect x="102" y="90" width="12" height="12" fill="none" stroke="#c0522b" stroke-width="1.8"/>
                   <text x="142" y="121" text-anchor="middle" font-size="12.5" font-weight="800" fill="#3a2617">Grundseite g = ${f.base} m</text>
                   <text x="110" y="66" text-anchor="start" font-size="12.5" font-weight="800" fill="#b84a27">h = ${f.height} m</text>`}
            </svg>
            <div class="wc-caption" id="paraShearNote" style="margin:6px 0">
              ${sheared ? 'Das linke Dreieck passt rechts exakt hinein — es entsteht ein ganz normales g × h-Rechteck!' : 'Tippe unten, um das linke Dreieck entlang der Höhe abzuschneiden und rechts anzulegen!'}
            </div>
            <button type="button" class="flip-btn ${sheared ? 'on' : ''}" data-parashear-f="${i}">
              ${sheared ? '✓ Zum Rechteck verschoben (A = g · h)' : '✂️ Ecke abschneiden & rüberschieben'}
            </button>
          </div>
        `;
      } else if (f.kind === 'kite_box') {
        const boxed = Number(d.values[i]) === 1;
        html += `
          <div class="nb-visual bridge-box" style="margin-bottom:10px">
            <svg viewBox="0 0 320 132" class="geo-svg" id="kiteBoxSvg">
              ${boxed ? `<rect x="76" y="18" width="168" height="96" fill="rgba(232,184,90,0.34)" stroke="#9a6820" stroke-width="2" stroke-dasharray="5,4"/>` : ''}
              <polygon points="160,18 244,52 160,114 76,52" fill="#d8ebd5" stroke="#366b47" stroke-width="2.5"/>
              <line x1="160" y1="18" x2="160" y2="114" stroke="#c0522b" stroke-width="2" stroke-dasharray="5,4"/>
              <line x1="76" y1="52" x2="244" y2="52" stroke="#c0522b" stroke-width="2" stroke-dasharray="5,4"/>
              <rect x="160" y="52" width="10" height="10" fill="none" stroke="#c0522b" stroke-width="1.6"/>
              <text x="166" y="88" text-anchor="start" font-size="11.5" font-weight="800" fill="#b84a27">e = ${f.e} cm</text>
              <text x="202" y="45" text-anchor="middle" font-size="11.5" font-weight="800" fill="#b84a27">f = ${f.f} cm</text>
            </svg>
            <div class="wc-caption" id="kiteBoxNote" style="margin:6px 0">
              ${boxed ? 'In jedem der 4 Viertel füllt der Drachen exakt die Hälfte — zusammen genau (e · f) ÷ 2!' : 'Tippe unten, um das e × f-Rechteck um den Winddrachen aufzuklappen!'}
            </div>
            <button type="button" class="flip-btn ${boxed ? 'on' : ''}" data-kitebox-f="${i}">
              ${boxed ? '✓ Umgebungs-Rechteck aktiv (Drachen = Hälfte)' : '📦 Rechteck um den Drachen zeigen'}
            </button>
          </div>
        `;
      } else if (f.kind === 'scale_ruler') {
        const curCm = Number(d.values[i]) || 0;
        const objPct = ((f.targetCm / f.maxCm) * 100).toFixed(1);
        html += `
          <div class="nb-visual bridge-box" style="margin-bottom:10px">
            <div class="ruler-track">
              <div class="ruler-obj" style="width:${objPct}%">${esc(f.objectLabel)} (im Plan)</div>
              <div class="ruler-bar" id="scaleRulerBar" style="grid-template-columns:repeat(${f.maxCm},1fr)">
                ${Array.from({ length: f.maxCm }, (_, k) => `<span class="${k < curCm ? 'lit' : ''}">${k + 1}</span>`).join('')}
              </div>
            </div>
            <label class="nb-slider-row">
              <span>Lineal messen (cm)</span>
              <input type="range" id="nbRulerRange" data-ruler-f="${i}" min="0" max="${f.maxCm}" step="1" value="${curCm}">
              <output id="nbRulerOut">${curCm} cm</output>
            </label>
            <div class="wc-caption">Maßstab 1 : ${f.scale} → rechne die gemessene Plan-Länge in Meter um!</div>
          </div>
        `;
      } else if (f.kind === 'pct_grid') {
        const active = Number(d.values[i]) === 1;
        const cells: string[] = [];
        for (let r = 0; r < 10; r++) {
          for (let c = 0; c < 10; c++) {
            const lit = active && (f.litCount === 25 ? (r < 5 && c < 5) : (r * 10 + c < f.litCount));
            cells.push(`<i class="${lit ? 'lit' : ''}"></i>`);
          }
        }
        html += `
          <div class="nb-visual bridge-box" style="margin-bottom:10px">
            <div class="cmp-lbl" style="text-align:center">Hundertertafel (10 × 10 = 100 Felder)</div>
            <div class="pct-hundred" id="pctHundredGrid">${cells.join('')}</div>
            <div class="wc-caption" id="pctHundredNote" style="margin-bottom:6px">
              ${active ? 'Markiert! Zähle die grünen Felder von allen 100 Feldern der Tafel.' : `Tippe unten, um genau ${esc(f.fracLabel)} der Hundertertafel einzufärben!`}
            </div>
            <button type="button" class="flip-btn ${active ? 'on' : ''}" data-pctgrid-f="${i}">
              ${active ? `✓ ${esc(f.fracLabel)} der Tafel markiert` : `🟩 ${esc(f.fracLabel)} der Tafel markieren`}
            </button>
          </div>
        `;
      } else if (f.kind === 'pct_bar') {
        const curPct = Number(d.values[i]) || 0;
        const litSegs = Math.round(curPct / 10);
        html += `
          <div class="nb-visual cmp-box" style="margin-bottom:10px">
            <div class="cmp-row">
              <div class="cmp-lbl"><span>Gesamt (100 %): ${esc(f.totalLabel)} · geteilt in zehn 10-%-Stücke</span></div>
              <div class="cmp-bar" id="pctBarTrack">${Array.from({ length: 10 }, (_, k) => `<i class="${k < litSegs ? 'lit' : ''}"></i>`).join('')}</div>
            </div>
            <label class="nb-slider-row">
              <span>Prozent-Regler</span>
              <input type="range" id="nbPctRange" data-pctbar-f="${i}" min="0" max="100" step="10" value="${curPct}">
              <output id="nbPctOut">${curPct} %</output>
            </label>
            <div class="wc-caption">Jeder Abschnitt steht für 10 % – berechne damit den Euro-Betrag!</div>
          </div>
        `;
      } else if (f.kind === 'discount_bar') {
        const active = Number(d.values[i]) === 1;
        const keepPct = 100 - f.discountPct;
        html += `
          <div class="nb-visual bridge-box" style="margin-bottom:10px">
            <div class="cmp-lbl" style="margin-bottom:4px">Alter Preis (100 %): <b>${esc(f.baseLabel)}</b></div>
            <div class="disc-bar" id="discBarStage">
              ${active
                ? `<span class="disc-keep" style="width:${keepPct}%">Bleibt (${keepPct} %)</span><span class="disc-cut" style="width:${f.discountPct}%">−${f.discountPct} %</span>`
                : `<span class="disc-keep" style="width:100%">Alter Preis: ${esc(f.baseLabel)} (100 %)</span>`}
            </div>
            <div class="wc-caption" id="discBarNote" style="margin:6px 0">
              ${active ? 'Rabatt abgezogen! Berechne zuerst die Ersparnis und dann den neuen Preis.' : 'Tippe unten, um den Rabatt sichtbar vom Preis-Balken abzuschneiden!'}
            </div>
            <button type="button" class="flip-btn ${active ? 'on' : ''}" data-discbar-f="${i}">
              ${active ? `✓ ${f.discountPct} % Rabatt abgeschnitten` : `✂️ ${f.discountPct} % Rabatt abziehen`}
            </button>
          </div>
        `;
      } else if (f.kind === 'dreisatz_table') {
        const active = Number(d.values[i]) === 1;
        html += `
          <div class="nb-visual bridge-box" style="margin-bottom:10px">
            <div class="ds-table" id="dsTableStage">
              <div class="ds-row"><span>${f.fromCount} ${esc(f.unitLeft)}</span><span>⟶</span><span>${esc(f.fromVal)}</span></div>
              ${active
                ? `<div class="ds-step-arrows"><span>↓ ÷ ${f.fromCount}</span><span>↓ ÷ ${f.fromCount}</span></div>
                   <div class="ds-row mid"><span>1 Einheit</span><span>⟶</span><span>? €</span></div>
                   <div class="ds-step-arrows"><span>↓ × ${f.toCount}</span><span>↓ × ${f.toCount}</span></div>
                   <div class="ds-row"><span>${f.toCount} ${esc(f.unitLeft)}</span><span>⟶</span><span>? €</span></div>`
                : ''}
            </div>
            <div class="wc-caption" id="dsTableNote" style="margin:6px 0">
              ${active ? `Rechne erst ÷ ${f.fromCount} (für 1 Einheit) und danach × ${f.toCount}!` : 'Tippe unten, um den Dreisatz-Weg über die 1 aufzuklappen!'}
            </div>
            <button type="button" class="flip-btn ${active ? 'on' : ''}" data-ds-f="${i}">
              ${active ? `✓ Über 1 aufgeklappt (÷ ${f.fromCount}, dann × ${f.toCount})` : `↓ Auf 1 umrechnen (÷ ${f.fromCount}, dann × ${f.toCount})`}
            </button>
          </div>
        `;
      } else if (f.kind === 'bar_chart_build') {
        const active = Number(d.values[i]) === 1;
        const maxV = Math.max(...f.bars.map(b => b.value), 1);
        const colsHtml = f.bars.map(b => {
          const pct = active ? Math.round((b.value / maxV) * 100) : 6;
          return `
            <div class="stat-bar-col">
              <span class="stat-bar-val">${active ? b.value : '·'}</span>
              <div class="stat-bar-track"><i style="height:${pct}%;background:${b.color}"></i></div>
              <small>${esc(b.label)}</small>
            </div>
          `;
        }).join('');
        html += `
          <div class="nb-visual bridge-box" style="margin-bottom:10px">
            <div class="stat-bar-chart" id="barChartStage">${colsHtml}</div>
            <div class="wc-caption" id="barChartNote" style="margin:6px 0">
              ${active ? 'Säulen stehen! Addiere alle Höhen für die Gesamtzahl und vergleiche Sonne mit Regen.' : 'Tippe unten, um die 4 Wettersäulen im Diagramm aufzustellen!'}
            </div>
            <button type="button" class="flip-btn ${active ? 'on' : ''}" data-barchart-f="${i}">
              ${active ? '✓ Wettersäulen aufgestellt' : '📊 Säulen aufstellen'}
            </button>
          </div>
        `;
      } else if (f.kind === 'mean_stacks') {
        const active = Number(d.values[i]) === 1;
        const avg = Math.round(f.counts.reduce((a, b) => a + b, 0) / f.counts.length);
        const shown = active ? f.counts.map(() => avg) : f.counts;
        const colsHtml = shown.map((cnt, idx) => `
          <div class="mean-col">
            <div class="mean-pips">${Array.from({ length: cnt }, () => '<i class="nut-pip"></i>').join('')}</div>
            <small>${esc(f.labels[idx])}${active ? '' : ` (${cnt})`}</small>
          </div>
        `).join('');
        html += `
          <div class="nb-visual bridge-box" style="margin-bottom:10px">
            <div class="mean-stacks-row" id="meanStacksStage">${colsHtml}</div>
            <div class="wc-caption" id="meanStacksNote" style="margin:6px 0">
              ${active ? 'Alle 4 Körbe sind jetzt gleich hoch! Zähle die Kastanien in einem Korb.' : 'Tippe unten, um die Kastanien gerecht auf alle 4 Körbe zu verteilen!'}
            </div>
            <button type="button" class="flip-btn ${active ? 'on' : ''}" data-meanstacks-f="${i}">
              ${active ? '✓ Gerecht auf alle 4 Körbe verteilt' : '⚖️ Gerecht auf alle 4 Körbe verteilen'}
            </button>
          </div>
        `;
      } else if (f.kind === 'median_sorter') {
        const active = Number(d.values[i]) === 1;
        const list = active ? [...f.values].sort((a, b) => a - b) : f.values;
        const midIdx = Math.floor(list.length / 2);
        const cardsHtml = list.map((val, idx) =>
          `<span class="stat-card ${active && idx === midIdx ? 'mid' : ''}">${val}<small>${active && idx === midIdx ? 'Mitte' : ''}</small></span>`
        ).join('');
        html += `
          <div class="nb-visual bridge-box" style="margin-bottom:10px">
            <div class="stat-card-row" id="medianSortStage">${cardsHtml}</div>
            <div class="wc-caption" id="medianSortNote" style="margin:6px 0">
              ${active ? 'Geordnet von klein nach groß! Lies jetzt den mittleren Wert ab.' : 'Noch unsortiert! Tippe unten, um die Werte der Größe nach zu ordnen.'}
            </div>
            <button type="button" class="flip-btn ${active ? 'on' : ''}" data-mediansort-f="${i}">
              ${active ? '✓ Der Größe nach geordnet' : '↕️ Der Größe nach ordnen'}
            </button>
          </div>
        `;
      } else if (f.kind === 'prob_urn') {
        const active = Number(d.values[i]) === 1;
        const itemsHtml = active
          ? [
              ...Array.from({ length: f.gold }, () => '<span class="urn-nut gold" title="Gold">★</span>'),
              ...Array.from({ length: f.brown }, () => '<span class="urn-nut brown" title="Braun">●</span>')
            ].join('')
          : '<div class="urn-closed">🎒 Stoffbeutel noch geschlossen</div>';
        html += `
          <div class="nb-visual bridge-box" style="margin-bottom:10px">
            <div class="urn-tray" id="probUrnStage">${itemsHtml}</div>
            <div class="wc-caption" id="probUrnNote" style="margin:6px 0">
              ${active ? `Zähle günstige (${esc(f.goldLabel)} ★) und alle Kastanien zusammen!` : 'Tippe unten, um in den Stoffbeutel zu schauen!'}
            </div>
            <button type="button" class="flip-btn ${active ? 'on' : ''}" data-proburn-f="${i}">
              ${active ? '✓ Alle Kastanien auf dem Tuch sichtbar' : '👀 In den Beutel schauen'}
            </button>
          </div>
        `;
      } else if (f.kind === 'prob_tree') {
        const active = Number(d.values[i]) === 1;
        const svgInner = `
          <circle cx="24" cy="64" r="6" fill="#5b3e20"/>
          <line x1="30" y1="62" x2="122" y2="32" stroke="#c84f36" stroke-width="2.5"/>
          <line x1="30" y1="66" x2="122" y2="96" stroke="#4f855e" stroke-width="2.2"/>
          <text x="72" y="40" text-anchor="middle" font-size="11.5" font-weight="800" fill="#a8331c">${esc(f.aFrac)}</text>
          <text x="72" y="96" text-anchor="middle" font-size="11.5" font-weight="800" fill="#2f6640">${esc(f.bFrac)}</text>
          <rect x="116" y="21" width="46" height="22" rx="6" fill="#fbe4dc" stroke="#c84f36" stroke-width="1.8"/>
          <text x="139" y="36" text-anchor="middle" font-size="11" font-weight="800" fill="#8f2410">${esc(f.aLabel)}</text>
          <rect x="116" y="85" width="46" height="22" rx="6" fill="#e2f2e4" stroke="#4f855e" stroke-width="1.8"/>
          <text x="139" y="100" text-anchor="middle" font-size="11" font-weight="800" fill="#245434">${esc(f.bLabel)}</text>
          ${active
            ? `<line x1="162" y1="28" x2="236" y2="16" stroke="#c84f36" stroke-width="2.5"/>
               <line x1="162" y1="36" x2="236" y2="52" stroke="#4f855e" stroke-width="1.8"/>
               <line x1="162" y1="92" x2="236" y2="80" stroke="#c84f36" stroke-width="1.8"/>
               <line x1="162" y1="100" x2="236" y2="114" stroke="#4f855e" stroke-width="1.8"/>
               <text x="198" y="15" text-anchor="middle" font-size="11" font-weight="800" fill="#a8331c">${esc(f.aFrac)}</text>
               <text x="198" y="54" text-anchor="middle" font-size="10.5" font-weight="700" fill="#2f6640">${esc(f.bFrac)}</text>
               <text x="198" y="81" text-anchor="middle" font-size="10.5" font-weight="700" fill="#a8331c">${esc(f.aFrac)}</text>
               <text x="198" y="117" text-anchor="middle" font-size="10.5" font-weight="700" fill="#2f6640">${esc(f.bFrac)}</text>
               <rect x="236" y="6" width="58" height="20" rx="5" fill="#fbe4dc" stroke="#c84f36" stroke-width="1.8"/>
               <text x="265" y="20" text-anchor="middle" font-size="10.5" font-weight="800" fill="#8f2410">Rot, Rot</text>
               <text x="265" y="55" text-anchor="middle" font-size="10" font-weight="700" fill="#5c4328">Rot, Grün</text>
               <text x="265" y="83" text-anchor="middle" font-size="10" font-weight="700" fill="#5c4328">Grün, Rot</text>
               <text x="265" y="116" text-anchor="middle" font-size="10" font-weight="700" fill="#5c4328">Grün, Grün</text>`
            : '<text x="225" y="68" text-anchor="middle" font-size="11.5" font-weight="700" fill="#7c5d39">2. Zug noch zu…</text>'}
        `;
        html += `
          <div class="nb-visual bridge-box" style="margin-bottom:10px">
            <svg viewBox="0 0 302 128" class="geo-svg" id="probTreeSvg">${svgInner}</svg>
            <div class="wc-caption" id="probTreeNote" style="margin:6px 0">
              ${active ? 'Folge dem oberen roten Pfad (Rot → Rot) und multipliziere beide Brüche!' : 'Tippe unten, um den 2. Zug im Baumdiagramm aufzuklappen!'}
            </div>
            <button type="button" class="flip-btn ${active ? 'on' : ''}" data-probtree-f="${i}">
              ${active ? '✓ Baumdiagramm aufgeklappt (2 Züge)' : '🌿 Baumdiagramm aufklappen'}
            </button>
          </div>
        `;
      } else if (f.kind === 'func_table') {
        const active = Number(d.values[i]) === 1;
        const allXs = [...f.revealXs, ...f.askXs];
        const ths = allXs.map(x => `<th>x = ${x}</th>`).join('');
        const tds = allXs.map(x => {
          const isReveal = f.revealXs.includes(x);
          const showVal = isReveal && active ? `${f.m * x + f.b}` : '?';
          return `<td class="${isReveal ? (active ? 'shown' : '') : 'ask'}">${showVal}</td>`;
        }).join('');
        html += `
          <div class="nb-visual bridge-box" style="margin-bottom:10px">
            <div style="overflow-x:auto">
              <table class="func-tbl" id="funcTblStage">
                <thead><tr><th>${esc(f.unitX)}</th>${ths}</tr></thead>
                <tbody><tr><td><b>${esc(f.unitY)}</b></td>${tds}</tr></tbody>
              </table>
            </div>
            <div class="wc-caption" id="funcTblNote" style="margin:6px 0">
              ${active ? `Erkenne den Zuwachs pro +1 Schritt und ergänze x = ${f.askXs.join(' und x = ')}!` : `Tippe unten, um die ersten ${f.revealXs.length} Werte in der Tabelle auszurechnen!`}
            </div>
            <button type="button" class="flip-btn ${active ? 'on' : ''}" data-functbl-f="${i}">
              ${active ? `✓ Erste ${f.revealXs.length} ${esc(f.unitX)} sichtbar` : `🧮 Erste ${f.revealXs.length} ${esc(f.unitX)} berechnen`}
            </button>
          </div>
        `;
      } else if (f.kind === 'slope_tri') {
        const active = Number(d.values[i]) === 1;
        html += `
          <div class="nb-visual bridge-box" style="margin-bottom:10px">
            <svg viewBox="0 0 304 156" class="geo-svg" id="slopeTriSvg" aria-label="Koordinatensystem mit Steigungsdreieck">
              ${this.renderSlopeTriSvg(f.m, f.b, f.xMax, f.yMax, f.dx, active)}
            </svg>
            <div class="wc-caption" id="slopeTriNote" style="margin:6px 0">
              ${active ? 'Lies den markierten Startwert b auf der y-Achse und die Steigung am Dreieck ab!' : 'Tippe unten, um Startwert b und das Steigungsdreieck einzuzeichnen!'}
            </div>
            <button type="button" class="flip-btn ${active ? 'on' : ''}" data-slopetri-f="${i}">
              ${active ? '✓ Steigungsdreieck sichtbar' : '📐 Steigungsdreieck einzeichnen'}
            </button>
          </div>
        `;
      } else if (f.kind === 'neg_slope') {
        const active = Number(d.values[i]) === 1;
        html += `
          <div class="nb-visual bridge-box" style="margin-bottom:10px">
            <svg viewBox="0 0 304 156" class="geo-svg" id="negSlopeSvg" aria-label="Fallende Gerade mit Nullstelle">
              ${this.renderNegSlopeSvg(f.startY, f.dropPerStep, f.maxX, active)}
            </svg>
            <div class="wc-caption" id="negSlopeNote" style="margin:6px 0">
              ${active ? 'Die Gerade fällt pro +1 Stunde! Lies die negative Steigung m (−) und die Nullstelle unten ab.' : 'Tippe unten, um die Stunden-Stufe und die Nullstelle sichtbar zu machen!'}
            </div>
            <button type="button" class="flip-btn ${active ? 'on' : ''}" data-negslope-f="${i}">
              ${active ? '✓ Stunden-Stufe & Nullstelle sichtbar' : '📉 Stunden-Stufe zeigen'}
            </button>
          </div>
        `;
      } else if (f.kind === 'intersect_slider') {
        const curX = Number(d.values[i]) || 0;
        const hit = curX === f.targetX;
        html += `
          <div class="nb-visual bridge-box" style="margin-bottom:10px">
            <svg viewBox="0 0 304 156" class="geo-svg" id="intersectSvg" aria-label="Schnittpunkt zweier Tarifgeraden">
              ${this.renderIntersectSvg(f.mA, f.bA, f.mB, f.bB, f.maxX, f.targetX, curX)}
            </svg>
            <label class="nb-slider-row">
              <span>Pfahl-Anzahl x</span>
              <input type="range" id="nbInterRange" min="0" max="${f.maxX}" step="1" value="${curX}" data-inter-f="${i}">
              <output id="nbInterOut">x = ${curX}</output>
            </label>
            <div class="wc-caption" id="interNote" style="margin-top:4px">
              ${hit ? `✓ Schnittpunkt bei x = ${curX} erreicht! Lies den gemeinsamen Euro-Preis an der y-Achse ab.` : 'Schiebe den Regler auf die x-Stelle, an der sich Tarif A und Tarif B genau kreuzen!'}
            </div>
          </div>
        `;
      } else if (f.kind === 'zipline_span') {
        const active = Number(d.values[i]) === 1;
        html += `
          <div class="nb-visual bridge-box" style="margin-bottom:10px">
            <svg viewBox="0 0 304 156" class="geo-svg" id="ziplineSvg" aria-label="Waldkita-Seilbahn vom Baumhaus zur Birke">
              ${this.renderZiplineSvg(f.xStart, f.yStart, f.xEnd, f.yEnd, active)}
            </svg>
            <div class="wc-caption" id="ziplineNote" style="margin:6px 0">
              ${active ? 'Seil gespannt! Berechne die negative Steigung m und lies die Höhe in der Mitte (x = 2) ab.' : 'Tippe unten, um das Seil vom Baumhaus (0 | 6) bis zur Birke (4 | 2) zu spannen!'}
            </div>
            <button type="button" class="flip-btn ${active ? 'on' : ''}" data-zipspan-f="${i}">
              ${active ? '✓ Seilbahn gespannt' : '🪢 Seil spannen'}
            </button>
          </div>
        `;
      } else if (f.kind === 'binom_square') {
        const active = Number(d.values[i]) === 1;
        html += `
          <div class="nb-visual bridge-box" style="margin-bottom:10px">
            <svg viewBox="0 0 304 148" class="geo-svg" id="binomSqSvg" aria-label="1. Binomische Formel als Quadrat-Mosaik">
              ${this.renderBinomSquareSvg(f.aLabel, f.b, active)}
            </svg>
            <div class="wc-caption" id="binomSqNote" style="margin:6px 0">
              ${active ? 'Alle 4 Holzteile sichtbar: Addiere x², die beiden Rechteck-Streifen und das kleine Eckquadrat!' : `Tippe unten, um das Quadrat (${f.aLabel} + ${f.b})² in seine 4 Holzteile zu zerlegen!`}
            </div>
            <button type="button" class="flip-btn ${active ? 'on' : ''}" data-binomsq-f="${i}">
              ${active ? '✓ In 4 Holzteile zerlegt' : '📐 In 4 Holzteile zerlegen'}
            </button>
          </div>
        `;
      } else if (f.kind === 'quad_complete') {
        const active = Number(d.values[i]) === 1;
        html += `
          <div class="nb-visual bridge-box" style="margin-bottom:10px">
            <div id="quadCompStage">${this.renderQuadCompleteHtml(f.p, f.q, active)}</div>
            <div class="wc-caption" id="quadCompNote" style="margin:6px 0">
              ${active ? 'Lies die Ergänzungszahl (p/2)² ab und löse bis zu x₁ und x₂ auf!' : 'Tippe unten, um quadratisch zu ergänzen und die Herleitung der p-q-Formel zu sehen!'}
            </div>
            <button type="button" class="flip-btn ${active ? 'on' : ''}" data-quadcomp-f="${i}">
              ${active ? '✓ Quadratische Ergänzung & p-q-Herleitung sichtbar' : '🧮 Quadratisch ergänzen'}
            </button>
          </div>
        `;
      } else if (f.kind === 'parabola_vertex') {
        const matched = Number(d.values[i]) === 1;
        const curD = matched ? f.targetD : 0;
        const curE = matched ? f.targetE : 0;
        html += `
          <div class="nb-visual bridge-box" style="margin-bottom:10px">
            <div class="fm-eq-pill" id="vertexFormulaOut" style="display:inline-block;margin-bottom:7px">${this.formatVertexEq(curD, curE)}</div>
            <svg viewBox="0 0 304 156" class="geo-svg" id="vertexSvg" aria-label="Verschiebung der Normalparabel zum Scheitelpunkt">
              ${this.renderParabolaVertexSvg(curD, curE, f.targetD, f.targetE)}
            </svg>
            <label class="nb-slider-row">
              <span>Rechts / Links d</span>
              <input type="range" id="nbVertexD" min="-3" max="3" step="1" value="${curD}" data-vertex-f="${i}">
              <output id="nbVertexDOut">d = ${curD}</output>
            </label>
            <label class="nb-slider-row" style="margin-top:4px">
              <span>Hoch / Tief e</span>
              <input type="range" id="nbVertexE" min="-3" max="3" step="1" value="${curE}" data-vertex-f="${i}">
              <output id="nbVertexEOut">e = ${curE}</output>
            </label>
            <div class="wc-caption" id="vertexNote" style="margin-top:5px">
              ${matched ? `✓ Scheitelpunkt S(${f.targetD} | ${f.targetE}) exakt getroffen! Lies jetzt beide Nullstellen x₁ < x₂ ab.` : `Schiebe beide Regler exakt auf S(${f.targetD} | ${f.targetE})!`}
            </div>
          </div>
        `;
      } else if (f.kind === 'parabola_fence') {
        const curX = Number(d.values[i]) || 1;
        const curB = Number((f.halfPerim - curX).toFixed(1));
        const curArea = Number((curX * curB).toFixed(2));
        const isOpt = Math.abs(curX - f.optX) < 1e-6;
        html += `
          <div class="nb-visual bridge-box" style="margin-bottom:10px">
            <svg viewBox="0 0 304 148" class="geo-svg" id="fenceSvg" aria-label="Walderdbeer-Beet Optimierung">
              ${this.renderParabolaFenceSvg(f.halfPerim, f.optX, curX)}
            </svg>
            <label class="nb-slider-row">
              <span>Beet-Breite x</span>
              <input type="range" id="nbFenceRange" min="1" max="${f.halfPerim - 1}" step="0.5" value="${curX}" data-fence-f="${i}">
              <output id="nbFenceOut">x = ${String(curX).replace('.', ',')} m</output>
            </label>
            <div class="wc-caption" id="fenceNote" style="margin-top:4px">
              ${isOpt ? `✓ Maximum erreicht (${String(curX).replace('.', ',')} m × ${String(curB).replace('.', ',')} m = ${String(curArea).replace('.', ',')} m²)!` : `Aktuell ${String(curX).replace('.', ',')} m × ${String(curB).replace('.', ',')} m = ${String(curArea).replace('.', ',')} m² – suche die allergrößte Fläche!`}
            </div>
          </div>
        `;
      } else if (f.kind === 'liter_pour') {
        const cups = Number(d.values[i]) || 0;
        const pct = Math.min(100, Math.round((cups / f.targetCups) * 100));
        const full = cups >= f.targetCups;
        html += `
          <div class="nb-visual bridge-box" style="margin-bottom:10px">
            <div class="cmp-lbl" id="literPourOut">Glaskrug: <b>${cups} / ${f.targetCups} Becher</b> (${cups * f.cupMl} ml)</div>
            <div class="err-track" style="height:22px;margin:6px 0"><i id="literPourFill" style="width:${pct}%;background:linear-gradient(90deg,#4ea8cc,#7fd0ec)"></i></div>
            <div class="wc-caption" id="literPourNote" style="margin-bottom:6px">
              ${full ? '✓ 1 voller Liter (1.000 ml)! Berechne damit jetzt die beiden Fragen unten.' : `Schöpfe ${f.cupMl}-ml-Becher in den 1-Liter-Krug, bis er voll ist!`}
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              <button type="button" class="flip-btn ${full ? 'on' : ''}" data-literpour-f="${i}" ${full ? 'disabled' : ''}>
                ${full ? '✓ 1-Liter-Krug voll (4 × 250 ml)' : `💧 +1 Becher (${f.cupMl} ml) eingießen`}
              </button>
              ${cups > 0 ? `<button type="button" class="mode-pill" data-literreset-f="${i}">Leeren</button>` : ''}
            </div>
          </div>
        `;
      } else if (f.kind === 'cuboid_layers') {
        const active = Number(d.values[i]) === 1;
        html += `
          <div class="nb-visual bridge-box" style="margin-bottom:10px">
            <svg viewBox="0 0 304 148" class="geo-svg" id="cuboidLayersSvg" aria-label="Quader aus Liter-Würfeln">
              ${this.renderCuboidLayersSvg(f.a, f.b, f.c, active)}
            </svg>
            <div class="wc-caption" id="cuboidLayersNote" style="margin:6px 0">
              ${active ? `Alle ${f.c} Schichten liegen übereinander! Zähle 1 Schicht (${f.a} × ${f.b}) und multipliziere mit ${f.c}.` : `Unten liegt 1 Schicht (${f.a} × ${f.b}). Tippe unten, um alle ${f.c} Schichten aufzustapeln!`}
            </div>
            <button type="button" class="flip-btn ${active ? 'on' : ''}" data-cublayers-f="${i}">
              ${active ? `✓ Alle ${f.c} Schichten aufgestapelt` : `🧱 ${f.c} Schichten aufstapeln`}
            </button>
          </div>
        `;
      } else if (f.kind === 'surface_net') {
        const active = Number(d.values[i]) === 1;
        html += `
          <div class="nb-visual bridge-box" style="margin-bottom:10px">
            <svg viewBox="0 0 304 152" class="geo-svg" id="surfaceNetSvg" aria-label="Quader Körpernetz">
              ${this.renderSurfaceNetSvg(f.a, f.b, f.c, active)}
            </svg>
            <div class="wc-caption" id="surfaceNetNote" style="margin:6px 0">
              ${active ? 'Alle 6 Flächen liegen flach vor dir! Addiere Boden + Deckel und die 4 Seitenwände.' : 'Tippe unten, um die Holzkiste in ihr 6-Flächen-Körpernetz aufzuklappen!'}
            </div>
            <button type="button" class="flip-btn ${active ? 'on' : ''}" data-surfnet-f="${i}">
              ${active ? '✓ Körpernetz aufgeklappt (6 Flächen)' : '📦 Holzkiste zum Netz aufklappen'}
            </button>
          </div>
        `;
      } else if (f.kind === 'step_trough') {
        const active = Number(d.values[i]) === 1;
        html += `
          <div class="nb-visual bridge-box" style="margin-bottom:10px">
            <svg viewBox="0 0 304 146" class="geo-svg" id="stepTroughSvg" aria-label="Stufen-Wassertrog in 2 Quader teilen">
              ${this.renderStepTroughSvg(f.a1, f.b1, f.c1, f.a2, f.b2, f.c2, active)}
            </svg>
            <div class="wc-caption" id="stepTroughNote" style="margin:6px 0">
              ${active ? 'Beide Quader sind getrennt! Berechne Teil 1 und Teil 2 getrennt und addiere sie.' : 'Tippe unten, um das Stufen-Becken sichtbar in 2 Quader zu zerlegen!'}
            </div>
            <button type="button" class="flip-btn ${active ? 'on' : ''}" data-steptrough-f="${i}">
              ${active ? '✓ In 2 Quader zerlegt' : '✂️ Stufen-Trog in 2 Quader zerlegen'}
            </button>
          </div>
        `;
      } else if (f.kind === 'cyl_fill') {
        const curH = Number(d.values[i]) || 0;
        const hit = curH === f.targetH;
        html += `
          <div class="nb-visual bridge-box" style="margin-bottom:10px">
            <svg viewBox="0 0 304 146" class="geo-svg" id="cylFillSvg" aria-label="Regenfass Füllstand">
              ${this.renderCylFillSvg(f.radiusDm, f.maxH, f.targetH, curH)}
            </svg>
            <label class="nb-slider-row">
              <span>Wasserstand h</span>
              <input type="range" id="nbCylRange" min="0" max="${f.maxH}" step="1" value="${curH}" data-cylfill-f="${i}">
              <output id="nbCylOut">h = ${curH} dm</output>
            </label>
            <div class="wc-caption" id="cylFillNote" style="margin-top:4px">
              ${hit ? `✓ Pegel h = ${curH} dm erreicht! Rechne jetzt Grundfläche G × Höhe h.` : `Schiebe den Wasserstand genau auf h = ${f.targetH} dm!`}
            </div>
          </div>
        `;
      } else if (f.kind === 'barrel_compare') {
        const active = Number(d.values[i]) === 1;
        html += `
          <div class="nb-visual bridge-box" style="margin-bottom:10px">
            <svg viewBox="0 0 304 148" class="geo-svg" id="barrelCmpSvg" aria-label="Zwei Regenfässer im Vergleich">
              ${this.renderBarrelCompareSvg(f.rA, f.hA, f.rB, f.hB, active)}
            </svg>
            <div class="wc-caption" id="barrelCmpNote" style="margin:6px 0">
              ${active ? 'Vergleiche r² · h beider Fässer! Achte darauf, wie stark der doppelte Radius wirkt.' : 'Tippe unten, um beide Regenfässer im richtigen Größenverhältnis nebeneinander zu stellen!'}
            </div>
            <button type="button" class="flip-btn ${active ? 'on' : ''}" data-barrelcmp-f="${i}">
              ${active ? '✓ Beide Fässer im Maßstab sichtbar' : '🔍 Beide Fässer nebeneinander messen'}
            </button>
          </div>
        `;
      } else if (f.kind === 'dual_trays') {
        const trayHtml = Array.from({ length: f.trays }, (_, ti) => {
          const offset = ti * f.slicesPerTray;
          const slices = Array.from({ length: f.slicesPerTray }, (_, si) => {
            const idx = offset + si;
            const on = d.picked.includes(idx);
            return `<button type="button" class="tray-slice-btn" data-tray-idx="${idx}" aria-pressed="${on}">1/${f.slicesPerTray}</button>`;
          }).join('');
          return `
            <div class="dual-tray-card">
              <div class="dt-head">Backblech ${ti + 1}</div>
              <div class="dt-grid" style="grid-template-columns:repeat(3,1fr)">${slices}</div>
            </div>
          `;
        }).join('');
        html += `
          <div class="dual-trays-wrap">
            <div class="dual-trays-row">${trayHtml}</div>
            <div class="wc-caption" id="nbTrayCount">Markiert: ${d.picked.length} von ${f.trays * f.slicesPerTray} Sechsteln</div>
          </div>
        `;
      } else if (f.kind === 'choices') {
        html += `<div class="choice-list">
          ${f.options.map((opt, j) =>
            `<button type="button" class="choice-btn" data-choice-f="${i}" data-choice-j="${j}" aria-pressed="${d.values[i] === j}">
               ${f.html ? opt : esc(opt)}
             </button>`
          ).join('')}
        </div>`;
      } else if (f.kind === 'fraction') {
        html += `<label class="nb-input-row">
          <span>${esc(f.label)}</span>
          <input type="text" id="nbIn${i}" class="nb-text-in" autocomplete="off" placeholder="${esc(f.placeholder || 'a/b')}" value="${esc(String(d.values[i] ?? ''))}">
        </label>`;
      } else {
        html += `<label class="nb-input-row">
          <span>${esc(f.label)}</span>
          <input type="text" inputmode="${f.allowNegative ? 'text' : 'decimal'}" id="nbIn${i}" class="nb-text-in" autocomplete="off" placeholder="${esc(f.placeholder || '?')}" value="${esc(String(d.values[i] ?? ''))}">
        </label>`;
      }
    });

    html += `<div id="nbHintBox"></div>`;

    this.renderShell({
      tag,
      title: task.title,
      crop: ch.step === 1
        ? (chapterId === 'ch06'
            ? { x: 65, y: 585, w: 660, h: 310 }
            : (chapterId === 'ch05' || chapterId === 'ch05b')
              ? { x: 1165, y: 515, w: 430, h: 325 }
              : chapterId === 'ch04'
                ? { x: 55, y: 310, w: 420, h: 315 }
                : chapterId === 'ch03'
                  ? { x: 200, y: 175, w: 390, h: 280 }
                  : (chapterId === 'ch02' || chapterId === 'ch02b') ? { x: 1010, y: 80, w: 460, h: 355 } : { x: 510, y: 150, w: 420, h: 270 })
        : undefined,
      html,
      actions: [
        { label: isExam ? 'Abgeben' : 'Prüfen', ico: '✓', style: 'primary', onClick: () => this.checkCurrentTask(chapterId, task, isExam, isReview) },
        ...(!isExam
          ? [
              {
                label: 'Tipp',
                ico: '🌰',
                style: 'soft' as const,
                onClick: () => {
                  d.hintsUsed = Math.min(3, d.hintsUsed + 1);
                  this.cb.onSave();
                  this.renderHints(task, d);
                  this.body.querySelector('#nbHintBox')?.scrollIntoView({ block: 'nearest' });
                }
              },
              {
                label: 'Skizzenbuch',
                ico: '✏️',
                style: 'soft' as const,
                onClick: () => {
                  d.usedNotebook = true;
                  this.cb.onSave();
                  this.openAlbum(() => this.openChapter(chapterId));
                }
              }
            ]
          : [])
      ]
    });

    this.bindWorkbenchEvents(chapterId, task, d, isExam, isReview);
    this.renderRefineGrid(task, d);
    this.renderHints(task, d);
  }

  private renderRefineGrid(task: TaskDef, d: TaskDraft): void {
    const f = task.fields[0];
    if (f.kind !== 'refine_cake') return;
    const grid = this.body.querySelector<HTMLElement>('#refineGrid');
    const rd = this.body.querySelector<HTMLElement>('#refineReadout');
    const out = this.body.querySelector<HTMLElement>('#nbRefineOut');
    if (!grid) return;

    const k = d.refineFactor;
    const newNum = f.baseNum * k;
    const newDen = f.baseDen * k;

    if (f.mode === 'bars') {
      grid.innerHTML = Array.from({ length: newDen }, (_, idx) => `<i class="${idx < newNum ? 'lit' : ''}"></i>`).join('');
      if (rd) rd.textContent = `Feiner geschnitten (× ${k}) – zähle die grünen und gesamten Stücke!`;
      if (out) out.textContent = `× ${k}`;
      return;
    }

    const cols = f.baseDen;
    const rows = k;
    grid.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;
    grid.style.gridTemplateRows = `repeat(${rows}, 1fr)`;
    const cells: string[] = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        cells.push(`<span class="wc-cake-cell ${c < f.baseNum ? 'lit' : ''}"></span>`);
      }
    }
    grid.innerHTML = cells.join('');
    if (rd) rd.textContent = `Schnitt × ${k} – zähle die grünen und gesamten Stücke!`;
    if (out) out.textContent = `× ${k}`;
  }

  private renderHints(task: TaskDef, d: TaskDraft): void {
    const hintBox = this.body.querySelector<HTMLElement>('#nbHintBox');
    if (!hintBox) return;
    if (d.hintsUsed > 0) {
      hintBox.innerHTML = `<div class="nb-hint">
        <b>🌰 Tipp ${d.hintsUsed} / 3:</b> ${esc(task.hints[d.hintsUsed - 1])}
      </div>`;
    } else {
      hintBox.innerHTML = '';
    }
  }

  private bindWorkbenchEvents(chapterId: ChapterId, task: TaskDef, d: TaskDraft, isExam: boolean, isReview: boolean): void {
    // Refine-cake slider
    this.body.querySelector<HTMLInputElement>('#nbRefineRange')?.addEventListener('input', e => {
      playSfx('slice');
      d.refineFactor = Number((e.target as HTMLInputElement).value);
      d.values[0] = d.refineFactor;
      this.renderRefineGrid(task, d);
      this.clearFeedback();
      this.cb.onSave();
    });

    // Interactive merge-bars (Kürzen) step buttons
    this.body.querySelectorAll<HTMLButtonElement>('[data-merge-f]').forEach(btn => {
      btn.addEventListener('click', () => {
        playSfx('slice');
        const fi = Number(btn.dataset.mergeF);
        const dv = Number(btn.dataset.mergeD);
        const f = task.fields[fi];
        if (!f || f.kind !== 'merge_bars') return;
        d.values[fi] = dv;
        const mNum = f.startNum / dv;
        const mDen = f.startDen / dv;
        this.body.querySelectorAll<HTMLButtonElement>(`[data-merge-f="${fi}"]`).forEach(b => {
          b.classList.toggle('on', Number(b.dataset.mergeD) === dv);
        });
        const bar = this.body.querySelector<HTMLElement>('#mergeBar');
        const rd = this.body.querySelector<HTMLElement>('#mergeReadout');
        if (bar) {
          bar.innerHTML = Array.from({ length: mDen }, (_, k) => `<i class="${k < mNum ? 'lit' : ''}"></i>`).join('');
        }
        if (rd) {
          rd.textContent = `Zusammengefasst (÷ ${dv}) – lies den Bruch am Balken ab!`;
        }
        this.clearFeedback();
        this.cb.onSave();
      });
    });

    // Interactive repeat_bars (+1 / -1 Blech)
    this.body.querySelectorAll<HTMLButtonElement>('[data-rep-f]').forEach(btn => {
      btn.addEventListener('click', () => {
        playSfx('slice');
        const fi = Number(btn.dataset.repF);
        const delta = Number(btn.dataset.repDelta);
        const f = task.fields[fi];
        if (!f || f.kind !== 'repeat_bars') return;
        const cur = Math.max(1, Number(d.values[fi]) || 1);
        const next = Math.max(1, Math.min(f.maxCount, cur + delta));
        d.values[fi] = next;
        const unit = f.unitLabel || 'Blech';
        const stack = this.body.querySelector<HTMLElement>('#repeatStack');
        const rd = this.body.querySelector<HTMLElement>('#repeatReadout');
        if (stack) {
          stack.innerHTML = Array.from({ length: next }, (_, r) => `
            <div class="cmp-row">
              <div class="cmp-lbl">${esc(unit)} ${r + 1} (${f.baseNum}/${f.baseDen})</div>
              <div class="cmp-bar">${Array.from({ length: f.baseDen }, (_, k) => `<i class="${k < f.baseNum ? 'lit' : ''}"></i>`).join('')}</div>
            </div>
          `).join('');
        }
        if (rd) {
          rd.textContent = `${next} × ${f.baseNum}/${f.baseDen} – zähle alle grünen Stücke zusammen!`;
        }
        this.clearFeedback();
        this.cb.onSave();
      });
    });

    // Interactive area_mul (2D slice toggle)
    this.body.querySelectorAll<HTMLButtonElement>('[data-areamul-f]').forEach(btn => {
      btn.addEventListener('click', () => {
        playSfx('slice');
        const fi = Number(btn.dataset.areamulF);
        const f = task.fields[fi];
        if (!f || f.kind !== 'area_mul') return;
        const sliced = Number(d.values[fi]) === 1 ? 0 : 1;
        d.values[fi] = sliced;
        const rows = sliced ? f.aDen : 1;
        const grid = this.body.querySelector<HTMLElement>('#areaMulGrid');
        const rd = this.body.querySelector<HTMLElement>('#areaMulReadout');
        if (grid) {
          grid.style.gridTemplateRows = `repeat(${rows},1fr)`;
          const cells: string[] = [];
          for (let r = 0; r < rows; r++) {
            for (let c = 0; c < f.bDen; c++) {
              const inC = c < f.bNum;
              const inR = Boolean(sliced) && r < f.aNum;
              const cls = inR && inC ? 'both' : inC ? 'col' : inR ? 'row' : '';
              cells.push(`<span class="mul-cell ${cls}"></span>`);
            }
          }
          grid.innerHTML = cells.join('');
        }
        if (rd) {
          rd.textContent = sliced
            ? 'Halbiert! Zähle die doppelt grünen Felder und alle Felder im Gitter.'
            : `${f.bNum} von ${f.bDen} Streifen markiert – noch nicht halbiert`;
        }
        btn.classList.toggle('on', Boolean(sliced));
        btn.textContent = sliced ? '✓ Waagerecht halbiert (× 1/2 aktiv)' : '✂️ Waagerecht halbieren (× 1/2)';
        this.clearFeedback();
        this.cb.onSave();
      });
    });

    // Interactive pour_cups (Division measuring cups)
    this.body.querySelectorAll<HTMLButtonElement>('[data-pour-f]').forEach(btn => {
      btn.addEventListener('click', () => {
        playSfx('slice');
        const fi = Number(btn.dataset.pourF);
        const delta = Number(btn.dataset.pourDelta);
        const f = task.fields[fi];
        if (!f || f.kind !== 'pour_cups') return;
        const cur = Number(d.values[fi]) || 0;
        const next = Math.max(0, Math.min(f.targetCups, cur + delta));
        d.values[fi] = next;
        const rem = Math.max(0, f.targetCups - next);
        const jugLbl = this.body.querySelector<HTMLElement>('#pourJugLbl');
        const jugBar = this.body.querySelector<HTMLElement>('#pourJugBar');
        const cupLbl = this.body.querySelector<HTMLElement>('#pourCupLbl');
        const cupRow = this.body.querySelector<HTMLElement>('#pourCupRow');
        if (jugLbl) jugLbl.textContent = `Im Krug (Start: ${f.totalNum}/${f.totalDen} L)${rem === 0 ? ' – Krug ist leer!' : ''}`;
        if (jugBar) jugBar.innerHTML = Array.from({ length: f.targetCups }, (_, k) => `<i class="${k < rem ? 'amber' : ''}"></i>`).join('');
        if (cupLbl) cupLbl.textContent = `Abgefüllte Becher (je ${f.cupNum}/${f.cupDen} L) – zähle die vollen Becher!`;
        if (cupRow) {
          cupRow.innerHTML = Array.from({ length: f.targetCups }, (_, k) => `<span class="cup-pill ${k < next ? 'filled' : ''}">${k < next ? `${f.cupNum}/${f.cupDen}` : '·'}</span>`).join('');
        }
        this.clearFeedback();
        this.cb.onSave();
      });
    });

    // Interactive div_flip (Reciprocal button)
    this.body.querySelectorAll<HTMLButtonElement>('[data-divflip-f]').forEach(btn => {
      btn.addEventListener('click', () => {
        playSfx('slice');
        const fi = Number(btn.dataset.divflipF);
        const f = task.fields[fi];
        if (!f || f.kind !== 'div_flip') return;
        const flipped = Number(d.values[fi]) === 1 ? 0 : 1;
        d.values[fi] = flipped;
        const eq = this.body.querySelector<HTMLElement>('#divFlipEq');
        const note = this.body.querySelector<HTMLElement>('#divFlipNote');
        if (eq) {
          eq.innerHTML = `
            <span class="frac"><span>${f.aNum}</span><span>${f.aDen}</span></span>
            <span class="ba-eq">${flipped ? '×' : '÷'}</span>
            <span class="frac ${flipped ? 'flipped-frac' : ''}"><span>${flipped ? f.bDen : f.bNum}</span><span>${flipped ? f.bNum : f.bDen}</span></span>
            ${flipped ? '<span class="ba-eq">=</span><span class="frac"><span>?</span><span>?</span></span>' : ''}
          `;
        }
        if (note) {
          note.textContent = flipped
            ? 'Kehrwert aktiv! Multipliziere jetzt Zähler × Zähler sowie Nenner × Nenner und kürze.'
            : 'Tippe unten auf den Button, um den 2. Bruch umzudrehen!';
        }
        btn.classList.toggle('on', Boolean(flipped));
        btn.textContent = flipped ? '✓ Kehrwert gebildet (÷ → × umgedreht)' : '↻ Kehrwert bilden (2. Bruch umdrehen)';
        this.clearFeedback();
        this.cb.onSave();
      });
    });

    // Chapter 2: Interactive rect_grid (Area tiles / Perimeter rope)
    this.body.querySelectorAll<HTMLButtonElement>('[data-rectgrid-f]').forEach(btn => {
      btn.addEventListener('click', () => {
        playSfx('slice');
        const fi = Number(btn.dataset.rectgridF);
        const f = task.fields[fi];
        if (!f || f.kind !== 'rect_grid') return;
        const active = Number(d.values[fi]) === 1 ? 0 : 1;
        d.values[fi] = active;
        const isArea = f.mode === 'area';
        const stage = this.body.querySelector<HTMLElement>('#rectGridStage');
        const note = this.body.querySelector<HTMLElement>('#rectGridNote');
        if (stage) {
          stage.classList.toggle('rope-on', !isArea && Boolean(active));
          if (isArea) {
            stage.innerHTML = Array.from({ length: f.w * f.h }, () =>
              `<span class="rg-tile ${active ? 'filled' : ''}">${active ? '1 m²' : ''}</span>`
            ).join('');
          }
        }
        if (note) {
          note.textContent = active
            ? (isArea ? 'Matten liegen aus! Zähle oder rechne alle 1-m²-Felder innen.' : 'Sicherheitsseil gespannt! Rechne alle 4 Außenkanten zusammen.')
            : (isArea ? 'Tippe unten, um den Boden mit 1-m²-Matten auszulegen.' : 'Tippe unten, um das Seil rund um die Plattform zu spannen.');
        }
        btn.classList.toggle('on', Boolean(active));
        btn.textContent = active
          ? (isArea ? '✓ 1-m²-Matten ausgelegt' : '✓ Sicherheitsseil rundherum gespannt')
          : (isArea ? '🟩 1-m²-Matten auslegen' : '🪢 Seil rundherum spannen');
        this.clearFeedback();
        this.cb.onSave();
      });
    });

    // Chapter 2: Interactive lshape_cut (Split L-terrace into 2 rectangles)
    this.body.querySelectorAll<HTMLButtonElement>('[data-lcut-f]').forEach(btn => {
      btn.addEventListener('click', () => {
        playSfx('slice');
        const fi = Number(btn.dataset.lcutF);
        const f = task.fields[fi];
        if (!f || f.kind !== 'lshape_cut') return;
        const cutMode = Number(d.values[fi]) === 1 ? 0 : 1;
        d.values[fi] = cutMode;
        const svg = this.body.querySelector<SVGSVGElement>('#lshapeSvg');
        const note = this.body.querySelector<HTMLElement>('#lshapeNote');
        if (svg) {
          const inner = cutMode === 0
            ? `<path d="M 42 18 H 170 V 74 H 234 V 134 H 42 Z" fill="#efe3c4" stroke="#6c4b2b" stroke-width="2.5"/>`
            : `<rect x="42" y="18" width="128" height="56" fill="#d9ebd6" stroke="#376947" stroke-width="2.2"/>
               <rect x="42" y="74" width="192" height="60" fill="#f7e1ad" stroke="#8a5f26" stroke-width="2.2"/>
               <line x1="42" y1="74" x2="170" y2="74" stroke="#b84a27" stroke-width="2.4" stroke-dasharray="5,4"/>
               <text x="106" y="50" text-anchor="middle" font-size="11.5" font-weight="800" fill="#234d30">Teil A: ${f.totalW - f.cutW} m × ${f.cutH} m</text>
               <text x="138" y="108" text-anchor="middle" font-size="11.5" font-weight="800" fill="#5e3d12">Teil B: ${f.totalW} m × ${f.totalH - f.cutH} m</text>`;
          svg.innerHTML = `
            ${inner}
            <text x="106" y="13" text-anchor="middle" font-size="12" font-weight="800" fill="#3a2617">${f.totalW - f.cutW} m</text>
            <text x="34" y="78" text-anchor="end" font-size="12" font-weight="800" fill="#3a2617">${f.totalH} m</text>
            <text x="138" y="150" text-anchor="middle" font-size="12" font-weight="800" fill="#3a2617">${f.totalW} m</text>
            <text x="242" y="108" text-anchor="start" font-size="12" font-weight="800" fill="#3a2617">${f.totalH - f.cutH} m</text>
          `;
        }
        if (note) {
          note.textContent = cutMode
            ? 'Jetzt siehst du Teil A und Teil B – berechne beide Flächen und addiere sie!'
            : 'Tippe unten, um das L in zwei einfache Rechtecke zu teilen!';
        }
        btn.classList.toggle('on', Boolean(cutMode));
        btn.textContent = cutMode ? '✓ L-Terrasse in Teil A & Teil B geteilt' : '✂️ L-Terrasse in 2 Rechtecke teilen';
        this.clearFeedback();
        this.cb.onSave();
      });
    });

    // Chapter 2: Interactive tri_fold (Double triangle into rectangle)
    this.body.querySelectorAll<HTMLButtonElement>('[data-trifold-f]').forEach(btn => {
      btn.addEventListener('click', () => {
        playSfx('slice');
        const fi = Number(btn.dataset.trifoldF);
        const f = task.fields[fi];
        if (!f || f.kind !== 'tri_fold') return;
        const doubled = Number(d.values[fi]) === 1 ? 0 : 1;
        d.values[fi] = doubled;
        const svg = this.body.querySelector<SVGSVGElement>('#triFoldSvg');
        const note = this.body.querySelector<HTMLElement>('#triFoldNote');
        if (svg) {
          svg.innerHTML = `
            ${doubled ? `<polygon points="68,22 252,22 252,102" fill="rgba(232,184,90,0.48)" stroke="#9a6820" stroke-width="2" stroke-dasharray="5,4"/>` : ''}
            <polygon points="68,22 68,102 252,102" fill="#d8ebd5" stroke="#366b47" stroke-width="2.5"/>
            <rect x="68" y="90" width="12" height="12" fill="none" stroke="#366b47" stroke-width="1.8"/>
            <text x="160" y="119" text-anchor="middle" font-size="12.5" font-weight="800" fill="#3a2617">Grundseite g = ${f.base} m</text>
            <text x="58" y="66" text-anchor="end" font-size="12.5" font-weight="800" fill="#b84a27">h = ${f.height} m</text>
            ${doubled ? '<text x="198" y="54" text-anchor="middle" font-size="11" font-weight="800" fill="#7a4f12">2. Dreieck (Kopie)</text>' : ''}
          `;
        }
        if (note) {
          note.textContent = doubled
            ? 'Zwei gleiche Dreiecke ergeben genau ein ganzes Rechteck – ein Dreieck ist genau die Hälfte!'
            : 'Tippe unten, um ein zweites gleiches Dreieck anzulegen!';
        }
        btn.classList.toggle('on', Boolean(doubled));
        btn.textContent = doubled ? '✓ Zum Rechteck verdoppelt (Dreieck = Hälfte)' : '↻ Zweites Dreieck anlegen (zum Rechteck)';
        this.clearFeedback();
        this.cb.onSave();
      });
    });

    // Chapter 2B: Interactive para_shear (Cut corner triangle & move to form rectangle)
    this.body.querySelectorAll<HTMLButtonElement>('[data-parashear-f]').forEach(btn => {
      btn.addEventListener('click', () => {
        playSfx('slice');
        const fi = Number(btn.dataset.parashearF);
        const f = task.fields[fi];
        if (!f || f.kind !== 'para_shear') return;
        const sheared = Number(d.values[fi]) === 1 ? 0 : 1;
        d.values[fi] = sheared;
        const svg = this.body.querySelector<SVGSVGElement>('#paraShearSvg');
        const note = this.body.querySelector<HTMLElement>('#paraShearNote');
        if (svg) {
          svg.innerHTML = sheared
            ? `<polygon points="62,102 102,102 102,24" fill="none" stroke="#9e8767" stroke-width="1.5" stroke-dasharray="4,3"/>
               <polygon points="102,24 262,24 222,102 102,102" fill="#d8ebd5" stroke="#366b47" stroke-width="2.5"/>
               <polygon points="222,102 262,102 262,24" fill="rgba(232,184,90,0.58)" stroke="#9a6820" stroke-width="2" stroke-dasharray="5,4"/>
               <rect x="102" y="90" width="12" height="12" fill="none" stroke="#366b47" stroke-width="1.8"/>
               <text x="182" y="121" text-anchor="middle" font-size="12.5" font-weight="800" fill="#3a2617">Grundseite g = ${f.base} m</text>
               <text x="94" y="66" text-anchor="end" font-size="12.5" font-weight="800" fill="#b84a27">h = ${f.height} m</text>`
            : `<polygon points="62,102 222,102 262,24 102,24" fill="#d8ebd5" stroke="#366b47" stroke-width="2.5"/>
               <line x1="102" y1="24" x2="102" y2="102" stroke="#c0522b" stroke-width="2.2" stroke-dasharray="5,4"/>
               <rect x="102" y="90" width="12" height="12" fill="none" stroke="#c0522b" stroke-width="1.8"/>
               <text x="142" y="121" text-anchor="middle" font-size="12.5" font-weight="800" fill="#3a2617">Grundseite g = ${f.base} m</text>
               <text x="110" y="66" text-anchor="start" font-size="12.5" font-weight="800" fill="#b84a27">h = ${f.height} m</text>`;
        }
        if (note) {
          note.textContent = sheared
            ? 'Das linke Dreieck passt rechts exakt hinein — es entsteht ein ganz normales g × h-Rechteck!'
            : 'Tippe unten, um das linke Dreieck entlang der Höhe abzuschneiden und rechts anzulegen!';
        }
        btn.classList.toggle('on', Boolean(sheared));
        btn.textContent = sheared ? '✓ Zum Rechteck verschoben (A = g · h)' : '✂️ Ecke abschneiden & rüberschieben';
        this.clearFeedback();
        this.cb.onSave();
      });
    });

    // Chapter 2B: Interactive kite_box (Bounding rectangle e x f around kite)
    this.body.querySelectorAll<HTMLButtonElement>('[data-kitebox-f]').forEach(btn => {
      btn.addEventListener('click', () => {
        playSfx('slice');
        const fi = Number(btn.dataset.kiteboxF);
        const f = task.fields[fi];
        if (!f || f.kind !== 'kite_box') return;
        const boxed = Number(d.values[fi]) === 1 ? 0 : 1;
        d.values[fi] = boxed;
        const svg = this.body.querySelector<SVGSVGElement>('#kiteBoxSvg');
        const note = this.body.querySelector<HTMLElement>('#kiteBoxNote');
        if (svg) {
          svg.innerHTML = `
            ${boxed ? `<rect x="76" y="18" width="168" height="96" fill="rgba(232,184,90,0.34)" stroke="#9a6820" stroke-width="2" stroke-dasharray="5,4"/>` : ''}
            <polygon points="160,18 244,52 160,114 76,52" fill="#d8ebd5" stroke="#366b47" stroke-width="2.5"/>
            <line x1="160" y1="18" x2="160" y2="114" stroke="#c0522b" stroke-width="2" stroke-dasharray="5,4"/>
            <line x1="76" y1="52" x2="244" y2="52" stroke="#c0522b" stroke-width="2" stroke-dasharray="5,4"/>
            <rect x="160" y="52" width="10" height="10" fill="none" stroke="#c0522b" stroke-width="1.6"/>
            <text x="166" y="88" text-anchor="start" font-size="11.5" font-weight="800" fill="#b84a27">e = ${f.e} cm</text>
            <text x="202" y="45" text-anchor="middle" font-size="11.5" font-weight="800" fill="#b84a27">f = ${f.f} cm</text>
          `;
        }
        if (note) {
          note.textContent = boxed
            ? 'In jedem der 4 Viertel füllt der Drachen exakt die Hälfte — zusammen genau (e · f) ÷ 2!'
            : 'Tippe unten, um das e × f-Rechteck um den Winddrachen aufzuklappen!';
        }
        btn.classList.toggle('on', Boolean(boxed));
        btn.textContent = boxed ? '✓ Umgebungs-Rechteck aktiv (Drachen = Hälfte)' : '📦 Rechteck um den Drachen zeigen';
        this.clearFeedback();
        this.cb.onSave();
      });
    });

    // Chapter 2: Interactive scale_ruler slider
    this.body.querySelector<HTMLInputElement>('#nbRulerRange')?.addEventListener('input', e => {
      playSfx('slice');
      const inp = e.target as HTMLInputElement;
      const fi = Number(inp.dataset.rulerF);
      const f = task.fields[fi];
      if (!f || f.kind !== 'scale_ruler') return;
      const curCm = Number(inp.value);
      d.values[fi] = curCm;
      const out = this.body.querySelector<HTMLElement>('#nbRulerOut');
      const bar = this.body.querySelector<HTMLElement>('#scaleRulerBar');
      if (out) out.textContent = `${curCm} cm`;
      if (bar) {
        bar.innerHTML = Array.from({ length: f.maxCm }, (_, k) => `<span class="${k < curCm ? 'lit' : ''}">${k + 1}</span>`).join('');
      }
      this.clearFeedback();
      this.cb.onSave();
    });

    // Chapter 3: Interactive pct_grid (10x10 Hundertertafel)
    this.body.querySelectorAll<HTMLButtonElement>('[data-pctgrid-f]').forEach(btn => {
      btn.addEventListener('click', () => {
        playSfx('slice');
        const fi = Number(btn.dataset.pctgridF);
        const f = task.fields[fi];
        if (!f || f.kind !== 'pct_grid') return;
        const active = Number(d.values[fi]) === 1 ? 0 : 1;
        d.values[fi] = active;
        const grid = this.body.querySelector<HTMLElement>('#pctHundredGrid');
        const note = this.body.querySelector<HTMLElement>('#pctHundredNote');
        if (grid) {
          const cells: string[] = [];
          for (let r = 0; r < 10; r++) {
            for (let c = 0; c < 10; c++) {
              const lit = Boolean(active) && (f.litCount === 25 ? (r < 5 && c < 5) : (r * 10 + c < f.litCount));
              cells.push(`<i class="${lit ? 'lit' : ''}"></i>`);
            }
          }
          grid.innerHTML = cells.join('');
        }
        if (note) {
          note.textContent = active
            ? 'Markiert! Zähle die grünen Felder von allen 100 Feldern der Tafel.'
            : `Tippe unten, um genau ${f.fracLabel} der Hundertertafel einzufärben!`;
        }
        btn.classList.toggle('on', Boolean(active));
        btn.textContent = active ? `✓ ${f.fracLabel} der Tafel markiert` : `🟩 ${f.fracLabel} der Tafel markieren`;
        this.clearFeedback();
        this.cb.onSave();
      });
    });

    // Chapter 3: Interactive pct_bar slider (10%-segments, ZERO Euro spoiler!)
    this.body.querySelector<HTMLInputElement>('#nbPctRange')?.addEventListener('input', e => {
      playSfx('slice');
      const inp = e.target as HTMLInputElement;
      const fi = Number(inp.dataset.pctbarF);
      const f = task.fields[fi];
      if (!f || f.kind !== 'pct_bar') return;
      const curPct = Number(inp.value);
      d.values[fi] = curPct;
      const litSegs = Math.round(curPct / 10);
      const out = this.body.querySelector<HTMLElement>('#nbPctOut');
      const track = this.body.querySelector<HTMLElement>('#pctBarTrack');
      if (out) out.textContent = `${curPct} %`;
      if (track) {
        track.innerHTML = Array.from({ length: 10 }, (_, k) => `<i class="${k < litSegs ? 'lit' : ''}"></i>`).join('');
      }
      this.clearFeedback();
      this.cb.onSave();
    });

    // Chapter 3: Interactive discount_bar toggle
    this.body.querySelectorAll<HTMLButtonElement>('[data-discbar-f]').forEach(btn => {
      btn.addEventListener('click', () => {
        playSfx('slice');
        const fi = Number(btn.dataset.discbarF);
        const f = task.fields[fi];
        if (!f || f.kind !== 'discount_bar') return;
        const active = Number(d.values[fi]) === 1 ? 0 : 1;
        d.values[fi] = active;
        const keepPct = 100 - f.discountPct;
        const stage = this.body.querySelector<HTMLElement>('#discBarStage');
        const note = this.body.querySelector<HTMLElement>('#discBarNote');
        if (stage) {
          stage.innerHTML = active
            ? `<span class="disc-keep" style="width:${keepPct}%">Bleibt (${keepPct} %)</span><span class="disc-cut" style="width:${f.discountPct}%">−${f.discountPct} %</span>`
            : `<span class="disc-keep" style="width:100%">Alter Preis: ${esc(f.baseLabel)} (100 %)</span>`;
        }
        if (note) {
          note.textContent = active
            ? 'Rabatt abgezogen! Berechne zuerst die Ersparnis und dann den neuen Preis.'
            : 'Tippe unten, um den Rabatt sichtbar vom Preis-Balken abzuschneiden!';
        }
        btn.classList.toggle('on', Boolean(active));
        btn.textContent = active ? `✓ ${f.discountPct} % Rabatt abgeschnitten` : `✂️ ${f.discountPct} % Rabatt abziehen`;
        this.clearFeedback();
        this.cb.onSave();
      });
    });

    // Chapter 3: Interactive dreisatz_table toggle
    this.body.querySelectorAll<HTMLButtonElement>('[data-ds-f]').forEach(btn => {
      btn.addEventListener('click', () => {
        playSfx('slice');
        const fi = Number(btn.dataset.dsF);
        const f = task.fields[fi];
        if (!f || f.kind !== 'dreisatz_table') return;
        const active = Number(d.values[fi]) === 1 ? 0 : 1;
        d.values[fi] = active;
        const stage = this.body.querySelector<HTMLElement>('#dsTableStage');
        const note = this.body.querySelector<HTMLElement>('#dsTableNote');
        if (stage) {
          stage.innerHTML = `
            <div class="ds-row"><span>${f.fromCount} ${esc(f.unitLeft)}</span><span>⟶</span><span>${esc(f.fromVal)}</span></div>
            ${active
              ? `<div class="ds-step-arrows"><span>↓ ÷ ${f.fromCount}</span><span>↓ ÷ ${f.fromCount}</span></div>
                 <div class="ds-row mid"><span>1 Einheit</span><span>⟶</span><span>? €</span></div>
                 <div class="ds-step-arrows"><span>↓ × ${f.toCount}</span><span>↓ × ${f.toCount}</span></div>
                 <div class="ds-row"><span>${f.toCount} ${esc(f.unitLeft)}</span><span>⟶</span><span>? €</span></div>`
              : ''}
          `;
        }
        if (note) {
          note.textContent = active
            ? `Rechne erst ÷ ${f.fromCount} (für 1 Einheit) und danach × ${f.toCount}!`
            : 'Tippe unten, um den Dreisatz-Weg über die 1 aufzuklappen!';
        }
        btn.classList.toggle('on', Boolean(active));
        btn.textContent = active
          ? `✓ Über 1 aufgeklappt (÷ ${f.fromCount}, dann × ${f.toCount})`
          : `↓ Auf 1 umrechnen (÷ ${f.fromCount}, dann × ${f.toCount})`;
        this.clearFeedback();
        this.cb.onSave();
      });
    });

    // Chapter 4: Interactive bar_chart_build
    this.body.querySelectorAll<HTMLButtonElement>('[data-barchart-f]').forEach(btn => {
      btn.addEventListener('click', () => {
        playSfx('slice');
        const fi = Number(btn.dataset.barchartF);
        const f = task.fields[fi];
        if (!f || f.kind !== 'bar_chart_build') return;
        const active = Number(d.values[fi]) === 1 ? 0 : 1;
        d.values[fi] = active;
        const maxV = Math.max(...f.bars.map(b => b.value), 1);
        const stage = this.body.querySelector<HTMLElement>('#barChartStage');
        const note = this.body.querySelector<HTMLElement>('#barChartNote');
        if (stage) {
          stage.innerHTML = f.bars.map(b => {
            const pct = active ? Math.round((b.value / maxV) * 100) : 6;
            return `
              <div class="stat-bar-col">
                <span class="stat-bar-val">${active ? b.value : '·'}</span>
                <div class="stat-bar-track"><i style="height:${pct}%;background:${b.color}"></i></div>
                <small>${esc(b.label)}</small>
              </div>
            `;
          }).join('');
        }
        if (note) {
          note.textContent = active
            ? 'Säulen stehen! Addiere alle Höhen für die Gesamtzahl und vergleiche Sonne mit Regen.'
            : 'Tippe unten, um die 4 Wettersäulen im Diagramm aufzustellen!';
        }
        btn.classList.toggle('on', Boolean(active));
        btn.textContent = active ? '✓ Wettersäulen aufgestellt' : '📊 Säulen aufstellen';
        this.clearFeedback();
        this.cb.onSave();
      });
    });

    // Chapter 4: Interactive mean_stacks (Visual equal distribution — ZERO number spoiler!)
    this.body.querySelectorAll<HTMLButtonElement>('[data-meanstacks-f]').forEach(btn => {
      btn.addEventListener('click', () => {
        playSfx('slice');
        const fi = Number(btn.dataset.meanstacksF);
        const f = task.fields[fi];
        if (!f || f.kind !== 'mean_stacks') return;
        const active = Number(d.values[fi]) === 1 ? 0 : 1;
        d.values[fi] = active;
        const avg = Math.round(f.counts.reduce((a, b) => a + b, 0) / f.counts.length);
        const shown = active ? f.counts.map(() => avg) : f.counts;
        const stage = this.body.querySelector<HTMLElement>('#meanStacksStage');
        const note = this.body.querySelector<HTMLElement>('#meanStacksNote');
        if (stage) {
          stage.innerHTML = shown.map((cnt, idx) => `
            <div class="mean-col">
              <div class="mean-pips">${Array.from({ length: cnt }, () => '<i class="nut-pip"></i>').join('')}</div>
              <small>${esc(f.labels[idx])}${active ? '' : ` (${cnt})`}</small>
            </div>
          `).join('');
        }
        if (note) {
          note.textContent = active
            ? 'Alle 4 Körbe sind jetzt gleich hoch! Zähle die Kastanien in einem Korb.'
            : 'Tippe unten, um die Kastanien gerecht auf alle 4 Körbe zu verteilen!';
        }
        btn.classList.toggle('on', Boolean(active));
        btn.textContent = active ? '✓ Gerecht auf alle 4 Körbe verteilt' : '⚖️ Gerecht auf alle 4 Körbe verteilen';
        this.clearFeedback();
        this.cb.onSave();
      });
    });

    // Chapter 4: Interactive median_sorter (Sort cards in ascending order)
    this.body.querySelectorAll<HTMLButtonElement>('[data-mediansort-f]').forEach(btn => {
      btn.addEventListener('click', () => {
        playSfx('slice');
        const fi = Number(btn.dataset.mediansortF);
        const f = task.fields[fi];
        if (!f || f.kind !== 'median_sorter') return;
        const active = Number(d.values[fi]) === 1 ? 0 : 1;
        d.values[fi] = active;
        const list = active ? [...f.values].sort((a, b) => a - b) : f.values;
        const midIdx = Math.floor(list.length / 2);
        const stage = this.body.querySelector<HTMLElement>('#medianSortStage');
        const note = this.body.querySelector<HTMLElement>('#medianSortNote');
        if (stage) {
          stage.innerHTML = list.map((val, idx) =>
            `<span class="stat-card ${active && idx === midIdx ? 'mid' : ''}">${val}<small>${active && idx === midIdx ? 'Mitte' : ''}</small></span>`
          ).join('');
        }
        if (note) {
          note.textContent = active
            ? 'Geordnet von klein nach groß! Lies jetzt den mittleren Wert ab.'
            : 'Noch unsortiert! Tippe unten, um die Werte der Größe nach zu ordnen.';
        }
        btn.classList.toggle('on', Boolean(active));
        btn.textContent = active ? '✓ Der Größe nach geordnet' : '↕️ Der Größe nach ordnen';
        this.clearFeedback();
        this.cb.onSave();
      });
    });

    // Chapter 4: Interactive prob_urn (Open chestnut cloth pouch)
    this.body.querySelectorAll<HTMLButtonElement>('[data-proburn-f]').forEach(btn => {
      btn.addEventListener('click', () => {
        playSfx('slice');
        const fi = Number(btn.dataset.proburnF);
        const f = task.fields[fi];
        if (!f || f.kind !== 'prob_urn') return;
        const active = Number(d.values[fi]) === 1 ? 0 : 1;
        d.values[fi] = active;
        const stage = this.body.querySelector<HTMLElement>('#probUrnStage');
        const note = this.body.querySelector<HTMLElement>('#probUrnNote');
        if (stage) {
          stage.innerHTML = active
            ? [
                ...Array.from({ length: f.gold }, () => '<span class="urn-nut gold" title="Gold">★</span>'),
                ...Array.from({ length: f.brown }, () => '<span class="urn-nut brown" title="Braun">●</span>')
              ].join('')
            : '<div class="urn-closed">🎒 Stoffbeutel noch geschlossen</div>';
        }
        if (note) {
          note.textContent = active
            ? `Zähle günstige (${f.goldLabel} ★) und alle Kastanien zusammen!`
            : 'Tippe unten, um in den Stoffbeutel zu schauen!';
        }
        btn.classList.toggle('on', Boolean(active));
        btn.textContent = active ? '✓ Alle Kastanien auf dem Tuch sichtbar' : '👀 In den Beutel schauen';
        this.clearFeedback();
        this.cb.onSave();
      });
    });

    // Chapter 4: Interactive prob_tree (Expand 2-stage probability tree)
    this.body.querySelectorAll<HTMLButtonElement>('[data-probtree-f]').forEach(btn => {
      btn.addEventListener('click', () => {
        playSfx('slice');
        const fi = Number(btn.dataset.probtreeF);
        const f = task.fields[fi];
        if (!f || f.kind !== 'prob_tree') return;
        const active = Number(d.values[fi]) === 1 ? 0 : 1;
        d.values[fi] = active;
        const svg = this.body.querySelector<SVGSVGElement>('#probTreeSvg');
        const note = this.body.querySelector<HTMLElement>('#probTreeNote');
        if (svg) {
          svg.innerHTML = `
            <circle cx="24" cy="64" r="6" fill="#5b3e20"/>
            <line x1="30" y1="62" x2="122" y2="32" stroke="#c84f36" stroke-width="2.5"/>
            <line x1="30" y1="66" x2="122" y2="96" stroke="#4f855e" stroke-width="2.2"/>
            <text x="72" y="40" text-anchor="middle" font-size="11.5" font-weight="800" fill="#a8331c">${esc(f.aFrac)}</text>
            <text x="72" y="96" text-anchor="middle" font-size="11.5" font-weight="800" fill="#2f6640">${esc(f.bFrac)}</text>
            <rect x="116" y="21" width="46" height="22" rx="6" fill="#fbe4dc" stroke="#c84f36" stroke-width="1.8"/>
            <text x="139" y="36" text-anchor="middle" font-size="11" font-weight="800" fill="#8f2410">${esc(f.aLabel)}</text>
            <rect x="116" y="85" width="46" height="22" rx="6" fill="#e2f2e4" stroke="#4f855e" stroke-width="1.8"/>
            <text x="139" y="100" text-anchor="middle" font-size="11" font-weight="800" fill="#245434">${esc(f.bLabel)}</text>
            ${active
              ? `<line x1="162" y1="28" x2="236" y2="16" stroke="#c84f36" stroke-width="2.5"/>
                 <line x1="162" y1="36" x2="236" y2="52" stroke="#4f855e" stroke-width="1.8"/>
                 <line x1="162" y1="92" x2="236" y2="80" stroke="#c84f36" stroke-width="1.8"/>
                 <line x1="162" y1="100" x2="236" y2="114" stroke="#4f855e" stroke-width="1.8"/>
                 <text x="198" y="15" text-anchor="middle" font-size="11" font-weight="800" fill="#a8331c">${esc(f.aFrac)}</text>
                 <text x="198" y="54" text-anchor="middle" font-size="10.5" font-weight="700" fill="#2f6640">${esc(f.bFrac)}</text>
                 <text x="198" y="81" text-anchor="middle" font-size="10.5" font-weight="700" fill="#a8331c">${esc(f.aFrac)}</text>
                 <text x="198" y="117" text-anchor="middle" font-size="10.5" font-weight="700" fill="#2f6640">${esc(f.bFrac)}</text>
                 <rect x="236" y="6" width="58" height="20" rx="5" fill="#fbe4dc" stroke="#c84f36" stroke-width="1.8"/>
                 <text x="265" y="20" text-anchor="middle" font-size="10.5" font-weight="800" fill="#8f2410">Rot, Rot</text>
                 <text x="265" y="55" text-anchor="middle" font-size="10" font-weight="700" fill="#5c4328">Rot, Grün</text>
                 <text x="265" y="83" text-anchor="middle" font-size="10" font-weight="700" fill="#5c4328">Grün, Rot</text>
                 <text x="265" y="116" text-anchor="middle" font-size="10" font-weight="700" fill="#5c4328">Grün, Grün</text>`
              : '<text x="225" y="68" text-anchor="middle" font-size="11.5" font-weight="700" fill="#7c5d39">2. Zug noch zu…</text>'}
          `;
        }
        if (note) {
          note.textContent = active
            ? 'Folge dem oberen roten Pfad (Rot → Rot) und multipliziere beide Brüche!'
            : 'Tippe unten, um den 2. Zug im Baumdiagramm aufzuklappen!';
        }
        btn.classList.toggle('on', Boolean(active));
        btn.textContent = active ? '✓ Baumdiagramm aufgeklappt (2 Züge)' : '🌿 Baumdiagramm aufklappen';
        this.clearFeedback();
        this.cb.onSave();
      });
    });

    // Chapter 5: Interactive func_table (Reveal first 3 wood slats)
    this.body.querySelectorAll<HTMLButtonElement>('[data-functbl-f]').forEach(btn => {
      btn.addEventListener('click', () => {
        playSfx('slice');
        const fi = Number(btn.dataset.functblF);
        const f = task.fields[fi];
        if (!f || f.kind !== 'func_table') return;
        const active = Number(d.values[fi]) === 1 ? 0 : 1;
        d.values[fi] = active;
        const tbl = this.body.querySelector<HTMLTableElement>('#funcTblStage');
        const note = this.body.querySelector<HTMLElement>('#funcTblNote');
        if (tbl) {
          const allXs = [...f.revealXs, ...f.askXs];
          const tds = allXs.map(x => {
            const isReveal = f.revealXs.includes(x);
            const showVal = isReveal && active ? `${f.m * x + f.b}` : '?';
            return `<td class="${isReveal ? (active ? 'shown' : '') : 'ask'}">${showVal}</td>`;
          }).join('');
          const tb = tbl.querySelector('tbody');
          if (tb) tb.innerHTML = `<tr><td><b>${esc(f.unitY)}</b></td>${tds}</tr>`;
        }
        if (note) {
          note.textContent = active
            ? `Erkenne den Zuwachs pro +1 Schritt und ergänze x = ${f.askXs.join(' und x = ')}!`
            : `Tippe unten, um die ersten ${f.revealXs.length} Werte in der Tabelle auszurechnen!`;
        }
        btn.classList.toggle('on', Boolean(active));
        btn.textContent = active
          ? `✓ Erste ${f.revealXs.length} ${f.unitX} sichtbar`
          : `🧮 Erste ${f.revealXs.length} ${f.unitX} berechnen`;
        this.clearFeedback();
        this.cb.onSave();
      });
    });

    // Chapter 5: Interactive slope_tri (Reveal b and slope triangle)
    this.body.querySelectorAll<HTMLButtonElement>('[data-slopetri-f]').forEach(btn => {
      btn.addEventListener('click', () => {
        playSfx('slice');
        const fi = Number(btn.dataset.slopetriF);
        const f = task.fields[fi];
        if (!f || f.kind !== 'slope_tri') return;
        const active = Number(d.values[fi]) === 1 ? 0 : 1;
        d.values[fi] = active;
        const svg = this.body.querySelector<SVGSVGElement>('#slopeTriSvg');
        const note = this.body.querySelector<HTMLElement>('#slopeTriNote');
        if (svg) svg.innerHTML = this.renderSlopeTriSvg(f.m, f.b, f.xMax, f.yMax, f.dx, Boolean(active));
        if (note) {
          note.textContent = active
            ? 'Lies den markierten Startwert b auf der y-Achse und die Steigung am Dreieck ab!'
            : 'Tippe unten, um Startwert b und das Steigungsdreieck einzuzeichnen!';
        }
        btn.classList.toggle('on', Boolean(active));
        btn.textContent = active ? '✓ Steigungsdreieck sichtbar' : '📐 Steigungsdreieck einzeichnen';
        this.clearFeedback();
        this.cb.onSave();
      });
    });

    // Chapter 5: Interactive neg_slope (Reveal negative hourly drop & zero crossing)
    this.body.querySelectorAll<HTMLButtonElement>('[data-negslope-f]').forEach(btn => {
      btn.addEventListener('click', () => {
        playSfx('slice');
        const fi = Number(btn.dataset.negslopeF);
        const f = task.fields[fi];
        if (!f || f.kind !== 'neg_slope') return;
        const active = Number(d.values[fi]) === 1 ? 0 : 1;
        d.values[fi] = active;
        const svg = this.body.querySelector<SVGSVGElement>('#negSlopeSvg');
        const note = this.body.querySelector<HTMLElement>('#negSlopeNote');
        if (svg) svg.innerHTML = this.renderNegSlopeSvg(f.startY, f.dropPerStep, f.maxX, Boolean(active));
        if (note) {
          note.textContent = active
            ? 'Die Gerade fällt pro +1 Stunde! Lies die negative Steigung m (−) und die Nullstelle unten ab.'
            : 'Tippe unten, um die Stunden-Stufe und die Nullstelle sichtbar zu machen!';
        }
        btn.classList.toggle('on', Boolean(active));
        btn.textContent = active ? '✓ Stunden-Stufe & Nullstelle sichtbar' : '📉 Stunden-Stufe zeigen';
        this.clearFeedback();
        this.cb.onSave();
      });
    });

    // Chapter 5: Interactive intersect_slider (Scrub two tariff lines to intersection)
    const interRange = this.body.querySelector<HTMLInputElement>('#nbInterRange');
    if (interRange) {
      interRange.addEventListener('input', () => {
        playSfx('tap');
        const fi = Number(interRange.dataset.interF);
        const f = task.fields[fi];
        if (!f || f.kind !== 'intersect_slider') return;
        const curX = Number(interRange.value);
        d.values[fi] = curX;
        const out = this.body.querySelector<HTMLOutputElement>('#nbInterOut');
        const svg = this.body.querySelector<SVGSVGElement>('#intersectSvg');
        const note = this.body.querySelector<HTMLElement>('#interNote');
        if (out) out.textContent = `x = ${curX}`;
        if (svg) svg.innerHTML = this.renderIntersectSvg(f.mA, f.bA, f.mB, f.bB, f.maxX, f.targetX, curX);
        if (note) {
          note.textContent = curX === f.targetX
            ? `✓ Schnittpunkt bei x = ${curX} erreicht! Lies den gemeinsamen Euro-Preis an der y-Achse ab.`
            : 'Schiebe den Regler auf die x-Stelle, an der sich Tarif A und Tarif B genau kreuzen!';
        }
        this.clearFeedback();
        this.cb.onSave();
      });
    }

    // Chapter 5: Interactive zipline_span (Stretch oak-to-birch zipline)
    this.body.querySelectorAll<HTMLButtonElement>('[data-zipspan-f]').forEach(btn => {
      btn.addEventListener('click', () => {
        playSfx('slice');
        const fi = Number(btn.dataset.zipspanF);
        const f = task.fields[fi];
        if (!f || f.kind !== 'zipline_span') return;
        const active = Number(d.values[fi]) === 1 ? 0 : 1;
        d.values[fi] = active;
        const svg = this.body.querySelector<SVGSVGElement>('#ziplineSvg');
        const note = this.body.querySelector<HTMLElement>('#ziplineNote');
        if (svg) svg.innerHTML = this.renderZiplineSvg(f.xStart, f.yStart, f.xEnd, f.yEnd, Boolean(active));
        if (note) {
          note.textContent = active
            ? 'Seil gespannt! Berechne die negative Steigung m und lies die Höhe in der Mitte (x = 2) ab.'
            : 'Tippe unten, um das Seil vom Baumhaus (0 | 6) bis zur Birke (4 | 2) zu spannen!';
        }
        btn.classList.toggle('on', Boolean(active));
        btn.textContent = active ? '✓ Seilbahn gespannt' : '🪢 Seil spannen';
        this.clearFeedback();
        this.cb.onSave();
      });
    });

    // Chapter 5B: Interactive binom_square ((a+b)^2 4-tile split)
    this.body.querySelectorAll<HTMLButtonElement>('[data-binomsq-f]').forEach(btn => {
      btn.addEventListener('click', () => {
        playSfx('slice');
        const fi = Number(btn.dataset.binomsqF);
        const f = task.fields[fi];
        if (!f || f.kind !== 'binom_square') return;
        const active = Number(d.values[fi]) === 1 ? 0 : 1;
        d.values[fi] = active;
        const svg = this.body.querySelector<SVGSVGElement>('#binomSqSvg');
        const note = this.body.querySelector<HTMLElement>('#binomSqNote');
        if (svg) svg.innerHTML = this.renderBinomSquareSvg(f.aLabel, f.b, Boolean(active));
        if (note) {
          note.textContent = active
            ? 'Alle 4 Holzteile sichtbar: Addiere x², die beiden Rechteck-Streifen und das kleine Eckquadrat!'
            : `Tippe unten, um das Quadrat (${f.aLabel} + ${f.b})² in seine 4 Holzteile zu zerlegen!`;
        }
        btn.classList.toggle('on', Boolean(active));
        btn.textContent = active ? '✓ In 4 Holzteile zerlegt' : '📐 In 4 Holzteile zerlegen';
        this.clearFeedback();
        this.cb.onSave();
      });
    });

    // Chapter 5B: Interactive quad_complete (Step-by-step p-q derivation)
    this.body.querySelectorAll<HTMLButtonElement>('[data-quadcomp-f]').forEach(btn => {
      btn.addEventListener('click', () => {
        playSfx('slice');
        const fi = Number(btn.dataset.quadcompF);
        const f = task.fields[fi];
        if (!f || f.kind !== 'quad_complete') return;
        const active = Number(d.values[fi]) === 1 ? 0 : 1;
        d.values[fi] = active;
        const stage = this.body.querySelector<HTMLElement>('#quadCompStage');
        const note = this.body.querySelector<HTMLElement>('#quadCompNote');
        if (stage) stage.innerHTML = this.renderQuadCompleteHtml(f.p, f.q, Boolean(active));
        if (note) {
          note.textContent = active
            ? 'Lies die Ergänzungszahl (p/2)² ab und löse bis zu x₁ und x₂ auf!'
            : 'Tippe unten, um quadratisch zu ergänzen und die Herleitung der p-q-Formel zu sehen!';
        }
        btn.classList.toggle('on', Boolean(active));
        btn.textContent = active ? '✓ Quadratische Ergänzung & p-q-Herleitung sichtbar' : '🧮 Quadratisch ergänzen';
        this.clearFeedback();
        this.cb.onSave();
      });
    });

    // Chapter 5B: Interactive parabola_vertex (Dual slider d & e for vertex form)
    const vertexD = this.body.querySelector<HTMLInputElement>('#nbVertexD');
    const vertexE = this.body.querySelector<HTMLInputElement>('#nbVertexE');
    if (vertexD && vertexE) {
      const syncVertex = () => {
        playSfx('tap');
        const fi = Number(vertexD.dataset.vertexF);
        const f = task.fields[fi];
        if (!f || f.kind !== 'parabola_vertex') return;
        const curD = Number(vertexD.value);
        const curE = Number(vertexE.value);
        const matched = curD === f.targetD && curE === f.targetE;
        d.values[fi] = matched ? 1 : 0;
        const outD = this.body.querySelector<HTMLOutputElement>('#nbVertexDOut');
        const outE = this.body.querySelector<HTMLOutputElement>('#nbVertexEOut');
        const formulaOut = this.body.querySelector<HTMLElement>('#vertexFormulaOut');
        const svg = this.body.querySelector<SVGSVGElement>('#vertexSvg');
        const note = this.body.querySelector<HTMLElement>('#vertexNote');
        if (outD) outD.textContent = `d = ${curD}`;
        if (outE) outE.textContent = `e = ${curE}`;
        if (formulaOut) formulaOut.textContent = this.formatVertexEq(curD, curE);
        if (svg) svg.innerHTML = this.renderParabolaVertexSvg(curD, curE, f.targetD, f.targetE);
        if (note) {
          note.textContent = matched
            ? `✓ Scheitelpunkt S(${f.targetD} | ${f.targetE}) exakt getroffen! Lies jetzt beide Nullstellen x₁ < x₂ ab.`
            : `Schiebe beide Regler exakt auf S(${f.targetD} | ${f.targetE})!`;
        }
        this.clearFeedback();
        this.cb.onSave();
      };
      vertexD.addEventListener('input', syncVertex);
      vertexE.addEventListener('input', syncVertex);
    }

    // Chapter 5B: Interactive parabola_fence (Optimize strawberry bed width x)
    const fenceRange = this.body.querySelector<HTMLInputElement>('#nbFenceRange');
    if (fenceRange) {
      fenceRange.addEventListener('input', () => {
        playSfx('tap');
        const fi = Number(fenceRange.dataset.fenceF);
        const f = task.fields[fi];
        if (!f || f.kind !== 'parabola_fence') return;
        const curX = Number(fenceRange.value);
        d.values[fi] = curX;
        const curB = Number((f.halfPerim - curX).toFixed(1));
        const curArea = Number((curX * curB).toFixed(2));
        const isOpt = Math.abs(curX - f.optX) < 1e-6;
        const out = this.body.querySelector<HTMLOutputElement>('#nbFenceOut');
        const svg = this.body.querySelector<SVGSVGElement>('#fenceSvg');
        const note = this.body.querySelector<HTMLElement>('#fenceNote');
        if (out) out.textContent = `x = ${String(curX).replace('.', ',')} m`;
        if (svg) svg.innerHTML = this.renderParabolaFenceSvg(f.halfPerim, f.optX, curX);
        if (note) {
          note.textContent = isOpt
            ? `✓ Maximum erreicht (${String(curX).replace('.', ',')} m × ${String(curB).replace('.', ',')} m = ${String(curArea).replace('.', ',')} m²)!`
            : `Aktuell ${String(curX).replace('.', ',')} m × ${String(curB).replace('.', ',')} m = ${String(curArea).replace('.', ',')} m² – suche die allergrößte Fläche!`;
        }
        this.clearFeedback();
        this.cb.onSave();
      });
    }

    // Chapter 6: Interactive liter_pour (Pour 250 ml bamboo cups into 1 L pitcher)
    this.body.querySelectorAll<HTMLButtonElement>('[data-literpour-f]').forEach(btn => {
      btn.addEventListener('click', () => {
        playSfx('slice');
        const fi = Number(btn.dataset.literpourF);
        const f = task.fields[fi];
        if (!f || f.kind !== 'liter_pour') return;
        const cur = Number(d.values[fi]) || 0;
        const next = Math.min(f.targetCups, cur + 1);
        d.values[fi] = next;
        this.clearFeedback();
        this.cb.onSave();
        this.openChapter(chapterId);
      });
    });
    this.body.querySelectorAll<HTMLButtonElement>('[data-literreset-f]').forEach(btn => {
      btn.addEventListener('click', () => {
        playSfx('tap');
        const fi = Number(btn.dataset.literresetF);
        d.values[fi] = 0;
        this.clearFeedback();
        this.cb.onSave();
        this.openChapter(chapterId);
      });
    });

    // Chapter 6: Interactive cuboid_layers (Stack 3 layers of liter cubes)
    this.body.querySelectorAll<HTMLButtonElement>('[data-cublayers-f]').forEach(btn => {
      btn.addEventListener('click', () => {
        playSfx('slice');
        const fi = Number(btn.dataset.cublayersF);
        const f = task.fields[fi];
        if (!f || f.kind !== 'cuboid_layers') return;
        const active = Number(d.values[fi]) === 1 ? 0 : 1;
        d.values[fi] = active;
        const svg = this.body.querySelector<SVGSVGElement>('#cuboidLayersSvg');
        const note = this.body.querySelector<HTMLElement>('#cuboidLayersNote');
        if (svg) svg.innerHTML = this.renderCuboidLayersSvg(f.a, f.b, f.c, Boolean(active));
        if (note) {
          note.textContent = active
            ? `Alle ${f.c} Schichten liegen übereinander! Zähle 1 Schicht (${f.a} × ${f.b}) und multipliziere mit ${f.c}.`
            : `Unten liegt 1 Schicht (${f.a} × ${f.b}). Tippe unten, um alle ${f.c} Schichten aufzustapeln!`;
        }
        btn.classList.toggle('on', Boolean(active));
        btn.textContent = active ? `✓ Alle ${f.c} Schichten aufgestapelt` : `🧱 ${f.c} Schichten aufstapeln`;
        this.clearFeedback();
        this.cb.onSave();
      });
    });

    // Chapter 6: Interactive surface_net (Unfold wooden box into 6-face net)
    this.body.querySelectorAll<HTMLButtonElement>('[data-surfnet-f]').forEach(btn => {
      btn.addEventListener('click', () => {
        playSfx('slice');
        const fi = Number(btn.dataset.surfnetF);
        const f = task.fields[fi];
        if (!f || f.kind !== 'surface_net') return;
        const active = Number(d.values[fi]) === 1 ? 0 : 1;
        d.values[fi] = active;
        const svg = this.body.querySelector<SVGSVGElement>('#surfaceNetSvg');
        const note = this.body.querySelector<HTMLElement>('#surfaceNetNote');
        if (svg) svg.innerHTML = this.renderSurfaceNetSvg(f.a, f.b, f.c, Boolean(active));
        if (note) {
          note.textContent = active
            ? 'Alle 6 Flächen liegen flach vor dir! Addiere Boden + Deckel und die 4 Seitenwände.'
            : 'Tippe unten, um die Holzkiste in ihr 6-Flächen-Körpernetz aufzuklappen!';
        }
        btn.classList.toggle('on', Boolean(active));
        btn.textContent = active ? '✓ Körpernetz aufgeklappt (6 Flächen)' : '📦 Holzkiste zum Netz aufklappen';
        this.clearFeedback();
        this.cb.onSave();
      });
    });

    // Chapter 6: Interactive step_trough (Split 2-level water basin into 2 cuboids)
    this.body.querySelectorAll<HTMLButtonElement>('[data-steptrough-f]').forEach(btn => {
      btn.addEventListener('click', () => {
        playSfx('slice');
        const fi = Number(btn.dataset.steptroughF);
        const f = task.fields[fi];
        if (!f || f.kind !== 'step_trough') return;
        const active = Number(d.values[fi]) === 1 ? 0 : 1;
        d.values[fi] = active;
        const svg = this.body.querySelector<SVGSVGElement>('#stepTroughSvg');
        const note = this.body.querySelector<HTMLElement>('#stepTroughNote');
        if (svg) svg.innerHTML = this.renderStepTroughSvg(f.a1, f.b1, f.c1, f.a2, f.b2, f.c2, Boolean(active));
        if (note) {
          note.textContent = active
            ? 'Beide Quader sind getrennt! Berechne Teil 1 und Teil 2 getrennt und addiere sie.'
            : 'Tippe unten, um das Stufen-Becken sichtbar in 2 Quader zu zerlegen!';
        }
        btn.classList.toggle('on', Boolean(active));
        btn.textContent = active ? '✓ In 2 Quader zerlegt' : '✂️ Stufen-Trog in 2 Quader zerlegen';
        this.clearFeedback();
        this.cb.onSave();
      });
    });

    // Chapter 6: Interactive cyl_fill (Rain barrel water level slider)
    const cylRange = this.body.querySelector<HTMLInputElement>('#nbCylRange');
    if (cylRange) {
      cylRange.addEventListener('input', () => {
        playSfx('tap');
        const fi = Number(cylRange.dataset.cylfillF);
        const f = task.fields[fi];
        if (!f || f.kind !== 'cyl_fill') return;
        const curH = Number(cylRange.value);
        d.values[fi] = curH;
        const out = this.body.querySelector<HTMLOutputElement>('#nbCylOut');
        const svg = this.body.querySelector<SVGSVGElement>('#cylFillSvg');
        const note = this.body.querySelector<HTMLElement>('#cylFillNote');
        if (out) out.textContent = `h = ${curH} dm`;
        if (svg) svg.innerHTML = this.renderCylFillSvg(f.radiusDm, f.maxH, f.targetH, curH);
        if (note) {
          note.textContent = curH === f.targetH
            ? `✓ Pegel h = ${curH} dm erreicht! Rechne jetzt Grundfläche G × Höhe h.`
            : `Schiebe den Wasserstand genau auf h = ${f.targetH} dm!`;
        }
        this.clearFeedback();
        this.cb.onSave();
      });
    }

    // Chapter 6: Interactive barrel_compare (Compare narrow tall vs wide short barrel)
    this.body.querySelectorAll<HTMLButtonElement>('[data-barrelcmp-f]').forEach(btn => {
      btn.addEventListener('click', () => {
        playSfx('slice');
        const fi = Number(btn.dataset.barrelcmpF);
        const f = task.fields[fi];
        if (!f || f.kind !== 'barrel_compare') return;
        const active = Number(d.values[fi]) === 1 ? 0 : 1;
        d.values[fi] = active;
        const svg = this.body.querySelector<SVGSVGElement>('#barrelCmpSvg');
        const note = this.body.querySelector<HTMLElement>('#barrelCmpNote');
        if (svg) svg.innerHTML = this.renderBarrelCompareSvg(f.rA, f.hA, f.rB, f.hB, Boolean(active));
        if (note) {
          note.textContent = active
            ? 'Vergleiche r² · h beider Fässer! Achte darauf, wie stark der doppelte Radius wirkt.'
            : 'Tippe unten, um beide Regenfässer im richtigen Größenverhältnis nebeneinander zu stellen!';
        }
        btn.classList.toggle('on', Boolean(active));
        btn.textContent = active ? '✓ Beide Fässer im Maßstab sichtbar' : '🔍 Beide Fässer nebeneinander messen';
        this.clearFeedback();
        this.cb.onSave();
      });
    });

    // Dual baking trays slices
    this.body.querySelectorAll<HTMLButtonElement>('[data-tray-idx]').forEach(btn => {
      btn.addEventListener('click', () => {
        playSfx('slice');
        const idx = Number(btn.dataset.trayIdx);
        const pos = d.picked.indexOf(idx);
        if (pos >= 0) d.picked.splice(pos, 1);
        else d.picked.push(idx);
        d.values[0] = d.picked.length;
        btn.setAttribute('aria-pressed', String(d.picked.includes(idx)));
        const f = task.fields[0];
        const cnt = this.body.querySelector('#nbTrayCount');
        if (cnt && f.kind === 'dual_trays') {
          cnt.textContent = `Markiert: ${d.picked.length} von ${f.trays * f.slicesPerTray} Sechsteln`;
        }
        this.clearFeedback();
        this.cb.onSave();
      });
    });

    // Multiple-choice cards
    this.body.querySelectorAll<HTMLButtonElement>('[data-choice-f]').forEach(btn => {
      btn.addEventListener('click', () => {
        playSfx('tap');
        const fi = Number(btn.dataset.choiceF);
        const j = Number(btn.dataset.choiceJ);
        d.values[fi] = j;
        this.body.querySelectorAll<HTMLButtonElement>(`[data-choice-f="${fi}"]`).forEach(b => {
          b.setAttribute('aria-pressed', String(Number(b.dataset.choiceJ) === j));
        });
        this.clearFeedback();
        this.cb.onSave();
      });
    });

    // Text/number/fraction inputs
    task.fields.forEach((_f, i) => {
      const el = this.body.querySelector<HTMLInputElement>(`#nbIn${i}`);
      if (!el) return;
      el.addEventListener('input', () => {
        d.values[i] = el.value;
        this.clearFeedback();
        this.cb.onSave();
      });
      el.addEventListener('keydown', e => {
        if (e.key === 'Enter') {
          e.preventDefault();
          const nextEl = this.body.querySelector<HTMLElement>(`#nbIn${i + 1}`);
          if (nextEl) nextEl.focus();
          else this.checkCurrentTask(chapterId, task, isExam, isReview);
        }
      });
    });
  }

  private renderSlopeTriSvg(m: number, b: number, xMax: number, yMax: number, dx: number, active: boolean): string {
    const toX = (vx: number) => 40 + (vx / xMax) * 246;
    const toY = (vy: number) => 130 - (vy / yMax) * 114;
    let grid = '';
    for (let gx = 0; gx <= xMax; gx++) {
      const px = toX(gx).toFixed(1);
      grid += `<line x1="${px}" y1="16" x2="${px}" y2="130" stroke="#e6d6b5" stroke-width="1"/>`;
      grid += `<text x="${px}" y="144" text-anchor="middle" font-size="10.5" font-weight="800" fill="#6b4e2e">${gx}</text>`;
    }
    for (let gy = 0; gy <= yMax; gy++) {
      const py = toY(gy).toFixed(1);
      grid += `<line x1="40" y1="${py}" x2="286" y2="${py}" stroke="#e6d6b5" stroke-width="1"/>`;
      if (gy % 2 === 1 || gy === 0 || gy === b) {
        grid += `<text x="33" y="${(Number(py) + 3.5).toFixed(1)}" text-anchor="end" font-size="10" font-weight="800" fill="#6b4e2e">${gy}</text>`;
      }
    }
    const xEnd = Math.min(xMax, m > 0 ? (yMax - b) / m : xMax);
    const yEnd = m * xEnd + b;
    let extra = '';
    if (active) {
      const bx0 = toX(0).toFixed(1);
      const by0 = toY(b).toFixed(1);
      const bx1 = toX(dx).toFixed(1);
      const by1 = toY(b + m * dx).toFixed(1);
      extra = `
        <line x1="${bx0}" y1="${by0}" x2="${bx1}" y2="${by0}" stroke="#2f6b47" stroke-width="2.2" stroke-dasharray="4 3"/>
        <line x1="${bx1}" y1="${by0}" x2="${bx1}" y2="${by1}" stroke="#2f6b47" stroke-width="2.2" stroke-dasharray="4 3"/>
        <text x="${((Number(bx0) + Number(bx1)) / 2).toFixed(1)}" y="${(Number(by0) + 12).toFixed(1)}" text-anchor="middle" font-size="10.5" font-weight="900" fill="#215435">+${dx} →</text>
        <text x="${(Number(bx1) + 6).toFixed(1)}" y="${((Number(by0) + Number(by1)) / 2 + 3).toFixed(1)}" font-size="11" font-weight="900" fill="#215435">↑</text>
        <circle cx="${bx0}" cy="${by0}" r="5.5" fill="#2f6b47" stroke="#fff9ea" stroke-width="1.8"/>
        <circle cx="${bx1}" cy="${by1}" r="4.5" fill="#c84f36" stroke="#fff9ea" stroke-width="1.5"/>
        <text x="48" y="${(Number(by0) - 7).toFixed(1)}" font-size="10.5" font-weight="900" fill="#215435">Start b</text>
      `;
    }
    return `
      ${grid}
      <line x1="40" y1="130" x2="290" y2="130" stroke="#5b3e20" stroke-width="2"/>
      <line x1="40" y1="14" x2="40" y2="130" stroke="#5b3e20" stroke-width="2"/>
      ${extra}
      <line x1="${toX(0).toFixed(1)}" y1="${toY(b).toFixed(1)}" x2="${toX(xEnd).toFixed(1)}" y2="${toY(yEnd).toFixed(1)}" stroke="#c84f36" stroke-width="3" stroke-linecap="round"/>
    `;
  }

  private renderNegSlopeSvg(startY: number, dropPerStep: number, maxX: number, active: boolean): string {
    const toX = (vx: number) => 40 + (vx / maxX) * 246;
    const toY = (vy: number) => 130 - (vy / startY) * 114;
    let grid = '';
    for (let gx = 0; gx <= maxX; gx++) {
      const px = toX(gx).toFixed(1);
      grid += `<line x1="${px}" y1="16" x2="${px}" y2="130" stroke="#e6d6b5" stroke-width="1"/>`;
      grid += `<text x="${px}" y="144" text-anchor="middle" font-size="10.5" font-weight="800" fill="#6b4e2e">${gx}</text>`;
    }
    for (let gy = 0; gy <= startY; gy += 2) {
      const py = toY(gy).toFixed(1);
      grid += `<line x1="40" y1="${py}" x2="286" y2="${py}" stroke="#e6d6b5" stroke-width="1"/>`;
      grid += `<text x="33" y="${(Number(py) + 3.5).toFixed(1)}" text-anchor="end" font-size="10" font-weight="800" fill="#6b4e2e">${gy}</text>`;
    }
    const zeroX = startY / dropPerStep;
    let extra = '';
    if (active) {
      const x0 = toX(0).toFixed(1);
      const y0 = toY(startY).toFixed(1);
      const x1 = toX(1).toFixed(1);
      const y1 = toY(startY - dropPerStep).toFixed(1);
      const zx = toX(zeroX).toFixed(1);
      extra = `
        <line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y0}" stroke="#2f6b47" stroke-width="2.2" stroke-dasharray="4 3"/>
        <line x1="${x1}" y1="${y0}" x2="${x1}" y2="${y1}" stroke="#c84f36" stroke-width="2.2" stroke-dasharray="4 3"/>
        <text x="${((Number(x0) + Number(x1)) / 2).toFixed(1)}" y="12" text-anchor="middle" font-size="10" font-weight="900" fill="#215435">+1 Std →</text>
        <text x="${(Number(x1) + 6).toFixed(1)}" y="${((Number(y0) + Number(y1)) / 2 + 3).toFixed(1)}" font-size="11" font-weight="900" fill="#9c2d18">↓</text>
        <circle cx="${x1}" cy="${y1}" r="4.5" fill="#c84f36" stroke="#fff9ea" stroke-width="1.5"/>
        <circle cx="${zx}" cy="130" r="6" fill="#d97706" stroke="#fff9ea" stroke-width="2"/>
        <text x="${(Number(zx) - 6).toFixed(1)}" y="118" text-anchor="end" font-size="10" font-weight="900" fill="#9a4a06">Nullstelle</text>
      `;
    }
    return `
      ${grid}
      <line x1="40" y1="130" x2="290" y2="130" stroke="#5b3e20" stroke-width="2"/>
      <line x1="40" y1="14" x2="40" y2="130" stroke="#5b3e20" stroke-width="2"/>
      <line x1="${toX(0).toFixed(1)}" y1="${toY(startY).toFixed(1)}" x2="${toX(zeroX).toFixed(1)}" y2="${toY(0).toFixed(1)}" stroke="#c84f36" stroke-width="3" stroke-linecap="round"/>
      ${extra}
    `;
  }

  private renderIntersectSvg(
    mA: number, bA: number, mB: number, bB: number, maxX: number, targetX: number, curX: number
  ): string {
    const yMax = Math.max(40, Math.ceil(Math.max(mA * maxX + bA, mB * maxX + bB) / 5) * 5);
    const toX = (vx: number) => 40 + (vx / maxX) * 246;
    const toY = (vy: number) => 130 - (vy / yMax) * 114;
    let grid = '';
    for (let gx = 0; gx <= maxX; gx++) {
      const px = toX(gx).toFixed(1);
      grid += `<line x1="${px}" y1="16" x2="${px}" y2="130" stroke="#e6d6b5" stroke-width="1"/>`;
      grid += `<text x="${px}" y="144" text-anchor="middle" font-size="10" font-weight="800" fill="#6b4e2e">${gx}</text>`;
    }
    for (let gy = 0; gy <= yMax; gy += 5) {
      const py = toY(gy).toFixed(1);
      grid += `<line x1="40" y1="${py}" x2="286" y2="${py}" stroke="${gy % 10 === 0 ? '#dcc7a0' : '#efe3ca'}" stroke-width="1"/>`;
      grid += `<text x="34" y="${(Number(py) + 3.2).toFixed(1)}" text-anchor="end" font-size="9.5" font-weight="800" fill="#6b4e2e">${gy}</text>`;
    }
    const yCurA = mA * curX + bA;
    const yCurB = mB * curX + bB;
    const cx = toX(curX).toFixed(1);
    const cyA = toY(yCurA).toFixed(1);
    const cyB = toY(yCurB).toFixed(1);
    const hitHalo = curX === targetX
      ? `<line x1="40" y1="${cyA}" x2="${cx}" y2="${cyA}" stroke="#d97706" stroke-width="2" stroke-dasharray="4 3"/>
         <circle cx="${cx}" cy="${cyA}" r="9.5" fill="none" stroke="#eab308" stroke-width="2.5"/>`
      : '';
    return `
      ${grid}
      <line x1="40" y1="130" x2="290" y2="130" stroke="#5b3e20" stroke-width="2"/>
      <line x1="40" y1="14" x2="40" y2="130" stroke="#5b3e20" stroke-width="2"/>
      <line x1="${toX(0).toFixed(1)}" y1="${toY(bA).toFixed(1)}" x2="${toX(maxX).toFixed(1)}" y2="${toY(mA * maxX + bA).toFixed(1)}" stroke="#c84f36" stroke-width="2.8" stroke-linecap="round"/>
      <line x1="${toX(0).toFixed(1)}" y1="${toY(bB).toFixed(1)}" x2="${toX(maxX).toFixed(1)}" y2="${toY(mB * maxX + bB).toFixed(1)}" stroke="#2f6b47" stroke-width="2.8" stroke-linecap="round"/>
      <line x1="${cx}" y1="16" x2="${cx}" y2="130" stroke="#7c5d39" stroke-width="1.6" stroke-dasharray="3 3"/>
      ${hitHalo}
      <circle cx="${cx}" cy="${cyA}" r="4.5" fill="#c84f36" stroke="#fff9ea" stroke-width="1.5"/>
      <circle cx="${cx}" cy="${cyB}" r="4.5" fill="#2f6b47" stroke="#fff9ea" stroke-width="1.5"/>
      <rect x="46" y="16" width="54" height="15" rx="4" fill="#fbe4dc" stroke="#c84f36" stroke-width="1"/>
      <text x="73" y="27" text-anchor="middle" font-size="9.5" font-weight="900" fill="#8f2410">Tarif A</text>
      <rect x="104" y="16" width="54" height="15" rx="4" fill="#e2f2e4" stroke="#2f6b47" stroke-width="1"/>
      <text x="131" y="27" text-anchor="middle" font-size="9.5" font-weight="900" fill="#1e4d2e">Tarif B</text>
    `;
  }

  private renderZiplineSvg(xStart: number, yStart: number, xEnd: number, yEnd: number, active: boolean): string {
    const xMax = Math.max(4, xEnd);
    const yMax = Math.max(6, yStart);
    const toX = (vx: number) => 40 + (vx / xMax) * 246;
    const toY = (vy: number) => 130 - (vy / yMax) * 114;
    let grid = '';
    for (let gx = 0; gx <= xMax; gx++) {
      const px = toX(gx).toFixed(1);
      grid += `<line x1="${px}" y1="16" x2="${px}" y2="130" stroke="#e6d6b5" stroke-width="1"/>`;
      grid += `<text x="${px}" y="144" text-anchor="middle" font-size="10.5" font-weight="800" fill="#6b4e2e">${gx} m</text>`;
    }
    for (let gy = 0; gy <= yMax; gy++) {
      const py = toY(gy).toFixed(1);
      grid += `<line x1="40" y1="${py}" x2="286" y2="${py}" stroke="#e6d6b5" stroke-width="1"/>`;
      grid += `<text x="33" y="${(Number(py) + 3.5).toFixed(1)}" text-anchor="end" font-size="10" font-weight="800" fill="#6b4e2e">${gy}m</text>`;
    }
    const sx = toX(xStart).toFixed(1);
    const sy = toY(yStart).toFixed(1);
    const ex = toX(xEnd).toFixed(1);
    const ey = toY(yEnd).toFixed(1);
    const midX = toX((xStart + xEnd) / 2).toFixed(1);
    const midY = toY((yStart + yEnd) / 2).toFixed(1);
    const cableSvg = active
      ? `<line x1="${midX}" y1="130" x2="${midX}" y2="${midY}" stroke="#2f6b47" stroke-width="2" stroke-dasharray="4 3"/>
         <line x1="${sx}" y1="${sy}" x2="${ex}" y2="${ey}" stroke="#78350f" stroke-width="3.2" stroke-linecap="round"/>
         <circle cx="${midX}" cy="${midY}" r="5.5" fill="#eab308" stroke="#5b3e20" stroke-width="1.8"/>`
      : '';
    return `
      ${grid}
      <line x1="40" y1="130" x2="290" y2="130" stroke="#5b3e20" stroke-width="2"/>
      <line x1="40" y1="14" x2="40" y2="130" stroke="#5b3e20" stroke-width="2"/>
      ${cableSvg}
      <circle cx="${sx}" cy="${sy}" r="5" fill="#8b5e34" stroke="#fff9ea" stroke-width="1.6"/>
      <circle cx="${ex}" cy="${ey}" r="5" fill="#8b5e34" stroke="#fff9ea" stroke-width="1.6"/>
      <text x="48" y="${(Number(sy) - 5).toFixed(1)}" font-size="9.5" font-weight="900" fill="#5b3e20">Eiche (${xStart}|${yStart})</text>
      <text x="${(Number(ex) - 4).toFixed(1)}" y="${(Number(ey) - 7).toFixed(1)}" text-anchor="end" font-size="9.5" font-weight="900" fill="#5b3e20">Birke (${xEnd}|${yEnd})</text>
    `;
  }

  private renderCuboidLayersSvg(a: number, b: number, c: number, active: boolean): string {
    const layers = active ? c : 1;
    const cellW = 28;
    const cellH = 22;
    const depthX = 16;
    const depthY = -10;
    const baseX = 76;
    const baseY = 122;
    let out = '';
    for (let z = 0; z < layers; z++) {
      const yOff = baseY - (z + 1) * cellH;
      const fillFront = z % 2 === 0 ? '#9bd2ea' : '#7ec1e0';
      const fillTop = z % 2 === 0 ? '#d8f0fb' : '#bfe5f6';
      const fillSide = z % 2 === 0 ? '#6eb0ce' : '#5b9ebd';
      // Front face divided into `a` columns
      for (let x = 0; x < a; x++) {
        out += `<rect x="${baseX + x * cellW}" y="${yOff}" width="${cellW}" height="${cellH}" fill="${fillFront}" stroke="#2d5a70" stroke-width="1.3"/>`;
      }
      // Side face divided into `b` depth slices
      for (let y = 0; y < b; y++) {
        const sx = baseX + a * cellW + y * depthX;
        const sy = yOff + y * depthY;
        out += `<polygon points="${sx},${sy} ${sx + depthX},${sy + depthY} ${sx + depthX},${sy + depthY + cellH} ${sx},${sy + cellH}" fill="${fillSide}" stroke="#2d5a70" stroke-width="1.3"/>`;
      }
      // Top grid on the topmost visible layer
      if (z === layers - 1) {
        for (let x = 0; x < a; x++) {
          for (let y = 0; y < b; y++) {
            const tx = baseX + x * cellW + y * depthX;
            const ty = yOff + y * depthY;
            out += `<polygon points="${tx},${ty} ${tx + cellW},${ty} ${tx + cellW + depthX},${ty + depthY} ${tx + depthX},${ty + depthY}" fill="${fillTop}" stroke="#2d5a70" stroke-width="1.2"/>`;
          }
        }
      }
    }
    return `
      ${out}
      <text x="${baseX + (a * cellW) / 2}" y="140" text-anchor="middle" font-size="11" font-weight="900" fill="#3a2617">Länge a = ${a} dm</text>
      <text x="${baseX + a * cellW + b * depthX + 6}" y="${baseY - 4}" font-size="10.5" font-weight="900" fill="#3a2617">b = ${b} dm</text>
      <text x="${baseX - 8}" y="${baseY - (layers * cellH) / 2 + 4}" text-anchor="end" font-size="10.5" font-weight="900" fill="#215435">${layers} ${layers === 1 ? 'Schicht' : 'Schichten'}</text>
    `;
  }

  private renderSurfaceNetSvg(a: number, b: number, c: number, active: boolean): string {
    if (!active) {
      return `
        <polygon points="94,54 198,54 226,32 122,32" fill="#e8cfa0" stroke="#6b4423" stroke-width="2"/>
        <polygon points="94,54 198,54 198,112 94,112" fill="#f5e6c8" stroke="#6b4423" stroke-width="2"/>
        <polygon points="198,54 226,32 226,90 198,112" fill="#d9ba85" stroke="#6b4423" stroke-width="2"/>
        <text x="146" y="128" text-anchor="middle" font-size="11" font-weight="900" fill="#3a2617">a = ${a} dm · b = ${b} dm · c = ${c} dm</text>
        <text x="146" y="88" text-anchor="middle" font-size="10.5" font-weight="800" fill="#7c5d39">Kiste noch geschlossen</text>
      `;
    }
    // 6-face unfolded net (cross layout): center a*b, top/bottom a*c, left/right c*b, far-right a*b (lid)
    const s = 18;
    const wA = a * s; // 72
    const hB = b * s; // 54
    const sC = c * s; // 36
    const ox = 64;
    const oy = 48;
    return `
      <!-- Top wall a x c -->
      <rect x="${ox}" y="${oy - sC}" width="${wA}" height="${sC}" fill="#dff1df" stroke="#366645" stroke-width="1.6"/>
      <text x="${ox + wA / 2}" y="${oy - sC / 2 + 4}" text-anchor="middle" font-size="10" font-weight="900" fill="#1e4d2e">${a} × ${c}</text>
      <!-- Center floor a x b -->
      <rect x="${ox}" y="${oy}" width="${wA}" height="${hB}" fill="#fbe4dc" stroke="#b84b3e" stroke-width="1.8"/>
      <text x="${ox + wA / 2}" y="${oy + hB / 2 - 2}" text-anchor="middle" font-size="10" font-weight="900" fill="#7d2512">Boden</text>
      <text x="${ox + wA / 2}" y="${oy + hB / 2 + 11}" text-anchor="middle" font-size="10" font-weight="900" fill="#7d2512">${a} × ${b}</text>
      <!-- Bottom wall a x c -->
      <rect x="${ox}" y="${oy + hB}" width="${wA}" height="${sC}" fill="#dff1df" stroke="#366645" stroke-width="1.6"/>
      <text x="${ox + wA / 2}" y="${oy + hB + sC / 2 + 4}" text-anchor="middle" font-size="10" font-weight="900" fill="#1e4d2e">${a} × ${c}</text>
      <!-- Left side c x b -->
      <rect x="${ox - sC}" y="${oy}" width="${sC}" height="${hB}" fill="#dceff8" stroke="#3c6e85" stroke-width="1.6"/>
      <text x="${ox - sC / 2}" y="${oy + hB / 2 + 4}" text-anchor="middle" font-size="9.5" font-weight="900" fill="#234d63">${b}×${c}</text>
      <!-- Right side c x b -->
      <rect x="${ox + wA}" y="${oy}" width="${sC}" height="${hB}" fill="#dceff8" stroke="#3c6e85" stroke-width="1.6"/>
      <text x="${ox + wA + sC / 2}" y="${oy + hB / 2 + 4}" text-anchor="middle" font-size="9.5" font-weight="900" fill="#234d63">${b}×${c}</text>
      <!-- Far-right lid a x b -->
      <rect x="${ox + wA + sC}" y="${oy}" width="${wA}" height="${hB}" fill="#fbe4dc" stroke="#b84b3e" stroke-width="1.8"/>
      <text x="${ox + wA + sC + wA / 2}" y="${oy + hB / 2 - 2}" text-anchor="middle" font-size="10" font-weight="900" fill="#7d2512">Deckel</text>
      <text x="${ox + wA + sC + wA / 2}" y="${oy + hB / 2 + 11}" text-anchor="middle" font-size="10" font-weight="900" fill="#7d2512">${a} × ${b}</text>
    `;
  }

  private renderStepTroughSvg(
    a1: number, b1: number, c1: number, a2: number, b2: number, c2: number, active: boolean
  ): string {
    const gap = active ? 18 : 0;
    return `
      <!-- Quader 1 (left, deep basin) -->
      <polygon points="36,52 146,52 168,34 58,34" fill="#bfe3f4" stroke="#2d5a70" stroke-width="1.8"/>
      <rect x="36" y="52" width="110" height="58" fill="#8ccae6" stroke="#2d5a70" stroke-width="1.8"/>
      <polygon points="146,52 168,34 168,92 146,110" fill="#68adc9" stroke="#2d5a70" stroke-width="1.8"/>
      <text x="91" y="84" text-anchor="middle" font-size="11" font-weight="900" fill="#173a4c">Quader 1</text>
      <text x="91" y="99" text-anchor="middle" font-size="10" font-weight="800" fill="#173a4c">${a1} × ${b1} × ${c1} dm</text>
      <!-- Quader 2 (right, stepped basin) -->
      <g transform="translate(${gap},0)">
        <polygon points="146,68 228,68 250,50 168,50" fill="#d9f0df" stroke="#2f6b47" stroke-width="1.8"/>
        <rect x="146" y="68" width="82" height="42" fill="#a8dab5" stroke="#2f6b47" stroke-width="1.8"/>
        <polygon points="228,68 250,50 250,92 228,110" fill="#7ebd90" stroke="#2f6b47" stroke-width="1.8"/>
        <text x="187" y="88" text-anchor="middle" font-size="10.5" font-weight="900" fill="#1b472b">Quader 2</text>
        <text x="187" y="102" text-anchor="middle" font-size="9.5" font-weight="800" fill="#1b472b">${a2} × ${b2} × ${c2} dm</text>
      </g>
      ${active ? '<line x1="156" y1="22" x2="156" y2="122" stroke="#c84f36" stroke-width="2" stroke-dasharray="5 4"/>' : ''}
      <text x="152" y="134" text-anchor="middle" font-size="10.5" font-weight="800" fill="#5b3e20">${active ? 'V = V₁ + V₂' : 'Zweistufiges Bambus-Becken'}</text>
    `;
  }

  private renderCylFillSvg(radiusDm: number, maxH: number, targetH: number, curH: number): string {
    const bx = 98;
    const bw = 104;
    const topY = 24;
    const botY = 124;
    const totalPx = botY - topY;
    const waterPx = (curH / maxH) * totalPx;
    const waterY = botY - waterPx;
    const targetY = botY - (targetH / maxH) * totalPx;
    const hit = curH === targetH;
    return `
      <!-- Barrel outline -->
      <path d="M ${bx} ${topY} L ${bx} ${botY} A ${bw / 2} 12 0 0 0 ${bx + bw} ${botY} L ${bx + bw} ${topY}" fill="#f5e6c8" stroke="#6b4423" stroke-width="2"/>
      <!-- Water fill -->
      ${curH > 0
        ? `<path d="M ${bx + 2} ${waterY} L ${bx + 2} ${botY} A ${bw / 2 - 2} 11 0 0 0 ${bx + bw - 2} ${botY} L ${bx + bw - 2} ${waterY} Z" fill="${hit ? '#68c3e8' : '#96d5ee'}"/>
           <ellipse cx="${bx + bw / 2}" cy="${waterY}" rx="${bw / 2 - 2}" ry="9" fill="#cceefb" stroke="#2d6c87" stroke-width="1.4"/>`
        : ''}
      <!-- Barrel top rim -->
      <ellipse cx="${bx + bw / 2}" cy="${topY}" rx="${bw / 2}" ry="11" fill="none" stroke="#6b4423" stroke-width="2"/>
      <!-- Target water mark -->
      <line x1="${bx - 12}" y1="${targetY}" x2="${bx + bw + 12}" y2="${targetY}" stroke="#c84f36" stroke-width="1.8" stroke-dasharray="4 3"/>
      <text x="${bx + bw + 16}" y="${targetY + 4}" font-size="10.5" font-weight="900" fill="#9c2d18">Ziel ${targetH} dm</text>
      <text x="${bx - 14}" y="${waterY + 4}" text-anchor="end" font-size="10.5" font-weight="900" fill="#215435">h = ${curH} dm</text>
      <text x="${bx + bw / 2}" y="142" text-anchor="middle" font-size="10.5" font-weight="900" fill="#3a2617">r = ${radiusDm} dm · G = 12,56 dm²</text>
    `;
  }

  private renderBarrelCompareSvg(rA: number, hA: number, rB: number, hB: number, active: boolean): string {
    if (!active) {
      return `
        <rect x="44" y="34" width="84" height="86" rx="10" fill="#f5ebd4" stroke="#bfa074" stroke-width="1.6" stroke-dasharray="5 4"/>
        <text x="86" y="74" text-anchor="middle" font-size="11.5" font-weight="900" fill="#5b3e20">Fass A</text>
        <text x="86" y="92" text-anchor="middle" font-size="10" font-weight="700" fill="#7c5d39">r = ${rA}, h = ${hA}</text>
        <rect x="164" y="34" width="98" height="86" rx="10" fill="#f5ebd4" stroke="#bfa074" stroke-width="1.6" stroke-dasharray="5 4"/>
        <text x="213" y="74" text-anchor="middle" font-size="11.5" font-weight="900" fill="#5b3e20">Fass B</text>
        <text x="213" y="92" text-anchor="middle" font-size="10" font-weight="700" fill="#7c5d39">r = ${rB}, h = ${hB}</text>
      `;
    }
    // Proportional drawing: A is narrow & tall (r=2 -> width 44, h=10 -> height 90), B is twice as wide & half as tall (r=4 -> width 88, h=5 -> height 45)!
    return `
      <!-- Fass A: narrow & tall -->
      <path d="M 62 28 L 62 114 A 22 7 0 0 0 106 114 L 106 28 Z" fill="#e8b69d" stroke="#8f361e" stroke-width="1.8"/>
      <ellipse cx="84" cy="28" rx="22" ry="7" fill="#bfe3f4" stroke="#3c6e85" stroke-width="1.6"/>
      <text x="84" y="16" text-anchor="middle" font-size="10.5" font-weight="900" fill="#8f2410">Fass A</text>
      <text x="84" y="134" text-anchor="middle" font-size="10" font-weight="800" fill="#3a2617">r = ${rA} · h = ${hA}</text>
      <!-- Fass B: 2x wider & half as tall -->
      <path d="M 164 70 L 164 114 A 44 12 0 0 0 252 114 L 252 70 Z" fill="#b4dbb8" stroke="#2d633e" stroke-width="1.8"/>
      <ellipse cx="208" cy="70" rx="44" ry="12" fill="#bfe3f4" stroke="#3c6e85" stroke-width="1.6"/>
      <text x="208" y="52" text-anchor="middle" font-size="10.5" font-weight="900" fill="#1e4d2e">Fass B (2× breiter!)</text>
      <text x="208" y="134" text-anchor="middle" font-size="10" font-weight="800" fill="#3a2617">r = ${rB} · h = ${hB}</text>
    `;
  }

  private renderBinomSquareSvg(aLabel: string, b: number, active: boolean): string {
    if (!active) {
      return `
        <rect x="90" y="18" width="110" height="110" rx="5" fill="#d9ebd6" stroke="#376947" stroke-width="2.4"/>
        <text x="145" y="12" text-anchor="middle" font-size="11.5" font-weight="900" fill="#3a2617">(${esc(aLabel)} + ${b})</text>
        <text x="82" y="76" text-anchor="end" font-size="11.5" font-weight="900" fill="#3a2617">(${esc(aLabel)} + ${b})</text>
        <text x="145" y="77" text-anchor="middle" font-size="13" font-weight="900" fill="#215435">(${esc(aLabel)} + ${b})² = ?</text>
      `;
    }
    return `
      <!-- Top-left a^2 -->
      <rect x="90" y="18" width="74" height="74" fill="#d9ebd6" stroke="#376947" stroke-width="2"/>
      <text x="127" y="60" text-anchor="middle" font-size="14" font-weight="900" fill="#215435">${esc(aLabel)}²</text>
      <!-- Top-right b*a -->
      <rect x="168" y="18" width="32" height="74" fill="#fae6b4" stroke="#9a6820" stroke-width="2"/>
      <text x="184" y="60" text-anchor="middle" font-size="11.5" font-weight="900" fill="#6b440c">${b}·${esc(aLabel)}</text>
      <!-- Bottom-left a*b -->
      <rect x="90" y="96" width="74" height="32" fill="#fae6b4" stroke="#9a6820" stroke-width="2"/>
      <text x="127" y="116" text-anchor="middle" font-size="11.5" font-weight="900" fill="#6b440c">${b}·${esc(aLabel)}</text>
      <!-- Bottom-right b^2 -->
      <rect x="168" y="96" width="32" height="32" fill="#fbdcd3" stroke="#b84b3e" stroke-width="2"/>
      <text x="184" y="116" text-anchor="middle" font-size="11" font-weight="900" fill="#8f2410">${b}·${b}</text>
      <!-- Side labels -->
      <text x="127" y="12" text-anchor="middle" font-size="11" font-weight="900" fill="#3a2617">${esc(aLabel)}</text>
      <text x="184" y="12" text-anchor="middle" font-size="11" font-weight="900" fill="#9a6820">${b}</text>
      <text x="82" y="59" text-anchor="end" font-size="11" font-weight="900" fill="#3a2617">${esc(aLabel)}</text>
      <text x="82" y="116" text-anchor="end" font-size="11" font-weight="900" fill="#9a6820">${b}</text>
    `;
  }

  private renderQuadCompleteHtml(p: number, q: number, active: boolean): string {
    if (!active) {
      return `
        <div class="fm-eq-pill" style="display:inline-block;margin-bottom:6px">x² + ${p}·x + ${q} = 0</div>
        <div class="fm-flow">
          <span class="fm-node io">x² + ${p}·x = −${q}</span>
          <span class="fm-arr">⟶ noch nicht quadratisch ergänzt</span>
        </div>
      `;
    }
    const half = p / 2;
    return `
      <div class="fm-eq-pill" style="display:inline-block;margin-bottom:7px">x² + ${p}·x + (${p}/2)² = −${q} + (${p}/2)²</div>
      <div class="pt-check-box">
        <div class="pt-card">
          <small>1. Binomische Formel links</small>
          <strong>(x + ${half})² = −${q} + ?</strong>
        </div>
        <div class="pt-card">
          <small>Allgemeine p-q-Herleitung</small>
          <strong>x₁,₂ = −p/2 ± √((p/2)² − q)</strong>
        </div>
      </div>
    `;
  }

  private formatVertexEq(d: number, e: number): string {
    const xPart = d === 0 ? 'x²' : d > 0 ? `(x − ${d})²` : `(x + ${Math.abs(d)})²`;
    const yPart = e === 0 ? '' : e > 0 ? ` + ${e}` : ` − ${Math.abs(e)}`;
    return `y = ${xPart}${yPart}`;
  }

  private renderParabolaVertexSvg(curD: number, curE: number, targetD: number, targetE: number): string {
    const toX = (vx: number) => 38 + ((vx + 3) / 9) * 246;
    const toY = (vy: number) => 134 - ((vy + 3) / 9) * 116;
    let grid = '';
    for (let gx = -3; gx <= 6; gx++) {
      const px = toX(gx).toFixed(1);
      grid += `<line x1="${px}" y1="18" x2="${px}" y2="134" stroke="#e6d6b5" stroke-width="1"/>`;
      if (gx % 2 === 0 || gx === -3 || gx === 1 || gx === 3) {
        grid += `<text x="${px}" y="147" text-anchor="middle" font-size="9.5" font-weight="800" fill="#6b4e2e">${gx}</text>`;
      }
    }
    for (let gy = -3; gy <= 6; gy++) {
      const py = toY(gy).toFixed(1);
      grid += `<line x1="38" y1="${py}" x2="284" y2="${py}" stroke="#e6d6b5" stroke-width="1"/>`;
      if (gy % 2 === 0 || gy === -1 || gy === -3) {
        grid += `<text x="31" y="${(Number(py) + 3.2).toFixed(1)}" text-anchor="end" font-size="9.5" font-weight="800" fill="#6b4e2e">${gy}</text>`;
      }
    }
    const basePts: string[] = [];
    const shiftPts: string[] = [];
    for (let k = 0; k <= 45; k++) {
      const vx = -3 + (k / 45) * 9;
      basePts.push(`${toX(vx).toFixed(1)},${toY(vx * vx).toFixed(1)}`);
      shiftPts.push(`${toX(vx).toFixed(1)},${toY((vx - curD) * (vx - curD) + curE).toFixed(1)}`);
    }
    const tx = toX(targetD).toFixed(1);
    const ty = toY(targetE).toFixed(1);
    const sx = toX(curD).toFixed(1);
    const sy = toY(curE).toFixed(1);
    const matched = curD === targetD && curE === targetE;
    return `
      <defs><clipPath id="paraVertexClip"><rect x="38" y="18" width="246" height="116"/></clipPath></defs>
      ${grid}
      <line x1="38" y1="${toY(0).toFixed(1)}" x2="286" y2="${toY(0).toFixed(1)}" stroke="#5b3e20" stroke-width="2"/>
      <line x1="${toX(0).toFixed(1)}" y1="14" x2="${toX(0).toFixed(1)}" y2="134" stroke="#5b3e20" stroke-width="2"/>
      <polyline points="${basePts.join(' ')}" fill="none" stroke="#bda47b" stroke-width="1.8" stroke-dasharray="4 3" clip-path="url(#paraVertexClip)"/>
      <polyline points="${shiftPts.join(' ')}" fill="none" stroke="#c84f36" stroke-width="3" stroke-linecap="round" clip-path="url(#paraVertexClip)"/>
      <circle cx="${tx}" cy="${ty}" r="7.5" fill="none" stroke="#d97706" stroke-width="2" stroke-dasharray="3 2"/>
      <text x="${tx}" y="${(Number(ty) + 16).toFixed(1)}" text-anchor="middle" font-size="9.5" font-weight="900" fill="#9a4a06">Ziel S(${targetD}|${targetE})</text>
      ${matched ? `<circle cx="${sx}" cy="${sy}" r="9.5" fill="none" stroke="#eab308" stroke-width="2.4"/>` : ''}
      <circle cx="${sx}" cy="${sy}" r="5" fill="#2f6b47" stroke="#fff9ea" stroke-width="1.6"/>
    `;
  }

  private renderParabolaFenceSvg(halfPerim: number, optX: number, curX: number): string {
    const curB = Number((halfPerim - curX).toFixed(1));
    const curArea = Number((curX * curB).toFixed(2));
    const maxArea = (halfPerim / 2) * (halfPerim / 2);
    const isOpt = Math.abs(curX - optX) < 1e-6;

    // Left panel: live rectangular strawberry bed
    const rw = 16 + (curX / halfPerim) * 86;
    const rh = 16 + (curB / halfPerim) * 86;
    const rx = 70 - rw / 2;
    const ry = 70 - rh / 2;

    // Right panel: area parabola A(x) = x*(halfPerim - x)
    const pLeft = 158;
    const pW = 128;
    const pTop = 22;
    const pBot = 122;
    const toPX = (vx: number) => pLeft + (vx / halfPerim) * pW;
    const toPY = (va: number) => pBot - (va / (maxArea + 1)) * (pBot - pTop);
    const pts: string[] = [];
    for (let k = 0; k <= 30; k++) {
      const vx = (k / 30) * halfPerim;
      const va = vx * (halfPerim - vx);
      pts.push(`${toPX(vx).toFixed(1)},${toPY(va).toFixed(1)}`);
    }
    const dotX = toPX(curX).toFixed(1);
    const dotY = toPY(curArea).toFixed(1);
    return `
      <!-- Left: live strawberry bed -->
      <rect x="10" y="10" width="122" height="128" rx="8" fill="#fffaf0" stroke="#e2cfad" stroke-width="1.4"/>
      <rect x="${rx.toFixed(1)}" y="${ry.toFixed(1)}" width="${rw.toFixed(1)}" height="${rh.toFixed(1)}" rx="4" fill="${isOpt ? '#cbe8cc' : '#dcecd9'}" stroke="#8b5a2b" stroke-width="2.4" stroke-dasharray="5 3"/>
      <text x="71" y="${(ry - 4).toFixed(1)}" text-anchor="middle" font-size="9.5" font-weight="900" fill="#5b3e20">x = ${String(curX).replace('.', ',')} m</text>
      <text x="71" y="72" text-anchor="middle" font-size="10.5" font-weight="900" fill="#215435">A = ${String(curArea).replace('.', ',')} m²</text>
      <text x="71" y="132" text-anchor="middle" font-size="9.5" font-weight="800" fill="#6b4e2e">b = ${String(curB).replace('.', ',')} m</text>
      <!-- Right: area parabola A(x) -->
      <line x1="${pLeft}" y1="${pBot}" x2="${pLeft + pW + 6}" y2="${pBot}" stroke="#5b3e20" stroke-width="1.8"/>
      <line x1="${pLeft}" y1="16" x2="${pLeft}" y2="${pBot}" stroke="#5b3e20" stroke-width="1.8"/>
      <polyline points="${pts.join(' ')}" fill="none" stroke="#c84f36" stroke-width="2.6" stroke-linecap="round"/>
      <line x1="${dotX}" y1="${dotY}" x2="${dotX}" y2="${pBot}" stroke="#2f6b47" stroke-width="1.6" stroke-dasharray="3 3"/>
      ${isOpt ? `<circle cx="${dotX}" cy="${dotY}" r="8.5" fill="none" stroke="#eab308" stroke-width="2.4"/>` : ''}
      <circle cx="${dotX}" cy="${dotY}" r="4.8" fill="#2f6b47" stroke="#fff9ea" stroke-width="1.5"/>
      <text x="${pLeft + pW / 2}" y="14" text-anchor="middle" font-size="9.5" font-weight="900" fill="#5b3e20">Fläche A(x) = −x² + ${halfPerim}·x</text>
      <text x="${pLeft + pW / 2}" y="136" text-anchor="middle" font-size="9.5" font-weight="800" fill="#6b4e2e">x (0 … ${halfPerim} m)</text>
    `;
  }

  private clearFeedback(): void {
    const fb = this.body.querySelector('#nbFeedback');
    if (fb) fb.innerHTML = '';
  }

  private showFeedback(msg: string, gentle = false): void {
    const fb = this.body.querySelector('#nbFeedback');
    if (fb) {
      fb.innerHTML = `<div class="nb-err ${gentle ? 'gentle' : ''}">${esc(msg)}</div>`;
      fb.scrollIntoView({ block: 'nearest' });
    }
  }

  private checkCurrentTask(chapterId: ChapterId, task: TaskDef, isExam: boolean, isReview: boolean): void {
    const cfg = this.getChapterConfig(chapterId);
    const ch = cfg.state;
    const d = ch.draft;
    if (!d) return;

    for (let i = 0; i < task.fields.length; i++) {
      const f = task.fields[i];
      const v = d.values[i];
      if (v === '' || v === undefined) {
        this.showFeedback('Bitte ergänze zuerst alle Felder vor dem Prüfen.', true);
        return;
      }
      if (f.kind === 'dual_trays' && Number(v) === 0) {
        this.showFeedback('Tippe zuerst die benötigten Kuchenstücke auf den Backblechen an.', true);
        return;
      }
    }

    let allOk = true;
    let firstBadIdx = -1;
    let gentleMsg: string | null = null;

    for (let i = 0; i < task.fields.length; i++) {
      const f = task.fields[i];
      const exp = task.solution[i];
      const val = d.values[i];

      if (f.kind === 'fraction') {
        const res = evaluateFractionInput(String(val), String(exp), f.requireReduced ?? true);
        if (!res.ok) {
          allOk = false;
          if (firstBadIdx === -1) firstBadIdx = i;
          if (!isExam && (res.status === 'unreduced' || res.status === 'wrong_format') && res.feedback) {
            gentleMsg = res.feedback;
          }
        }
      } else if (f.kind === 'number') {
        if (!evaluateNumberInput(val, Number(exp))) {
          allOk = false;
          if (firstBadIdx === -1) firstBadIdx = i;
        }
      } else {
        if (Number(val) !== Number(exp)) {
          allOk = false;
          if (firstBadIdx === -1) firstBadIdx = i;
        }
      }
    }

    if (!allOk && gentleMsg && !isExam) {
      playSfx('wrong');
      this.showFeedback(gentleMsg, true);
      return;
    }

    this.st.attempts.push({
      ts: Date.now(),
      chapterId,
      taskId: task.id,
      correct: allOk,
      hintsUsed: d.hintsUsed,
      usedNotebook: d.usedNotebook,
      isExam,
      isExtra: Boolean(ch.activeExtra)
    });

    if (isExam) {
      ch.examMarks.push(allOk);
      if (!allOk) ch.reviewQueue.push(ch.step - 1);
      recordAdaptiveOutcome(this.st, chapterIdToGroup(chapterId), allOk ? 0 : 1, 0, false);
      recordChapterOutcome(this.st, mapTaskToSkillId(chapterId, task.id), !allOk);
      this.advanceStep(chapterId);
      return;
    }

    if (!allOk) {
      d.errors += 1;
      playSfx('wrong');
      this.cb.onSave();
      let msg = task.hints[Math.min(1, d.errors - 1)];
      const custom = task.meta?.customCheck?.(d.values);
      if (custom) msg = custom;
      else if (task.fields[0].kind === 'refine_cake' && firstBadIdx === 0) {
        const rf = task.fields[0];
        msg = `Ziehe den Schnitt-Regler zuerst auf × ${rf.targetFactor}, damit du genau ${rf.baseDen * rf.targetFactor} gleich große Stücke siehst!`;
      } else if (task.fields[0].kind === 'merge_bars' && firstBadIdx === 0) {
        const mf = task.fields[0];
        msg = `Tippe erst auf den Button „Kürzen ÷ ${mf.targetDivisor}“, bis der Bruch nicht mehr weiter zusammengefasst werden kann!`;
      } else if (task.fields[0].kind === 'repeat_bars' && firstBadIdx === 0) {
        const rbf = task.fields[0];
        msg = `Tippe auf „+ 1 ${rbf.unitLabel || 'Blech'}“, bis genau ${rbf.targetCount} Balken übereinander liegen!`;
      } else if (task.fields[0].kind === 'area_mul' && firstBadIdx === 0) {
        msg = 'Tippe zuerst auf den Button „✂️ Waagerecht halbieren“, damit das 2D-Überlagerungsgitter sichtbar wird!';
      } else if (task.fields[0].kind === 'pour_cups' && firstBadIdx === 0) {
        const pf = task.fields[0];
        msg = `Fülle zuerst alle ${pf.targetCups} Becher über den Button ab, bis der Saftkrug leer ist!`;
      } else if (task.fields[0].kind === 'div_flip' && firstBadIdx === 0) {
        msg = 'Tippe zuerst auf „↻ Kehrwert bilden“, um aus dem Teilen eine Mal-Aufgabe zu machen!';
      } else if (task.fields[0].kind === 'rect_grid' && firstBadIdx === 0) {
        msg = task.fields[0].mode === 'area'
          ? 'Tippe zuerst auf „🟩 1-m²-Matten auslegen“, um die Fläche auf dem Boden zu sehen!'
          : 'Tippe zuerst auf „🪢 Seil rundherum spannen“, um den Umfang rund um die Plattform zu sehen!';
      } else if (task.fields[0].kind === 'lshape_cut' && firstBadIdx === 0) {
        msg = 'Tippe zuerst auf „✂️ L-Terrasse in 2 Rechtecke teilen“, damit du beide Teilflächen siehst!';
      } else if (task.fields[0].kind === 'tri_fold' && firstBadIdx === 0) {
        msg = 'Tippe zuerst auf „↻ Zweites Dreieck anlegen“, um das ganze Rechteck zu sehen!';
      } else if (task.fields[0].kind === 'para_shear' && firstBadIdx === 0) {
        msg = 'Tippe zuerst auf „✂️ Ecke abschneiden & rüberschieben“, damit das Rechteck entsteht!';
      } else if (task.fields[0].kind === 'kite_box' && firstBadIdx === 0) {
        msg = 'Tippe zuerst auf „📦 Rechteck um den Drachen zeigen“, um das halbe Rechteck zu sehen!';
      } else if (task.fields[0].kind === 'scale_ruler' && firstBadIdx === 0) {
        const sr = task.fields[0];
        msg = `Schiebe das Lineal genau bis zum Ende der ${sr.objectLabel} (${sr.targetCm} cm)!`;
      } else if (task.fields[0].kind === 'pct_grid' && firstBadIdx === 0) {
        msg = `Tippe zuerst auf „🟩 ${task.fields[0].fracLabel} der Tafel markieren“, um den Anteil auf der Hundertertafel zu sehen!`;
      } else if (task.fields[0].kind === 'pct_bar' && firstBadIdx === 0) {
        msg = `Schiebe den Prozent-Regler genau auf ${task.fields[0].targetPct} %!`;
      } else if (task.fields[0].kind === 'discount_bar' && firstBadIdx === 0) {
        msg = `Tippe zuerst auf „✂️ ${task.fields[0].discountPct} % Rabatt abziehen“, um die Ersparnis am Balken zu sehen!`;
      } else if (task.fields[0].kind === 'dreisatz_table' && firstBadIdx === 0) {
        msg = 'Tippe zuerst auf den Dreisatz-Button, um den Zwischenschritt über die 1 aufzuklappen!';
      } else if (task.fields[0].kind === 'bar_chart_build' && firstBadIdx === 0) {
        msg = 'Tippe zuerst auf „📊 Säulen aufstellen“, damit alle 4 Wettersäulen sichtbar werden!';
      } else if (task.fields[0].kind === 'mean_stacks' && firstBadIdx === 0) {
        msg = 'Tippe zuerst auf „⚖️ Gerecht auf alle 4 Körbe verteilen“, um den Durchschnitt direkt zu sehen!';
      } else if (task.fields[0].kind === 'median_sorter' && firstBadIdx === 0) {
        msg = 'Tippe zuerst auf „↕️ Der Größe nach ordnen“, bevor du den Median abliest!';
      } else if (task.fields[0].kind === 'prob_urn' && firstBadIdx === 0) {
        msg = 'Tippe zuerst auf „👀 In den Beutel schauen“, um alle Kastanien zu sehen!';
      } else if (task.fields[0].kind === 'prob_tree' && firstBadIdx === 0) {
        msg = 'Tippe zuerst auf „🌿 Baumdiagramm aufklappen“, um beide Züge und ihre Brüche zu sehen!';
      } else if (task.fields[0].kind === 'func_table' && firstBadIdx === 0) {
        msg = `Tippe zuerst auf den Tabellen-Button, damit die ersten ${task.fields[0].revealXs.length} Werte sichtbar werden!`;
      } else if (task.fields[0].kind === 'slope_tri' && firstBadIdx === 0) {
        msg = 'Tippe zuerst auf „📐 Steigungsdreieck einzeichnen“, um Startwert b und das Dreieck zu sehen!';
      } else if (task.fields[0].kind === 'neg_slope' && firstBadIdx === 0) {
        msg = 'Tippe zuerst auf „📉 Stunden-Stufe zeigen“, um die negative Steigung und Nullstelle zu sehen!';
      } else if (task.fields[0].kind === 'intersect_slider' && firstBadIdx === 0) {
        msg = `Schiebe den Regler zuerst exakt auf den Schnittpunkt (x = ${task.fields[0].targetX}), an dem sich beide Geraden kreuzen!`;
      } else if (task.fields[0].kind === 'zipline_span' && firstBadIdx === 0) {
        msg = 'Tippe zuerst auf „🪢 Seil spannen“, um die Seilbahn vom Baumhaus bis zur Birke zu spannen!';
      } else if (task.fields[0].kind === 'binom_square' && firstBadIdx === 0) {
        msg = 'Tippe zuerst auf „📐 In 4 Holzteile zerlegen“, damit du alle Teilflächen des Quadrats siehst!';
      } else if (task.fields[0].kind === 'quad_complete' && firstBadIdx === 0) {
        msg = 'Tippe zuerst auf „🧮 Quadratisch ergänzen“, um den Zwischenschritt zur p-q-Formel zu sehen!';
      } else if (task.fields[0].kind === 'parabola_vertex' && firstBadIdx === 0) {
        const pv = task.fields[0];
        msg = `Schiebe die beiden Regler d und e zuerst exakt auf den Scheitelpunkt S(${pv.targetD} | ${pv.targetE})!`;
      } else if (task.fields[0].kind === 'parabola_fence' && firstBadIdx === 0) {
        msg = 'Schiebe den Zaun-Regler genau auf den höchsten Punkt der Parabel, bis die allergrößte Beetfläche leuchtet!';
      } else if (task.fields[0].kind === 'liter_pour' && firstBadIdx === 0) {
        msg = `Schöpfe zuerst alle ${task.fields[0].targetCups} Becher à ${task.fields[0].cupMl} ml in den Glaskrug, bis er genau 1 Liter voll ist!`;
      } else if (task.fields[0].kind === 'cuboid_layers' && firstBadIdx === 0) {
        msg = `Tippe zuerst auf „🧱 ${task.fields[0].c} Schichten aufstapeln“, damit du alle Liter-Würfel im Quader siehst!`;
      } else if (task.fields[0].kind === 'surface_net' && firstBadIdx === 0) {
        msg = 'Tippe zuerst auf „📦 Holzkiste zum Netz aufklappen“, um alle 6 Flächen flach vor dir zu sehen!';
      } else if (task.fields[0].kind === 'step_trough' && firstBadIdx === 0) {
        msg = 'Tippe zuerst auf „✂️ Stufen-Trog in 2 Quader zerlegen“, damit beide Teil-Quader sichtbar getrennt sind!';
      } else if (task.fields[0].kind === 'cyl_fill' && firstBadIdx === 0) {
        msg = `Schiebe den Wasserstand-Regler zuerst genau auf h = ${task.fields[0].targetH} dm!`;
      } else if (task.fields[0].kind === 'barrel_compare' && firstBadIdx === 0) {
        msg = 'Tippe zuerst auf „🔍 Beide Fässer nebeneinander messen“, um Fass A und Fass B im richtigen Verhältnis zu sehen!';
      } else if (task.fields[0].kind === 'dual_trays' && firstBadIdx === 0) {
        msg = `Du hast ${d.picked.length} Stücke markiert – für 11/6 brauchst du genau 11 Sechstel (1 volles Blech + 5 Stücke)!`;
      }
      this.showFeedback(msg, false);
      this.body.querySelector<HTMLElement>(`#nbIn${firstBadIdx}`)?.focus();
      return;
    }

    d.solved = true;
    d.explain = task.hints[2];
    const hadFriction = d.errors > 0 || d.hintsUsed > 0 || d.usedNotebook;
    const chapterGroup = chapterIdToGroup(chapterId);
    const skillId = mapTaskToSkillId(chapterId, task.id);
    const pacingRes = recordAdaptiveOutcome(
      this.st,
      chapterGroup,
      d.errors,
      d.hintsUsed + (d.usedNotebook ? 1 : 0),
      Boolean(ch.activeExtra)
    );
    if (pacingRes.banner) {
      d.pacingNote = pacingRes.banner;
    }
    recordChapterOutcome(this.st, skillId, hadFriction);

    if (task.clearingStage && task.clearingStage > ch.clearingStage) {
      ch.clearingStage = task.clearingStage;
      if (chapterId === 'ch01') {
        if (!this.st.polaroids.includes(task.clearingStage)) {
          this.st.polaroids.push(task.clearingStage);
        }
        if (this.st.autoDaylight) {
          if (ch.clearingStage >= 8) this.st.daylight = 'evening';
          else if (ch.clearingStage >= 5) this.st.daylight = 'golden';
        }
      }
      playSfx('milestone');
      if (chapterId === 'ch06') this.engine.celebrate(355, 730);
      else if (chapterId === 'ch05' || chapterId === 'ch05b') this.engine.celebrate(1365, 680);
      else if (chapterId === 'ch04') this.engine.celebrate(305, 510);
      else if (chapterId === 'ch03') this.engine.celebrate(435, 315);
      else if (chapterId === 'ch02' || chapterId === 'ch02b') this.engine.celebrate(1210, 290);
      else this.engine.celebrate(chapterId === 'ch01b' ? 688 : 892, chapterId === 'ch01b' ? 280 : 560);
    } else {
      playSfx('correct');
      this.engine.celebrate();
    }

    // Fast-track mastery: if learner nails an extra drill cleanly on a 2+ clean streak, trim leftover extras!
    if (
      ch.activeExtra &&
      !hadFriction &&
      (ch.extraQueue?.length || 0) > 0 &&
      this.st.adaptive.cleanStreak >= 2
    ) {
      ch.extraQueue = [];
      d.pacingNote = '✨ 2× fehlerfrei hintereinander — der Rechenweg sitzt! Wir ziehen das Tempo direkt wieder an.';
    }

    if (!isReview && !ch.activeExtra) {
      let primaryFollowUp: TaskDef | null = null;
      if (task.meta?.adaptiveKind && hadFriction) {
        const ak = task.meta.adaptiveKind;
        if (ak === 'vol_units' || ak === 'vol_cuboid' || ak === 'vol_surface' || ak === 'vol_cyl') {
          primaryFollowUp = makeCh06FollowUp(ak, task.id, task.phase);
        } else if (ak === 'binom' || ak === 'pq_formula' || ak === 'vertex_form' || ak === 'quad_app') {
          primaryFollowUp = makeCh05bFollowUp(ak, task.id, task.phase);
        } else if (ak === 'func_val' || ak === 'slope_b' || ak === 'two_points' || ak === 'intersect') {
          primaryFollowUp = makeCh05FollowUp(ak, task.id, task.phase);
        } else if (ak === 'freq' || ak === 'mean_med' || ak === 'prob' || ak === 'tree') {
          primaryFollowUp = makeCh04FollowUp(ak, task.id, task.phase);
        } else if (ak === 'pct_conv' || ak === 'pct_val' || ak === 'rabatt' || ak === 'dreisatz') {
          primaryFollowUp = makeCh03FollowUp(ak, task.id, task.phase);
        } else if (ak === 'square' || ak === 'para' || ak === 'trapez' || ak === 'kite_rhombus' || ak === 'circle') {
          primaryFollowUp = makeCh02bFollowUp(ak, task.id, task.phase);
        } else if (ak === 'rect' || ak === 'compound' || ak === 'triangle' || ak === 'scale') {
          primaryFollowUp = makeCh02FollowUp(ak, task.id, task.phase);
        } else if (ak === 'mul' || ak === 'div') {
          primaryFollowUp = makeCh01bFollowUp(ak, task.id, task.phase);
        } else {
          primaryFollowUp = makeOriginalFollowUp(ak, task.id, task.phase);
        }
      }

      const isFinaleMilestone = Boolean(task.clearingStage && task.clearingStage >= cfg.finaleStage);
      const queue = buildReinforcementTasks(
        this.st,
        chapterId,
        skillId,
        task.phase,
        primaryFollowUp,
        hadFriction,
        Boolean(task.clearingStage) && !isFinaleMilestone,
        generateRecallVariant
      );
      if (queue.length > 0) {
        d.extraQueue = queue;
        d.extraTask = queue[0];
      }
    }

    this.cb.onSave();
    this.cb.onUpdateHud();
    this.openChapter(chapterId);
  }

  private advanceStep(chapterId: ChapterId): void {
    const cfg = this.getChapterConfig(chapterId);
    const ch = cfg.state;
    if (ch.activeExtra) {
      if (ch.extraQueue && ch.extraQueue.length > 0) {
        ch.activeExtra = ch.extraQueue.shift() || null;
      } else {
        ch.activeExtra = null;
      }
    } else if (ch.step > cfg.tasks.length) {
      ch.reviewQueue.shift();
      if (ch.reviewQueue.length === 0) ch.revising = false;
    } else {
      ch.step += 1;
      if (ch.step > cfg.tasks.length && !ch.completedAt) {
        ch.completedAt = Date.now();
      }
    }
    ch.draft = null;
    this.cb.onSave();
    this.cb.onUpdateHud();
    this.openChapter(chapterId);
  }

  private openSummary(chapterId: ChapterId = this.st.activeChapter): void {
    const cfg = this.getChapterConfig(chapterId);
    const ch = cfg.state;
    const score = ch.examMarks.filter(Boolean).length;
    const examTasks = cfg.tasks.slice(cfg.examStart);
    const rows = examTasks.map((t, i) => {
      const ok = ch.examMarks[i];
      const pending = ch.reviewQueue.includes(cfg.examStart + i);
      return `<div class="sum-row ${ok ? 'ok' : 'retry'}">
        <span>${ok ? '✓' : '↻'} ${esc(t.examLabel || t.title)}</span>
        <small>${ok ? 'Erstversuch sicher' : (pending ? 'noch offen' : 'nachgearbeitet ✓')}</small>
      </div>`;
    }).join('');

    const verdict = score === cfg.examTotal
      ? 'Sicher beherrscht!'
      : score >= cfg.examTotal - 1
        ? 'MBA-Lernziel erreicht!'
        : 'Gute Basis – kurz festigen!';

    const chLabel = chapterId === 'ch06' ? '6' : chapterId === 'ch05b' ? '5B' : chapterId === 'ch05' ? '5A' : chapterId === 'ch04' ? '4' : chapterId === 'ch03' ? '3' : chapterId === 'ch02b' ? '2B' : chapterId === 'ch02' ? '2A' : (chapterId === 'ch01b' ? '1B' : '1A');
    const guide = CHAPTER_GUIDES[chapterId];
    const nextChapter = getNextChapterInStory(chapterId);
    const nextGuide = nextChapter ? CHAPTER_GUIDES[nextChapter] : null;

    const nextActions: Array<{ label: string; style?: 'primary' | 'soft' | 'danger'; ico?: string; onClick: () => void }> = [];
    if (ch.reviewQueue.length > 0) {
      nextActions.push({
        label: `Fehler nacharbeiten (${ch.reviewQueue.length})`,
        ico: '↻',
        style: 'primary',
        onClick: () => {
          ch.revising = true;
          ch.draft = null;
          this.cb.onSave();
          this.openChapter(chapterId);
        }
      });
    } else if (nextChapter && nextGuide) {
      nextActions.push({
        label: guide.handoffBtnLabel,
        ico: nextGuide.ico,
        style: 'primary',
        onClick: () => {
          const sameStation = nextGuide.zoneId === guide.zoneId;
          this.close();
          this.engine.walkToChapter(nextChapter, !sameStation);
          this.cb.onUpdateHud();
        }
      });
    } else {
      nextActions.push({
        label: guide.handoffBtnLabel,
        ico: '🏅',
        style: 'primary',
        onClick: () => this.openAlbum(() => this.openSummary(chapterId))
      });
    }
    if (nextChapter) {
      nextActions.push({ label: 'Festkarte', ico: '🏅', style: 'soft', onClick: () => this.openAlbum(() => this.openSummary(chapterId)) });
    }
    nextActions.push({ label: 'Lichtung genießen', ico: '🦊', style: 'soft', onClick: () => this.close() });

    const summaryCrop = chapterId === 'ch06'
      ? { x: 65, y: 585, w: 660, h: 310 }
      : (chapterId === 'ch05' || chapterId === 'ch05b')
        ? { x: 1165, y: 515, w: 430, h: 325 }
        : chapterId === 'ch04'
          ? { x: 55, y: 310, w: 420, h: 315 }
          : chapterId === 'ch03'
            ? { x: 205, y: 175, w: 390, h: 280 }
            : (chapterId === 'ch02' || chapterId === 'ch02b')
              ? { x: 985, y: 95, w: 480, h: 380 }
              : (chapterId === 'ch01b' ? { x: 495, y: 145, w: 420, h: 270 } : { x: 640, y: 375, w: 480, h: 310 });

    const handoffHtml = ch.reviewQueue.length === 0
      ? `<div class="handoff-quote">
           <span class="hq-ico">${nextGuide ? nextGuide.ico : '🏅'}</span>
           <div>
             <div class="hq-kicker">${nextGuide ? 'STAFFELÜBERGABE · WALDKITA-FESTWOCHE' : 'FESTWOCHE · ETAPPE GEMEISTERT'}</div>
             <p>${esc(guide.handoffQuote)}</p>
           </div>
         </div>`
      : '<p class="nb-small" style="margin-top:10px">Schau dir kurz die markierten Aufgaben an – danach geht die Waldkita-Festwoche nahtlos weiter!</p>';

    this.renderShell({
      tag: `KAPITEL ${chLabel} · MBA-KOMPETENZCHECK (ERSTVERSUCH)`,
      title: `${score} / ${cfg.examTotal} · ${verdict}`,
      crop: summaryCrop,
      html: `
        <div class="sum-list">${rows}</div>
        ${handoffHtml}
      `,
      actions: nextActions
    });
  }
}
