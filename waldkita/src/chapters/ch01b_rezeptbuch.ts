import type { TaskDef } from '../types';

export const CH01B_PHASES = [
  'Bauwagen-Rezeptbuch',
  'Brüche multiplizieren',
  'Brüche dividieren',
  '1B-Kompetenzcheck'
] as const;

export const CH01B_STAGES = [
  '',
  'Das Bauwagen-Rezeptbuch liegt offen am Fenster!',
  'Goldene Fest-Girlande & Stockbrot-Meistertafel am Bauwagen!'
] as const;

/** Adaptive follow-up generator for Chapter 1B (Multiplication & Division) */
export function makeCh01bFollowUp(kind: 'mul' | 'div', baseId: string, phase: number): TaskDef {
  if (kind === 'mul') {
    return {
      id: `${baseId}_extra`,
      phase,
      title: 'Kurz selbst nachschärfen: Brüche multiplizieren',
      prompt: 'Für eine kleine Beeren-Creme brauchst du <b>1/2</b> von <b>4/5</b> einer Schale. Berechne <b>1/2 × 4/5</b> und <b>kürze vollständig</b>!',
      visual: { type: 'mul_bridge', aNum: 1, aDen: 2, bNum: 4, bDen: 5 },
      fields: [{ kind: 'fraction', label: 'Produkt (gekürzt)', requireReduced: true, placeholder: 'a/b' }],
      solution: ['2/5'],
      hints: [
        'Rechne Zähler × Zähler und Nenner × Nenner: (1 × 4) / (2 × 5).',
        'Du erhältst 4/10 – kürze diesen Bruch noch durch 2!',
        '1/2 × 4/5 = 4/10 = 2/5.'
      ],
      meta: { requireReduced: true }
    };
  }
  return {
    id: `${baseId}_extra`,
    phase,
    title: 'Kurz selbst nachschärfen: Brüche dividieren',
    prompt: 'Im Topf sind <b>3/4 L</b> Kakao. Wie viele Becher mit je <b>3/8 L</b> kannst du damit füllen? Rechne <b>3/4 ÷ 3/8</b>!',
    visual: { type: 'div_bridge', aNum: 3, aDen: 4, bNum: 3, bDen: 8 },
    fields: [{ kind: 'number', label: 'Anzahl Becher', placeholder: '?' }],
    solution: [2],
    hints: [
      'Bilde den Kehrwert des zweiten Bruchs: aus ÷ 3/8 wird × 8/3.',
      'Rechne (3 × 8) / (4 × 3) = 24/12.',
      '24/12 = 2 – genau 2 Becher Kakao!'
    ]
  };
}

/**
 * 100% ORIGINAL Grade-10 MBA Chapter 1B:
 * Bauwagen-Rezeptbuch — Visual Multiplication & Division of Fractions
 * Step-by-step EIS progression: Repeated Bars -> 2D Overlap Grid -> Formula Bridge
 * -> Measuring Cups -> Interactive Reciprocal Flip -> Applied Division -> 3-Part Honest Exam!
 */
export const CH01B_TASKS: TaskDef[] = [
  // === PHASE 1: Brüche multiplizieren (Vom Vervielfachen zum 2D-Flächengitter!) ===
  {
    id: 'c1b_mul_int',
    phase: 1,
    title: 'Rezept vervielfachen: 3 × 2/5',
    prompt: 'Für <b>1 Blech</b> Apfelkuchen brauchen wir <b>2/5 kg</b> Äpfel. Tippe auf <b>„+ 1 Blech“</b> bis du <b>3 Bleche</b> siehst – wie viele Fünftel sind das insgesamt als <b>unechter Bruch</b>?',
    fields: [
      { kind: 'repeat_bars', baseNum: 2, baseDen: 5, maxCount: 4, targetCount: 3, unitLabel: 'Blech' },
      { kind: 'fraction', label: 'Gesamtmenge (unechter Bruch)', requireReduced: true, placeholder: 'a/b' }
    ],
    solution: [3, '6/5'],
    hints: [
      'Tippe zweimal auf „+ 1 Blech“, damit genau 3 Fünftel-Balken übereinander liegen.',
      'Die Stückgröße (Fünftel) bleibt gleich – nur der Zähler wird verdreifacht: 3 × 2 = 6.',
      '3 × 2/5 = 6/5 kg Äpfel – eine ganze Zahl wird nur mit dem Zähler malgenommen!'
    ],
    meta: { requireReduced: true }
  },
  {
    id: 'c1b_mul_grid',
    phase: 1,
    title: 'Anteil vom Anteil: 1/2 von 3/4',
    prompt: 'Auf dem Brett liegen <b>3/4</b> vom Blechkuchen (honiggelb). Die Bärengruppe bekommt davon genau die <b>Hälfte (1/2)</b>! Tippe auf <b>„Waagerecht halbieren“</b> und lies ab, welcher Bruchteil vom <b>ganzen Blech</b> doppelt gefärbt ist.',
    fields: [
      { kind: 'area_mul', aNum: 1, aDen: 2, bNum: 3, bDen: 4 },
      { kind: 'fraction', label: 'Doppelt gefärbter Anteil', requireReduced: true, placeholder: 'a/b' }
    ],
    solution: [1, '3/8'],
    hints: [
      'Tippe auf den Button unter dem Blech, um es waagerecht zu halbieren (× 1/2).',
      'Zähle alle kleinen Felder (2 × 4 = 8) und die doppelt gefärbten grünen Felder (1 × 3 = 3).',
      '1/2 × 3/4 = 3/8 – oben 1 × 3 = 3 und unten 2 × 4 = 8!'
    ],
    meta: { requireReduced: true }
  },
  {
    id: 'c1b_mul_bridge',
    phase: 1,
    title: 'Die Mal-Regel anwenden: 2/3 × 3/5',
    prompt: 'Für die Beeren-Soße verwenden wir <b>2/3</b> einer <b>3/5-Liter-Flasche</b> Holundersirup. Nutze die Formel-Brücke (<b>Zähler × Zähler</b>, <b>Nenner × Nenner</b>) und gib das Ergebnis <b>vollständig gekürzt</b> an!',
    visual: { type: 'mul_bridge', aNum: 2, aDen: 3, bNum: 3, bDen: 5 },
    fields: [{ kind: 'fraction', label: 'Ergebnis (vollständig gekürzt)', requireReduced: true, placeholder: 'a/b' }],
    solution: ['2/5'],
    hints: [
      'Rechne zuerst oben 2 × 3 = 6 und unten 3 × 5 = 15 → 6/15.',
      'Prüfe jetzt, durch welche Zahl du 6 und 15 noch teilen kannst (durch 3!).',
      '2/3 × 3/5 = 6/15 = 2/5 Liter Holundersirup.'
    ],
    meta: { requireReduced: true, adaptiveKind: 'mul' },
    clearingStage: 1
  },

  // === PHASE 2: Brüche dividieren (Vom Becher-Messen zum Kehrwert-Trick!) ===
  {
    id: 'c1b_div_cups',
    phase: 2,
    title: 'Wie viele Becher passen hinein? (3/2 ÷ 1/4)',
    prompt: 'Im Emaillekrug sind <b>3/2 Liter</b> (also 1,5 Liter) Apfelsaft. Jeder Kinderbecher fasst <b>1/4 Liter</b>. Tippe auf <b>„+ 1 Becher abfüllen“</b> bis der Krug leer ist – wie viele Becher sind das?',
    fields: [
      { kind: 'pour_cups', totalNum: 3, totalDen: 2, cupNum: 1, cupDen: 4, targetCups: 6 },
      { kind: 'number', label: 'Anzahl gefüllter Becher', placeholder: '?' }
    ],
    solution: [6, 6],
    hints: [
      'Tippe so oft auf „+ 1 Becher (1/4 L)“, bis alle 6 Viertel-Felder im Krug abgefüllt sind.',
      'In 1 ganzen Liter passen 4 Viertel-Becher, in den halben Liter noch 2 weitere Becher.',
      '3/2 ÷ 1/4 = 6 Becher! Teilen durch einen kleinen Bruch macht die Anzahl größer.'
    ]
  },
  {
    id: 'c1b_div_flip',
    phase: 2,
    title: 'Der Kehrwert-Trick: 3/4 ÷ 1/2',
    prompt: 'Statt jedes Mal Becher zu zählen, drehen wir beim Dividieren einfach den <b>zweiten Bruch um (Kehrwert)</b> und rechnen <b>mal</b>! Tippe auf <b>„↻ Kehrwert bilden“</b> und berechne das vollständig gekürzte Ergebnis.',
    fields: [
      { kind: 'div_flip', aNum: 3, aDen: 4, bNum: 1, bDen: 2 },
      { kind: 'fraction', label: 'Ergebnis (vollständig gekürzt)', requireReduced: true, placeholder: 'a/b' }
    ],
    solution: [1, '3/2'],
    hints: [
      'Tippe zuerst auf den Button „↻ Kehrwert bilden“ – aus ÷ 1/2 wird × 2/1.',
      'Rechne dann 3/4 × 2/1 = 6/4 und kürze durch 2!',
      '3/4 ÷ 1/2 = 3/4 × 2/1 = 6/4 = 3/2 (also 1,5 halbe Liter).'
    ],
    meta: { requireReduced: true }
  },
  {
    id: 'c1b_div_apply',
    phase: 2,
    title: 'Stockbrot-Portionen am Lagerfeuer (4/5 ÷ 2/5)',
    prompt: 'In der Schüssel sind <b>4/5 kg</b> Stockbrot-Teig. Jedes Kind bekommt genau <b>2/5 kg</b> für seinen Stock. Berechne <b>4/5 ÷ 2/5</b> mit dem Kehrwert – wie viele Kinder-Portionen ergibt das?',
    visual: { type: 'div_bridge', aNum: 4, aDen: 5, bNum: 2, bDen: 5 },
    fields: [{ kind: 'number', label: 'Anzahl Portionen', placeholder: '?' }],
    solution: [2],
    hints: [
      'Drehe den zweiten Bruch um: 4/5 × 5/2.',
      'Rechne (4 × 5) / (5 × 2) = 20/10 – oder schau direkt im Balken, wie oft 2 Fünftel in 4 Fünftel passen!',
      '4/5 ÷ 2/5 = 20/10 = 2 Stockbrot-Portionen!'
    ],
    meta: { adaptiveKind: 'div' },
    clearingStage: 2
  },

  // === PHASE 3: Ehrlicher 3-teiliger 1B-Kompetenzcheck (ohne Hilfe!) ===
  {
    id: 'ex1b_mul',
    phase: 3,
    isExam: true,
    examLabel: 'Brüche multiplizieren',
    title: 'Multiplizieren & kürzen',
    prompt: 'Berechne <span class="frac"><span>3</span><span>4</span></span> × <span class="frac"><span>2</span><span>5</span></span> und gib das Ergebnis <b>vollständig gekürzt</b> an.',
    fields: [{ kind: 'fraction', label: 'Ergebnis (gekürzt)', requireReduced: true, placeholder: 'a/b' }],
    solution: ['3/10'],
    hints: ['Rechne 3 × 2 = 6 und 4 × 5 = 20.', 'Kürze 6/20 durch 2.', '3/4 × 2/5 = 6/20 = 3/10.'],
    meta: { requireReduced: true }
  },
  {
    id: 'ex1b_div',
    phase: 3,
    isExam: true,
    examLabel: 'Brüche dividieren',
    title: 'Dividieren mit Kehrwert',
    prompt: 'Berechne <span class="frac"><span>2</span><span>3</span></span> ÷ <span class="frac"><span>4</span><span>9</span></span> und gib das Ergebnis <b>vollständig gekürzt</b> an.',
    fields: [{ kind: 'fraction', label: 'Ergebnis (gekürzt)', requireReduced: true, placeholder: 'a/b' }],
    solution: ['3/2'],
    hints: ['Bilde den Kehrwert: 2/3 × 9/4.', '2 × 9 = 18 und 3 × 4 = 12 → 18/12.', '18/12 gekürzt durch 6 ergibt 3/2.'],
    meta: { requireReduced: true }
  },
  {
    id: 'ex1b_word',
    phase: 3,
    isExam: true,
    examLabel: 'Kita-Rezept (× & ÷)',
    title: 'Stockbrot-Mehl fürs Waldfest',
    prompt: 'Für das Waldfest kauft die Gruppe <b>4 Pakete</b> mit je <b>3/8 kg</b> Mehl. Danach füllt Lio das gesamte Mehl in kleine <b>1/4-kg-Schüsseln</b> ab. Berechne beide Werte!',
    fields: [
      { kind: 'fraction', label: 'Mehl insgesamt in kg (gekürzt)', requireReduced: true, placeholder: 'a/b' },
      { kind: 'number', label: 'Anzahl 1/4-kg-Schüsseln', placeholder: '?' }
    ],
    solution: ['3/2', 6],
    hints: [
      'Gesamtmehl: 4 × 3/8 = 12/8, vollständig gekürzt durch 4.',
      'Schüsseln: 3/2 ÷ 1/4 = 3/2 × 4/1 = 12/2.',
      '4 × 3/8 = 3/2 kg Mehl → das füllt genau 6 Schüsseln zu je 1/4 kg!'
    ],
    meta: { requireReduced: true }
  }
];

export const CH01B_EXAM_START = CH01B_TASKS.findIndex(t => t.isExam);
