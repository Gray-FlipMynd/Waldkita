import type { ChapterId, SaveState } from '../types';
import { CH01_TASKS } from '../chapters/ch01_bauwagen';
import { CH01B_TASKS } from '../chapters/ch01b_rezeptbuch';
import { CH02_TASKS } from '../chapters/ch02_baumhaus';
import { CH02B_TASKS } from '../chapters/ch02b_formen';
import { CH03_TASKS } from '../chapters/ch03_waldrand';
import { CH04_TASKS } from '../chapters/ch04_morgenkreis';
import { CH05_TASKS } from '../chapters/ch05_werkstatt';
import { CH05B_TASKS } from '../chapters/ch05b_parabeln';
import { CH06_TASKS } from '../chapters/ch06_quelle';

export interface ChapterGuideTarget {
  chapterId: ChapterId;
  zoneId: 'bauwagen' | 'baumhaus' | 'waldrand' | 'morgenkreis' | 'werkstatt' | 'quelle';
  ico: string;
  label: string;
  kicker: string;
  walkTitle: string;
  bannerText: string;
  handoffQuote: string;
  handoffBtnLabel: string;
  cameraFocus: { x: number; y: number };
  cuePos: { x: number; y: number };
  fipsSpot: { x: number; y: number };
  waitingKid?: {
    kind: 'mia' | 'ben';
    x: number;
    y: number;
    flip?: boolean;
  };
}

export interface FestStamp {
  id: string;
  num: number;
  ico: string;
  title: string;
  subtitle: string;
  status: 'done' | 'active' | 'next' | 'upcoming';
  chapterId?: ChapterId;
}

export const CHAPTER_GUIDES: Record<ChapterId, ChapterGuideTarget> = {
  ch01: {
    chapterId: 'ch01',
    zoneId: 'bauwagen',
    ico: '🥧',
    label: 'Bauwagen-Backstube (1A)',
    kicker: 'Festwoche · Schritt 1A',
    walkTitle: 'Zu Lio am Bauwagen laufen',
    bannerText: 'Lio winkt vom Bauwagen: Gemeinsam decken wir das Waldfest-Picknick!',
    handoffQuote: '„Unser Picknick für die Fuchsgruppe steht! Morgen kommen auch Eltern & Geschwister – dafür klappen wir direkt das Bauwagen-Rezeptbuch auf!“',
    handoffBtnLabel: 'Weiter zum Rezeptbuch (1B)',
    cameraFocus: { x: 740, y: 380 },
    cuePos: { x: 682, y: 342 },
    fipsSpot: { x: 760, y: 465 }
  },
  ch01b: {
    chapterId: 'ch01b',
    zoneId: 'bauwagen',
    ico: '📖',
    label: 'Bauwagen-Rezeptbuch (1B)',
    kicker: 'Als Nächstes · Schritt 1B',
    walkTitle: 'Rezeptbuch am Bauwagen öffnen',
    bannerText: 'Lio schlägt das große Bauwagen-Rezeptbuch für die Eltern-Portionen auf!',
    handoffQuote: '„Alle Rezepte sitzen! Oben an der alten Eiche winkt schon Mia: Vor dem Fest wollen wir das Baumhaus-Atelier sicher ausmessen!“',
    handoffBtnLabel: 'Zu Mia ans Baumhaus laufen',
    cameraFocus: { x: 740, y: 380 },
    cuePos: { x: 682, y: 342 },
    fipsSpot: { x: 760, y: 465 }
  },
  ch02: {
    chapterId: 'ch02',
    zoneId: 'baumhaus',
    ico: '🌳',
    label: 'Baumhaus-Atelier (2A)',
    kicker: 'Als Nächstes · Schritt 2A',
    walkTitle: 'Zu Mia ans Baumhaus laufen',
    bannerText: 'Mia winkt an der alten Eiche: Das Baumhaus-Atelier wartet auf deine Baupläne!',
    handoffQuote: '„Das Baumhaus-Atelier steht! Gleich daneben öffnen wir jetzt unser Formen- & Drachenatelier (2B) – für Sandkasten, Trapez-Überdachung, Winddrachen und den runden Blütenkranz!“',
    handoffBtnLabel: 'Weiter zum Formen-Atelier (2B)',
    cameraFocus: { x: 1185, y: 330 },
    cuePos: { x: 1096, y: 344 },
    fipsSpot: { x: 1030, y: 475 },
    waitingKid: { kind: 'mia', x: 1126, y: 454, flip: true }
  },
  ch02b: {
    chapterId: 'ch02b',
    zoneId: 'baumhaus',
    ico: '🪁',
    label: 'Formen- & Drachenatelier (2B)',
    kicker: 'Als Nächstes · Schritt 2B',
    walkTitle: 'Formen-Atelier am Baumhaus öffnen',
    bannerText: 'Mia winkt aus dem Baumhaus-Atelier: Sandkasten, Trapez-Überdachung, Winddrachen & Blütenkranz warten!',
    handoffQuote: '„Alle Flächen & Formen rund ums Baumhaus sitzen! Am Waldrand wartet schon Ben am Tausch-Tisch – die ersten Eltern kommen gleich zum Herbst-Basar!“',
    handoffBtnLabel: 'Zu Ben an den Waldrand laufen',
    cameraFocus: { x: 1185, y: 330 },
    cuePos: { x: 1096, y: 344 },
    fipsSpot: { x: 1030, y: 475 },
    waitingKid: { kind: 'mia', x: 1126, y: 454, flip: true }
  },
  ch03: {
    chapterId: 'ch03',
    zoneId: 'waldrand',
    ico: '🪧',
    label: 'Waldrand-Basar (Kap. 3)',
    kicker: 'Als Nächstes · Kapitel 3',
    walkTitle: 'Zu Ben an den Waldrand laufen',
    bannerText: 'Ben wartet am Tausch-Tisch am Waldrand: Preise, Rabatte & Ausflugs-Listen fehlen noch!',
    handoffQuote: '„Der Waldkita-Basar war ein voller Erfolg! Am Lagerfeuer im Morgenkreis wartet schon Mia – dort werten wir Wetterdaten, Kastanien und das Glücksspiel aus!“',
    handoffBtnLabel: 'Zu Mia an den Morgenkreis laufen',
    cameraFocus: { x: 410, y: 335 },
    cuePos: { x: 364, y: 300 },
    fipsSpot: { x: 468, y: 446 },
    waitingKid: { kind: 'ben', x: 364, y: 398, flip: false }
  },
  ch04: {
    chapterId: 'ch04',
    zoneId: 'morgenkreis',
    ico: '🔥',
    label: 'Morgenkreis & Tipi (Kap. 4)',
    kicker: 'Als Nächstes · Kapitel 4',
    walkTitle: 'Zu Mia an den Morgenkreis laufen',
    bannerText: 'Mia winkt am warmen Lagerfeuer: Wetterdaten, Kastanien-Statistik & Glücksspiel warten!',
    handoffQuote: '„Am Lagerfeuer leuchtet alles und der Waldtee duftet! Unter der hellen Birke winkt schon Ben in der Holz-Werkstatt – die neue Seilbahn wartet!“',
    handoffBtnLabel: 'Zu Ben in die Holz-Werkstatt laufen',
    cameraFocus: { x: 295, y: 500 },
    cuePos: { x: 422, y: 446 },
    fipsSpot: { x: 468, y: 570 },
    waitingKid: { kind: 'mia', x: 424, y: 550, flip: true }
  },
  ch05: {
    chapterId: 'ch05',
    zoneId: 'werkstatt',
    ico: '🪵',
    label: 'Holz-Werkstatt (5A)',
    kicker: 'Als Nächstes · Schritt 5A',
    walkTitle: 'Zu Ben in die Holz-Werkstatt laufen',
    bannerText: 'Ben wartet an der Werkbank unter der Birke: Steigung, Tarife & die neue Seilbahn stehen an!',
    handoffQuote: '„Die Seilbahn flitzt von der Eiche zur Birke! Gleich neben der Werkbank öffnen wir jetzt die Parabel-Werkstatt (5B) – für Binomische Formeln, p-q-Formel, unseren Birken-Parabelbogen & Lios Zapfen-Zielwurf!“',
    handoffBtnLabel: 'Weiter zur Parabel-Werkstatt (5B)',
    cameraFocus: { x: 1345, y: 690 },
    cuePos: { x: 1258, y: 676 },
    fipsSpot: { x: 1135, y: 695 },
    waitingKid: { kind: 'ben', x: 1258, y: 778, flip: true }
  },
  ch05b: {
    chapterId: 'ch05b',
    zoneId: 'werkstatt',
    ico: '🏹',
    label: 'Parabel-Werkstatt (5B)',
    kicker: 'Als Nächstes · Schritt 5B',
    walkTitle: 'Parabel-Werkstatt unter der Birke öffnen',
    bannerText: 'Ben wartet mit Zirkel & Tafel an der Werkbank: Binomische Formeln, p-q-Formel & Parabelbogen warten!',
    handoffQuote: '„Seilbahn, Birken-Parabelbogen & Erdbeerbeet sitzen perfekt! Unten an der Waldquelle winkt schon Mia an der Bambusbahn – dort wartet das große Wasser- & Volumen-Finale!“',
    handoffBtnLabel: 'Zu Mia an die Waldquelle laufen',
    cameraFocus: { x: 1345, y: 690 },
    cuePos: { x: 1258, y: 676 },
    fipsSpot: { x: 1135, y: 695 },
    waitingKid: { kind: 'ben', x: 1258, y: 778, flip: true }
  },
  ch06: {
    chapterId: 'ch06',
    zoneId: 'quelle',
    ico: '💧',
    label: 'Waldquelle & Bambusbahn (Kap. 6)',
    kicker: 'Großes Finale · Kapitel 6',
    walkTitle: 'Zu Mia an die Waldquelle laufen',
    bannerText: 'Mia winkt an der Waldquelle & Bambusbahn: Liter, Quader, Oberfläche & Regenfass warten!',
    handoffQuote: '„Alle 6 Stationen unserer Waldkita glänzen – vom Bauwagen über die Parabel-Werkstatt bis zur leuchtenden Waldquelle! Schau dir jetzt deine komplette 6/6 Stempelkarte & Prüfungsreife an.“',
    handoffBtnLabel: 'Alle 6 Stempel auf der Festkarte ansehen',
    cameraFocus: { x: 355, y: 720 },
    cuePos: { x: 492, y: 660 },
    fipsSpot: { x: 632, y: 730 },
    waitingKid: { kind: 'mia', x: 516, y: 718, flip: false }
  }
};

export function isChapterDone(st: SaveState, id: ChapterId): boolean {
  if (id === 'ch01') return st.ch01.step > CH01_TASKS.length && st.ch01.reviewQueue.length === 0;
  if (id === 'ch01b') return st.ch01b.step > CH01B_TASKS.length && st.ch01b.reviewQueue.length === 0;
  if (id === 'ch02') return st.ch02.step > CH02_TASKS.length && st.ch02.reviewQueue.length === 0;
  if (id === 'ch02b') return st.ch02b.step > CH02B_TASKS.length && st.ch02b.reviewQueue.length === 0;
  if (id === 'ch03') return st.ch03.step > CH03_TASKS.length && st.ch03.reviewQueue.length === 0;
  if (id === 'ch04') return st.ch04.step > CH04_TASKS.length && st.ch04.reviewQueue.length === 0;
  if (id === 'ch05') return st.ch05.step > CH05_TASKS.length && st.ch05.reviewQueue.length === 0;
  if (id === 'ch05b') return st.ch05b.step > CH05B_TASKS.length && st.ch05b.reviewQueue.length === 0;
  return st.ch06.step > CH06_TASKS.length && st.ch06.reviewQueue.length === 0;
}

export function isChapterStarted(st: SaveState, id: ChapterId): boolean {
  return st[id].step > 0;
}

export function getNextChapterInStory(id: ChapterId): ChapterId | null {
  if (id === 'ch01') return 'ch01b';
  if (id === 'ch01b') return 'ch02';
  if (id === 'ch02') return 'ch02b';
  if (id === 'ch02b') return 'ch03';
  if (id === 'ch03') return 'ch04';
  if (id === 'ch04') return 'ch05';
  if (id === 'ch05') return 'ch05b';
  if (id === 'ch05b') return 'ch06';
  return null;
}

/** Computes the organic next chapter along the Waldkita Festwoche storyline (or null when all 6 stations are mastered). */
export function getRecommendedNext(st: SaveState): ChapterGuideTarget | null {
  if (!isChapterDone(st, 'ch01')) return CHAPTER_GUIDES.ch01;
  if (!isChapterDone(st, 'ch01b')) return CHAPTER_GUIDES.ch01b;
  if (!isChapterDone(st, 'ch02')) return CHAPTER_GUIDES.ch02;
  if (!isChapterDone(st, 'ch02b')) return CHAPTER_GUIDES.ch02b;
  if (!isChapterDone(st, 'ch03')) return CHAPTER_GUIDES.ch03;
  if (!isChapterDone(st, 'ch04')) return CHAPTER_GUIDES.ch04;
  if (!isChapterDone(st, 'ch05')) return CHAPTER_GUIDES.ch05;
  if (!isChapterDone(st, 'ch05b')) return CHAPTER_GUIDES.ch05b;
  if (!isChapterDone(st, 'ch06')) return CHAPTER_GUIDES.ch06;
  return null;
}

/** 6-stamp unified Festwoche card shown in the Skizzenbuch so all 6 stations feel like one cohesive journey from day 1. */
export function getFestStamps(st: SaveState): { stamps: FestStamp[]; earned: number; total: number } {
  const ch1Done = isChapterDone(st, 'ch01') && isChapterDone(st, 'ch01b');
  const ch1Active = !ch1Done && (isChapterStarted(st, 'ch01') || isChapterStarted(st, 'ch01b'));
  const ch2Done = isChapterDone(st, 'ch02') && isChapterDone(st, 'ch02b');
  const ch2Active = !ch2Done && (isChapterStarted(st, 'ch02') || isChapterStarted(st, 'ch02b'));
  const ch3Done = isChapterDone(st, 'ch03');
  const ch3Active = !ch3Done && isChapterStarted(st, 'ch03');
  const ch4Done = isChapterDone(st, 'ch04');
  const ch4Active = !ch4Done && isChapterStarted(st, 'ch04');
  const ch5Done = isChapterDone(st, 'ch05') && isChapterDone(st, 'ch05b');
  const ch5Active = !ch5Done && (isChapterStarted(st, 'ch05') || isChapterStarted(st, 'ch05b'));
  const ch6Done = isChapterDone(st, 'ch06');
  const ch6Active = !ch6Done && isChapterStarted(st, 'ch06');

  const rec = getRecommendedNext(st);
  const recGroup = rec
    ? (rec.chapterId === 'ch01' || rec.chapterId === 'ch01b' ? '1' : (rec.chapterId === 'ch02' || rec.chapterId === 'ch02b') ? '2' : rec.chapterId === 'ch03' ? '3' : rec.chapterId === 'ch04' ? '4' : (rec.chapterId === 'ch05' || rec.chapterId === 'ch05b') ? '5' : '6')
    : 'done';

  const stamps: FestStamp[] = [
    {
      id: 's1',
      num: 1,
      ico: '🚐',
      title: 'Bauwagen & Rezeptbuch',
      subtitle: ch1Done ? '1A & 1B gemeistert ✓' : isChapterDone(st, 'ch01') ? '1A ✓ · Rezeptbuch (1B) offen' : 'Bruchrechnung (+, −, ×, ÷)',
      status: ch1Done ? 'done' : ch1Active ? 'active' : recGroup === '1' ? 'next' : 'active',
      chapterId: isChapterDone(st, 'ch01') ? 'ch01b' : 'ch01'
    },
    {
      id: 's2',
      num: 2,
      ico: '🌳',
      title: 'Baumhaus & Formen-Atelier',
      subtitle: ch2Done ? '2A & 2B gemeistert ✓' : isChapterDone(st, 'ch02') ? '2A ✓ · Formen-Atelier (2B) offen' : 'Alle Flächen, Umfang & Maßstab',
      status: ch2Done ? 'done' : ch2Active ? 'active' : recGroup === '2' ? 'next' : 'upcoming',
      chapterId: isChapterDone(st, 'ch02') ? 'ch02b' : 'ch02'
    },
    {
      id: 's3',
      num: 3,
      ico: '🪧',
      title: 'Waldrand-Basar',
      subtitle: ch3Done ? 'Basar leuchtet ✓' : 'Prozent, Rabatt & Dreisatz',
      status: ch3Done ? 'done' : ch3Active ? 'active' : recGroup === '3' ? 'next' : 'upcoming',
      chapterId: 'ch03'
    },
    {
      id: 's4',
      num: 4,
      ico: '🔥',
      title: 'Morgenkreis & Tipi',
      subtitle: ch4Done ? 'Feuerkreis leuchtet ✓' : 'Statistik, Mittelwert & Zufall',
      status: ch4Done ? 'done' : ch4Active ? 'active' : recGroup === '4' ? 'next' : 'upcoming',
      chapterId: 'ch04'
    },
    {
      id: 's5',
      num: 5,
      ico: '🪵',
      title: 'Holz-Werkstatt & Parabeln',
      subtitle: ch5Done ? '5A & 5B gemeistert ✓' : isChapterDone(st, 'ch05') ? '5A ✓ · Parabel-Werkstatt (5B) offen' : 'Lineare & Quadratische Funktionen',
      status: ch5Done ? 'done' : ch5Active ? 'active' : recGroup === '5' ? 'next' : 'upcoming',
      chapterId: isChapterDone(st, 'ch05') ? 'ch05b' : 'ch05'
    },
    {
      id: 's6',
      num: 6,
      ico: '💧',
      title: 'Waldquelle & Bambusbahn',
      subtitle: ch6Done ? 'Waldquelle leuchtet ✓' : 'Volumen, Körper & Einheiten',
      status: ch6Done ? 'done' : ch6Active ? 'active' : recGroup === '6' ? 'next' : 'upcoming',
      chapterId: 'ch06'
    }
  ];

  const earned = stamps.filter(s => s.status === 'done').length;
  return { stamps, earned, total: stamps.length };
}
