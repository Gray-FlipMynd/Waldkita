import type { TaskDef } from '../types';

export const CH02_PHASES = [
  'Baumhaus-Atelier',
  'Fläche & Umfang',
  'Zusammengesetzte Flächen',
  'Dreiecke & Sonnensegel',
  'Maßstab & Fehlercheck',
  'MBA-Kompetenzcheck'
] as const;

export const CH02_STAGES = [
  '',
  'Leseteppich & Sitzkissen liegen an der Eiche bereit!',
  'Das Hanfseil-Sicherheitsnetz schützt das Baumhaus!',
  'Das dreieckige Sonnensegel spendet Schatten!',
  'Der Bücher-Seilzugkorb schwebt am Baumhaus!',
  'Warme Lampions leuchten im fertigen Baumhaus-Atelier!'
] as const;

/** Adaptive follow-up generator for Chapter 2 (Geometry, Area, Perimeter & Scale) */
export function makeCh02FollowUp(
  kind: 'rect' | 'compound' | 'triangle' | 'scale',
  baseId: string,
  phase: number
): TaskDef {
  if (kind === 'rect') {
    return {
      id: `${baseId}_extra`,
      phase,
      title: 'Kurz selbst nachschärfen: Rechteck',
      prompt: 'Ein Holztisch für das Atelier ist <b>4 m lang</b> und <b>2,5 m breit</b>. Berechne Flächeninhalt und Umfang!',
      visual: { type: 'rect_blueprint', aLabel: '4 m', bLabel: '2,5 m', title: 'Atelier-Holztisch' },
      fields: [
        { kind: 'number', label: 'Flächeninhalt (m²)', placeholder: '?' },
        { kind: 'number', label: 'Umfang (m)', placeholder: '?' }
      ],
      solution: [10, 13],
      hints: [
        'Fläche: A = a × b. Umfang: alle 4 Seiten addieren (2 × a + 2 × b).',
        'A = 4 × 2,5 = 10 m² und u = 4 + 2,5 + 4 + 2,5.',
        'Flächeninhalt = 10 m² und Umfang = 13 m.'
      ]
    };
  }
  if (kind === 'compound') {
    return {
      id: `${baseId}_extra`,
      phase,
      title: 'Kurz selbst nachschärfen: L-Fläche',
      prompt: 'Eine L-förmige Spielmatte passt in ein <b>6 m × 4 m</b>-Rechteck, wobei eine Ecke von <b>2 m × 2 m</b> fehlt. Wie groß ist die Fläche?',
      fields: [{ kind: 'number', label: 'Gesamtfläche (m²)', placeholder: '?' }],
      solution: [20],
      hints: [
        'Berechne zuerst das große Rechteck (6 × 4) und ziehe die fehlende Ecke (2 × 2) ab.',
        '24 − 4 = 20.',
        '6 × 4 − 2 × 2 = 24 − 4 = 20 m².'
      ]
    };
  }
  if (kind === 'triangle') {
    return {
      id: `${baseId}_extra`,
      phase,
      title: 'Kurz selbst nachschärfen: Dreieck',
      prompt: 'Ein kleines Wimpeltuch hat die Grundseite <b>g = 6 m</b> und die zugehörige Höhe <b>h = 5 m</b>. Wie groß ist die Dreiecksfläche?',
      visual: { type: 'tri_blueprint', baseLabel: 'g = 6 m', heightLabel: 'h = 5 m' },
      fields: [{ kind: 'number', label: 'Dreiecksfläche (m²)', placeholder: '?' }],
      solution: [15],
      hints: [
        'Nutze die Dreiecksformel: A = (g × h) ÷ 2.',
        'Rechne (6 × 5) ÷ 2 = 30 ÷ 2.',
        'Das Dreieck hat genau 15 m² Fläche.'
      ]
    };
  }
  return {
    id: `${baseId}_extra`,
    phase,
    title: 'Kurz selbst nachschärfen: Maßstab',
    prompt: 'Auf einer Kita-Skizze im Maßstab <b>1 : 100</b> ist eine Holzbank <b>3,5 cm</b> lang. Wie viele <b>Meter</b> ist sie in Wirklichkeit?',
    visual: { type: 'scale_bridge', scale: 100, planLabel: '3,5 cm', realLabel: '? m', direction: 'toReal' },
    fields: [{ kind: 'number', label: 'Echte Länge (m)', placeholder: '?' }],
    solution: [3.5],
    hints: [
      'Bei 1 : 100 entspricht 1 cm im Plan genau 100 cm = 1 m in echt.',
      'Rechne 3,5 × 100 cm = 350 cm und wandle in Meter um (÷ 100).',
      '3,5 cm im Maßstab 1 : 100 entsprechen genau 3,5 m.'
    ]
  };
}

/**
 * 100% ORIGINAL Grade-10 MBA Chapter 2:
 * Baumhaus-Atelier — Area vs. Perimeter, Compound L-Shapes, Triangles, Scale & Doubling Trap!
 * ZERO spoilers in prompts, labels, or placeholders.
 */
export const CH02_TASKS: TaskDef[] = [
  // === PHASE 1: Fläche & Umfang am Baumhaus-Boden ===
  {
    id: 'c2_area_tiles',
    phase: 1,
    title: 'Sitzmatten auslegen: Was ist Fläche?',
    prompt: 'Die Baumhaus-Plattform ist <b>4 m lang</b> und <b>3 m breit</b>. Tippe unten auf <b>„1-m²-Matten auslegen“</b> und bestimme den gesamten <b>Flächeninhalt</b> in Quadratmetern (m²)!',
    fields: [
      { kind: 'rect_grid', w: 4, h: 3, mode: 'area' },
      { kind: 'number', label: 'Flächeninhalt (m²)', placeholder: '?' }
    ],
    solution: [1, 12],
    hints: [
      'Tippe zuerst auf den Button unter dem Grundriss, um alle 1-m²-Matten auszulegen.',
      'Es liegen 3 Reihen mit je 4 Quadratmetern nebeneinander: rechne 4 × 3!',
      'A = a × b = 4 m × 3 m = 12 m² – Fläche misst immer, wie viel Platz innen liegt.'
    ]
  },
  {
    id: 'c2_perimeter_rope',
    phase: 1,
    title: 'Sicherheitsseil spannen: Fläche vs. Umfang',
    prompt: 'Um genau dieselbe <b>4 m × 3 m</b>-Plattform spannen wir jetzt ein <b>Sicherheitsseil</b> rundherum! Tippe auf <b>„Seil spannen“</b>, wähle die richtige Aussage und berechne den <b>Umfang</b> in Metern.',
    fields: [
      { kind: 'rect_grid', w: 4, h: 3, mode: 'perimeter' },
      {
        kind: 'choices',
        options: [
          'Der Umfang ist die gesamte Randlänge rundherum (in m), die Fläche ist der Platz innen (in m²)',
          'Umfang und Fläche werden beide mit a × b berechnet',
          'Der Umfang zählt nur zwei aneinanderliegende Seiten'
        ]
      },
      { kind: 'number', label: 'Seillänge / Umfang (m)', placeholder: '?' }
    ],
    solution: [1, 0, 14],
    hints: [
      'Tippe auf „Seil spannen“ und fahre im Kopf einmal komplett außen herum.',
      'Rechne alle 4 Außenkanten zusammen: 4 m + 3 m + 4 m + 3 m.',
      'Umfang u = 2 × 4 m + 2 × 3 m = 14 m! Der Leseteppich liegt jetzt an der Eiche bereit.'
    ],
    clearingStage: 1
  },
  {
    id: 'c2_rect_apply',
    phase: 1,
    title: 'Die Lese-Nische vermessen (5 m × 3,5 m)',
    prompt: 'Für die gemütliche Lese-Nische planen die Kinder eine rechteckige Plattform mit <b>a = 5 m</b> und <b>b = 3,5 m</b>. Berechne <b>Flächeninhalt</b> und <b>Umfang</b>!',
    visual: { type: 'rect_blueprint', aLabel: 'a = 5 m', bLabel: 'b = 3,5 m', title: 'Lese-Nische' },
    fields: [
      { kind: 'number', label: 'Flächeninhalt (m²)', placeholder: '?' },
      { kind: 'number', label: 'Umfang (m)', placeholder: '?' }
    ],
    solution: [17.5, 17],
    hints: [
      'Fläche: rechne 5 × 3,5 (erst 5 × 3 = 15, plus 5 × 0,5 = 2,5).',
      'Umfang: rechne 5 + 3,5 + 5 + 3,5 (oder 2 × 5 + 2 × 3,5).',
      'A = 17,5 m² und u = 17 m – das Sicherheitsnetz wird direkt am Baumhaus angebracht!'
    ],
    meta: { adaptiveKind: 'rect' },
    clearingStage: 2
  },

  // === PHASE 2: Zusammengesetzte Flächen (L-förmige Baumhaus-Terrasse) ===
  {
    id: 'c2_lshape_split',
    phase: 2,
    title: 'L-Terrasse clever zerschneiden',
    prompt: 'Die Baumhaus-Terrasse ist <b>L-förmig</b>! Tippe auf einen der <b>Schnitt-Buttons</b>, um das L in zwei einfache Rechtecke zu teilen, und berechne dann die <b>Gesamtfläche</b> in m².',
    fields: [
      { kind: 'lshape_cut', totalW: 6, totalH: 5, cutW: 2, cutH: 2 },
      { kind: 'number', label: 'Gesamtfläche (m²)', placeholder: '?' }
    ],
    solution: [1, 26],
    hints: [
      'Tippe auf „Waagerecht“ oder „Senkrecht teilen“ und lies die Kantenlängen beider Teil-Rechtecke ab.',
      'Waagerecht: unten 6 × 3 = 18 m² und oben 4 × 2 = 8 m² (oder senkrecht: 4 × 5 + 2 × 3).',
      '18 + 8 = 26 m² (und 20 + 6 = 26 m²) – beide Zerlegungen liefern exakt dieselbe Fläche!'
    ]
  },
  {
    id: 'c2_lshape_missing',
    phase: 2,
    title: 'Fehlende Kante & Gesamtfläche',
    prompt: 'Bei dieser L-Plattform fehlt eine Innenkante (<b>?</b>). Bestimme zuerst die fehlende Länge aus den Gegenkanten und berechne anschließend die gesamte <b>Fläche</b> in m²!',
    visual: { type: 'lshape_blueprint', totalW: 7, totalH: 5, topW: 3, rightH: 2, askMissing: 'left' },
    fields: [
      { kind: 'number', label: 'Fehlende Innenkante ? (m)', placeholder: '?' },
      { kind: 'number', label: 'Gesamtfläche (m²)', placeholder: '?' }
    ],
    solution: [4, 23],
    hints: [
      'Die gesamte Breite unten beträgt 7 m, oben links sind es 3 m. Wie breit ist der freie Absatz rechts?',
      'Fehlende Breite: 7 − 3 = 4 m. Fläche: unteres Rechteck (7 × 2 = 14) + oberes Rechteck (3 × 3 = 9).',
      'Innenkante = 4 m und Gesamtfläche = 14 + 9 = 23 m²!'
    ],
    meta: { adaptiveKind: 'compound' }
  },

  // === PHASE 3: Dreiecke & Sonnensegel ===
  {
    id: 'c2_tri_double',
    phase: 3,
    title: 'Warum teilt man beim Dreieck durch 2?',
    prompt: 'Über das Baumhaus kommt ein <b>dreieckiges Sonnensegel</b> (Grundseite <b>g = 6 m</b>, Höhe <b>h = 4 m</b>). Tippe auf <b>„Zweites Dreieck anlegen“</b> – vergleiche mit dem ganzen Rechteck und berechne die Fläche eines Segels!',
    fields: [
      { kind: 'tri_fold', base: 6, height: 4 },
      { kind: 'number', label: 'Fläche des Dreiecks (m²)', placeholder: '?' }
    ],
    solution: [1, 12],
    hints: [
      'Tippe auf den Button – zwei gleiche Dreiecke ergeben genau ein Rechteck mit 6 m × 4 m!',
      'Das ganze Rechteck hat 6 × 4 = 24 m². Ein Dreieck ist genau die Hälfte davon.',
      'A = (g × h) ÷ 2 = (6 × 4) ÷ 2 = 12 m²!'
    ]
  },
  {
    id: 'c2_tri_height',
    phase: 3,
    title: 'Achtung Falle: Welche Strecke ist die Höhe h?',
    prompt: 'Ein schiefes Sonnensegel hat die Grundseite <b>g = 8 m</b>, eine schräge Kante von <b>5 m</b> und die senkrechte Höhe <b>h = 3 m</b> (rechter Winkel ∟). Welche Regel stimmt – und wie groß ist die Fläche?',
    visual: { type: 'tri_blueprint', baseLabel: 'g = 8 m', heightLabel: 'h = 3 m', slantLabel: '5 m (schräg)' },
    fields: [
      {
        kind: 'choices',
        options: [
          'Man nimmt immer die senkrechte Höhe h (3 m) im rechten Winkel zur Grundseite',
          'Man nimmt die schräge Seitenkante (5 m), weil sie länger ist',
          'Man addiert alle drei Zahlen zusammen'
        ]
      },
      { kind: 'number', label: 'Fläche des Segels (m²)', placeholder: '?' }
    ],
    solution: [0, 12],
    hints: [
      'Die Höhe h steht immer exakt senkrecht (im 90°-Winkel ∟) auf der Grundseite g.',
      'Rechne A = (8 × 3) ÷ 2.',
      '(8 × 3) ÷ 2 = 12 m² – das dreieckige Sonnensegel flattert jetzt über dem Baumhaus!'
    ],
    meta: { adaptiveKind: 'triangle' },
    clearingStage: 3
  },

  // === PHASE 4: Maßstab am Waldkita-Bauplan & Skalierungs-Fehlercheck ===
  {
    id: 'c2_scale_ruler',
    phase: 4,
    title: 'Bauplan messen: Maßstab 1 : 100',
    prompt: 'Auf unserem Bauplan gilt der Maßstab <b>1 : 100</b> (1 cm im Plan entspricht 100 cm = 1 m in echt). Schiebe das <b>Lineal</b> bis genau zum Ende der Baumhaus-Rampe und berechne die <b>echte Länge in Metern</b>!',
    fields: [
      { kind: 'scale_ruler', maxCm: 8, targetCm: 5, scale: 100, objectLabel: 'Baumhaus-Rampe' },
      { kind: 'number', label: 'Echte Länge (m)', placeholder: '?' }
    ],
    solution: [5, 5],
    hints: [
      'Schiebe den Lineal-Regler genau bis zur rechten Markierung der gezeichneten Rampe (5 cm).',
      'Bei 1 : 100 sind 5 cm im Plan genau 5 × 100 cm = 500 cm.',
      '500 cm = 5 m – im Maßstab 1 : 100 ist jeder Zentimeter im Plan genau 1 Meter in echt!'
    ]
  },
  {
    id: 'c2_scale_50',
    phase: 4,
    title: 'Detailplan für den Bücher-Seilzug (1 : 50)',
    prompt: 'Auf der Detailzeichnung im Maßstab <b>1 : 50</b> ist das Seil für den Bücherkorb genau <b>8 cm</b> lang. Wie lang ist das Seil in Wirklichkeit – zuerst in <b>cm</b> und dann in <b>m</b>?',
    visual: { type: 'scale_bridge', scale: 50, planLabel: '8 cm', realLabel: '? cm = ? m', direction: 'toReal' },
    fields: [
      { kind: 'number', label: 'Echte Länge in cm', placeholder: '?' },
      { kind: 'number', label: 'Echte Länge in m', placeholder: '?' }
    ],
    solution: [400, 4],
    hints: [
      'Maßstab 1 : 50 bedeutet: jede Länge im Plan wird in Wirklichkeit mit 50 malgenommen.',
      '8 cm × 50 = 400 cm. Da 100 cm = 1 m sind, teilst du noch durch 100.',
      '400 cm = 4 m – der Bücher-Seilzugkorb hängt jetzt direkt am Baumhaus!'
    ],
    meta: { adaptiveKind: 'scale' },
    clearingStage: 4
  },
  {
    id: 'c2_scale_reverse',
    phase: 4,
    title: 'Umgekehrt zeichnen: Echt → Plan (1 : 100)',
    prompt: 'Der echte Waldweg vom Bauwagen bis zur Eiche ist <b>12 m</b> lang. Wie viele <b>Zentimeter</b> musst du diesen Weg auf dem Kita-Lageplan im Maßstab <b>1 : 100</b> einzeichnen?',
    visual: { type: 'scale_bridge', scale: 100, planLabel: '? cm', realLabel: '12 m (1200 cm)', direction: 'toPlan' },
    fields: [{ kind: 'number', label: 'Länge im Plan (cm)', placeholder: '?' }],
    solution: [12],
    hints: [
      'Wandle zuerst 12 m in Zentimeter um (1200 cm) und teile dann durch die Maßstabszahl 100.',
      '1200 cm ÷ 100 = 12 cm.',
      'Im Maßstab 1 : 100 werden 12 m genau 12 cm lang gezeichnet!'
    ]
  },
  {
    id: 'c2_error_double',
    phase: 4,
    title: 'Entlarve den häufigsten Geometrie-Fehler!',
    prompt: 'Ben sagt: <i>„Unser 2 m × 2 m-Podest hat 4 m². Wenn wir jede Seite verdoppeln (4 m × 4 m), verdoppelt sich die Fläche auf 8 m²!“</i> Schau auf das Vergleichs-Raster: Was stimmt wirklich?',
    visual: { type: 'double_compare', sideA: 2, sideB: 4 },
    fields: [
      {
        kind: 'choices',
        options: [
          'Falsch – die Fläche vervierfacht sich, weil das alte Podest 4-mal hineinpasst!',
          'Richtig – doppelte Seite bedeutet immer doppelte Fläche',
          'Die Fläche bleibt gleich groß'
        ]
      },
      { kind: 'number', label: 'Echte neue Fläche (m²)', placeholder: '?' }
    ],
    solution: [0, 16],
    hints: [
      'Zähle im rechten Quadrat, wie oft das linke 2 m × 2 m-Podest hineinpasst!',
      'Beide Seiten werden verdoppelt: 2 × 2 = 4-fache Fläche → 4 m × 4 m.',
      '4 m × 4 m = 16 m² (das Vierfache von 4 m²)! Die Lampions leuchten jetzt im fertigen Baumhaus!'
    ],
    clearingStage: 5
  },

  // === PHASE 5: Ehrlicher 5-teiliger MBA-Kompetenzcheck Geometrie (ohne Hilfe!) ===
  {
    id: 'ex2_rect',
    phase: 5,
    isExam: true,
    examLabel: 'Rechteck (Fläche & Umfang)',
    title: 'Basteltisch vermessen',
    prompt: 'Ein rechteckiger Basteltisch ist <b>3 m lang</b> und <b>1,5 m breit</b>. Berechne Flächeninhalt und Umfang.',
    fields: [
      { kind: 'number', label: 'Flächeninhalt (m²)', placeholder: '?' },
      { kind: 'number', label: 'Umfang (m)', placeholder: '?' }
    ],
    solution: [4.5, 9],
    hints: ['A = 3 × 1,5 und u = 2 × 3 + 2 × 1,5.', 'A = 4,5 m² und u = 6 + 3.', 'Flächeninhalt = 4,5 m², Umfang = 9 m.']
  },
  {
    id: 'ex2_lshape',
    phase: 5,
    isExam: true,
    examLabel: 'Zusammengesetzte Fläche',
    title: 'L-förmige Spielmatte',
    prompt: 'Eine L-förmige Matte entsteht, wenn aus einem <b>5 m × 4 m</b>-Rechteck an einer Ecke ein <b>2 m × 1 m</b>-Stück ausgeschnitten wird. Wie groß ist die Fläche?',
    fields: [{ kind: 'number', label: 'Fläche (m²)', placeholder: '?' }],
    solution: [18],
    hints: ['Großes Rechteck minus ausgeschnittene Ecke.', '5 × 4 = 20 m², minus 2 × 1 = 2 m².', '20 − 2 = 18 m².']
  },
  {
    id: 'ex2_tri',
    phase: 5,
    isExam: true,
    examLabel: 'Dreiecksfläche',
    title: 'Dreieckiges Sonnensegel',
    prompt: 'Berechne die Fläche eines Dreiecks mit der Grundseite <b>g = 7 m</b> und der Höhe <b>h = 4 m</b>.',
    fields: [{ kind: 'number', label: 'Fläche (m²)', placeholder: '?' }],
    solution: [14],
    hints: ['Formel: A = (g × h) ÷ 2.', '(7 × 4) ÷ 2 = 28 ÷ 2.', 'Die Dreiecksfläche beträgt 14 m².']
  },
  {
    id: 'ex2_scale',
    phase: 5,
    isExam: true,
    examLabel: 'Maßstab 1 : 50',
    title: 'Baumstamm im Lageplan',
    prompt: 'Im Maßstab <b>1 : 50</b> ist ein Kletter-Baumstamm auf dem Plan <b>6 cm</b> lang. Wie viele <b>Meter</b> ist er in Wirklichkeit?',
    fields: [{ kind: 'number', label: 'Echte Länge (m)', placeholder: '?' }],
    solution: [3],
    hints: ['Rechne 6 cm × 50 = 300 cm.', 'Teile durch 100 für Meter.', '300 cm = 3 m.']
  },
  {
    id: 'ex2_transfer',
    phase: 5,
    isExam: true,
    examLabel: 'Kita-Transfer (Holzöl)',
    title: 'Baumhaus-Terrasse streichen',
    prompt: 'Die Baumhaus-Terrasse ist <b>4 m lang</b> und <b>2,5 m breit</b>. Ein Kanister Bio-Holzöl reicht genau für <b>5 m²</b>. Berechne die Fläche und wie viele Kanister benötigt werden!',
    fields: [
      { kind: 'number', label: 'Terrassenfläche (m²)', placeholder: '?' },
      { kind: 'number', label: 'Benötigte Kanister', placeholder: '?' }
    ],
    solution: [10, 2],
    hints: ['Fläche: 4 × 2,5 = 10 m².', '10 m² ÷ 5 m² pro Kanister.', '10 m² Fläche → genau 2 Kanister Holzöl!']
  }
];

export const CH02_EXAM_START = CH02_TASKS.findIndex(t => t.isExam);
