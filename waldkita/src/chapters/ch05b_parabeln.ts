import type { TaskDef } from '../types';

export const CH05B_PHASES = [
  'Parabel-Werkstatt',
  'Binomische Formeln & Faktorisieren',
  'Quadratische Ergänzung → p-q-Formel',
  'Parabeln, Scheitelpunkt & Normalform',
  'Waldkita-Anwendungen (Bogen, Wurf & Beet)',
  'MBA-Parabelcheck'
] as const;

export const CH05B_STAGES = [
  '',
  'Das Mosaik-Holzbrett (a + b)² liegt auf der Werkbank!',
  'Die Parabel-Rechentafel mit p-q-Herleitung steht bereit!',
  'Der gebogene Birkenholz-Parabelbogen wölbt sich über die Werkstatt!',
  'Zapfen-Zielkorb & leuchtende Parabel-Lichter krönen die Holz-Werkstatt!'
] as const;

/** Adaptive follow-up generator for Chapter 5B (Quadratic Functions, Binomials & p-q formula) */
export function makeCh05bFollowUp(
  kind: 'binom' | 'pq_formula' | 'vertex_form' | 'quad_app',
  baseId: string,
  phase: number
): TaskDef {
  if (kind === 'binom') {
    return {
      id: `${baseId}_extra`,
      phase,
      title: 'Kurz selbst nachschärfen: Binomische Formel',
      prompt: 'Für eine größere Quadrat-Platte mit Seitenlänge <b>(x + 5)</b> gilt die 1. Binomische Formel: <b>(x + 5)² = x² + ? · x + ?</b>. Ergänze das fehlende Mittelglied (<b>2·a·b</b>) und das Endglied (<b>b²</b>)!',
      fields: [
        { kind: 'number', label: 'Faktor vor x (2 · a · b)', placeholder: '?' },
        { kind: 'number', label: 'Konstante Zahl (b²)', placeholder: '?' }
      ],
      solution: [10, 25],
      hints: [
        '1. Binomische Formel: (a + b)² = a² + 2·a·b + b². Hier ist a = x und b = 5.',
        'Mittelglied: 2 · 5 = 10; Endglied: 5² = 5 · 5.',
        '(x + 5)² = x² + 10·x + 25!'
      ]
    };
  }
  if (kind === 'pq_formula') {
    return {
      id: `${baseId}_extra`,
      phase,
      title: 'Kurz selbst nachschärfen: p-q-Formel',
      prompt: 'Löse die normierte quadratische Gleichung <b>x² − 8·x + 15 = 0</b> mit der p-q-Formel! Achte auf das Minus bei <b>p = −8</b> und ordne <b>x₁ &lt; x₂</b>.',
      visual: { type: 'pq_bridge', eq: 'x² − 8·x + 15 = 0', pLabel: 'p = −8', qLabel: 'q = +15' },
      fields: [
        { kind: 'number', label: 'Kleinere Lösung x₁', placeholder: '?', allowNegative: true },
        { kind: 'number', label: 'Größere Lösung x₂', placeholder: '?', allowNegative: true }
      ],
      solution: [3, 5],
      meta: {
        customCheck: vals => (Number(vals[0]) === 5 && Number(vals[1]) === 3)
          ? 'Deine beiden Lösungen stimmen schon – sortiere nur x₁ < x₂ (erst die kleinere, dann die größere Zahl)!'
          : null
      },
      hints: [
        '−p/2 = −(−8)/2 = +4. Unter der Wurzel steht 4² − 15 = 16 − 15.',
        '√1 = 1 → rechne 4 − 1 und 4 + 1.',
        'Die beiden Lösungen sind x₁ = 3 und x₂ = 5!'
      ]
    };
  }
  if (kind === 'vertex_form') {
    return {
      id: `${baseId}_extra`,
      phase,
      title: 'Kurz selbst nachschärfen: Scheitelpunkt',
      prompt: 'Bringe die Parabel <b>y = x² − 6·x + 11</b> durch quadratische Ergänzung in die Scheitelpunktform <b>(x − d)² + e</b> und gib den <b>Scheitelpunkt S(d | e)</b> an!',
      fields: [
        { kind: 'number', label: 'Scheitel x-Koordinate d', placeholder: '?', allowNegative: true },
        { kind: 'number', label: 'Scheitel y-Koordinate e', placeholder: '?', allowNegative: true }
      ],
      solution: [3, 2],
      hints: [
        'Halbiere −6 → −3, ergänze 3² = 9: (x² − 6·x + 9) − 9 + 11.',
        '(x − 3)² + 2 → Achtung Vorzeichen: d = +3, e = +2!',
        'Der Scheitelpunkt liegt bei S(3 | 2)!'
      ]
    };
  }
  return {
    id: `${baseId}_extra`,
    phase,
    title: 'Kurz selbst nachschärfen: Bogenbrücke',
    prompt: 'Eine kleine hölzerne Bach-Bogenbrücke folgt <b>y = −0,25·x² + x</b> (x und y in Metern). Berechne per Ausklammern die <b>Spannweite am Boden (x &gt; 0 für y = 0)</b> und die <b>Scheitelhöhe bei x = 2 m</b>!',
    fields: [
      { kind: 'number', label: 'Spannweite am Boden (m)', placeholder: '?' },
      { kind: 'number', label: 'Scheitelhöhe bei x = 2 m (m)', placeholder: '?' }
    ],
    solution: [4, 1],
    hints: [
      'Ausklammern für y = 0: x · (−0,25·x + 1) = 0 → wann wird −0,25·x + 1 = 0?',
      '−0,25·x + 1 = 0 → 0,25·x = 1 → x = 4 m. Für die Mitte x = 2 einsetzen: −0,25 · 4 + 2.',
      'Spannweite = 4 m und Scheitelhöhe = 1 m!'
    ]
  };
}

/**
 * 100% ORIGINAL Grade-10 MBA Chapter 5B:
 * Parabel-Werkstatt — Binomial Formulas (forward & factoring), Factoring Out,
 * Completing the Square -> Derivation & Application of p-q-Formula, Parabolas & Waldkita Applications!
 * ZERO spoilers in prompts, labels, captions, or placeholders.
 */
export const CH05B_TASKS: TaskDef[] = [
  // === PHASE 1: Binomische Formeln & Faktorisieren ===
  {
    id: 'c5b_binom_geo',
    phase: 1,
    title: 'Die 1. Binomische Formel als Holz-Mosaik: (x + 3)²',
    prompt: 'Für eine neue Ablage an der Holz-Werkstatt sägt Ben ein Quadrat mit der Seitenlänge <b>(x + 3) dm</b> aus vier einzelnen Brettchen zu. Tippe auf <b>„📐 In 4 Holzteile zerlegen“</b>, zähle alle Flächen zusammen und ergänze: <b>(x + 3)² = x² + ? · x + ?</b>!',
    fields: [
      { kind: 'binom_square', aLabel: 'x', b: 3 },
      { kind: 'number', label: 'Faktor vor x (? · x)', placeholder: '?' },
      { kind: 'number', label: 'Kleines Eckquadrat (+ ?)', placeholder: '?' }
    ],
    solution: [1, 6, 9],
    hints: [
      'Tippe zuerst auf „📐 In 4 Holzteile zerlegen“, damit du x², die beiden x·3-Streifen und das 3×3-Eck siehst!',
      'Typische Falle: Nicht nur x² + 3² rechnen – in der Mitte liegen zwei Streifen mit jeweils 3·x (= 6·x), und rechts unten 3 · 3!',
      '(x + 3)² = x² + 6·x + 9 – die 1. Binomische Formel (a + b)² = a² + 2ab + b²!'
    ]
  },
  {
    id: 'c5b_binom_factor',
    phase: 1,
    title: 'Binomische Formeln rückwärts (Faktorisieren)',
    prompt: 'Auf zwei Werkzeug-Schablonen stehen bereits ausmultiplizierte Terme. Verwandle beide mithilfe der <b>2. und 3. Binomischen Formel rückwärts</b> zurück in Klammern:<br>A) <b>x² − 10·x + 25 = (x − b)²</b><br>B) <b>x² − 36 = (x + c) · (x − c)</b>',
    visual: { type: 'binom_reverse', eqA: 'x² − 10·x + 25 = (x − b)²', eqB: 'x² − 36 = (x + c) · (x − c)' },
    fields: [
      { kind: 'number', label: 'Zahl b bei (x − b)²', placeholder: '?' },
      { kind: 'number', label: 'Zahl c bei (x + c)(x − c)', placeholder: '?' }
    ],
    solution: [5, 6],
    hints: [
      'Rückwärts denken: Welche Zahl zum Quadrat ergibt +25 (und doppelt genommen 10)? Und welche Zahl zum Quadrat ergibt 36?',
      '5² = 25 und 2 · 5 = 10 → (x − 5)². Bei der 3. Binomischen Formel: 6² = 36!',
      'b = 5 und c = 6!'
    ],
    meta: { adaptiveKind: 'binom' }
  },
  {
    id: 'c5b_factor_zero',
    phase: 1,
    title: 'Ausklammern & Satz vom Nullprodukt: x² − 8·x = 0',
    prompt: 'Wenn in einer quadratischen Gleichung <b>keine reine Zahl q</b> steht, brauchst du keine lange Formel! Klammere bei <b>x² − 8·x = 0</b> einfach ein <b>x aus</b> (<b>x · (x − ?) = 0</b>) und bestimme beide Lösungen <b>x₁ &lt; x₂</b> (ein Produkt ist 0, sobald ein Faktor 0 ist)!',
    visual: { type: 'factor_box', expr: 'x² − 8·x = 0', factored: 'x · (x − ?) = 0' },
    fields: [
      { kind: 'number', label: 'Kleinere Lösung x₁', placeholder: '?', allowNegative: true },
      { kind: 'number', label: 'Größere Lösung x₂', placeholder: '?', allowNegative: true }
    ],
    solution: [0, 8],
    meta: {
      adaptiveKind: 'binom',
      customCheck: vals => (Number(vals[0]) === 8 && Number(vals[1]) === 0)
        ? 'Deine beiden Werte sind richtig – trage zuerst die kleinere Lösung x₁ = 0 und dann x₂ = 8 ein!'
        : null
    },
    hints: [
      'Ausklammern: x · (x − 8) = 0. Der erste Faktor ist x selbst → erste Nullstelle ist x₁ = 0!',
      'Wann wird der zweite Faktor (x − 8) gleich 0?',
      'x₁ = 0 und x₂ = 8 – das Mosaik-Holzbrett (a + b)² liegt jetzt auf der Werkbank!'
    ],
    clearingStage: 1
  },

  // === PHASE 2: Quadratische Ergänzung -> p-q-Formel ===
  {
    id: 'c5b_quad_complete',
    phase: 2,
    title: 'Quadratische Ergänzung → Herleitung der p-q-Formel',
    prompt: 'Woher kommt eigentlich die p-q-Formel? Auf der Tafel lösen wir <b>x² + 6·x + 5 = 0</b> Schritt für Schritt durch <b>quadratische Ergänzung</b> (so wie man aus <b>x² + p·x + q = 0</b> direkt <b>x₁,₂ = −p/2 ± √((p/2)² − q)</b> herleitet!). Tippe auf <b>„🧮 Quadratisch ergänzen“</b>, lies die Ergänzungszahl <b>(p/2)²</b> ab und bestimme <b>x₁ &lt; x₂</b>!',
    fields: [
      { kind: 'quad_complete', p: 6, q: 5 },
      { kind: 'number', label: 'Ergänzungszahl (p/2)² auf beiden Seiten', placeholder: '?' },
      { kind: 'number', label: 'Kleinere Lösung x₁', placeholder: '?', allowNegative: true },
      { kind: 'number', label: 'Größere Lösung x₂', placeholder: '?', allowNegative: true }
    ],
    solution: [1, 9, -5, -1],
    meta: {
      customCheck: vals => (Number(vals[0]) === 1 && Number(vals[1]) === 9 && Number(vals[2]) === -1 && Number(vals[3]) === -5)
        ? 'Beide Lösungen stimmen! Sortiere nur von klein nach groß: −5 ist kleiner als −1.'
        : null
    },
    hints: [
      'Tippe zuerst auf „🧮 Quadratisch ergänzen“ unter der Tafel! Halbiere p = 6 zu 3 und quadriere (3²).',
      '(x + 3)² = −5 + 9 = 4 → Wurzel ziehen: x + 3 = ±2, also x = −3 − 2 und x = −3 + 2!',
      'Ergänzungszahl = 9, Lösungen x₁ = −5 und x₂ = −1!'
    ]
  },
  {
    id: 'c5b_pq_apply',
    phase: 2,
    title: 'p-q-Formel anwenden: Achtung Minuszeichen bei p!',
    prompt: 'Jetzt wendest du die hergeleitete p-q-Formel direkt an: Löse <b>x² − 6·x + 8 = 0</b>! Achte genau auf die Vorzeichen (<b>p = −6</b>, also wird <b>−p/2 = +3</b>). Berechne zuerst die <b>Diskriminante D = (p/2)² − q</b> unter der Wurzel und dann beide Lösungen <b>x₁ &lt; x₂</b>!',
    visual: { type: 'pq_bridge', eq: 'x² − 6·x + 8 = 0', pLabel: 'p = −6', qLabel: 'q = +8' },
    fields: [
      { kind: 'number', label: 'Diskriminante D unter der Wurzel', placeholder: '?', allowNegative: true },
      { kind: 'number', label: 'Kleinere Lösung x₁', placeholder: '?', allowNegative: true },
      { kind: 'number', label: 'Größere Lösung x₂', placeholder: '?', allowNegative: true }
    ],
    solution: [1, 2, 4],
    meta: {
      adaptiveKind: 'pq_formula',
      customCheck: vals => (Number(vals[0]) === 1 && Number(vals[1]) === 4 && Number(vals[2]) === 2)
        ? 'Die Zahlen stimmen schon – ordne nur x₁ < x₂ (erst 2, dann 4)!'
        : null
    },
    hints: [
      'p/2 = −3 → beim Quadrieren wird Minus mal Minus zu Plus: (−3)² = 9! Also D = 9 − 8.',
      'D = 1 → √1 = 1. Rechne x₁,₂ = 3 ± 1!',
      'D = 1 und die Lösungen sind x₁ = 2 und x₂ = 4!'
    ]
  },
  {
    id: 'c5b_pq_norm_disc',
    phase: 2,
    title: 'MBA-Falle: Erst normieren, dann Diskriminante D prüfen!',
    prompt: 'Vorsicht vor der häufigsten Prüfungsfalle: Bei <b>2·x² − 12·x + 18 = 0</b> steht eine <b>2</b> vor x²! Teile zuerst die <b>ganze Gleichung durch 2</b>, berechne im Kopf die Diskriminante <b>D = (p/2)² − q</b> und entscheide, wie viele Lösungen entstehen – plus den genauen Wert für <b>x</b>!',
    visual: { type: 'pq_norm_box', rawEq: '2·x² − 12·x + 18 = 0', divisor: 2 },
    fields: [
      {
        kind: 'choices',
        options: [
          'Genau 1 Lösung (D = 0, Berührpunkt auf der x-Achse)',
          'Genau 2 verschiedene Lösungen (D > 0)',
          'Keine Lösung in den reellen Zahlen (D < 0)'
        ]
      },
      { kind: 'number', label: 'Lösung x der Gleichung', placeholder: '?', allowNegative: true }
    ],
    solution: [0, 3],
    meta: { adaptiveKind: 'pq_formula' },
    hints: [
      'Alles durch 2 teilen: x² − 6·x + 9 = 0! Damit sind p = −6 und q = 9.',
      'D = (−3)² − 9 = 9 − 9 = 0! Wenn D = 0 unter der Wurzel steht, gibt es nur x = −p/2 ± 0.',
      'D = 0 → genau 1 Lösung x = 3! Die Parabel-Rechentafel steht jetzt in der Werkstatt!'
    ],
    clearingStage: 2
  },

  // === PHASE 3: Parabeln, Scheitelpunkt & Normalform ===
  {
    id: 'c5b_vertex_shift',
    phase: 3,
    title: 'Parabel verschieben: Scheitelpunktform y = (x − d)² + e',
    prompt: 'Für eine gebogene Holzschablone verschiebt Ben die Normalparabel <b>y = x²</b> so, dass ihr tiefster Punkt (Scheitelpunkt) genau bei <b>S(2 | −1)</b> liegt! Schiebe die beiden Regler auf <b>d = 2</b> und <b>e = −1</b> und lies (oder rechne) die beiden <b>Nullstellen x₁ &lt; x₂</b> ab!',
    fields: [
      { kind: 'parabola_vertex', targetD: 2, targetE: -1 },
      { kind: 'number', label: 'Linke Nullstelle x₁', placeholder: '?', allowNegative: true },
      { kind: 'number', label: 'Rechte Nullstelle x₂', placeholder: '?', allowNegative: true }
    ],
    solution: [1, 1, 3],
    meta: {
      adaptiveKind: 'vertex_form',
      customCheck: vals => (Number(vals[0]) === 1 && Number(vals[1]) === 3 && Number(vals[2]) === 1)
        ? 'Die Nullstellen stimmen – gib bitte zuerst die linke (x₁ = 1) und dann die rechte (x₂ = 3) an!'
        : null
    },
    hints: [
      'Schiebe d = 2 (nach rechts!) und e = −1 (nach unten!) – dann lautet die Gleichung y = (x − 2)² − 1.',
      'Bei y = 0 gilt (x − 2)² = 1 → x − 2 = −1 oder +1!',
      'Die verschobene Parabel schneidet die x-Achse bei x₁ = 1 und x₂ = 3!'
    ]
  },
  {
    id: 'c5b_normal_to_vertex',
    phase: 3,
    title: 'Normalform → Scheitelpunkt & Bogen-Öffnungsfaktor a',
    prompt: '<b>Teil A:</b> Bestimme von der Normalform <b>y = x² − 4·x + 7</b> den Scheitelpunkt <b>S(d | e)</b> mithilfe der quadratischen Ergänzung.<br><b>Teil B:</b> Unten siehst du unseren Entwurf für den <b>Birkenholz-Parabelbogen y = −0,5 · (x − 2)² + 2</b>. Was bewirkt der Faktor <b>a = −0,5</b> vor der Klammer?',
    visual: {
      type: 'parabola_graph',
      a: -0.5,
      d: 2,
      e: 2,
      xMin: -1,
      xMax: 5,
      yMin: -1,
      yMax: 4,
      title: 'Birkenbogen y = −0,5·(x − 2)² + 2'
    },
    fields: [
      { kind: 'number', label: 'Scheitel x-Wert d von y = x² − 4x + 7', placeholder: '?', allowNegative: true },
      { kind: 'number', label: 'Scheitel y-Wert e von y = x² − 4x + 7', placeholder: '?', allowNegative: true },
      {
        kind: 'choices',
        options: [
          'Nach unten geöffnet (Minus) und breiter / gestaucht (|a| = 0,5 < 1)',
          'Nach oben geöffnet (Plus) und schmaler / gestreckt',
          'Eine gerade Linie ohne Krümmung'
        ]
      }
    ],
    solution: [2, 3, 0],
    meta: { adaptiveKind: 'vertex_form' },
    hints: [
      'Für y = x² − 4·x + 7: (x² − 4·x + 4) − 4 + 7 = (x − 2)² + 3. Bei Minus vor a dreht sich die Parabel nach unten!',
      'S(2 | 3) und weil |−0,5| < 1 ist, öffnet sich der Bogen breiter als die Normalparabel.',
      'S(2 | 3) und nach unten geöffnet & gestaucht – der gebogene Birkenholz-Parabelbogen wölbt sich über die Werkstatt!'
    ],
    clearingStage: 3
  },

  // === PHASE 4: Waldkita-Anwendungsaufgaben ===
  {
    id: 'c5b_app_arch',
    phase: 4,
    title: 'Anwendung 1: Der Birkenholz-Parabelbogen über dem Eingang',
    prompt: 'Unser neuer gebogener <b>Birkenholz-Parabelbogen</b> über dem Werkstatt-Eingang folgt der Gleichung <b>y = −0,5 · x² + 2 · x</b> (<b>x</b> = Abstand vom linken Pfosten in m, <b>y</b> = Höhe über dem Boden in m).<br>Berechne: (1) die gesamte <b>Spannweite am Boden</b> (Nullstelle x &gt; 0 bei y = 0), (2) die <b>Scheitelhöhe genau in der Mitte</b> (bei x = 2 m) und (3) die <b>Durchgangshöhe bei x = 1 m</b>!',
    visual: { type: 'parabola_arch', span: 4, peakH: 2, askX: 1, eqLabel: 'y = −0,5·x² + 2·x' },
    fields: [
      { kind: 'number', label: 'Spannweite am Boden (m)', placeholder: '?' },
      { kind: 'number', label: 'Scheitelhöhe in der Mitte (m)', placeholder: '?' },
      { kind: 'number', label: 'Durchgangshöhe bei x = 1 m (m)', placeholder: '?' }
    ],
    solution: [4, 2, 1.5],
    hints: [
      'Ausklammern für y = 0: x · (−0,5·x + 2) = 0 → wann wird −0,5·x + 2 = 0?',
      '0,5·x = 2 → x = 4 m Spannweite. Mitte x = 2: −0,5 · 4 + 4 = 2 m. Bei x = 1: −0,5 · 1 + 2!',
      'Spannweite = 4 m, Scheitelhöhe = 2 m und Höhe bei 1 m = 1,5 m!'
    ]
  },
  {
    id: 'c5b_app_toss',
    phase: 4,
    title: 'Anwendung 2: Lios Zapfen-Zielwurf in den Holzkorb',
    prompt: 'Neben der Werkstatt wirft Lio einen Tannenzapfen aus <b>1,0 m Abwurfhöhe</b> in Richtung Korb. Die Flugbahn lautet <b>h(x) = −0,2 · x² + 0,8 · x + 1,0</b> (x = Weite in m, h = Höhe in m).<br>1. Berechne die <b>maximale Flughöhe</b> bei <b>x = 2 m</b>.<br>2. Bei welcher <b>Wurfweite x &gt; 0</b> trifft der Zapfen auf den Boden (<b>h(x) = 0</b>)? Tipp: Erst ganze Gleichung durch <b>−0,2</b> teilen, dann p-q-Formel!',
    visual: { type: 'parabola_toss', startH: 1.0, peakX: 2, peakH: 1.8, landX: 5, eqLabel: 'h(x) = −0,2·x² + 0,8·x + 1,0' },
    fields: [
      { kind: 'number', label: 'Maximale Flughöhe bei x = 2 m (m)', placeholder: '?' },
      { kind: 'number', label: 'Wurfweite am Boden h(x) = 0 (m)', placeholder: '?' }
    ],
    solution: [1.8, 5],
    meta: { adaptiveKind: 'quad_app' },
    hints: [
      'Für x = 2: −0,2 · 4 + 0,8 · 2 + 1,0 = −0,8 + 1,6 + 1,0. Für h(x) = 0 alles durch (−0,2) teilen!',
      '−0,2·x² + 0,8·x + 1,0 = 0 | ÷ (−0,2) ergibt x² − 4·x − 5 = 0 (p = −4, q = −5 → 2 ± √9).',
      'Maximale Höhe = 1,8 m und Wurfweite = 5 m (x₁ = −1 liegt hinter dem Abwurf und entfällt)!'
    ]
  },
  {
    id: 'c5b_app_bed',
    phase: 4,
    title: 'Anwendung 3: Größtes Walderdbeer-Beet mit 12 m Steckzaun',
    prompt: 'Die Kinder wollen hinter der Werkstatt ein rechteckiges <b>Walderdbeer-Beet</b> mit genau <b>12 m</b> Steckzaun (Umfang u = 12 m, also gilt Breite + Länge = 6 m) einzäunen. Die Fläche beträgt <b>A(x) = x · (6 − x) = −x² + 6·x</b>! Schiebe den Regler auf die <b>größte Beetfläche</b> und gib die optimale Breite <b>x</b> sowie die Maximalfläche <b>A<sub>max</sub></b> an!',
    fields: [
      { kind: 'parabola_fence', halfPerim: 6, optX: 3 },
      { kind: 'number', label: 'Optimale Breite x (m)', placeholder: '?' },
      { kind: 'number', label: 'Maximale Beetfläche (m²)', placeholder: '?' }
    ],
    solution: [3, 3, 9],
    meta: { adaptiveKind: 'quad_app' },
    hints: [
      'Schiebe den Zaun-Regler nach rechts und beobachte den roten Punkt auf der Flächen-Parabel A(x)!',
      'A(x) = −(x − 3)² + 9 hat ihren Hochpunkt (Scheitel) genau beim Quadrat 3 m × 3 m!',
      'Breite x = 3 m ergibt A_max = 9 m² – Zapfen-Zielkorb & leuchtende Parabel-Lichter krönen die Holz-Werkstatt!'
    ],
    clearingStage: 4
  },

  // === PHASE 5: Ehrlicher 5-teiliger MBA-Parabelcheck (ohne Hilfe!) ===
  {
    id: 'ex5b_binom',
    phase: 5,
    isExam: true,
    examLabel: 'Binomische Formeln (vor- & rückwärts)',
    title: 'Binomische Formeln sicher anwenden',
    prompt: 'Ergänze die beiden fehlenden Zahlen:<br>1. <b>(x − 4)² = x² − ? · x + 16</b><br>2. <b>x² − 49 = (x + ?) · (x − ?)</b>',
    fields: [
      { kind: 'number', label: 'Faktor vor x bei (x − 4)²', placeholder: '?' },
      { kind: 'number', label: 'Zahl in den Klammern bei x² − 49', placeholder: '?' }
    ],
    solution: [8, 7],
    hints: ['2 · 4 = 8 (2. Binomische Formel); √49 = 7 (3. Binomische Formel).', '(x − 4)² = x² − 8·x + 16 und x² − 49 = (x + 7)(x − 7).', 'Die gesuchten Zahlen sind 8 und 7.']
  },
  {
    id: 'ex5b_factor',
    phase: 5,
    isExam: true,
    examLabel: 'Ausklammern (Nullprodukt)',
    title: 'Gleichung durch Ausklammern lösen',
    prompt: 'Löse die Gleichung <b>x² + 6·x = 0</b> durch <b>Ausklammern</b> und ordne beide Lösungen von klein nach groß (<b>x₁ &lt; x₂</b>).',
    fields: [
      { kind: 'number', label: 'Kleinere Lösung x₁', placeholder: '?', allowNegative: true },
      { kind: 'number', label: 'Größere Lösung x₂', placeholder: '?', allowNegative: true }
    ],
    solution: [-6, 0],
    hints: ['Ausklammern: x · (x + 6) = 0.', 'Entweder x = 0 oder x + 6 = 0 → x = −6.', 'x₁ = −6 und x₂ = 0.']
  },
  {
    id: 'ex5b_pq',
    phase: 5,
    isExam: true,
    examLabel: 'p-q-Formel anwenden',
    title: 'Quadratische Gleichung mit p-q-Formel',
    prompt: 'Löse die quadratische Gleichung <b>x² − 2·x − 15 = 0</b> mit der p-q-Formel und ordne <b>x₁ &lt; x₂</b>.',
    fields: [
      { kind: 'number', label: 'Kleinere Lösung x₁', placeholder: '?', allowNegative: true },
      { kind: 'number', label: 'Größere Lösung x₂', placeholder: '?', allowNegative: true }
    ],
    solution: [-3, 5],
    hints: ['p = −2 und q = −15 → −p/2 = +1 und D = 1² − (−15) = 16.', 'x₁,₂ = 1 ± √16 = 1 ± 4.', 'x₁ = −3 und x₂ = 5!']
  },
  {
    id: 'ex5b_vertex',
    phase: 5,
    isExam: true,
    examLabel: 'Scheitelpunkt bestimmen',
    title: 'Normalform in Scheitelpunktform',
    prompt: 'Bestimme den Scheitelpunkt <b>S(d | e)</b> der Parabel <b>y = x² + 4·x + 1</b> mithilfe der quadratischen Ergänzung.',
    fields: [
      { kind: 'number', label: 'Scheitel x-Koordinate d', placeholder: '?', allowNegative: true },
      { kind: 'number', label: 'Scheitel y-Koordinate e', placeholder: '?', allowNegative: true }
    ],
    solution: [-2, -3],
    hints: ['Quadratische Ergänzung mit 2² = 4: (x² + 4·x + 4) − 4 + 1 = (x + 2)² − 3.', 'Bei (x + 2)² steht d = −2 (Gegenzahl!).', 'Der Scheitelpunkt liegt bei S(−2 | −3).']
  },
  {
    id: 'ex5b_app',
    phase: 5,
    isExam: true,
    examLabel: 'Parabel-Anwendungsaufgabe',
    title: 'Wasserbogen an der Bambus-Fontäne',
    prompt: 'Ein Wasserstrahl steigt nach <b>h(x) = −0,25·x² + 0,5·x + 0,75</b> (x = Weite in m, h = Höhe in m). Berechne die <b>Scheitelhöhe bei x = 1 m</b> und die <b>Auftreffweite x &gt; 0 am Boden (h(x) = 0)</b>.',
    fields: [
      { kind: 'number', label: 'Maximale Höhe bei x = 1 m (m)', placeholder: '?' },
      { kind: 'number', label: 'Auftreffweite x > 0 am Boden (m)', placeholder: '?' }
    ],
    solution: [1, 3],
    hints: ['Bei x = 1: −0,25 + 0,5 + 0,75 = 1 m. Für h(x) = 0 die Gleichung mit (−4) multiplizieren (= ÷ −0,25)!', 'x² − 2·x − 3 = 0 → x₁,₂ = 1 ± √(1 + 3) = 1 ± 2.', 'Höhe = 1 m und Auftreffweite = 3 m!']
  }
];

export const CH05B_EXAM_START = CH05B_TASKS.findIndex(t => t.isExam);
