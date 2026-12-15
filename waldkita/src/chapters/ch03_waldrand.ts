import type { TaskDef } from '../types';

export const CH03_PHASES = [
  'Waldrand & Tausch-Tisch',
  'Prozent verstehen (Von 100)',
  'Prozentwert, Satz & Grundwert',
  'Rabatt & Prozent-Falle',
  'Dreisatz (Proportional & Anti)',
  'MBA-Kompetenzcheck'
] as const;

export const CH03_STAGES = [
  '',
  'Kastanien- & Bastelkörbe stehen am Tausch-Tisch!',
  'Die Herbst-Kreidetafel steht am Waldweg!',
  'Das gestreifte Markt-Sonnendach überdacht den Tausch-Tisch!',
  'Waldhonig, Emaille-Becher & Wiesenblumen stehen bereit!',
  'Der große Waldkita-Basar leuchtet festlich am Waldrand!'
] as const;

/** Adaptive follow-up generator for Chapter 3 (Percentages, Discounts & Rule of Three) */
export function makeCh03FollowUp(
  kind: 'pct_conv' | 'pct_val' | 'rabatt' | 'dreisatz',
  baseId: string,
  phase: number
): TaskDef {
  if (kind === 'pct_conv') {
    return {
      id: `${baseId}_extra`,
      phase,
      title: 'Kurz selbst nachschärfen: Bruch → Prozent',
      prompt: 'Erweitere den Bruch <b>2/5</b> auf Hundertstel und gib den Anteil in <b>Prozent (%)</b> an!',
      visual: { type: 'pct_bridge', fromNum: 2, fromDen: 5, factor: 20 },
      fields: [{ kind: 'number', label: 'Prozentzahl (%)', placeholder: '?' }],
      solution: [40],
      hints: [
        'Mit welcher Zahl kommst du im Nenner von 5 auf 100? (× 20!)',
        'Rechne auch oben 2 × 20.',
        '2/5 = 40/100 = 40 %.'
      ]
    };
  }
  if (kind === 'pct_val') {
    return {
      id: `${baseId}_extra`,
      phase,
      title: 'Kurz selbst nachschärfen: Prozentwert',
      prompt: 'Von <b>80 €</b> Basar-Einnahmen sollen <b>10 %</b> für neue Bilderbücher genutzt werden. Wie viel Euro sind das?',
      fields: [{ kind: 'number', label: 'Betrag (€)', placeholder: '?' }],
      solution: [8],
      hints: [
        '10 % ist genau ein Zehntel (÷ 10).',
        'Teile 80 € durch 10.',
        '10 % von 80 € sind genau 8 €.'
      ]
    };
  }
  if (kind === 'rabatt') {
    return {
      id: `${baseId}_extra`,
      phase,
      title: 'Kurz selbst nachschärfen: Rabatt',
      prompt: 'Eine Holz-Werkzeugkiste kostet <b>30 €</b> und erhält <b>10 % Rabatt</b>. Wie viel Euro kostet sie nach dem Rabatt?',
      fields: [{ kind: 'number', label: 'Neuer Preis (€)', placeholder: '?' }],
      solution: [27],
      hints: [
        'Berechne erst 10 % von 30 € (= 3 € Ersparnis).',
        'Ziehe die 3 € vom alten Preis ab: 30 € − 3 €.',
        '30 € − 3 € = 27 €.'
      ]
    };
  }
  return {
    id: `${baseId}_extra`,
    phase,
    title: 'Kurz selbst nachschärfen: Dreisatz',
    prompt: 'Für <b>3 Kinder</b> kosten Bastel-Bögen <b>9 €</b>. Wie viel Euro kosten sie für <b>5 Kinder</b>?',
    visual: { type: 'dreisatz_bridge', fromCount: 3, fromVal: '9 €', toCount: 5, unitLeft: 'Kinder' },
    fields: [{ kind: 'number', label: 'Preis für 5 Kinder (€)', placeholder: '?' }],
    solution: [15],
    hints: [
      'Rechne zuerst auf 1 Kind herunter: 9 € ÷ 3.',
      '1 Kind kostet 3 €. Multipliziere dann mit 5 Kindern.',
      '5 × 3 € = 15 €.'
    ]
  };
}

/**
 * 100% ORIGINAL Grade-10 MBA Chapter 3:
 * Waldrand & Tausch-Tisch — Percentages, Discounts, +20%/-20% Trap, Proportional & Antiproportional Rule of Three!
 * ZERO spoilers in prompts, labels, captions, or placeholders.
 */
export const CH03_TASKS: TaskDef[] = [
  // === PHASE 1: Prozent verstehen (Von 100) ===
  {
    id: 'c3_pct_grid',
    phase: 1,
    title: 'Prozent heißt einfach: „Von 100“!',
    prompt: 'Die Hundertertafel am Tausch-Tisch hat genau <b>100 Felder</b>. Tippe auf <b>„¼ der Tafel markieren“</b> – wie viele Felder von 100 (also wie viel <b>Prozent</b>) sind ein Viertel?',
    fields: [
      { kind: 'pct_grid', litCount: 25, fracLabel: '1/4' },
      { kind: 'number', label: 'Anteil in Prozent (%)', placeholder: '?' }
    ],
    solution: [1, 25],
    hints: [
      'Tippe zuerst auf den Button unter der Hundertertafel, um genau ein Viertel einzufärben.',
      'Zähle die Reihen und Spalten im grünen Viertel (5 × 5) – oder rechne 100 ÷ 4!',
      '1/4 = 25/100 = 25 % – Prozent bedeutet immer Hundertstel!'
    ]
  },
  {
    id: 'c3_pct_conv',
    phase: 1,
    title: 'Brüche & Dezimalzahlen in Prozent',
    prompt: 'Wandle zuerst den Bruch <b>3/5</b> über den Nenner 100 in <b>Prozent</b> um – und schreibe danach auch die Dezimalzahl <b>0,08</b> als Prozentzahl!',
    visual: { type: 'pct_bridge', fromNum: 3, fromDen: 5, factor: 20 },
    fields: [
      { kind: 'number', label: '3/5 in Prozent (%)', placeholder: '?' },
      { kind: 'number', label: '0,08 in Prozent (%)', placeholder: '?' }
    ],
    solution: [60, 8],
    hints: [
      'Erweitere 3/5 mit 20 auf Hundertstel (3 × 20 = ?). Bei Dezimalzahlen verschiebst du das Komma um 2 Stellen nach rechts!',
      '3/5 = 60/100 → 60 %, und 0,08 = 8/100 → 8 % (nicht 80 %!).',
      '3/5 = 60 % und 0,08 = 8 % – die Kastanien- und Bastelkörbe stehen bereit!'
    ],
    meta: { adaptiveKind: 'pct_conv' },
    clearingStage: 1
  },

  // === PHASE 2: Prozentwert (W), Prozentsatz (p%) & Grundwert (G) ===
  {
    id: 'c3_pct_bar_w',
    phase: 2,
    title: 'Prozentwert berechnen: 20 % von 60 €',
    prompt: 'In der Basar-Kasse liegen <b>60 €</b> (das ganze 100-%-Band, geteilt in zehn 10-%-Stücke). Schiebe den Regler auf <b>20 %</b> und berechne den passenden Euro-Betrag!',
    fields: [
      { kind: 'pct_bar', totalLabel: '60 €', targetPct: 20 },
      { kind: 'number', label: '20 % von 60 € (€)', placeholder: '?' }
    ],
    solution: [20, 12],
    hints: [
      'Schiebe den Prozent-Regler auf 20 % (also genau 2 der zehn 10-%-Abschnitte).',
      'Ein 10-%-Stück von 60 € ist 60 € ÷ 10 = 6 €. Zwei Stücke sind dann 2 × 6 €.',
      '20 % von 60 € sind genau 12 €!'
    ]
  },
  {
    id: 'c3_pct_rate',
    phase: 2,
    title: 'Prozentsatz bestimmen: Verkaufte Laternen',
    prompt: 'Am Tausch-Tisch lagen <b>40</b> gebastelte Waldlaternen. Bis mittags wurden schon <b>30</b> verkauft! Schreibe den Anteil zuerst als <b>vollständig gekürzten Bruch</b> und dann in <b>Prozent (%)</b>.',
    visual: { type: 'pct_ratio_bar', part: 30, whole: 40, label: '30 von 40 Laternen verkauft' },
    fields: [
      { kind: 'fraction', label: 'Anteil gekürzt', requireReduced: true, placeholder: 'a/b' },
      { kind: 'number', label: 'Anteil in Prozent (%)', placeholder: '?' }
    ],
    solution: ['3/4', 75],
    hints: [
      'Kürze 30/40 durch 10! Wie viele Prozent sind 3 Viertel (3 × 25 %)?',
      '30/40 = 3/4, und 3 × 25 % = 75 %.',
      '30 von 40 Laternen sind 3/4 = 75 %!'
    ],
    meta: { requireReduced: true, adaptiveKind: 'pct_val' }
  },
  {
    id: 'c3_pct_base',
    phase: 2,
    title: 'Grundwert rückwärts: 25 % sind 15 €',
    prompt: 'Die Eltern haben schon <b>15 €</b> für das Bastelbudget gespendet – das sind genau <b>25 %</b> des Ziels! Schau auf das Viertel-Band: Wie hoch ist das <b>gesamte Ziel (100 %)</b> in Euro?',
    visual: { type: 'pct_quarter_bar', quarterLabel: '25 % = 15 €' },
    fields: [{ kind: 'number', label: 'Gesamtbudget 100 % (€)', placeholder: '?' }],
    solution: [60],
    hints: [
      'Wie oft passen 25 % in 100 %? Genau 4-mal!',
      'Rechne 15 € × 4.',
      '4 × 15 € = 60 € – die Herbst-Kreidetafel steht jetzt am Waldweg!'
    ],
    clearingStage: 2
  },

  // === PHASE 3: Rabatt & die klassische +20 % / -20 %-Falle ===
  {
    id: 'c3_discount_step',
    phase: 3,
    title: 'Eltern-Basar: 15 % Rabatt auf 40 €',
    prompt: 'Ein handgefertigtes Holz-Steckenpferd kostet <b>40 €</b>. Zum Abschluss des Basars gibt es <b>15 % Rabatt</b>! Tippe auf <b>„Rabatt abziehen“</b> und berechne <b>Ersparnis</b> und <b>neuen Preis</b>.',
    fields: [
      { kind: 'discount_bar', baseLabel: '40 €', discountPct: 15 },
      { kind: 'number', label: 'Ersparnis in € (15 %)', placeholder: '?' },
      { kind: 'number', label: 'Neuer Preis (€)', placeholder: '?' }
    ],
    solution: [1, 6, 34],
    hints: [
      'Zerlege 15 % clever in 10 % + 5 %: 10 % von 40 € sind 4 €, 5 % sind die Hälfte davon (2 €).',
      'Ersparnis: 4 € + 2 € = 6 €. Neuer Preis: 40 € − 6 €.',
      '6 € Rabatt → neuer Preis 34 €!'
    ],
    meta: { adaptiveKind: 'rabatt' }
  },
  {
    id: 'c3_error_pct',
    phase: 3,
    title: 'Entlarve den häufigsten Prozent-Fehler!',
    prompt: 'Ein Händler meint: <i>„Erst erhöhe ich die 100-€-Bastelbox um 20 %, nächste Woche senke ich sie wieder um 20 % – dann kostet sie wieder 100 €!“</i> Vergleiche die Balken: Was stimmt wirklich?',
    visual: { type: 'pct_trap_bars', startLabel: 'Start: 100 €', step1Label: 'Nach +20 %: 120 €', pct: 20 },
    fields: [
      {
        kind: 'choices',
        options: [
          'Falsch – die −20 % werden von 120 € abgezogen (das sind 24 €), daher wird es billiger als 100 €!',
          'Richtig – +20 % und −20 % heben sich immer genau auf',
          'Es wird sogar teurer als 100 €'
        ]
      },
      { kind: 'number', label: 'Echter Endpreis (€)', placeholder: '?' }
    ],
    solution: [0, 96],
    hints: [
      'Achte auf den Grundwert! Im 2. Schritt sind 100 % nicht mehr 100 €, sondern 120 €!',
      '20 % von 120 € sind 24 €. Rechne jetzt 120 € − 24 €.',
      '120 € − 24 € = 96 € (nicht 100 €)! Das Markt-Sonnendach steht jetzt über dem Tausch-Tisch!'
    ],
    clearingStage: 3
  },

  // === PHASE 4: Dreisatz (Proportional & Antiproportional) ===
  {
    id: 'c3_dreisatz_prop',
    phase: 4,
    title: 'Dreisatz: Immer erst über die 1!',
    prompt: 'Für <b>4 Kinder</b> kosten Bastelsets zusammen <b>12 €</b>. Tippe unten auf <b>„Auf 1 Kind umrechnen“</b> und berechne dann den Preis für <b>1 Kind</b> sowie für <b>7 Kinder</b>!',
    fields: [
      { kind: 'dreisatz_table', fromCount: 4, fromVal: '12 €', toCount: 7, unitLeft: 'Kinder' },
      { kind: 'number', label: 'Preis für 1 Kind (€)', placeholder: '?' },
      { kind: 'number', label: 'Preis für 7 Kinder (€)', placeholder: '?' }
    ],
    solution: [1, 3, 21],
    hints: [
      'Tippe zuerst auf den Button, um die Dreisatz-Pfeile (÷ 4 und × 7) sichtbar zu machen.',
      '1 Kind: 12 € ÷ 4 = 3 €. 7 Kinder: 3 € × 7.',
      '1 Kind = 3 € → 7 Kinder = 21 €!'
    ]
  },
  {
    id: 'c3_dreisatz_trip',
    phase: 4,
    title: 'Wildpark-Ausflug: Eintrittskarten berechnen',
    prompt: 'Für den Waldkita-Ausflug kosten <b>5 Eintrittskarten</b> genau <b>32,50 €</b>. Berechne zuerst den Preis für <b>1 Karte</b> und dann für <b>8 Karten</b>!',
    visual: { type: 'dreisatz_bridge', fromCount: 5, fromVal: '32,50 €', toCount: 8, unitLeft: 'Karten' },
    fields: [
      { kind: 'number', label: 'Preis für 1 Karte (€)', placeholder: '?' },
      { kind: 'number', label: 'Preis für 8 Karten (€)', placeholder: '?' }
    ],
    solution: [6.5, 52],
    hints: [
      'Teile zuerst 32,50 € durch 5 (30 ÷ 5 = 6 und 2,50 ÷ 5 = 0,50).',
      '1 Karte kostet 6,50 €. Rechne nun 6,50 € × 8!',
      '1 Karte = 6,50 € → 8 Karten = 52 €! Waldhonig & Emaille-Becher stehen jetzt auf dem Tisch.'
    ],
    meta: { adaptiveKind: 'dreisatz' },
    clearingStage: 4
  },
  {
    id: 'c3_dreisatz_anti',
    phase: 4,
    title: 'Achtung umgekehrt: Mehr Helfer = kürzere Zeit!',
    prompt: '<b>3 Erzieherinnen</b> räumen den Tausch-Tisch in <b>40 Minuten</b> auf. Jetzt helfen doppelt so viele (<b>6 Erzieherinnen</b> im gleichen Tempo). Welche Art Zuordnung ist das – und wie lange dauert es?',
    visual: { type: 'anti_bars', helpersA: 3, timeA: '40 min', helpersB: 6 },
    fields: [
      {
        kind: 'choices',
        options: [
          'Antiproportional: Doppelte Helferzahl bedeutet halbe Zeit (÷ 2)',
          'Proportional: Doppelte Helferzahl bedeutet doppelte Zeit (× 2)',
          'Die Zeit bleibt genau bei 40 Minuten'
        ]
      },
      { kind: 'number', label: 'Benötigte Zeit (Minuten)', placeholder: '?' }
    ],
    solution: [0, 20],
    hints: [
      'Überlege im Alltag: Wenn doppelt so viele Hände anpacken, wird die Arbeit schneller fertig!',
      'Links × 2 (von 3 auf 6 Helfer), also rechts das Gegenteil: ÷ 2 (40 min ÷ 2).',
      'Antiproportional: 6 Erzieherinnen schaffen es in genau 20 Minuten!'
    ]
  },
  {
    id: 'c3_bazaar_plan',
    phase: 4,
    title: 'Basar-Finale: Dreisatz & Rabatt kombiniert',
    prompt: 'Am Honig-Stand kosten <b>3 Gläser</b> Waldhonig zusammen <b>15 €</b>. Eine Familie kauft <b>6 Gläser</b> und bekommt am Schluss noch <b>10 % Basar-Rabatt</b>! Berechne den Normalpreis für 6 Gläser und den Endpreis nach Rabatt.',
    fields: [
      { kind: 'number', label: 'Normalpreis für 6 Gläser (€)', placeholder: '?' },
      { kind: 'number', label: 'Endpreis nach 10 % Rabatt (€)', placeholder: '?' }
    ],
    solution: [30, 27],
    hints: [
      '6 Gläser sind doppelt so viele wie 3 Gläser → Normalpreis = 2 × 15 €.',
      '10 % von 30 € sind 3 € Rabatt. Ziehe 3 € von 30 € ab!',
      'Normalpreis 30 €, nach 10 % Rabatt genau 27 € – der Waldkita-Basar erstrahlt!'
    ],
    clearingStage: 5
  },

  // === PHASE 5: Ehrlicher 5-teiliger MBA-Kompetenzcheck Prozent & Dreisatz (ohne Hilfe!) ===
  {
    id: 'ex3_conv',
    phase: 5,
    isExam: true,
    examLabel: 'Bruch in Prozent',
    title: 'Bruch → Prozentzahl',
    prompt: 'Schreibe den Bruch <b>7/20</b> als Prozentzahl (%).',
    fields: [{ kind: 'number', label: 'Prozentzahl (%)', placeholder: '?' }],
    solution: [35],
    hints: ['Erweitere auf Hundertstel (× 5).', '7 × 5 = 35 → 35/100.', '7/20 = 35 %.']
  },
  {
    id: 'ex3_val',
    phase: 5,
    isExam: true,
    examLabel: 'Prozentwert (25 %)',
    title: 'Anteil vom Basar-Erlös',
    prompt: 'Berechne <b>25 %</b> von <b>84 €</b>.',
    fields: [{ kind: 'number', label: 'Betrag (€)', placeholder: '?' }],
    solution: [21],
    hints: ['25 % ist genau ein Viertel (÷ 4).', 'Rechne 84 ÷ 4.', '25 % von 84 € = 21 €.']
  },
  {
    id: 'ex3_rabatt',
    phase: 5,
    isExam: true,
    examLabel: 'Rabatt berechnen',
    title: 'Regenjacke reduziert',
    prompt: 'Eine Waldkita-Regenjacke kostet <b>50 €</b> und wird um <b>20 %</b> reduziert. Wie viel Euro kostet sie jetzt?',
    fields: [{ kind: 'number', label: 'Neuer Preis (€)', placeholder: '?' }],
    solution: [40],
    hints: ['20 % von 50 € sind 10 € Rabatt.', '50 € − 10 €.', 'Die Jacke kostet 40 €.']
  },
  {
    id: 'ex3_prop',
    phase: 5,
    isExam: true,
    examLabel: 'Proportionaler Dreisatz',
    title: 'Emaille-Becher bestellen',
    prompt: '<b>6</b> Emaille-Becher kosten zusammen <b>21 €</b>. Wie viel Euro kosten <b>10</b> Becher?',
    fields: [{ kind: 'number', label: 'Preis für 10 Becher (€)', placeholder: '?' }],
    solution: [35],
    hints: ['1 Becher kostet 21 € ÷ 6 = 3,50 €.', '10 × 3,50 €.', '10 Becher kosten 35 €.']
  },
  {
    id: 'ex3_anti',
    phase: 5,
    isExam: true,
    examLabel: 'Antiproportionaler Dreisatz',
    title: 'Eltern-Aufbau am Waldrand',
    prompt: '<b>4</b> Eltern bauen die Basar-Tische in <b>30 Minuten</b> auf. Wie viele Minuten brauchen <b>6</b> Eltern bei gleichem Arbeitstempo?',
    fields: [{ kind: 'number', label: 'Zeit in Minuten', placeholder: '?' }],
    solution: [20],
    hints: ['Gesamtarbeit: 4 × 30 = 120 Eltern-Minuten.', 'Teile 120 Minuten durch 6 Eltern.', '120 ÷ 6 = 20 Minuten!']
  }
];

export const CH03_EXAM_START = CH03_TASKS.findIndex(t => t.isExam);
