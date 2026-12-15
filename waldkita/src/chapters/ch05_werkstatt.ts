import type { TaskDef } from '../types';

export const CH05_PHASES = [
  'Holz-Werkstatt',
  'Wertetabelle & Funktionswert',
  'Steigung m & Startwert b',
  'Gleichung & Punktprobe',
  'Parallel, Schnittpunkt & Tarife',
  'MBA-Kompetenzcheck'
] as const;

export const CH05_STAGES = [
  '',
  'Das selbstgebaute Vogelhaus steht an der Holz-Werkstatt!',
  'Die Bauplan-Staffelei steht bereit unter der Birke!',
  'Handgeschnitzte Wald-Holztiere schmücken die Werkbank!',
  'Das Birkenholz-Lagerregal mit Säge steht neben der Werkbank!',
  'Die Waldkita-Seilbahn & Werkstatt-Lampions erstrahlen!'
] as const;

/** Adaptive follow-up generator for Chapter 5 (Linear Functions, Slope & Intersection) */
export function makeCh05FollowUp(
  kind: 'func_val' | 'slope_b' | 'two_points' | 'intersect',
  baseId: string,
  phase: number
): TaskDef {
  if (kind === 'func_val') {
    return {
      id: `${baseId}_extra`,
      phase,
      title: 'Kurz selbst nachschärfen: Funktionswert',
      prompt: 'Für eine Holzkiste gilt <b>y = 3 · x + 2</b> (y = Preis in €, x = Bretter). Wie viel Euro kostet die Kiste mit <b>x = 4</b> Brettern?',
      visual: { type: 'func_machine', formula: 'y = 3 · x + 2', op1: '× 3', op2: '+ 2' },
      fields: [{ kind: 'number', label: 'Preis y (€)', placeholder: '?' }],
      solution: [14],
      hints: [
        'Setze x = 4 in die Gleichung ein: 3 · 4 + 2.',
        'Erst punkt- vor strichrechnen: 3 · 4 = 12, dann + 2.',
        '3 · 4 + 2 = 14 €!'
      ]
    };
  }
  if (kind === 'slope_b') {
    return {
      id: `${baseId}_extra`,
      phase,
      title: 'Kurz selbst nachschärfen: Steigung ablesen',
      prompt: 'Eine Gerade startet bei <b>(0 | 3)</b> und geht durch <b>(2 | 9)</b>. Berechne die <b>Steigung m</b>!',
      visual: { type: 'graph_line', m: 3, b: 3, xMax: 4, yMax: 12, p1: [0, 3], p2: [2, 9], showDelta: true },
      fields: [{ kind: 'number', label: 'Steigung m', placeholder: '?' }],
      solution: [3],
      hints: [
        'Wie weit geht es nach oben (Δy = 9 − 3), wenn x um Δx = 2 steigt?',
        'Teile Höhenunterschied durch Schrittweite: 6 ÷ 2.',
        'm = 6 ÷ 2 = 3!'
      ]
    };
  }
  if (kind === 'two_points') {
    return {
      id: `${baseId}_extra`,
      phase,
      title: 'Kurz selbst nachschärfen: Steigung aus 2 Punkten',
      prompt: 'Eine Seilbahn-Leiste geht durch <b>P(1 | 4)</b> und <b>Q(3 | 10)</b>. Bestimme die <b>Steigung m</b>!',
      visual: { type: 'two_points_bridge', x1: 1, y1: 4, x2: 3, y2: 10 },
      fields: [{ kind: 'number', label: 'Steigung m', placeholder: '?' }],
      solution: [3],
      hints: [
        'Steigungsformel: m = (y₂ − y₁) ÷ (x₂ − x₁).',
        'Rechne oben 10 − 4 = 6 und unten 3 − 1 = 2.',
        'm = 6 ÷ 2 = 3!'
      ]
    };
  }
  return {
    id: `${baseId}_extra`,
    phase,
    title: 'Kurz selbst nachschärfen: Schnittpunkt-Vergleich',
    prompt: 'Zwei Leisten-Angebote kosten <b>y = 3 · x + 2</b> und <b>y = x + 8</b>. Bei wie vielen Leisten <b>x</b> sind beide Angebote genau gleich teuer?',
    fields: [{ kind: 'number', label: 'Anzahl Leisten x', placeholder: '?' }],
    solution: [3],
    hints: [
      'Gleichsetzen: 3 · x + 2 = x + 8.',
      'Bringe x auf eine Seite (2 · x = 6) und teile durch 2.',
      'Bei x = 3 Leisten kosten beide 11 €!'
    ]
  };
}

/**
 * 100% ORIGINAL Grade-10 MBA Chapter 5:
 * Holz-Werkstatt — Linear Functions, Value Tables, Positive/Negative Slopes, y-Intercept, Point Test, Parallel Lines & Intersection!
 * ZERO spoilers in prompts, labels, captions, or placeholders.
 */
export const CH05_TASKS: TaskDef[] = [
  // === PHASE 1: Wertetabelle & Funktionswert ===
  {
    id: 'c5_func_table',
    phase: 1,
    title: 'Wertetabelle an der Werkbank: y = 3 · x + 4',
    prompt: 'Für unseren Holz-Steg berechnet Ben die Kosten mit <b>y = 3 · x + 4</b> (4 € Grundgebühr + 3 € pro Latte x). Tippe auf <b>„Erste 3 Latten berechnen“</b>, erkenne den gleichmäßigen Zuwachs und ergänze die Preise für <b>x = 3</b> sowie <b>x = 5</b>!',
    fields: [
      { kind: 'func_table', m: 3, b: 4, revealXs: [0, 1, 2], askXs: [3, 5], unitX: 'Latten', unitY: '€' },
      { kind: 'number', label: 'Preis für x = 3 Latten (€)', placeholder: '?' },
      { kind: 'number', label: 'Preis für x = 5 Latten (€)', placeholder: '?' }
    ],
    solution: [1, 13, 22],
    hints: [
      'Tippe zuerst auf den Button unter der Tabelle, damit du siehst, wie viel bei jedem +1-Schritt dazukommt.',
      'Pro +1 Latte kommen +3 € dazu! Für x = 3: 3 · 3 + 4; für x = 5: 3 · 5 + 4.',
      'x = 3 → 13 € und x = 5 → 22 €!'
    ]
  },
  {
    id: 'c5_func_eval',
    phase: 1,
    title: 'Funktions-Maschine: Vorwärts & rückwärts',
    prompt: 'Eine kleine Holz-Vogeltränke kostet <b>y = 2 · x + 5</b> (x = Verzierungen). Berechne einmal den Preis <b>y für x = 6</b> – und finde danach umgekehrt heraus, wie viele Verzierungen <b>x</b> bei einem Preis von <b>y = 19 €</b> gewählt wurden!',
    visual: { type: 'func_machine', formula: 'y = 2 · x + 5', op1: '× 2', op2: '+ 5' },
    fields: [
      { kind: 'number', label: 'Preis y für x = 6 (€)', placeholder: '?' },
      { kind: 'number', label: 'Anzahl x für y = 19 €', placeholder: '?' }
    ],
    solution: [17, 7],
    hints: [
      'Vorwärts: Setze x = 6 ein (2 · 6 + 5). Rückwärts: Rechne die Umkehr-Schritte von 19 erst − 5, dann ÷ 2!',
      '2 · 6 + 5 = 17. Rückwärts: 19 − 5 = 14, dann 14 ÷ 2.',
      'y = 17 € und rückwärts x = 7 – das Vogelhaus steht an der Holz-Werkstatt!'
    ],
    meta: { adaptiveKind: 'func_val' },
    clearingStage: 1
  },

  // === PHASE 2: Steigung m & Startwert b ===
  {
    id: 'c5_slope_tri',
    phase: 2,
    title: 'Steigungsdreieck & y-Achsenabschnitt b',
    prompt: 'Die Bauplan-Gerade zeigt die Höhe einer kleinen Holzrampe. Tippe auf <b>„Steigungsdreieck einzeichnen“</b> und lies zuerst den <b>Startwert b</b> an der y-Achse (bei x = 0) sowie die <b>Steigung m</b> (Schritt +1 nach rechts) ab!',
    fields: [
      { kind: 'slope_tri', m: 2, b: 1, xMax: 4, yMax: 9, dx: 1 },
      { kind: 'number', label: 'y-Achsenabschnitt b (bei x = 0)', placeholder: '?' },
      { kind: 'number', label: 'Steigung m', placeholder: '?' }
    ],
    solution: [1, 1, 2],
    hints: [
      'Tippe zuerst auf den Button, damit Startpunkt b und Steigungsdreieck sichtbar werden!',
      'Bei x = 0 schneidet die Gerade die y-Achse bei 1 (b = 1). Geht man 1 nach rechts, geht es 2 nach oben.',
      'b = 1 und Steigung m = 2 (also y = 2 · x + 1)!'
    ]
  },
  {
    id: 'c5_slope_frac',
    phase: 2,
    title: 'Flache Rampe: Steigung als Bruch (m = Δy ÷ Δx)',
    prompt: 'Eine flache Bollerwagen-Rampe führt von <b>(0 | 2)</b> zum Balkenpunkt <b>(4 | 4)</b>. Bestimme die <b>Steigung m</b> als <b>vollständig gekürzten Bruch</b> sowie den <b>Startwert b</b>!',
    visual: { type: 'graph_line', m: 0.5, b: 2, xMax: 6, yMax: 6, p1: [0, 2], p2: [4, 4], showDelta: true },
    fields: [
      { kind: 'fraction', label: 'Steigung m (gekürzt)', requireReduced: true, placeholder: 'a/b' },
      { kind: 'number', label: 'y-Achsenabschnitt b', placeholder: '?' }
    ],
    solution: ['1/2', 2],
    hints: [
      'Zähle am Steigungsdreieck: Es geht Δx = 4 nach rechts und Δy = 2 nach oben (2/4). Kürze durch 2!',
      '2/4 gekürzt ist 1/2. Bei x = 0 startet die Gerade bei y = 2.',
      'Steigung m = 1/2 und b = 2 – die Bauplan-Staffelei steht jetzt unter der Birke!'
    ],
    meta: { requireReduced: true, adaptiveKind: 'slope_b' },
    clearingStage: 2
  },
  {
    id: 'c5_neg_slope',
    phase: 2,
    title: 'Abwärts-Gerade: Negative Steigung & Nullstelle',
    prompt: 'Unser <b>10 L</b> großes Regenfass verliert beim Ausgießen jede Stunde gleich viel Wasser. Tippe auf <b>„Stunden-Stufe zeigen“</b> und lies ab: Wie groß ist die <b>Steigung m</b> (mit Minuszeichen!) – und nach wie vielen Stunden liegt die <b>Nullstelle</b> (Fass leer)?',
    fields: [
      { kind: 'neg_slope', startY: 10, dropPerStep: 2, maxX: 5 },
      { kind: 'number', label: 'Steigung m (mit Minuszeichen)', placeholder: '?', allowNegative: true },
      { kind: 'number', label: 'Nullstelle x (Stunden bis leer)', placeholder: '?' }
    ],
    solution: [1, -2, 5],
    hints: [
      'Tippe zuerst auf den Button! Weil die Gerade fällt, muss deine Steigung ein Minus (−) haben.',
      'Pro +1 Stunde sinkt der Pegel um 2 L (m = −2). Unten auf der x-Achse trifft die Gerade bei 5 auf 0!',
      'm = −2 und Nullstelle bei x = 5 Stunden!'
    ]
  },

  // === PHASE 3: Gleichung aus 2 Punkten & Punktprobe ===
  {
    id: 'c5_two_points',
    phase: 3,
    title: 'Funktionsgleichung aus 2 Punkten bestimmen',
    prompt: 'Zwei Bohrlöcher an einer schrägen Holzlatte liegen bei <b>A(1 | 5)</b> und <b>B(4 | 14)</b>. Berechne zuerst die <b>Steigung m</b> und finde dann den <b>Startwert b</b> für <b>y = m · x + b</b>!',
    visual: { type: 'two_points_bridge', x1: 1, y1: 5, x2: 4, y2: 14 },
    fields: [
      { kind: 'number', label: 'Steigung m', placeholder: '?' },
      { kind: 'number', label: 'y-Achsenabschnitt b', placeholder: '?' }
    ],
    solution: [3, 2],
    hints: [
      'm = (14 − 5) ÷ (4 − 1) = 9 ÷ 3. Setze danach m und Punkt A(1 | 5) in y = m · x + b ein!',
      'm = 3. In A(1 | 5): 5 = 3 · 1 + b → wie groß ist b?',
      'm = 3 und b = 2 → y = 3 · x + 2! Die handgeschnitzten Holztiere schmücken die Werkbank!'
    ],
    meta: { adaptiveKind: 'two_points' },
    clearingStage: 3
  },
  {
    id: 'c5_point_check',
    phase: 3,
    title: 'Punktprobe: Sitzt der Nagel auf der Linie?',
    prompt: 'Für eine Dachleiste gilt die Gleichung <b>y = 3 · x − 1</b>. Lio markiert den Punkt <b>P(4 | 10)</b>. Berechne den echten <b>y-Wert der Geraden bei x = 4</b> und entscheide, ob P genau auf der Geraden liegt!',
    visual: { type: 'point_check_box', formula: 'y = 3 · x − 1', px: 4, py: 10 },
    fields: [
      { kind: 'number', label: 'Echter y-Wert der Geraden bei x = 4', placeholder: '?' },
      {
        kind: 'choices',
        options: [
          'Nein – der echte y-Wert ist größer als 10, P liegt unter der Geraden',
          'Ja – P(4 | 10) liegt exakt auf der Geraden',
          'Nein – der echte y-Wert ist kleiner als 10, P liegt über der Geraden'
        ]
      }
    ],
    solution: [11, 0],
    hints: [
      'Setze x = 4 in y = 3 · x − 1 ein: erst 3 · 4, dann − 1!',
      '3 · 4 − 1 = 11. Vergleiche deinen echten y-Wert 11 mit der y-Koordinate 10 von P!',
      'Echter y-Wert ist 11 ≠ 10 → P(4 | 10) liegt unter der Geraden!'
    ]
  },

  // === PHASE 4: Parallele Geraden, Schnittpunkt & Tarife ===
  {
    id: 'c5_parallel_trap',
    phase: 4,
    title: 'Zwei parallele Brückengeländer',
    prompt: 'Das untere Brückengeländer hat die Gleichung <b>y = 2 · x + 1</b>. Das obere Geländer läuft dazu exakt <b>parallel</b> durch <b>(0 | 4)</b>. Was gilt bei parallelen Geraden – und welche Steigung <b>m</b> hat das obere Geländer?',
    visual: { type: 'parallel_graph', m: 2, b1: 1, b2: 4, xMax: 4, yMax: 10 },
    fields: [
      {
        kind: 'choices',
        options: [
          'Parallele Geraden haben genau dieselbe Steigung m (und unterschiedliches b)',
          'Parallele Geraden haben immer denselben y-Achsenabschnitt b',
          'Parallele Geraden kreuzen sich genau einmal bei x = 1'
        ]
      },
      { kind: 'number', label: 'Steigung m des oberen Geländers', placeholder: '?' }
    ],
    solution: [0, 2],
    hints: [
      'Weil beide Geraden im gleichen Winkel steigen, müssen sich ihre Steigungen genau gleichen!',
      'Das untere Geländer hat Steigung m = 2 → also hat auch die parallele Gerade m = 2 (y = 2 · x + 4).',
      'Gleiche Steigung m = 2! Das Birkenholz-Lagerregal mit Säge steht neben der Werkbank!'
    ],
    clearingStage: 4
  },
  {
    id: 'c5_intersect_slider',
    phase: 4,
    title: 'Schnittpunkt-Finder: Zwei Holz-Angebote',
    prompt: 'Für Zaunpfähle gibt es zwei Sägewerk-Tarife:<br><b>Tarif A:</b> y = 3 · x + 10 (10 € Lieferung + 3 €/Pfahl)<br><b>Tarif B:</b> y = 1 · x + 20 (20 € Lieferung + 1 €/Pfahl)<br>Schiebe den Regler auf den <b>Schnittpunkt</b> beider Geraden – wie viel Euro kosten dort <b>beide Tarife gleich viel</b>?',
    fields: [
      { kind: 'intersect_slider', mA: 3, bA: 10, mB: 1, bB: 20, maxX: 8, targetX: 5 },
      { kind: 'number', label: 'Gemeinsamer Preis am Schnittpunkt (€)', placeholder: '?' }
    ],
    solution: [5, 25],
    hints: [
      'Schiebe den Regler auf die Stelle x, wo sich beide Linien genau kreuzen (gleichsetzen: 3·x + 10 = x + 20).',
      'Bei x = 5 Pfählen kreuzen sich beide Geraden! Setze x = 5 ein: 3 · 5 + 10 = 5 + 20.',
      'Schnittpunkt bei (5 | 25): 5 Pfähle kosten bei beiden Tarifen genau 25 €!'
    ],
    meta: { adaptiveKind: 'intersect' }
  },
  {
    id: 'c5_tariff_decision',
    phase: 4,
    title: 'Kluge Entscheidung für 8 Pfähle!',
    prompt: 'Wir brauchen für unser Gartenbeet genau <b>8 Zaunpfähle</b>. Vergleiche die beiden Balken für x = 8: Welcher Tarif lohnt sich ab wann – und wie viel Euro kostet der <b>günstigere Tarif für 8 Pfähle</b>?',
    visual: { type: 'tariff_compare_bars', xVal: 8, eqA: '3 · 8 + 10', eqB: '1 · 8 + 20', valA: 34, valB: 28 },
    fields: [
      {
        kind: 'choices',
        options: [
          'Ab mehr als 5 Pfählen ist Anbieter B günstiger (kleinere Steigung 1 € pro Pfahl)',
          'Anbieter A ist immer günstiger, egal wie viele Pfähle man kauft',
          'Bei 8 Pfählen kosten beide Anbieter noch genau gleich viel'
        ]
      },
      { kind: 'number', label: 'Preis beim günstigeren Tarif (€)', placeholder: '?' }
    ],
    solution: [0, 28],
    hints: [
      'Vergleiche bei 8 Pfählen: Tarif A kostet 34 €, Tarif B kostet 28 €.',
      'Wegen der kleineren Steigung (+1 € pro Pfahl statt +3 €) überholt B ab x > 5.',
      'Anbieter B kostet bei 8 Pfählen nur 28 €!'
    ]
  },
  {
    id: 'c5_workshop_finale',
    phase: 4,
    title: 'Werkstatt-Finale: Die Waldkita-Seilbahn!',
    prompt: 'Wir spannen die Seilbahn vom Baumhaus (<b>x = 0 m</b>, Höhe <b>6 m</b>) bis zur Birke (<b>x = 4 m</b>, Höhe <b>2 m</b>). Tippe auf <b>„Seil spannen“</b> und berechne die <b>Steigung m</b> des Seils sowie seine <b>Höhe genau in der Mitte (x = 2 m)</b>!',
    fields: [
      { kind: 'zipline_span', xStart: 0, yStart: 6, xEnd: 4, yEnd: 2 },
      { kind: 'number', label: 'Steigung m des Seils (mit Vorzeichen)', placeholder: '?', allowNegative: true },
      { kind: 'number', label: 'Höhe genau in der Mitte bei x = 2 (m)', placeholder: '?' }
    ],
    solution: [1, -1, 4],
    hints: [
      'Das Seil fällt über 4 m Weg um 4 m Höhe (von 6 m auf 2 m): m = (2 − 6) ÷ (4 − 0).',
      'm = −4 ÷ 4 = −1. In die Gleichung y = −1 · x + 6 eingesetzt bei x = 2: −2 + 6.',
      'Steigung m = −1 und Höhe 4 m bei x = 2 – die Seilbahn & Werkstatt-Lampions erstrahlen!'
    ],
    clearingStage: 5
  },

  // === PHASE 5: Ehrlicher 5-teiliger MBA-Kompetenzcheck Lineare Funktionen (ohne Hilfe!) ===
  {
    id: 'ex5_eval',
    phase: 5,
    isExam: true,
    examLabel: 'Funktionswert berechnen',
    title: 'Geradengleichung anwenden',
    prompt: 'Gegeben ist die lineare Funktion <b>y = 4 · x + 3</b>. Berechne den Funktionswert <b>y für x = 5</b>.',
    fields: [{ kind: 'number', label: 'Funktionswert y', placeholder: '?' }],
    solution: [23],
    hints: ['Setze x = 5 ein: 4 · 5 + 3.', '20 + 3.', 'y = 23.']
  },
  {
    id: 'ex5_slope',
    phase: 5,
    isExam: true,
    examLabel: 'Steigung aus 2 Punkten',
    title: 'Steigung bestimmen',
    prompt: 'Eine Gerade verläuft durch die Punkte <b>A(2 | 5)</b> und <b>B(5 | 17)</b>. Berechne die <b>Steigung m</b>!',
    fields: [{ kind: 'number', label: 'Steigung m', placeholder: '?' }],
    solution: [4],
    hints: ['m = (17 − 5) ÷ (5 − 2).', '12 ÷ 3.', 'Die Steigung ist m = 4.']
  },
  {
    id: 'ex5_zero',
    phase: 5,
    isExam: true,
    examLabel: 'Nullstelle berechnen',
    title: 'Schnittpunkt mit der x-Achse',
    prompt: 'Bestimme die <b>Nullstelle x</b> der Geraden <b>y = 2 · x − 8</b> (also wann ist y = 0?).',
    fields: [{ kind: 'number', label: 'Nullstelle x', placeholder: '?' }],
    solution: [4],
    hints: ['Setze 0 = 2 · x − 8.', 'Addiere 8: 2 · x = 8.', 'x = 4!']
  },
  {
    id: 'ex5_neg',
    phase: 5,
    isExam: true,
    examLabel: 'Fallende Gerade (Nullstelle)',
    title: 'Wassertank ablassen',
    prompt: 'In einem Tank sind <b>20 Liter</b>, pro Minute fließen <b>2,5 Liter</b> ab: <b>y = 20 − 2,5 · x</b>. Nach wie vielen Minuten <b>x</b> ist der Tank komplett leer?',
    fields: [{ kind: 'number', label: 'Zeit x (Minuten)', placeholder: '?' }],
    solution: [8],
    hints: ['Setze y = 0 → 2,5 · x = 20.', 'Teile 20 durch 2,5.', 'Nach 8 Minuten ist der Tank leer.']
  },
  {
    id: 'ex5_inter',
    phase: 5,
    isExam: true,
    examLabel: 'Schnittpunkt zweier Geraden',
    title: 'Gleichsetzen zweier Tarife',
    prompt: 'Zwei Geraden haben die Gleichungen <b>y = 4 · x + 6</b> und <b>y = 2 · x + 14</b>. Bei welchem <b>x-Wert</b> schneiden sich beide Geraden?',
    fields: [{ kind: 'number', label: 'Schnittstelle x', placeholder: '?' }],
    solution: [4],
    hints: ['Gleichsetzen: 4 · x + 6 = 2 · x + 14.', 'Bringe x links und Zahlen rechts zusammen: 2 · x = 8.', 'Sie schneiden sich bei x = 4!']
  }
];

export const CH05_EXAM_START = CH05_TASKS.findIndex(t => t.isExam);
