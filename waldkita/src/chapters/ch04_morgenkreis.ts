import type { TaskDef } from '../types';

export const CH04_PHASES = [
  'Morgenkreis & Tipi',
  'Wetterdaten & Häufigkeiten',
  'Mittelwert, Median & Ausreißer',
  'Spannweite & Rückwärts-Rechnen',
  'Zufall, Laplace & Baumdiagramm',
  'MBA-Kompetenzcheck'
] as const;

export const CH04_STAGES = [
  '',
  'Die Holz-Wettertafel steht am Morgenkreis!',
  'Warme Woll-Sitzkissen & Decke liegen am Feuerkreis!',
  'Kastanien-Schale & Holzwürfel liegen am Tipi bereit!',
  'Das Dreibein mit Waldtee-Kessel hängt über dem Lagerfeuer!',
  'Morgenkreis & Tipi erstrahlen im warmen Abendlicht!'
] as const;

/** Adaptive follow-up generator for Chapter 4 (Statistics, Averages & Probability) */
export function makeCh04FollowUp(
  kind: 'freq' | 'mean_med' | 'prob' | 'tree',
  baseId: string,
  phase: number
): TaskDef {
  if (kind === 'freq') {
    return {
      id: `${baseId}_extra`,
      phase,
      title: 'Kurz selbst nachschärfen: Relative Häufigkeit',
      prompt: 'An <b>25</b> Waldkita-Tagen schien an <b>10</b> Tagen die Sonne. Wie hoch ist die relative Häufigkeit der Sonnentage in <b>Prozent (%)</b>?',
      visual: { type: 'freq_bar', part: 10, whole: 25, label: '10 von 25 Tagen sonnig' },
      fields: [{ kind: 'number', label: 'Relative Häufigkeit (%)', placeholder: '?' }],
      solution: [40],
      hints: [
        'Erweitere den Bruch 10/25 auf Hundertstel (× 4)!',
        '10 × 4 = 40 → 40/100.',
        '10 von 25 Tagen sind genau 40 %.'
      ]
    };
  }
  if (kind === 'mean_med') {
    return {
      id: `${baseId}_extra`,
      phase,
      title: 'Kurz selbst nachschärfen: Durchschnitt & Median',
      prompt: 'Drei Kinder sammeln Zapfen: <b>5</b>, <b>9</b> und <b>4</b>. Berechne das <b>arithmetische Mittel</b> (Durchschnitt)!',
      fields: [{ kind: 'number', label: 'Durchschnitt (Zapfen)', placeholder: '?' }],
      solution: [6],
      hints: [
        'Addiere zuerst alle drei Zahlen: 5 + 9 + 4.',
        'Teile die Summe 18 durch die Anzahl 3.',
        '18 ÷ 3 = 6 Zapfen im Durchschnitt.'
      ]
    };
  }
  if (kind === 'prob') {
    return {
      id: `${baseId}_extra`,
      phase,
      title: 'Kurz selbst nachschärfen: Laplace-Wahrscheinlichkeit',
      prompt: 'In einem Beutel liegen <b>2</b> gelbe und <b>6</b> grüne Blätter (insgesamt 8). Wie groß ist die Wahrscheinlichkeit für ein gelbes Blatt als <b>vollständig gekürzter Bruch</b>?',
      fields: [{ kind: 'fraction', label: 'Wahrscheinlichkeit gekürzt', requireReduced: true, placeholder: 'a/b' }],
      solution: ['1/4'],
      hints: [
        'Günstige durch Mögliche: 2 von 8 Blättern (2/8).',
        'Kürze 2/8 durch 2!',
        '2/8 = 1/4.'
      ]
    };
  }
  return {
    id: `${baseId}_extra`,
    phase,
    title: 'Kurz selbst nachschärfen: Pfadregel (×)',
    prompt: 'Im Beutel sind <b>1</b> rote und <b>2</b> blaue Perlen (3 gesamt). Du ziehst <b>zweimal mit Zurücklegen</b>. Wie groß ist die Wahrscheinlichkeit für zweimal Rot als <b>gekürzter Bruch</b>?',
    fields: [{ kind: 'fraction', label: 'P(Rot, Rot)', requireReduced: true, placeholder: 'a/b' }],
    solution: ['1/9'],
    hints: [
      'Bei jedem Zug liegt die Chance für Rot bei 1/3.',
      'Pfadregel entlang des Weges: 1/3 × 1/3.',
      '1/3 × 1/3 = 1/9!'
    ]
  };
}

/**
 * 100% ORIGINAL Grade-10 MBA Chapter 4:
 * Morgenkreis & Tipi — Bar Charts, Relative Frequency, Mean/Median/Outliers, Range, Laplace & 2-Step Tree Probability!
 * ZERO spoilers in prompts, labels, captions, or placeholders.
 */
export const CH04_TASKS: TaskDef[] = [
  // === PHASE 1: Wetterdaten & Häufigkeiten ===
  {
    id: 'c4_bar_read',
    phase: 1,
    title: 'Wetter-Tagebuch als Säulendiagramm',
    prompt: 'Am Morgenkreis tragen wir das Wetter der letzten Wochen ein: <b>8</b> Sonnentage, <b>6</b> Wolkentage, <b>4</b> Regentage und <b>2</b> Windtage. Tippe auf <b>„Säulen aufstellen“</b> und lies ab: Wie viele Tage wurden <b>insgesamt</b> gezählt – und wie viele Tage <b>mehr</b> war es sonnig als regnerisch?',
    fields: [
      {
        kind: 'bar_chart_build',
        bars: [
          { label: 'Sonne', value: 8, color: '#e6b23c' },
          { label: 'Wolken', value: 6, color: '#8ba4b5' },
          { label: 'Regen', value: 4, color: '#5b88ad' },
          { label: 'Wind', value: 2, color: '#6ba074' }
        ]
      },
      { kind: 'number', label: 'Gezählte Tage gesamt', placeholder: '?' },
      { kind: 'number', label: 'Sonne minus Regen (Tage)', placeholder: '?' }
    ],
    solution: [1, 20, 4],
    hints: [
      'Tippe zuerst auf den Button, damit die 4 farbigen Wettersäulen hochwachsen.',
      'Addiere alle 4 Höhen (8 + 6 + 4 + 2) für die Gesamtzahl und rechne 8 − 4 für den Unterschied.',
      'Insgesamt 20 Tage, und 4 Sonnentage mehr als Regentage!'
    ]
  },
  {
    id: 'c4_rel_freq',
    phase: 1,
    title: 'Absolute & relative Häufigkeit',
    prompt: 'Von allen <b>20</b> Waldkita-Tagen waren genau <b>8</b> Tage sonnig. Gib die <b>relative Häufigkeit</b> der Sonnentage zuerst als <b>vollständig gekürzten Bruch</b> und dann in <b>Prozent (%)</b> an!',
    visual: { type: 'freq_bar', part: 8, whole: 20, label: '8 von 20 Tagen waren sonnig' },
    fields: [
      { kind: 'fraction', label: 'Relative Häufigkeit (Bruch)', requireReduced: true, placeholder: 'a/b' },
      { kind: 'number', label: 'Relative Häufigkeit (%)', placeholder: '?' }
    ],
    solution: ['2/5', 40],
    hints: [
      'Teile 8/20 durch den gemeinsamen Teiler 4! Erweitere danach auf Hundertstel (× 20) für Prozent.',
      '8/20 = 2/5, und 2/5 = 40/100 = 40 %.',
      '8 von 20 Tagen sind 2/5 = 40 % – die Holz-Wettertafel steht am Morgenkreis!'
    ],
    meta: { requireReduced: true, adaptiveKind: 'freq' },
    clearingStage: 1
  },

  // === PHASE 2: Arithmetisches Mittel, Median & Ausreißer ===
  {
    id: 'c4_mean_balance',
    phase: 2,
    title: 'Arithmetisches Mittel: Gerecht verteilen!',
    prompt: 'Vier Kinder sammeln Kastanien: <b>4</b>, <b>6</b>, <b>9</b> und <b>5</b>. Tippe auf <b>„Gerecht auf alle 4 Körbe verteilen“</b> – wie viele Kastanien hat jedes Kind im <b>Durchschnitt (Mittelwert)</b>?',
    fields: [
      { kind: 'mean_stacks', counts: [4, 6, 9, 5], labels: ['Lio', 'Mia', 'Ben', 'Nora'] },
      { kind: 'number', label: 'Durchschnitt pro Kind', placeholder: '?' }
    ],
    solution: [1, 6],
    hints: [
      'Tippe zuerst auf den Button, damit alle 4 Türme genau gleich hoch ausgeglichen werden!',
      'Zähle die Kastanien in einem ausgeglichenen Turm – oder rechne (4 + 6 + 9 + 5) ÷ 4.',
      '24 ÷ 4 = 6 Kastanien im Durchschnitt!'
    ]
  },
  {
    id: 'c4_median_sort',
    phase: 2,
    title: 'Der Median (Zentralwert): Erst ordnen!',
    prompt: 'Fünf Kinder haben Tannenzapfen gezählt: <b>11, 4, 9, 6, 15</b> (noch durcheinander!). Tippe auf <b>„Der Größe nach ordnen“</b> und lies dann den <b>Median</b> genau in der Mitte ab!',
    fields: [
      { kind: 'median_sorter', values: [11, 4, 9, 6, 15], unit: 'Zapfen' },
      { kind: 'number', label: 'Median (Mitte der Rangliste)', placeholder: '?' }
    ],
    solution: [1, 9],
    hints: [
      'Wichtig: Für den Median musst du die Zahlen IMMER zuerst von klein nach groß ordnen!',
      'In der geordneten Reihe 4 · 6 · 9 · 11 · 15 steht die 3. Zahl genau in der Mitte.',
      'Der Median ist 9 – die warmen Woll-Sitzkissen liegen jetzt am Feuerkreis!'
    ],
    clearingStage: 2
  },
  {
    id: 'c4_outlier_trap',
    phase: 2,
    title: 'Die Ausreißer-Falle: Mittelwert vs. Median!',
    prompt: 'Fünf Kinder bringen Kastanien mit: <b>2, 3, 4, 5</b> – und ein Kind bringt einen riesigen Eimer mit <b>36</b> Kastanien! Berechne <b>Durchschnitt</b> und <b>Median</b> und entscheide, welcher Wert die Gruppe ehrlich beschreibt.',
    visual: { type: 'outlier_strip', values: [2, 3, 4, 5, 36], maxVal: 40, unit: 'Kastanien' },
    fields: [
      {
        kind: 'choices',
        options: [
          'Der Median – weil der Ausreißer 36 den Durchschnitt stark nach oben verzerrt, den Median aber nicht',
          'Der Durchschnitt – weil ein einzelner Ausreißer den Durchschnitt nie verändert',
          'Beide liefern immer exakt denselben Wert'
        ]
      },
      { kind: 'number', label: 'Durchschnitt (Mittelwert)', placeholder: '?' },
      { kind: 'number', label: 'Median (Zentralwert)', placeholder: '?' }
    ],
    solution: [0, 10, 4],
    hints: [
      'Durchschnitt: (2 + 3 + 4 + 5 + 36) ÷ 5. Median: die mittlere der 5 sortierten Zahlen.',
      'Summe = 50 → 50 ÷ 5 = 10 im Durchschnitt, aber der Median liegt bei 4!',
      'Durchschnitt 10 vs. Median 4 – bei starken Ausreißern ist der Median viel aussagekräftiger!'
    ],
    meta: { adaptiveKind: 'mean_med' }
  },

  // === PHASE 3: Spannweite & Rückwärts-Rechnen ===
  {
    id: 'c4_range_even_med',
    phase: 3,
    title: 'Spannweite & Median bei gerader Anzahl',
    prompt: 'An <b>6</b> Herbstmorgen wurden diese Temperaturen (sortiert) gemessen: <b>6 °C, 8 °C, 10 °C, 14 °C, 15 °C, 19 °C</b>. Berechne die <b>Spannweite</b> (Maximum − Minimum) und den <b>Median</b> (Mitte der beiden mittleren Werte)!',
    visual: { type: 'sorted_cards', values: [6, 8, 10, 14, 15, 19], unit: '°C' },
    fields: [
      { kind: 'number', label: 'Spannweite (°C)', placeholder: '?' },
      { kind: 'number', label: 'Median (°C)', placeholder: '?' }
    ],
    solution: [13, 12],
    hints: [
      'Spannweite = größter Wert minus kleinster Wert (19 − 6). Bei 6 Zahlen liegen die 3. und 4. Zahl (10 und 14) in der Mitte!',
      'Mitte zwischen 10 und 14: (10 + 14) ÷ 2 = 12.',
      'Spannweite 13 °C und Median 12 °C – die Kastanien-Schale & Holzwürfel stehen am Tipi!'
    ],
    clearingStage: 3
  },
  {
    id: 'c4_missing_val',
    phase: 3,
    title: 'Rückwärts-Durchschnitt: Der fehlende Tag',
    prompt: 'An <b>4</b> Tagen nahm der Waldkita-Basar im <b>Durchschnitt genau 15 €</b> pro Tag ein. An den ersten 3 Tagen waren es <b>12 €</b>, <b>18 €</b> und <b>14 €</b>. Wie viel Euro wurden am <b>4. Tag</b> eingenommen?',
    visual: { type: 'mean_missing_bar', known: [12, 18, 14], targetMean: 15, unit: '€' },
    fields: [{ kind: 'number', label: 'Einnahme am 4. Tag (€)', placeholder: '?' }],
    solution: [16],
    hints: [
      'Wenn der Durchschnitt über 4 Tage bei 15 € liegt, wie hoch muss die Gesamtsumme aller 4 Tage sein? (4 × 15 €!)',
      'Gesamtsumme = 60 €. Die ersten 3 Tage ergeben 12 + 18 + 14 = 44 €.',
      '60 € − 44 € = 16 € am 4. Tag!'
    ]
  },

  // === PHASE 4: Zufall, Laplace & Baumdiagramm ===
  {
    id: 'c4_prob_bag',
    phase: 4,
    title: 'Kastanien-Beutel: Günstige durch Mögliche',
    prompt: 'Für das Abendspiel liegen <b>3</b> goldene Glücks-Kastanien und <b>5</b> braune Kastanien im Stoffbeutel. Tippe auf <b>„In den Beutel schauen“</b> – wie groß ist die Wahrscheinlichkeit, blind eine <b>goldene Kastanie</b> zu ziehen (als gekürzter Bruch)?',
    fields: [
      { kind: 'prob_urn', gold: 3, brown: 5, goldLabel: 'Gold', brownLabel: 'Braun' },
      { kind: 'fraction', label: 'Wahrscheinlichkeit P(Gold)', requireReduced: true, placeholder: 'a/b' }
    ],
    solution: [1, '3/8'],
    hints: [
      'Tippe zuerst auf den Button, um alle Kastanien nebeneinander auf dem Tuch zu sehen.',
      'Laplace-Regel: Anzahl günstige (goldene) geteilt durch alle möglichen Kastanien (3 + 5).',
      '3 von 8 Kastanien sind golden → P(Gold) = 3/8!'
    ]
  },
  {
    id: 'c4_prob_comp',
    phase: 4,
    title: 'Gegenereignis am Glücksrad',
    prompt: 'Unser Waldkita-Glücksrad hat <b>10</b> gleich große Felder: <b>3</b> Fuchs-Felder, <b>5</b> Blatt-Felder und <b>2</b> Eichel-Felder. Wie groß ist die Wahrscheinlichkeit, <b>kein Fuchs-Feld</b> zu drehen – in <b>Prozent (%)</b>?',
    visual: {
      type: 'prob_wheel',
      slices: [
        { label: 'Fuchs (3)', count: 3, color: '#d97248' },
        { label: 'Blatt (5)', count: 5, color: '#5b9468' },
        { label: 'Eichel (2)', count: 2, color: '#cfa149' }
      ]
    },
    fields: [{ kind: 'number', label: 'P(kein Fuchs) in Prozent (%)', placeholder: '?' }],
    solution: [70],
    hints: [
      'Gegenereignis-Trick: 100 % minus die Chance für ein Fuchs-Feld – oder zähle einfach Blatt + Eichel von 10 Feldern!',
      '7 von 10 Feldern sind kein Fuchs (7/10 = 70/100).',
      'P(kein Fuchs) = 70 % – das Dreibein mit Waldtee-Kessel hängt jetzt über dem Feuer!'
    ],
    meta: { adaptiveKind: 'prob' },
    clearingStage: 4
  },
  {
    id: 'c4_tree_two',
    phase: 4,
    title: 'Zweistufiges Ziehen: Die Pfadregel (×)',
    prompt: 'Im Beutel sind <b>1</b> rote und <b>3</b> grüne Holzperlen. Du ziehst <b>zweimal mit Zurücklegen</b>. Tippe auf <b>„Baumdiagramm aufklappen“</b> – wie groß ist die Wahrscheinlichkeit für <b>zweimal Rot</b> hintereinander (als Bruch)?',
    fields: [
      { kind: 'prob_tree', aLabel: 'Rot', aFrac: '1/4', bLabel: 'Grün', bFrac: '3/4' },
      { kind: 'fraction', label: 'P(Rot, Rot)', requireReduced: true, placeholder: 'a/b' }
    ],
    solution: [1, '1/16'],
    hints: [
      'Tippe zuerst auf den Button, um beide Züge im Baumdiagramm aufzuklappen!',
      'Pfadregel: Entlang eines Pfades werden die Wahrscheinlichkeiten multipliziert (1/4 × 1/4)!',
      '1/4 × 1/4 = 1/16 – beim zweistufigen Ziehen multiplizierst du entlang des Pfades!'
    ],
    meta: { requireReduced: true, adaptiveKind: 'tree' }
  },
  {
    id: 'c4_fair_game',
    phase: 4,
    title: 'Morgenkreis-Finale: Ist das Würfelspiel fair?',
    prompt: 'Ein fairer 6er-Holzwürfel wird geworfen. <b>Lio</b> gewinnt bei <b>1 oder 2</b>, <b>Mia</b> gewinnt bei einer <b>geraden Zahl (2, 4, 6)</b>. Vergleiche die Chancen und gib Mias Gewinnwahrscheinlichkeit als <b>gekürzten Bruch</b> an!',
    visual: { type: 'dice_strip', lioNums: [1, 2], miaNums: [2, 4, 6] },
    fields: [
      {
        kind: 'choices',
        options: [
          'Mia hat die bessere Chance (3 von 6 Zahlen statt nur 2 von 6)',
          'Lio hat die bessere Chance',
          'Das Spiel ist genau 50 : 50 fair'
        ]
      },
      { kind: 'fraction', label: 'Mias Chance gekürzt', requireReduced: true, placeholder: 'a/b' }
    ],
    solution: [0, '1/2'],
    hints: [
      'Zähle die günstigen Augenzahlen für Lio (2 von 6) und für Mia (3 von 6).',
      'Kürze Mias Anteil 3/6 durch 3!',
      'Mia gewinnt mit 3/6 = 1/2 (50 %) – der Morgenkreis erstrahlt im warmen Abendlicht!'
    ],
    meta: { requireReduced: true },
    clearingStage: 5
  },

  // === PHASE 5: Ehrlicher 5-teiliger MBA-Kompetenzcheck Statistik & Zufall (ohne Hilfe!) ===
  {
    id: 'ex4_mean',
    phase: 5,
    isExam: true,
    examLabel: 'Arithmetisches Mittel',
    title: 'Durchschnitt berechnen',
    prompt: 'Berechne das <b>arithmetische Mittel</b> (Durchschnitt) der vier Zahlen: <b>8, 12, 10, 14</b>.',
    fields: [{ kind: 'number', label: 'Durchschnitt', placeholder: '?' }],
    solution: [11],
    hints: ['Addiere alle vier Zahlen (44).', 'Teile 44 durch 4.', '44 ÷ 4 = 11.']
  },
  {
    id: 'ex4_median',
    phase: 5,
    isExam: true,
    examLabel: 'Median (erst ordnen!)',
    title: 'Median bestimmen',
    prompt: 'Bestimme den <b>Median</b> (Zentralwert) dieser unsortierten Messreihe: <b>17, 5, 11, 8, 14</b>.',
    fields: [{ kind: 'number', label: 'Median', placeholder: '?' }],
    solution: [11],
    hints: ['Ordne zuerst: 5, 8, 11, 14, 17.', 'Lies den mittleren Wert ab.', 'Der Median ist 11.']
  },
  {
    id: 'ex4_relfreq',
    phase: 5,
    isExam: true,
    examLabel: 'Relative Häufigkeit (%)',
    title: 'Gummistiefel im Morgenkreis',
    prompt: 'Von <b>25</b> Waldkita-Kindern tragen heute <b>6</b> Kinder rote Gummistiefel. Wie viel <b>Prozent (%)</b> sind das?',
    fields: [{ kind: 'number', label: 'Anteil in Prozent (%)', placeholder: '?' }],
    solution: [24],
    hints: ['Erweitere 6/25 mit 4 auf Hundertstel.', '6 × 4 = 24 → 24/100.', '6 von 25 sind 24 %.']
  },
  {
    id: 'ex4_laplace',
    phase: 5,
    isExam: true,
    examLabel: 'Laplace-Wahrscheinlichkeit',
    title: 'Murmel-Beutel',
    prompt: 'In einem Beutel liegen <b>4</b> rote und <b>6</b> blaue Murmeln. Wie groß ist die Wahrscheinlichkeit für eine <b>rote Murmel</b> als <b>vollständig gekürzter Bruch</b>?',
    fields: [{ kind: 'fraction', label: 'P(Rot) gekürzt', requireReduced: true, placeholder: 'a/b' }],
    solution: ['2/5'],
    hints: ['4 von insgesamt 10 Murmeln (4/10).', 'Kürze 4/10 durch 2.', 'P(Rot) = 2/5.']
  },
  {
    id: 'ex4_tree',
    phase: 5,
    isExam: true,
    examLabel: 'Zweistufiger Zufall (Pfadregel)',
    title: 'Münze zweimal werfen',
    prompt: 'Eine faire Münze (Kopf / Zahl) wird <b>zweimal</b> geworfen. Wie groß ist die Wahrscheinlichkeit für <b>zweimal Kopf</b> als <b>gekürzter Bruch</b>?',
    fields: [{ kind: 'fraction', label: 'P(Kopf, Kopf)', requireReduced: true, placeholder: 'a/b' }],
    solution: ['1/4'],
    hints: ['Pro Wurf gilt P(Kopf) = 1/2.', 'Pfadregel: 1/2 × 1/2.', '1/2 × 1/2 = 1/4!']
  }
];

export const CH04_EXAM_START = CH04_TASKS.findIndex(t => t.isExam);
