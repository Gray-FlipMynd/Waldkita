import { playSfx } from '../core/audio';
import { MOCK_CHAPTERS, getBestMockExam } from '../core/mockExam';
import { getFestStamps } from '../core/progression';
import { computeExamReadiness, getSrsNow } from '../core/srs';
import type { SaveState } from '../types';
import { type DialogHost, escHtml } from './DialogHost';

export interface FestivalStatus {
  unlocked: boolean;
  stampsEarned: number;
  stampsTotal: number;
  passedMock: boolean;
  bestGrade: number | null;
}

export function getFestivalStatus(st: SaveState): FestivalStatus {
  const fest = getFestStamps(st);
  const best = getBestMockExam(st);
  const passedMock = Boolean(best && best.grade <= 4);
  return {
    unlocked: fest.earned >= fest.total && passedMock,
    stampsEarned: fest.earned,
    stampsTotal: fest.total,
    passedMock,
    bestGrade: best ? best.grade : null
  };
}

export function isFestivalUnlocked(st: SaveState): boolean {
  return getFestivalStatus(st).unlocked;
}

interface StoryPage {
  assetKey: 'fest_page1' | 'fest_page2' | 'fest_page3';
  fallbackUrl: string;
  chapterBadge: string;
  headline: string;
  body: string;
  quote: string;
}

const STORY_PAGES: readonly StoryPage[] = [
  {
    assetKey: 'fest_page1',
    fallbackUrl: './assets/fest_page1.webp',
    chapterBadge: 'SEITE 1 VON 3 · DIE LICHTUNG ERWACHT',
    headline: 'Wenn die ersten Papierlampions glühen',
    body: 'Langsam sinkt die Sonne hinter den hohen Eichen der Waldkita Fuchsbau. Zwischen dem frisch gebackenen Duft am Bauwagen und dem luftigen Baumhaus-Atelier mit schwebendem Winddrachen und Blütenkranz spannen Lio, Mia und du die letzten Lichterketten. Sogar der kleine Fuchs hilft mit – und hält stolz ein Stück Schnur zwischen den Pfoten.',
    quote: '„Schau mal – vom Bauwagen bis zur Holz-Werkstatt leuchtet heute jeder einzelne Weg, den wir ausgerechnet haben!“'
  },
  {
    assetKey: 'fest_page2',
    fallbackUrl: './assets/fest_page2.webp',
    chapterBadge: 'SEITE 2 VON 3 · DIE GROSSE FESTTAFEL',
    headline: 'Apfelkuchen, Beeren-Punsch & Waldtee am Feuer',
    body: 'Unter dem selbst gespannten Sonnensegel biegen sich die Tische: perfekt geteilte Apfelkuchen aus der Backstube, fair berechnete Basar-Körbe, dampfender Waldtee über dem Morgenkreis-Feuer und funkelnde Lampions. Aus lauter einzelnen Mathe-Rätseln ist eine ganze lebendige Welt geworden.',
    quote: '„Jeder Bruch, jeder Winkel, jeder Prozent-Trick, jede Gerade und jeder Parabel-Bogen steckt heute Abend in diesem Fest!“'
  },
  {
    assetKey: 'fest_page3',
    fallbackUrl: './assets/fest_page3.webp',
    chapterBadge: 'SEITE 3 VON 3 · STERNENLICHT AM QUELLTEICH',
    headline: 'Himmelslaternen & die Waldkita-MBA-Urkunde',
    body: 'Als es dunkel wird, dreht sich das Holz-Wasserrad leise am Quellteich, die kleine Holz-Ente schaukelt auf dem Seerosen-Steg, und dutzende goldene Papierlaternen steigen über die Baumwipfel hinauf in den Sternenhimmel. Vor deinen Füßen legt der Fuchs die gerollte Waldkita-MBA-Urkunde ins Moos.',
    quote: '„Du hast alle sechs Stationen gemeistert – jetzt gehört die strahlende Lichtung im Lampion-Glanz ganz dir!“'
  }
];

function resolveStorySrc(key: 'fest_page1' | 'fest_page2' | 'fest_page3', fallbackUrl: string): string {
  const inline = window.__WALDKITA_ASSETS__?.[key];
  return inline || fallbackUrl;
}

export function openFestivalStorybookView(
  host: DialogHost,
  backFn?: () => void,
  isPreview: boolean = false
): void {
  const st = host.getState();
  let pageIdx = 0;

  if (!isPreview) {
    st.festivalSeen = true;
    host.onSave();
    host.onUpdateHud();
  }

  const renderPage = () => {
    const p = STORY_PAGES[pageIdx];
    const src = resolveStorySrc(p.assetKey, p.fallbackUrl);
    const isLast = pageIdx === STORY_PAGES.length - 1;

    const dotsHtml = STORY_PAGES.map((_, idx) => `
      <button type="button" class="story-dot ${idx === pageIdx ? 'on' : ''}" data-story-jump="${idx}" aria-label="Seite ${idx + 1}">
        ${idx + 1}
      </button>
    `).join('');

    const firefliesHtml = Array.from({ length: 8 }, (_, i) =>
      `<i class="story-spark s${i + 1}" aria-hidden="true"></i>`
    ).join('');

    const actions = [];
    if (pageIdx > 0) {
      actions.push({
        label: 'Zurück',
        ico: '←',
        style: 'soft' as const,
        onClick: () => {
          playSfx('tap');
          pageIdx -= 1;
          renderPage();
        }
      });
    }
    if (!isLast) {
      actions.push({
        label: 'Umblättern',
        ico: '→',
        style: 'primary' as const,
        onClick: () => {
          playSfx('tap');
          pageIdx += 1;
          renderPage();
        }
      });
    } else {
      actions.push({
        label: 'Lampionfest auf der Lichtung!',
        ico: '🏮',
        style: 'primary' as const,
        onClick: () => {
          playSfx('milestone');
          st.festivalMode = true;
          st.festivalSeen = true;
          st.daylight = 'evening';
          st.autoDaylight = false;
          host.onSave();
          host.onUpdateHud();
          host.close();
          host.engine.celebrate();
          host.onToast('🏮 Das große Lampionfest leuchtet jetzt über deiner Waldkita!');
        }
      });
      actions.push({
        label: 'MBA-Urkunde',
        ico: '📜',
        style: 'soft' as const,
        onClick: () => {
          playSfx('tap');
          host.openCertificate(() => openFestivalStorybookView(host, backFn, isPreview));
        }
      });
    }
    if (backFn && pageIdx === 0) {
      actions.push({
        label: 'Zurück',
        style: 'soft' as const,
        onClick: () => backFn()
      });
    }

    host.renderShell({
      tag: `${isPreview ? 'VORSCHAU · ' : ''}${p.chapterBadge}`,
      title: p.headline,
      html: `
        <div class="story-plate-wrap">
          <img class="story-plate-img" src="${escHtml(src)}" alt="${escHtml(p.headline)}" width="960" height="540">
          <div class="story-sparks" aria-hidden="true">${firefliesHtml}</div>
          <div class="story-vignette" aria-hidden="true"></div>
        </div>
        <div class="story-dots-row" role="navigation" aria-label="Bildgeschichte-Seiten">
          ${dotsHtml}
        </div>
        <p class="story-copy">${escHtml(p.body)}</p>
        <blockquote class="story-quote">${escHtml(p.quote)}</blockquote>
      `,
      actions
    });

    host.body.querySelectorAll<HTMLButtonElement>('[data-story-jump]').forEach(btn => {
      btn.addEventListener('click', () => {
        playSfx('tap');
        pageIdx = Number(btn.dataset.storyJump) || 0;
        renderPage();
      });
    });
  };

  playSfx('milestone');
  renderPage();
}

function drawCertificateCanvas(
  cv: HTMLCanvasElement,
  st: SaveState,
  finaleImg: HTMLImageElement | null
): void {
  const ctx = cv.getContext('2d');
  if (!ctx) return;
  const W = cv.width;
  const H = cv.height;

  // 1. Warm handmade watercolor parchment paper
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#fffcf2');
  bg.addColorStop(0.55, '#faf0d7');
  bg.addColorStop(1, '#f3e2bc');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle corner warmth radial glow
  const glow = ctx.createRadialGradient(W * 0.5, H * 0.42, 40, W * 0.5, H * 0.42, W * 0.62);
  glow.addColorStop(0, 'rgba(255, 252, 240, 0.52)');
  glow.addColorStop(1, 'rgba(196, 152, 82, 0.14)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // 2. Double ornamental frame (sage green outer + antique gold inner)
  ctx.strokeStyle = '#3f6b4e';
  ctx.lineWidth = 6;
  ctx.strokeRect(26, 26, W - 52, H - 52);

  ctx.strokeStyle = '#c48f36';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(38, 38, W - 76, H - 76);

  // Corner botanical medallions
  const corners = [
    [38, 38],
    [W - 38, 38],
    [38, H - 38],
    [W - 38, H - 38]
  ];
  for (const [cx, cy] of corners) {
    ctx.fillStyle = '#3f6b4e';
    ctx.beginPath();
    ctx.arc(cx, cy, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8e3a0';
    ctx.beginPath();
    ctx.arc(cx, cy, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. Header banner
  ctx.textAlign = 'center';
  ctx.fillStyle = '#3f6b4e';
  ctx.font = '800 18px system-ui, -apple-system, sans-serif';
  ctx.fillText('MATHOLIA · WALDKITA FUCHSBAU · MITTLERER BILDUNGSABSCHLUSS', W / 2, 86);

  ctx.fillStyle = '#352212';
  ctx.font = '900 46px Georgia, "Times New Roman", serif';
  ctx.fillText('Waldkita-MBA-Urkunde', W / 2, 140);

  // Gold divider rule
  ctx.strokeStyle = '#c48f36';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 190, 158);
  ctx.lineTo(W / 2 + 190, 158);
  ctx.stroke();

  // 4. Framed watercolor vignette (left) + Recipient & Metrics (right)
  const imgX = 74;
  const imgY = 188;
  const imgW = 420;
  const imgH = 236;

  ctx.save();
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = 'rgba(42, 27, 14, 0.22)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 5;
  ctx.fillRect(imgX - 8, imgY - 8, imgW + 16, imgH + 16);
  ctx.restore();

  if (finaleImg && finaleImg.complete && finaleImg.naturalWidth > 0) {
    ctx.drawImage(finaleImg, imgX, imgY, imgW, imgH);
  } else {
    const ph = ctx.createLinearGradient(imgX, imgY, imgX, imgY + imgH);
    ph.addColorStop(0, '#223859');
    ph.addColorStop(1, '#4b7a5e');
    ctx.fillStyle = ph;
    ctx.fillRect(imgX, imgY, imgW, imgH);
  }
  ctx.strokeStyle = '#9c7849';
  ctx.lineWidth = 2;
  ctx.strokeRect(imgX, imgY, imgW, imgH);

  // Recipient block on the right
  const rightX = 532;
  const rightW = W - rightX - 74;
  ctx.textAlign = 'left';

  ctx.fillStyle = '#7c5d37';
  ctx.font = '800 16px system-ui, -apple-system, sans-serif';
  ctx.fillText('VERLIEHEN AN', rightX, 218);

  const studentName = (st.studentLabel || '').trim() || 'Waldkita-Matheprofi';
  ctx.fillStyle = '#2d1c0e';
  ctx.font = '800 34px Georgia, "Times New Roman", serif';
  ctx.fillText(studentName.slice(0, 28), rightX, 260, rightW);

  ctx.strokeStyle = '#d2b483';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(rightX, 274);
  ctx.lineTo(rightX + rightW, 274);
  ctx.stroke();

  const fest = getFestStamps(st);
  const readiness = computeExamReadiness(st, getSrsNow(st));
  const best = getBestMockExam(st);

  ctx.fillStyle = '#473320';
  ctx.font = '600 18px system-ui, -apple-system, sans-serif';
  ctx.fillText('für herausragende mathematische Ausdauer in allen', rightX, 310);
  ctx.fillText('Stationen der Waldkita-Festwoche & MBA-Vorbereitung.', rightX, 336);

  // 3 KPI pill cards on the right
  const kpis = [
    { lbl: 'FESTSTEMPEL', val: `${fest.earned} / ${fest.total}` },
    { lbl: 'PRÜFUNGSREIFE', val: `${readiness.overallPct} %` },
    { lbl: 'MINI-MBA BESTWERT', val: best ? `Note ${best.grade} (${best.pct}%)` : 'Offen' }
  ];
  const cardGap = 14;
  const cardW = (rightW - cardGap * 2) / 3;
  kpis.forEach((k, i) => {
    const kx = rightX + i * (cardW + cardGap);
    const ky = 362;
    ctx.fillStyle = '#fffdf7';
    ctx.strokeStyle = '#c4a46e';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(kx, ky, cardW, 70, 12);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#7e5d33';
    ctx.font = '800 11px system-ui, -apple-system, sans-serif';
    ctx.fillText(k.lbl, kx + cardW / 2, ky + 24);
    ctx.fillStyle = '#2d573b';
    ctx.font = '900 19px system-ui, -apple-system, sans-serif';
    ctx.fillText(k.val, kx + cardW / 2, ky + 52, cardW - 10);
  });

  // 5. All 6 MBA Topic Stamps Grid
  const gridY = 472;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#3f6b4e';
  ctx.font = '800 15px system-ui, -apple-system, sans-serif';
  ctx.fillText('ABGESCHLOSSENE MBA-KOMPETENZFELDER', 74, gridY);

  const colW = (W - 148 - 20) / 2;
  MOCK_CHAPTERS.forEach((ch, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const bx = 74 + col * (colW + 20);
    const by = gridY + 16 + row * 64;
    const stamp = fest.stamps[idx];
    const done = stamp?.status === 'done';

    ctx.fillStyle = done ? '#ebf6ea' : '#fbf4e3';
    ctx.strokeStyle = done ? '#558b60' : '#cfb88e';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(bx, by, colW, 52, 11);
    ctx.fill();
    ctx.stroke();

    // Circle checkmark
    ctx.fillStyle = done ? '#3f6b4e' : '#d5c09b';
    ctx.beginPath();
    ctx.arc(bx + 26, by + 26, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = '900 16px system-ui, -apple-system, sans-serif';
    ctx.fillText(done ? '✓' : String(idx + 1), bx + 26, by + 32);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#352212';
    ctx.font = '800 17px system-ui, -apple-system, sans-serif';
    ctx.fillText(`${ch.ico}  ${ch.title}`, bx + 52, by + 32);

    const chReady = readiness.chapters[idx]?.readinessPct ?? 0;
    ctx.textAlign = 'right';
    ctx.fillStyle = done ? '#2b593a' : '#7b6140';
    ctx.font = '800 14px system-ui, -apple-system, sans-serif';
    ctx.fillText(done ? `Meister ✓ · ${chReady}%` : `${chReady}%`, bx + colW - 16, by + 31);
  });

  // 6. Footer signature line & golden Fuchsbau wax seal
  const footY = H - 96;
  const dateStr = new Date().toLocaleDateString('de-DE', {
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  });

  ctx.textAlign = 'left';
  ctx.fillStyle = '#6e5232';
  ctx.font = '700 15px system-ui, -apple-system, sans-serif';
  ctx.fillText(`Waldkita Fuchsbau, den ${dateStr}`, 74, footY + 12);

  ctx.strokeStyle = '#b49464';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(74, footY + 24);
  ctx.lineTo(390, footY + 24);
  ctx.stroke();

  ctx.fillStyle = '#7e6340';
  ctx.font = '600 13px system-ui, -apple-system, sans-serif';
  ctx.fillText('Lio, Mia, der kleine Fuchs & das Matholia-Lernatelier', 74, footY + 44);

  // Scalloped Golden Wax Seal on bottom right
  const sx = W - 150;
  const sy = H - 106;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.fillStyle = '#c88c28';
  ctx.beginPath();
  const teeth = 18;
  for (let i = 0; i < teeth * 2; i++) {
    const a = (i * Math.PI) / teeth;
    const rad = i % 2 === 0 ? 48 : 42;
    const px = Math.cos(a) * rad;
    const py = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#f8e39e';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, 34, 0, Math.PI * 2);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff9e6';
  ctx.font = '800 11px system-ui, -apple-system, sans-serif';
  ctx.fillText('FUCHSBAU', 0, -11);
  ctx.font = '900 19px Georgia, serif';
  ctx.fillText('MBA', 0, 10);
  ctx.font = '800 10px system-ui, -apple-system, sans-serif';
  ctx.fillText('★ SIEGEL ★', 0, 24);
  ctx.restore();
}

export function openCertificateView(host: DialogHost, backFn?: () => void): void {
  const st = host.getState();
  const status = getFestivalStatus(st);
  const finaleImg = new Image();
  finaleImg.src = resolveStorySrc('fest_page3', './assets/fest_page3.webp');

  host.renderShell({
    tag: 'WALDKITA-MBA-URKUNDE · DRUCK- & SPEICHERFÄHIG',
    title: 'Deine persönliche Festwochen-Urkunde',
    html: `
      <label class="nb-field">
        <span>Name oder Kürzel auf der Urkunde (bleibt nur lokal auf deinem Gerät)</span>
        <input type="text" class="nb-input" id="certNameInput" value="${escHtml(st.studentLabel || '')}" placeholder="z. B. Mia K. · Klasse 10b" maxlength="48" autocomplete="off">
      </label>
      <div class="cert-canvas-wrap">
        <canvas id="certCanvas" width="1200" height="848" aria-label="Waldkita-MBA-Urkunde"></canvas>
      </div>
      <div class="export-btn-row" style="margin-top:10px">
        <button type="button" class="flip-btn on" id="dlCertPngBtn">📥 Als PNG speichern</button>
        <button type="button" class="flip-btn" id="printCertBtn">🖨️ Drucken</button>
        <button type="button" class="flip-btn exam-btn" id="openStoryFromCertBtn">📖 Bildgeschichte</button>
      </div>
      <div id="certStatusNote" class="nb-small" style="margin-top:8px;font-weight:800;color:#275838" hidden></div>
      ${!status.unlocked
        ? `<p class="nb-small" style="margin-top:8px">ℹ️ Vorschau aktiv – sammle alle <b>6 / 6 Stempel</b> und bestehe eine <b>Mini-MBA-Prüfung</b>, damit alle Felder auf der Urkunde glänzen!</p>`
        : ''}
    `,
    actions: [
      {
        label: backFn ? 'Zurück' : 'Schließen',
        style: 'primary',
        onClick: () => backFn ? backFn() : host.close()
      }
    ]
  });

  const cv = host.body.querySelector<HTMLCanvasElement>('#certCanvas');
  const redraw = () => {
    if (cv) drawCertificateCanvas(cv, st, finaleImg);
  };
  finaleImg.onload = redraw;
  redraw();

  const showStatus = (msg: string) => {
    const el = host.body.querySelector<HTMLElement>('#certStatusNote');
    if (el) {
      el.textContent = `✓ ${msg}`;
      el.hidden = false;
    }
    host.onToast(msg);
  };

  const nameInp = host.body.querySelector<HTMLInputElement>('#certNameInput');
  nameInp?.addEventListener('input', () => {
    st.studentLabel = nameInp.value.slice(0, 48);
    host.onSave();
    redraw();
  });

  host.body.querySelector<HTMLButtonElement>('#dlCertPngBtn')?.addEventListener('click', () => {
    playSfx('correct');
    if (!cv) return;
    try {
      const slug = (st.studentLabel || 'waldkita').trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'waldkita';
      const url = cv.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = `waldkita-mba-urkunde-${slug}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      showStatus(`Urkunde „waldkita-mba-urkunde-${slug}.png“ gespeichert!`);
    } catch {
      showStatus('Download blockiert – bitte Rechtsklick auf die Urkunde → Bild speichern nutzen.');
    }
  });

  host.body.querySelector<HTMLButtonElement>('#printCertBtn')?.addEventListener('click', () => {
    playSfx('tap');
    if (!cv) return;
    try {
      const dataUrl = cv.toDataURL('image/png');
      const w = window.open('', '_blank', 'width=980,height=720');
      if (w) {
        w.document.write(`<!doctype html><html lang="de"><head><meta charset="utf-8"><title>Waldkita-MBA-Urkunde</title><style>body{margin:0;display:grid;place-items:center;min-height:100vh;background:#f7f1e1}img{max-width:100%;height:auto;box-shadow:0 10px 30px rgba(0,0,0,.15)}@media print{body{background:#fff}img{box-shadow:none;width:100%}}</style></head><body><img src="${dataUrl}" alt="Waldkita-MBA-Urkunde"><script>window.onload=function(){window.print();};</script></body></html>`);
        w.document.close();
        showStatus('Druckansicht der Urkunde geöffnet!');
      } else {
        window.print();
        showStatus('Druckdialog aufgerufen!');
      }
    } catch {
      showStatus('Druckdialog konnte nicht geöffnet werden – bitte PNG speichern.');
    }
  });

  host.body.querySelector<HTMLButtonElement>('#openStoryFromCertBtn')?.addEventListener('click', () => {
    playSfx('tap');
    host.openFestivalStory(() => openCertificateView(host, backFn), !status.unlocked);
  });
}
