import type { TaskDef } from '../types';

export const CH02B_PHASES = [
  'Formen- & Drachenatelier',
  'Quadrat & Parallelogramm',
  'Trapez-Dach & Gruppentisch',
  'Winddrachen & Raute',
  'Kreis: Umfang & Fläche',
  'MBA-Formencheck'
] as const;

export const CH02B_STAGES = [
  '',
  'Die bunten Formen-Wimpel flattern am Baumhaus!',
  'Die trapezförmige Holz-Überdachung schützt das Bücherregal!',
  'Der Waldkita-Winddrachen & das Rauten-Banner schmücken die Eiche!',
  'Der runde Blütenkranz & alle Formen-Lichter schmücken die Eiche!'
] as const;

/** Adaptive follow-up generator for Chapter 2B (All MBA plane shapes) */
export function makeCh02bFollowUp(
  kind: 'square' | 'para' | 'trapez' | 'kite_rhombus' | 'circle',
  baseId: string,
  phase: number
): TaskDef {
  if (kind === 'square') {
    return {
      id: `${baseId}_extra`,
      phase,
      title: 'Kurz selbst nachschärfen: Quadrat',
      prompt: 'Ein quadratisches Spiel- & Bewegungsfeld neben dem Baumhaus hat die Seitenlänge <b>a = 7 m</b>. Berechne <b>Flächeninhalt A</b> und <b>Umfang u</b>!',
      visual: { type: 'square_blueprint', aLabel: 'a = 7 m', title: 'Spielfeld-Quadrat' },
      fields: [
        { kind: 'number', label: 'Flächeninhalt A (m²)', placeholder: '?' },
        { kind: 'number', label: 'Umfang u (m)', placeholder: '?' }
      ],
      solution: [49, 28],
      hints: [
        'Beim Quadrat sind alle 4 Seiten gleich lang: A = a · a und u = 4 · a.',
        'Rechne A = 7 · 7 und u = 4 · 7.',
        'A = 49 m² und Umfang u = 28 m!'
      ]
    };
  }
  if (kind === 'para') {
    return {
      id: `${baseId}_extra`,
      phase,
      title: 'Kurz selbst nachschärfen: Parallelogramm',
      prompt: 'Ein schräger Rindenmulch-Spielplatz (Parallelogramm) hat die Grundseite <b>a = 6 m</b>, die schräge Seitenkante <b>b = 4 m</b> und die <b>senkrechte Höhe h = 3 m</b>. Berechne Fläche und Umfang!',
      visual: { type: 'para_blueprint', baseLabel: 'a = 6 m', slantLabel: 'b = 4 m', heightLabel: 'h = 3 m' },
      fields: [
        { kind: 'number', label: 'Flächeninhalt A (m²)', placeholder: '?' },
        { kind: 'number', label: 'Umfang u (m)', placeholder: '?' }
      ],
      solution: [18, 20],
      hints: [
        'Für die Fläche brauchst du Grundseite × senkrechte Höhe (A = a · h), für den Umfang alle 4 Außenkanten (u = 2a + 2b).',
        'A = 6 · 3 = 18 m² und u = 2 · 6 + 2 · 4.',
        'Fläche A = 18 m² und Umfang u = 20 m!'
      ]
    };
  }
  if (kind === 'trapez') {
    return {
      id: `${baseId}_extra`,
      phase,
      title: 'Kurz selbst nachschärfen: Trapez',
      prompt: 'Ein trapezförmiges Sonnensegel über der Spielwiese hat die parallelen Seiten <b>a = 8 m</b> und <b>c = 4 m</b> sowie die Höhe <b>h = 5 m</b>. Wie groß ist die Fläche?',
      visual: { type: 'trapez_blueprint', aLabel: 'a = 8 m', cLabel: 'c = 4 m', hLabel: 'h = 5 m' },
      fields: [{ kind: 'number', label: 'Flächeninhalt A (m²)', placeholder: '?' }],
      solution: [30],
      hints: [
        'Trapez-Formel: A = ((a + c) ÷ 2) · h.',
        'Mittlere Länge: (8 + 4) ÷ 2 = 6 m, mal h = 5 m.',
        '((8 + 4) ÷ 2) · 5 = 6 · 5 = 30 m²!'
      ]
    };
  }
  if (kind === 'kite_rhombus') {
    return {
      id: `${baseId}_extra`,
      phase,
      title: 'Kurz selbst nachschärfen: Drachenviereck',
      prompt: 'Ein Winddrachen hat die beiden senkrechten Holzleisten (Diagonalen) <b>e = 10 dm</b> und <b>f = 6 dm</b>. Berechne seine Fläche!',
      fields: [{ kind: 'number', label: 'Flächeninhalt A (dm²)', placeholder: '?' }],
      solution: [30],
      hints: [
        'Bei Drache und Raute halbiert man das Rechteck aus den beiden Diagonalen: A = (e · f) ÷ 2.',
        'Rechne (10 · 6) ÷ 2 = 60 ÷ 2.',
        'Die Drachenfläche beträgt genau 30 dm²!'
      ]
    };
  }
  return {
    id: `${baseId}_extra`,
    phase,
    title: 'Kurz selbst nachschärfen: Kreis (π = 3,14)',
    prompt: 'Ein rundes Holzschild hat den <b>Durchmesser d = 20 cm</b> (rechne mit <b>π = 3,14</b>). Berechne zuerst den <b>Umfang u</b> und dann den <b>Flächeninhalt A</b>!',
    visual: { type: 'circle_blueprint', dLabel: 'd = 20 cm', mode: 'both' },
    fields: [
      { kind: 'number', label: 'Umfang u (cm)', placeholder: '?' },
      { kind: 'number', label: 'Flächeninhalt A (cm²)', placeholder: '?' }
    ],
    solution: [62.8, 314],
    hints: [
      'Umfang: u = π · d. Für die Fläche zuerst den Radius halbieren: r = d ÷ 2 = 10 cm, dann A = π · r².',
      'u = 3,14 · 20 = 62,8 cm und A = 3,14 · 10 · 10.',
      'Umfang u = 62,8 cm und Fläche A = 314 cm²!'
    ]
  };
}

/**
 * 100% ORIGINAL Grade-10 MBA Chapter 2B:
 * Formen- & Drachenatelier — Quadrat, Parallelogramm, Trapez, Drache, Raute & Kreis (Umfang + Fläche).
 * ZERO spoilers in prompts, labels, or placeholders.
 */
export const CH02B_TASKS: TaskDef[] = [
  // === PHASE 1: Quadrat & Parallelogramm ===
  {
    id: 'c2b_square_basic',
    phase: 1,
    title: 'Quadratischer Sandkasten neben der Eiche',
    prompt: 'Direkt neben der alten Eiche bauen wir einen <b>quadratischen Waldkita-Sandkasten</b> mit der Seitenlänge <b>a = 6 m</b> (alle 4 Seiten sind gleich lang!). Berechne <b>Flächeninhalt A</b> und <b>Umfang u</b>!',
    visual: { type: 'square_blueprint', aLabel: 'a = 6 m', title: 'Sandkasten-Quadrat' },
    fields: [
      { kind: 'number', label: 'Flächeninhalt A (m²)', placeholder: '?' },
      { kind: 'number', label: 'Umfang u (m)', placeholder: '?' }
    ],
    solution: [36, 24],
    hints: [
      'Quadrat-Regel: Fläche A = a · a (oder a²) und Umfang u = 4 · a.',
      'Rechne A = 6 · 6 = 36 m² und u = 4 · 6.',
      'A = 36 m² und Umfang u = 24 m – alle 4 Seiten sind gleich lang!'
    ],
    meta: { adaptiveKind: 'square' }
  },
  {
    id: 'c2b_para_cut',
    phase: 1,
    title: 'Warum gilt beim Parallelogramm A = g · h?',
    prompt: 'Über der Spielwiese hängt ein schräges <b>Sonnensegel</b> (Parallelogramm) mit Grundseite <b>g = 7 m</b> und senkrechter Höhe <b>h = 4 m</b>. Tippe auf <b>„✂️ Ecke abschneiden & rüberschieben“</b>, schau was entsteht, und berechne die Fläche!',
    fields: [
      { kind: 'para_shear', base: 7, height: 4 },
      { kind: 'number', label: 'Flächeninhalt A (m²)', placeholder: '?' }
    ],
    solution: [1, 28],
    hints: [
      'Tippe zuerst auf den Button „✂️ Ecke abschneiden & rüberschieben“ unter der Skizze!',
      'Das abgeschnittene Dreieck passt exakt auf die rechte Seite → es entsteht ein 7 m × 4 m-Rechteck.',
      'A = g · h = 7 · 4 = 28 m² – jedes Parallelogramm hat dieselbe Fläche wie sein Rechteck!'
    ]
  },
  {
    id: 'c2b_para_trap',
    phase: 1,
    title: 'Achtung Höhen-Falle beim Parallelogramm!',
    prompt: 'Für unsere bunte <b>Formen-Wimpelkette</b> am Baumhaus schneiden wir ein schräges Stoff-Banner (Parallelogramm) mit Grundseite <b>a = 8 dm</b>, schräger Seitenkante <b>b = 5 dm</b> und <b>senkrechter Höhe h = 4 dm</b> zu. Berechne <b>Flächeninhalt A</b> und <b>Umfang u</b>!',
    visual: { type: 'para_blueprint', baseLabel: 'a = 8 dm', slantLabel: 'b = 5 dm (schräg)', heightLabel: 'h = 4 dm' },
    fields: [
      { kind: 'number', label: 'Flächeninhalt A (dm²)', placeholder: '?' },
      { kind: 'number', label: 'Umfang u (dm)', placeholder: '?' }
    ],
    solution: [32, 26],
    hints: [
      'MBA-Falle: Für die Fläche zählt nur die senkrechte Höhe h (nicht die schräge Seite b!), beim Umfang dagegen zählt der äußere Rand (a und b).',
      'Fläche: A = 8 · 4 = 32 dm². Umfang: u = 2 · 8 + 2 · 5.',
      'A = 32 dm² und u = 26 dm – die bunten Formen-Wimpel flattern jetzt am Baumhaus!'
    ],
    meta: { adaptiveKind: 'para' },
    clearingStage: 1
  },

  // === PHASE 2: Trapez ===
  {
    id: 'c2b_trapez_area',
    phase: 2,
    title: 'Trapez-Gruppentisch: Die mittlere Länge',
    prompt: 'Der neue Maltisch hat die Form eines <b>Trapezes</b>: Unten ist er <b>a = 10 dm</b> lang, oben parallel dazu <b>c = 6 dm</b>, und der Abstand (Höhe) beträgt <b>h = 4 dm</b>. Berechne zuerst die <b>mittlere Länge (a + c) ÷ 2</b> und dann die <b>Fläche A</b>!',
    visual: { type: 'trapez_blueprint', aLabel: 'a = 10 dm', cLabel: 'c = 6 dm', hLabel: 'h = 4 dm' },
    fields: [
      { kind: 'number', label: 'Mittlere Länge (a + c) ÷ 2 (dm)', placeholder: '?' },
      { kind: 'number', label: 'Flächeninhalt A (dm²)', placeholder: '?' }
    ],
    solution: [8, 32],
    hints: [
      'Ein Trapez gleicht zwei ungleiche Parallelen durch ihren Mittelwert aus: (a + c) ÷ 2.',
      'Mittlere Länge: (10 + 6) ÷ 2 = 8 dm. Fläche: A = 8 · h = 8 · 4.',
      'Mittlere Länge = 8 dm und Fläche A = 32 dm²!'
    ]
  },
  {
    id: 'c2b_trapez_perim',
    phase: 2,
    title: 'Trapez-Überdachung über der Bücherkiste',
    prompt: 'Über der Bücherkiste am Baumhaus montieren wir eine <b>trapezförmige Holz-Überdachung</b> mit <b>a = 10 dm</b>, <b>c = 4 dm</b>, senkrechter Höhe <b>h = 4 dm</b> und zwei gleich langen schrägen Außenkanten <b>b = d = 5 dm</b>. Berechne <b>Fläche A</b> und <b>Umfang u</b>!',
    visual: { type: 'trapez_blueprint', aLabel: 'a = 10 dm', cLabel: 'c = 4 dm', hLabel: 'h = 4 dm', sideLabel: 'b = d = 5 dm' },
    fields: [
      { kind: 'number', label: 'Flächeninhalt A (dm²)', placeholder: '?' },
      { kind: 'number', label: 'Umfang u (dm)', placeholder: '?' }
    ],
    solution: [28, 24],
    hints: [
      'Fläche mit den Parallelen und h: A = ((a + c) ÷ 2) · h. Für den Umfang addierst du alle 4 Außenkanten a + b + c + d!',
      'A = ((10 + 4) ÷ 2) · 4 = 7 · 4. Umfang u = 10 + 5 + 4 + 5.',
      'A = 28 dm² und Umfang u = 24 dm – die Trapez-Überdachung schützt jetzt das Bücherregal!'
    ],
    meta: { adaptiveKind: 'trapez' },
    clearingStage: 2
  },

  // === PHASE 3: Drache & Raute ===
  {
    id: 'c2b_kite_build',
    phase: 3,
    title: 'Der Waldkita-Winddrachen (Drachenviereck)',
    prompt: 'Für den Herbstwind bauen wir einen bunten <b>Bastel-Winddrachen</b>! Seine beiden gekreuzten Holzleisten (Diagonalen) sind <b>e = 25 cm</b> und <b>f = 24 cm</b> lang; die Außenkanten messen oben je <b>a = 15 cm</b> und unten je <b>b = 20 cm</b>. Klappe das <b>Umgebungs-Rechteck</b> auf und berechne <b>Fläche A</b> sowie <b>Umfang u</b>!',
    fields: [
      { kind: 'kite_box', e: 25, f: 24 },
      { kind: 'number', label: 'Flächeninhalt A (cm²)', placeholder: '?' },
      { kind: 'number', label: 'Umfang u (cm)', placeholder: '?' }
    ],
    solution: [1, 300, 70],
    hints: [
      'Tippe zuerst auf den Button „📦 Rechteck um den Drachen zeigen“ — der Drache füllt genau die Hälfte des e × f-Rechtecks!',
      'Fläche: A = (e · f) ÷ 2 = (25 · 24) ÷ 2. Umfang: u = 2 · 15 + 2 · 20.',
      'A = 300 cm² und Umfang u = 70 cm!'
    ]
  },
  {
    id: 'c2b_rhombus',
    phase: 3,
    title: 'Rauten-Filzbanner: Alle 4 Seiten gleich lang!',
    prompt: 'Für das Geländer schneiden die Kinder ein großes <b>Rauten-Filzbanner</b> zu. Eine Raute hat <b>4 gleich lange Seiten</b> (wie ein „schiefes Quadrat“) mit <b>a = 5 dm</b> und senkrechten Diagonalen <b>e = 8 dm</b>, <b>f = 6 dm</b>. Berechne <b>Fläche A</b> und <b>Umfang u</b>!',
    visual: { type: 'rhombus_blueprint', eLabel: 'e = 8 dm', fLabel: 'f = 6 dm', aLabel: 'a = 5 dm' },
    fields: [
      { kind: 'number', label: 'Flächeninhalt A (dm²)', placeholder: '?' },
      { kind: 'number', label: 'Umfang u (dm)', placeholder: '?' }
    ],
    solution: [24, 20],
    hints: [
      'Eine Raute gehört zur Drachen- UND Parallelogramm-Familie: Mit Diagonalen gilt A = (e · f) ÷ 2, und wegen 4 gleichen Seiten gilt u = 4 · a!',
      'A = (8 · 6) ÷ 2 = 48 ÷ 2 und u = 4 · 5.',
      'A = 24 dm² und Umfang u = 20 dm – Winddrachen & Rauten-Banner schmücken jetzt die Eiche!'
    ],
    meta: { adaptiveKind: 'kite_rhombus' },
    clearingStage: 3
  },

  // === PHASE 4: Kreis (Umfang & Fläche) ===
  {
    id: 'c2b_circle_circ',
    phase: 4,
    title: 'Fest-Spielkreis auf der Lichtung: Kreisumfang (π = 3,14)',
    prompt: 'Auf der Lichtung stecken wir mit Seil einen großen <b>runden Fest-Spielkreis</b> ab (<b>Durchmesser d = 10 m</b>). Bestimme zuerst den <b>Radius r</b> und berechne dann die benötigte Seillänge rundherum, also den <b>Kreisumfang u = π · d</b> (rechne mit <b>π = 3,14</b>)!',
    visual: { type: 'circle_blueprint', dLabel: 'd = 10 m', mode: 'circumference' },
    fields: [
      { kind: 'number', label: 'Radius r (m)', placeholder: '?' },
      { kind: 'number', label: 'Kreisumfang u (m)', placeholder: '?' }
    ],
    solution: [5, 31.4],
    hints: [
      'Der Radius r ist immer die Hälfte vom Durchmesser (r = d ÷ 2). Der Umfang ist u = π · d = 2 · π · r.',
      'r = 10 ÷ 2 = 5 m und u = 3,14 · 10.',
      'Radius r = 5 m und Kreisumfang u = 31,4 m!'
    ]
  },
  {
    id: 'c2b_circle_area',
    phase: 4,
    title: 'Fest-Blütenkranz für die Eiche: Fläche A vs. Umfang u',
    prompt: 'Für das Baumhaus-Deck flechten wir einen <b>runden Fest-Blütenkranz</b> (Holzring mit Moos & Blüten) mit <b>Radius r = 4 dm</b> (rechne mit <b>π = 3,14</b>). Achtung Verwechslungsfalle: <b>r² bedeutet r · r</b> (nicht 2 · r)! Berechne <b>Flächeninhalt A</b> und <b>Umfang u</b>!',
    visual: { type: 'circle_blueprint', rLabel: 'r = 4 dm', mode: 'both' },
    fields: [
      { kind: 'number', label: 'Flächeninhalt A (dm²)', placeholder: '?' },
      { kind: 'number', label: 'Kreisumfang u (dm)', placeholder: '?' }
    ],
    solution: [50.24, 25.12],
    hints: [
      'Fläche: A = π · r² = 3,14 · 4 · 4 = 3,14 · 16. Umfang: u = 2 · π · r = 2 · 3,14 · 4.',
      '3,14 · 16 = 50,24 und 8 · 3,14 = 25,12.',
      'A = 50,24 dm² und u = 25,12 dm – der runde Blütenkranz schmückt jetzt die alte Eiche!'
    ],
    meta: { adaptiveKind: 'circle' },
    clearingStage: 4
  },

  // === PHASE 5: Ehrlicher 5-teiliger MBA-Formencheck (ohne Hilfe!) ===
  {
    id: 'ex2b_square',
    phase: 5,
    isExam: true,
    examLabel: 'Quadrat (rückwärts)',
    title: 'Quadratischen Spielbereich einzäunen',
    prompt: 'Ein quadratischer Spielplatz-Bereich wird mit genau <b>20 m</b> Holzband (Umfang <b>u = 20 m</b>) abgegrenzt. Wie lang ist eine <b>Seite a</b> und wie groß ist die <b>Fläche A</b>?',
    fields: [
      { kind: 'number', label: 'Seitenlänge a (m)', placeholder: '?' },
      { kind: 'number', label: 'Flächeninhalt A (m²)', placeholder: '?' }
    ],
    solution: [5, 25],
    hints: ['Beim Quadrat gilt u = 4 · a, also a = 20 ÷ 4.', 'a = 5 m → A = 5 · 5.', 'Seitenlänge a = 5 m, Fläche A = 25 m².']
  },
  {
    id: 'ex2b_para',
    phase: 5,
    isExam: true,
    examLabel: 'Parallelogramm (Fläche & Umfang)',
    title: 'Parallelogramm-Wiesenstück berechnen',
    prompt: 'Ein Parallelogramm-Wiesenstück hat die Grundseite <b>a = 9 m</b>, die schräge Seite <b>b = 6 m</b> und die senkrechte Höhe <b>h = 5 m</b>. Berechne Flächeninhalt und Umfang.',
    fields: [
      { kind: 'number', label: 'Flächeninhalt A (m²)', placeholder: '?' },
      { kind: 'number', label: 'Umfang u (m)', placeholder: '?' }
    ],
    solution: [45, 30],
    hints: ['A = a · h (mit senkrechter Höhe!) und u = 2a + 2b.', 'A = 9 · 5 und u = 2 · 9 + 2 · 6.', 'Fläche A = 45 m², Umfang u = 30 m.']
  },
  {
    id: 'ex2b_trapez',
    phase: 5,
    isExam: true,
    examLabel: 'Trapezfläche',
    title: 'Trapez-Spielwiese vermessen',
    prompt: 'Berechne die Fläche einer trapezförmigen Spielwiese mit den parallelen Seiten <b>a = 12 m</b>, <b>c = 6 m</b> und der Höhe <b>h = 5 m</b>.',
    fields: [{ kind: 'number', label: 'Flächeninhalt A (m²)', placeholder: '?' }],
    solution: [45],
    hints: ['Formel: A = ((a + c) ÷ 2) · h.', '(12 + 6) ÷ 2 = 9, mal h = 5.', 'Die Trapezfläche beträgt 45 m².']
  },
  {
    id: 'ex2b_rhombus_kite',
    phase: 5,
    isExam: true,
    examLabel: 'Raute & Drache',
    title: 'Rauten-Drachen im Herbstwind',
    prompt: 'Eine Raute hat die Seitenlänge <b>a = 10 cm</b> und die Diagonalen <b>e = 16 cm</b> sowie <b>f = 12 cm</b>. Berechne Flächeninhalt und Umfang.',
    fields: [
      { kind: 'number', label: 'Flächeninhalt A (cm²)', placeholder: '?' },
      { kind: 'number', label: 'Umfang u (cm)', placeholder: '?' }
    ],
    solution: [96, 40],
    hints: ['Diagonalen-Formel: A = (e · f) ÷ 2; alle 4 Seiten gleich lang: u = 4 · a.', '(16 · 12) ÷ 2 = 192 ÷ 2 und 4 · 10.', 'Fläche A = 96 cm², Umfang u = 40 cm.']
  },
  {
    id: 'ex2b_circle',
    phase: 5,
    isExam: true,
    examLabel: 'Kreis (Umfang & Fläche)',
    title: 'Rundes Blumen-Rondell (π = 3,14)',
    prompt: 'Ein rundes Blumen-Rondell auf der Lichtung hat den <b>Durchmesser d = 6 m</b>. Berechne <b>Umfang u</b> und <b>Flächeninhalt A</b> (mit <b>π = 3,14</b>).',
    fields: [
      { kind: 'number', label: 'Umfang u (m)', placeholder: '?' },
      { kind: 'number', label: 'Flächeninhalt A (m²)', placeholder: '?' }
    ],
    solution: [18.84, 28.26],
    hints: ['u = π · d = 3,14 · 6; für die Fläche erst r = d ÷ 2 = 3 m bestimmen.', 'A = 3,14 · 3 · 3 = 3,14 · 9.', 'Umfang u = 18,84 m und Fläche A = 28,26 m².']
  }
];

export const CH02B_EXAM_START = CH02B_TASKS.findIndex(t => t.isExam);
