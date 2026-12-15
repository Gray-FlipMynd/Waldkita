import type { TaskDef } from '../types';

export const CH01_PHASES = [
  'Bauwagen-Backstube',
  'Erweitern & Kürzen',
  'Brüche vergleichen',
  'Ganze Bleche & gemischte Zahlen',
  'Brüche addieren',
  'Subtraktion & Waldfest-Plan',
  'MBA-Kompetenzcheck'
] as const;

export const CLEARING_STAGES = [
  '',
  'Das Sonnensegel am Bauwagen steht!',
  'Die Holz-Picknicktafel steht bereit!',
  'Die Wimpelkette flattert im Waldwind!',
  'Frischer Apfelblechkuchen duftet auf dem Tisch!',
  'Emaille-Saftkrug & Waldbeeren sind bereit!',
  'Alle Kinder-Rucksäcke sind gepackt!',
  'Mia & Ben kommen zur gedeckten Tafel!',
  'Das große Waldfest ist eröffnet!'
] as const;

/** Original adaptive follow-up generator when a student needed help or made a slip */
export function makeOriginalFollowUp(kind: 'reduce' | 'add' | 'sub' | 'mixed', baseId: string, phase: number): TaskDef {
  if (kind === 'reduce') {
    return {
      id: `${baseId}_extra`,
      phase,
      title: 'Kurz selbst nachschärfen: Kürzen',
      prompt: 'Am Schneidebrett bleiben <b>9 von 12 Stücken (9/12)</b> übrig. Schreibe diesen Anteil als <b>vollständig gekürzten Bruch</b>!',
      visual: { type: 'cake_overlay', cols: 4, rows: 3, lit: 9 },
      fields: [{ kind: 'fraction', label: 'Vollständig gekürzt', requireReduced: true, placeholder: 'a/b' }],
      solution: ['3/4'],
      hints: [
        'Welche Zahl teilt sowohl 9 als auch 12 ohne Rest?',
        'Teile Zähler und Nenner durch 3: 9 ÷ 3 = 3 und 12 ÷ 3 = 4.',
        '9/12 vollständig gekürzt ergibt genau 3/4.'
      ],
      meta: { requireReduced: true }
    };
  }
  if (kind === 'mixed') {
    return {
      id: `${baseId}_extra`,
      phase,
      title: 'Kurz selbst nachschärfen: Gemischte Zahl',
      prompt: 'Aus dem Ofen kommen <b>11/4</b> Bleche Obstkuchen. Wie viele <b>ganze Bleche</b> und welcher <b>Restbruch</b> sind das?',
      fields: [
        { kind: 'number', label: 'Ganze Bleche', placeholder: '?' },
        { kind: 'fraction', label: 'Restbruch', requireReduced: true, placeholder: 'a/b' }
      ],
      solution: [2, '3/4'],
      hints: [
        'Wie oft passt die 4 vollständig in die 11?',
        '2 × 4 = 8. Von 8 bis 11 bleiben 3 Viertel übrig.',
        '11/4 = 2 ganze Bleche und 3/4.'
      ]
    };
  }
  if (kind === 'sub') {
    return {
      id: `${baseId}_extra`,
      phase,
      title: 'Kurz selbst nachschärfen: Subtraktion',
      prompt: 'Auf der Platte liegen <b>5/6</b> vom Kuchen. Die Gruppe isst <b>1/3</b> des ganzen Blechs. Welcher <b>vollständig gekürzte Bruchteil</b> bleibt?',
      visual: { type: 'pitcher_add', aNum: 5, aDen: 6, bNum: 1, bDen: 3, op: '-' },
      fields: [{ kind: 'fraction', label: 'Rest (gekürzt)', requireReduced: true, placeholder: 'a/b' }],
      solution: ['1/2'],
      hints: [
        'Mache beide Brüche zuerst gleichnamig auf Sechstel: 1/3 = 2/6.',
        'Rechne 5/6 − 2/6 = 3/6 – und vergiss das Kürzen nicht!',
        '5/6 − 2/6 = 3/6 = 1/2.'
      ],
      meta: { requireReduced: true }
    };
  }
  return {
    id: `${baseId}_extra`,
    phase,
    title: 'Kurz selbst nachschärfen: Addition',
    prompt: 'Lio mischt <b>1/4 L</b> Apfelsaft mit <b>3/8 L</b> Birnensaft. Wie viel Liter sind zusammen im Krug (vollständig gekürzt)?',
    visual: { type: 'pitcher_add', aNum: 1, aDen: 4, bNum: 3, bDen: 8, op: '+' },
    fields: [{ kind: 'fraction', label: 'Summe (gekürzt)', requireReduced: true, placeholder: 'a/b' }],
    solution: ['5/8'],
    hints: [
      'Erweitere 1/4 auf Achtel: 1/4 = 2/8.',
      'Addiere jetzt die Zähler: 2/8 + 3/8.',
      '2/8 + 3/8 = 5/8 Liter.'
    ],
    meta: { requireReduced: true }
  };
}

/**
 * 100% ORIGINAL Grade-10 MBA Waldkita-Backstube Chapter 1:
 * Covers Equivalent Fractions (Erweitern & Kürzen), Comparing Fractions,
 * Improper Fractions <-> Mixed Numbers, Unlike-Denominator Addition & Subtraction,
 * and the #1 Fraction Misconception ("1/2 + 1/3 != 2/5")!
 */
export const CH01_TASKS: TaskDef[] = [
  // === PHASE 1: Erweitern & Kürzen — Schritt für Schritt visuell begreifen! ===
  {
    id: 'c1_same_amount',
    phase: 1,
    title: 'Gleiche Menge, feiner geschnitten',
    prompt: 'Schiebe den <b>Schnitt-Regler</b> auf <b>× 2</b> und vergleiche beide Balken direkt übereinander: Die Kuchenmenge bleibt exakt gleich! Welcher Bruch ist genauso groß wie <b>1/2</b>?',
    fields: [
      { kind: 'refine_cake', baseNum: 1, baseDen: 2, maxFactor: 4, targetFactor: 2, mode: 'bars' },
      { kind: 'choices', options: ['2/4 – zwei Viertel sind exakt genauso viel wie 1/2', '1/4 – ein Viertel ist genauso viel wie 1/2', '3/4 – drei Viertel sind genauso viel wie 1/2'] }
    ],
    solution: [2, 0],
    hints: [
      'Schiebe den Regler auf „× 2“ – schau, wie viele grüne Stücke im unteren Balken genau unter der oberen Hälfte stehen!',
      'Unter dem einen grünen Stück oben passen genau 2 von 4 kleineren Stücken.',
      '1/2 und 2/4 sind exakt gleich groß – das nennt man Erweitern!'
    ]
  },
  {
    id: 'c1_expand_guided',
    phase: 1,
    title: 'Erweitern mit 3: Oben & unten malnehmen',
    prompt: 'Jetzt teilen wir jede Hälfte in <b>3 kleinere Stücke</b> (Erweitern mit <b>3</b>). Schau auf die Pfeile: Unten wird <b>2 × 3 = 6</b> gerechnet – rechne oben genauso <b>1 × 3</b>!',
    visual: { type: 'expand_bridge', fromNum: 1, fromDen: 2, factor: 3, hideTargetNum: true },
    fields: [{ kind: 'number', label: 'Neuer Zähler (1 × 3)', placeholder: '?' }],
    solution: [3],
    hints: [
      'Beim Erweitern rechnest du Zähler und Nenner mit derselben Zahl mal.',
      'Rechne oben 1 × 3 – du kannst die 3 grünen Sechstel auch direkt im Balken zählen!',
      '1 × 3 = 3 und 2 × 3 = 6 → 1/2 = 3/6.'
    ]
  },
  {
    id: 'c1_expand_apply',
    phase: 1,
    title: 'Jetzt selbst erweitern: Mit 4',
    prompt: 'Lio möchte <b>2/3</b> vom Kuchen in <b>Zwölftel</b> schneiden. Unten wurde schon mit <b>4</b> erweitert (<b>3 × 4 = 12</b>). Wie viele Zwölftel sind <b>2/3</b>?',
    visual: { type: 'expand_bridge', fromNum: 2, fromDen: 3, factor: 4, hideTargetNum: true },
    fields: [{ kind: 'number', label: 'Neuer Zähler', placeholder: '?' }],
    solution: [8],
    hints: [
      'Unten wurde mit 4 malgenommen (3 × 4 = 12). Mache oben genau dasselbe!',
      'Rechne 2 × 4 oder zähle die grünen Zwölftel im unteren Balken.',
      '2 × 4 = 8 → 2/3 = 8/12.'
    ]
  },
  {
    id: 'c1_reduce_visual',
    phase: 1,
    title: 'Kürzen entdecken: Stücke zusammenfassen',
    prompt: '<b>Kürzen</b> ist einfach das Gegenteil von Schneiden: Wir fassen kleine Stücke wieder zu größeren zusammen! Tippe auf die <b>Kürzen-Buttons</b>, bis <b>4/8</b> nicht mehr weiter zusammengefasst werden kann – wie heißt der einfachste Bruch?',
    fields: [
      { kind: 'merge_bars', startNum: 4, startDen: 8, divisors: [1, 2, 4], targetDivisor: 4 },
      { kind: 'fraction', label: 'Vollständig gekürzter Bruch', requireReduced: true, placeholder: 'a/b' }
    ],
    solution: [4, '1/2'],
    hints: [
      'Probiere erst „÷ 2“ (ergibt 2/4) und dann „÷ 4“ (ergibt 1/2)!',
      'Bei „÷ 4“ bleiben nur noch 2 große Hälften übrig – 1 davon ist grün.',
      '4/8 gekürzt durch 4 ergibt 1/2 – die Kuchenmenge bleibt wieder genau gleich!'
    ],
    meta: { requireReduced: true }
  },
  {
    id: 'c1_reduce_cake',
    phase: 1,
    title: 'Selbst kürzen am 12er-Blechkuchen',
    prompt: 'Auf dem Blech liegen noch <b>8 von 12 Stücken (8/12)</b>. Teile Zähler und Nenner durch <b>4</b> – schau auf den Vergleichsbalken und schreibe den <b>vollständig gekürzten Bruch</b>!',
    visual: { type: 'reduce_bridge', fromNum: 8, fromDen: 12, divisor: 4, hideTarget: true },
    fields: [{ kind: 'fraction', label: 'Vollständig gekürzt (÷ 4)', requireReduced: true, placeholder: 'a/b' }],
    solution: ['2/3'],
    hints: [
      'Teile beide Zahlen durch 4: oben 8 ÷ 4 und unten 12 ÷ 4.',
      '8 ÷ 4 = 2 und 12 ÷ 4 = 3 – prüfe es direkt am unteren Balken!',
      '8/12 gekürzt durch 4 ergibt genau 2/3.'
    ],
    meta: { requireReduced: true, adaptiveKind: 'reduce' },
    clearingStage: 2
  },
  {
    id: 'c1_shape_fair',
    phase: 1,
    title: 'Andere Schnittform – trotzdem fair?',
    prompt: 'Drei Kinder haben quadratische Kuchenstücke verschieden geschnitten. Bei <b>welcher Auswahl</b> zeigen <b>beide</b> Bretter exakt <b>1/2</b>?',
    fields: [
      {
        kind: 'choices',
        html: true,
        options: [
          `<div class="board-pair">
            <svg viewBox="0 0 64 44" class="cut-svg"><rect x="2" y="2" width="60" height="40" rx="5" fill="#f3d48c" stroke="#6b4a2b" stroke-width="2"/><polygon points="2,2 62,2 2,42" fill="#4f855e"/><line x1="2" y1="42" x2="62" y2="2" stroke="#3b2615" stroke-width="2"/></svg>
            <svg viewBox="0 0 64 44" class="cut-svg"><rect x="2" y="2" width="60" height="40" rx="5" fill="#f3d48c" stroke="#6b4a2b" stroke-width="2"/><rect x="2" y="2" width="30" height="20" fill="#4f855e"/><rect x="32" y="22" width="30" height="20" fill="#4f855e"/><line x1="32" y1="2" x2="32" y2="42" stroke="#3b2615" stroke-width="2"/><line x1="2" y1="22" x2="62" y2="22" stroke="#3b2615" stroke-width="2"/></svg>
            <span>Diagonal halbiert &amp; 2 gegenüberliegende Viertel</span>
          </div>`,
          `<div class="board-pair">
            <svg viewBox="0 0 64 44" class="cut-svg"><rect x="2" y="2" width="60" height="40" rx="5" fill="#f3d48c" stroke="#6b4a2b" stroke-width="2"/><rect x="2" y="2" width="20" height="40" fill="#4f855e"/><line x1="22" y1="2" x2="22" y2="42" stroke="#3b2615" stroke-width="2"/></svg>
            <svg viewBox="0 0 64 44" class="cut-svg"><rect x="2" y="2" width="60" height="40" rx="5" fill="#f3d48c" stroke="#6b4a2b" stroke-width="2"/><rect x="2" y="2" width="30" height="40" fill="#4f855e"/><line x1="32" y1="2" x2="32" y2="42" stroke="#3b2615" stroke-width="2"/></svg>
            <span>Schmaler Streifen &amp; gerade Hälfte</span>
          </div>`,
          `<div class="board-pair">
            <svg viewBox="0 0 64 44" class="cut-svg"><rect x="2" y="2" width="60" height="40" rx="5" fill="#f3d48c" stroke="#6b4a2b" stroke-width="2"/><rect x="2" y="2" width="20" height="40" fill="#4f855e"/><line x1="22" y1="2" x2="22" y2="42" stroke="#3b2615" stroke-width="2"/><line x1="42" y1="2" x2="42" y2="42" stroke="#3b2615" stroke-width="2"/></svg>
            <svg viewBox="0 0 64 44" class="cut-svg"><rect x="2" y="2" width="60" height="40" rx="5" fill="#f3d48c" stroke="#6b4a2b" stroke-width="2"/><rect x="2" y="2" width="30" height="20" fill="#4f855e"/><line x1="32" y1="2" x2="32" y2="42" stroke="#3b2615" stroke-width="2"/><line x1="2" y1="22" x2="62" y2="22" stroke="#3b2615" stroke-width="2"/></svg>
            <span>Ein Drittel &amp; ein Viertel</span>
          </div>`
        ]
      }
    ],
    solution: [0],
    hints: [
      'Achte auf die gesamte grüne Fläche, nicht nur darauf, ob der Schnitt senkrecht verläuft!',
      'Eine Diagonale teilt ein Rechteck genau in zwei gleiche Hälften – und 2 von 4 gleichen Vierteln sind ebenfalls 2/4 = 1/2.',
      'Beide Bretter im ersten Paar zeigen exakt 1/2 (1/2 und 2/4 = 1/2).'
    ]
  },

  // === PHASE 2: Brüche vergleichen (Doppel-Maßschiene!) ===
  {
    id: 'c2_cmp_unit',
    phase: 2,
    title: 'Wer hat das größere Kuchenstück?',
    prompt: 'Ben ruft: <i>„Ich bekomme 1/5 und Mia nur 1/3 – weil 5 größer als 3 ist, habe ich mehr!“</i> Schau auf die Doppel-Maßschiene: Wer bekommt wirklich mehr?',
    visual: { type: 'compare_bars', left: [1, 3, 'Mia (1/3)'], right: [1, 5, 'Ben (1/5)'] },
    fields: [
      {
        kind: 'choices',
        options: [
          'Mia (1/3) – je weniger Stücke man schneidet, desto größer ist jedes Stück',
          'Ben (1/5) – weil der Nenner 5 größer ist als 3',
          'Beide bekommen genau gleich viel'
        ]
      }
    ],
    solution: [0],
    hints: [
      'Vergleiche die beiden grünen Balken direkt übereinander!',
      'Wenn derselbe Kuchen in 5 statt 3 Stücke geteilt wird, werden die einzelnen Stücke kleiner.',
      '1/3 ist deutlich größer als 1/5 – Mia hat das größere Stück!'
    ]
  },
  {
    id: 'c2_cmp_common',
    phase: 2,
    title: 'Gleichnamig vergleichen: Beerenkörbe',
    prompt: 'Korb A ist zu <b>2/3</b>, Korb B zu <b>3/5</b> mit Waldbeeren gefüllt. Mache beide auf den Hauptnenner <b>15</b> gleichnamig und wähle den volleren Korb!',
    visual: { type: 'compare_bars', left: [2, 3, 'Korb A (2/3)'], right: [3, 5, 'Korb B (3/5)'], commonDen: 15 },
    fields: [
      { kind: 'number', label: 'Korb A: 2/3 = ?/15', placeholder: '?' },
      { kind: 'number', label: 'Korb B: 3/5 = ?/15', placeholder: '?' },
      { kind: 'choices', options: ['Korb A (2/3) ist voller', 'Korb B (3/5) ist voller'] }
    ],
    solution: [10, 9, 0],
    hints: [
      'Erweitere 2/3 mit 5 (→ 15tel) und 3/5 mit 3 (→ 15tel).',
      '2 × 5 = 10 → 10/15 und 3 × 3 = 9 → 9/15.',
      '10/15 > 9/15: Korb A ist um genau 1/15 voller!'
    ],
    clearingStage: 3
  },

  // === PHASE 3: Unechte Brüche & Gemischte Zahlen (2 Backbleche!) ===
  {
    id: 'c3_dual_trays',
    phase: 3,
    title: 'Zwei Backbleche im Bauwagen-Ofen',
    prompt: 'Ein Blech ergibt <b>6 große Stücke (Sechstel)</b>. Für die Fuchsgruppe brauchen wir <b>11/6</b>! Tippe genau <b>11 Stücke</b> auf den zwei Backblechen an und lies die gemischte Zahl ab.',
    fields: [
      { kind: 'dual_trays', trays: 2, slicesPerTray: 6, targetSlices: 11 },
      { kind: 'number', label: 'Ganze Bleche', placeholder: '?' },
      { kind: 'fraction', label: 'Übriger Bruchteil', requireReduced: true, placeholder: 'a/b' }
    ],
    solution: [11, 1, '5/6'],
    hints: [
      'Fülle erst das erste Blech komplett (6 von 6 Stücken), dann markiere auf dem zweiten Blech weiter bis 11.',
      '6 + 5 = 11 → das ist 1 ganzes Blech und 5 von 6 Stücken.',
      '11/6 = 1 ganzes Blech und 5/6.'
    ]
  },
  {
    id: 'c3_improper_to_mixed',
    phase: 3,
    title: 'Vom unechten Bruch zur gemischten Zahl',
    prompt: 'Wir haben <b>14/5 Liter</b> frischen Apfelsaft gepresst. Wie viele <b>volle 1-Liter-Krüge</b> und welcher <b>Restbruch</b> ergeben sich?',
    fields: [
      { kind: 'number', label: 'Volle Krüge (Ganze)', placeholder: '?' },
      { kind: 'fraction', label: 'Restbruch', requireReduced: true, placeholder: 'a/b' }
    ],
    solution: [2, '4/5'],
    hints: [
      'Wie oft passt die 5 vollständig in die 14?',
      '2 × 5 = 10. Von 10 bis 14 bleiben genau 4 Fünftel übrig.',
      '14/5 = 2 ganze Krüge und 4/5 Liter.'
    ],
    meta: { adaptiveKind: 'mixed' }
  },
  {
    id: 'c3_mixed_to_improper',
    phase: 3,
    title: 'Umgekehrt: Kannen in Viertel umrechnen',
    prompt: 'Für den Kräutertee stehen <b>2 ganze und 3/4 Kannen</b> bereit. Wie viele <b>Viertel-Kannen</b> (<span class="frac"><span>?</span><span>4</span></span>) sind das insgesamt?',
    fields: [{ kind: 'number', label: 'Anzahl Viertel (Zähler)', placeholder: '?' }],
    solution: [11],
    hints: [
      'Jede ganze Kanne besteht aus 4 Vierteln (4/4).',
      '2 ganze Kannen sind 2 × 4 = 8 Viertel – plus die 3 übrigen Viertel.',
      '2 × 4 + 3 = 11 → 2 3/4 = 11/4 Kannen.'
    ],
    clearingStage: 4
  },

  // === PHASE 4: Brüche addieren am echten Aquarell-Emaillekrug ===
  {
    id: 'c4_add_same',
    phase: 4,
    title: 'Saft zusammenkippen (gleichnamig)',
    prompt: 'Im Emaillekrug sind <b>3/8 L</b> Apfelsaft. Lio gießt noch <b>3/8 L</b> dazu. Gib die Gesamtmenge als <b>vollständig gekürzten Bruch</b> an!',
    visual: { type: 'pitcher_add', aNum: 3, aDen: 8, bNum: 3, bDen: 8, op: '+' },
    fields: [{ kind: 'fraction', label: 'Gesamtmenge (gekürzt)', requireReduced: true, placeholder: 'a/b' }],
    solution: ['3/4'],
    hints: [
      'Bei gleichem Nenner addierst du nur die Zähler: 3/8 + 3/8 = 6/8.',
      'Kürze 6/8 noch durch 2!',
      '3/8 + 3/8 = 6/8 = 3/4 Liter.'
    ],
    meta: { requireReduced: true }
  },
  {
    id: 'c4_add_diff_1',
    phase: 4,
    title: 'Apfel & Holunder (ungleichnamig)',
    prompt: 'Jetzt gießen wir <b>1/2 L</b> Apfelsaft und <b>1/4 L</b> Holundersaft in den Krug. Wie viel Liter sind zusammen darin?',
    visual: { type: 'pitcher_add', aNum: 1, aDen: 2, bNum: 1, bDen: 4, op: '+' },
    fields: [{ kind: 'fraction', label: 'Gesamtmenge in Litern', requireReduced: true, placeholder: 'a/b' }],
    solution: ['3/4'],
    hints: [
      'Mache beide Brüche zuerst gleichnamig: 1/2 = 2/4.',
      'Rechne dann 2/4 + 1/4.',
      '2/4 + 1/4 = 3/4 Liter.'
    ],
    meta: { requireReduced: true, adaptiveKind: 'add' }
  },
  {
    id: 'c4_add_diff_2',
    phase: 4,
    title: 'Mehl-Mischung auf Zwölftel',
    prompt: 'Für den Bauwagen-Teig mischst du <b>1/3 kg</b> Dinkelmehl und <b>1/4 kg</b> Hafermehl. Wie viel Kilogramm Mehl sind in der Schüssel?',
    visual: { type: 'pitcher_add', aNum: 1, aDen: 3, bNum: 1, bDen: 4, op: '+' },
    fields: [{ kind: 'fraction', label: 'Mehl gesamt (kg)', requireReduced: true, placeholder: 'a/b' }],
    solution: ['7/12'],
    hints: [
      'Finde den gemeinsamen Hauptnenner von 3 und 4: das ist 12.',
      'Erweitere: 1/3 = 4/12 und 1/4 = 3/12.',
      '4/12 + 3/12 = 7/12 kg Mehl.'
    ],
    meta: { requireReduced: true, adaptiveKind: 'add' },
    clearingStage: 5
  },
  {
    id: 'c4_error_plus',
    phase: 4,
    title: 'Entlarve den häufigsten Bruch-Fehler!',
    prompt: 'Ein Kind rechnet: <i>„1/2 + 1/3 = 2/5 — einfach oben plus oben und unten plus unten!“</i> Sieh dir den Vergleichsbalken an, wähle den Denkfehler und berechne die <b>echte Summe</b>!',
    visual: { type: 'error_bar', aNum: 1, aDen: 2, bNum: 1, bDen: 3, wrongNum: 2, wrongDen: 5 },
    fields: [
      {
        kind: 'choices',
        options: [
          'Nenner darf man nie einfach addieren – 2/5 ist sogar kleiner als 1/2!',
          'Man müsste nur den Zähler verdoppeln',
          'Die Rechnung stimmt, wenn man rundet'
        ]
      },
      { kind: 'fraction', label: 'Echte Summe (1/2 + 1/3)', requireReduced: true, placeholder: 'a/b' }
    ],
    solution: [0, '5/6'],
    hints: [
      'Vergleiche 2/5 mit 1/2 auf dem Balken: Wenn man zu 1/2 etwas dazutut, kann es nicht weniger werden!',
      'Mache 1/2 und 1/3 auf Sechstel gleichnamig: 3/6 + 2/6.',
      'Nenner dürfen nie einfach addiert werden! Richtig ist 3/6 + 2/6 = 5/6.'
    ],
    meta: { requireReduced: true },
    clearingStage: 6
  },

  // === PHASE 5: Subtraktion & Großes Waldfest ===
  {
    id: 'c5_sub_cake',
    phase: 5,
    title: 'Wie viel Apfelkuchen bleibt?',
    prompt: 'Auf dem Brett lagen noch <b>5/6</b> eines Blechkuchens. Die Frühgruppe isst <b>1/4</b> eines ganzen Blechs. Welcher Bruchteil bleibt für das Nachmittags-Picknick?',
    visual: { type: 'pitcher_add', aNum: 5, aDen: 6, bNum: 1, bDen: 4, op: '-' },
    fields: [{ kind: 'fraction', label: 'Übriger Kuchen', requireReduced: true, placeholder: 'a/b' }],
    solution: ['7/12'],
    hints: [
      'Der kleinste gemeinsame Nenner von 6 und 4 ist 12.',
      'Erweitere: 5/6 = 10/12 und 1/4 = 3/12.',
      '10/12 − 3/12 = 7/12 des Blechs bleiben übrig.'
    ],
    meta: { requireReduced: true, adaptiveKind: 'sub' }
  },
  {
    id: 'c5_finale_fest',
    phase: 5,
    title: 'Waldfest-Abschluss: Kuchen & Saft prüfen',
    prompt: 'Für das große Waldfest legen wir <b>1 ganze und 1/2</b> Bleche Apfelkuchen sowie <b>3/4</b> Blech Beerenkuchen auf die Tafel. Außerdem werden von <b>5/6 L</b> Saft genau <b>1/3 L</b> ausgeschenkt. Berechne beide Werte!',
    fields: [
      { kind: 'number', label: 'Ganze Bleche Kuchen gesamt', placeholder: '?' },
      { kind: 'fraction', label: 'Rest-Bruchteil Blech', requireReduced: true, placeholder: 'a/b' },
      { kind: 'fraction', label: 'Saft-Rest im Krug (gekürzt)', requireReduced: true, placeholder: 'a/b' }
    ],
    solution: [2, '1/4', '1/2'],
    hints: [
      'Kuchen: 1/2 + 3/4 = 2/4 + 3/4 = 5/4 = 1 1/4 → plus das 1 ganze Blech ergibt 2 1/4 Bleche.',
      'Saft: 5/6 − 1/3 = 5/6 − 2/6 = 3/6 – vollständig kürzen!',
      '2 ganze Bleche + 1/4 Blech, und im Krug bleibt genau 1/2 Liter Saft!'
    ],
    meta: { requireReduced: true },
    clearingStage: 8
  },

  // === PHASE 6: Ehrlicher 5-teiliger MBA-Kompetenzcheck (ohne Hilfe, 100 % eigenständig!) ===
  {
    id: 'ex1_reduce',
    phase: 6,
    isExam: true,
    examLabel: 'Vollständig kürzen',
    title: 'Bruch kürzen',
    prompt: 'Kürze den Bruch <b>9/15</b> vollständig.',
    fields: [{ kind: 'fraction', label: 'Gekürzter Bruch', requireReduced: true, placeholder: 'a/b' }],
    solution: ['3/5'],
    hints: ['Teile Zähler und Nenner durch 3.', '9 ÷ 3 = 3 und 15 ÷ 3 = 5.', '9/15 gekürzt ergibt 3/5.'],
    meta: { requireReduced: true }
  },
  {
    id: 'ex2_compare',
    phase: 6,
    isExam: true,
    examLabel: 'Brüche vergleichen',
    title: 'Welcher Bruch ist größer?',
    prompt: 'Vergleiche <b>4/5</b> und <b>7/9</b> ohne Taschenrechner. Welcher Bruch ist größer?',
    fields: [{ kind: 'choices', options: ['4/5 ist größer', '7/9 ist größer', 'Beide sind gleich groß'] }],
    solution: [0],
    hints: ['Bringe beide auf 45stel.', '4/5 = 36/45 und 7/9 = 35/45.', '36/45 > 35/45 → 4/5 ist größer.']
  },
  {
    id: 'ex3_mixed',
    phase: 6,
    isExam: true,
    examLabel: 'Gemischte Zahl',
    title: 'Unechter Bruch → Gemischte Zahl',
    prompt: 'Schreibe <b>13/4</b> als gemischte Zahl (Ganze und Restbruch).',
    fields: [
      { kind: 'number', label: 'Ganze', placeholder: '?' },
      { kind: 'fraction', label: 'Restbruch', requireReduced: true, placeholder: 'a/b' }
    ],
    solution: [3, '1/4'],
    hints: ['Wie oft passt 4 in 13?', '3 × 4 = 12, Rest 1 Viertel.', '13/4 = 3 Ganze und 1/4.']
  },
  {
    id: 'ex4_add',
    phase: 6,
    isExam: true,
    examLabel: 'Ungleichnamig addieren',
    title: 'Brüche addieren & kürzen',
    prompt: 'Berechne <span class="frac"><span>1</span><span>3</span></span> + <span class="frac"><span>1</span><span>6</span></span> und gib das Ergebnis <b>vollständig gekürzt</b> an.',
    fields: [{ kind: 'fraction', label: 'Ergebnis (gekürzt)', requireReduced: true, placeholder: 'a/b' }],
    solution: ['1/2'],
    hints: ['Erweitere 1/3 auf Sechstel.', '2/6 + 1/6 = 3/6.', '3/6 gekürzt ergibt 1/2.'],
    meta: { requireReduced: true }
  },
  {
    id: 'ex5_sub',
    phase: 6,
    isExam: true,
    examLabel: 'Kita-Subtraktion',
    title: 'Teekanne am Bauwagen',
    prompt: 'In der Kanne sind <b>7/8 L</b> Kräutertee. Lio schenkt <b>1/4 L</b> für die Kinder aus. Wie viel Liter bleiben in der Kanne?',
    fields: [{ kind: 'fraction', label: 'Rest in Litern', requireReduced: true, placeholder: 'a/b' }],
    solution: ['5/8'],
    hints: ['Erweitere 1/4 auf Achtel (2/8).', '7/8 − 2/8 = 5/8.', 'Es bleiben 5/8 Liter Tee in der Kanne.'],
    meta: { requireReduced: true }
  }
];

export const EXAM_START_INDEX = CH01_TASKS.findIndex(t => t.isExam);
