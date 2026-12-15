import type { TaskDef } from '../types';

export const CH06_PHASES = [
  'Waldquelle & Bambusbahn',
  'Einheiten & Schöpfgefäße',
  'Würfel & Quader-Volumen',
  'Oberfläche & Stufen-Tröge',
  'Zylinder & Regenfass',
  'MBA-Kompetenzcheck'
] as const;

export const CH06_STAGES = [
  '',
  'Das Holz-Wasserrad dreht sich an der Waldquelle!',
  'Das Bambus-Messbecher-Regal steht neben der Rinne!',
  'Das große Eichen-Regenfass steht an der Waldquelle!',
  'Der Seerosen-Steg mit Holz-Ente schmückt den Quellteich!',
  'Die Waldquelle & alle Wasser-Laternen erstrahlen!'
] as const;

/** Adaptive follow-up generator for Chapter 6 (Volume, Solids & Units) */
export function makeCh06FollowUp(
  kind: 'vol_units' | 'vol_cuboid' | 'vol_surface' | 'vol_cyl',
  baseId: string,
  phase: number
): TaskDef {
  if (kind === 'vol_units') {
    return {
      id: `${baseId}_extra`,
      phase,
      title: 'Kurz selbst nachschärfen: Liter & Milliliter',
      prompt: 'In einer Gießkanne sind <b>2.750 ml</b> Quellwasser. Wie viele <b>Liter</b> sind das?',
      fields: [{ kind: 'number', label: 'Menge in Litern (l)', placeholder: '?' }],
      solution: [2.75],
      hints: [
        '1.000 ml = 1 Liter — teile also durch 1.000 (Komma um 3 Stellen nach links)!',
        '2.750 ÷ 1.000 = 2,75.',
        '2.750 ml sind genau 2,75 Liter!'
      ]
    };
  }
  if (kind === 'vol_cuboid') {
    return {
      id: `${baseId}_extra`,
      phase,
      title: 'Kurz selbst nachschärfen: Quader-Höhe',
      prompt: 'Ein rechteckiger Wassertrog hat die Grundfläche <b>a = 4 dm</b>, <b>b = 3 dm</b> und fasst <b>48 Liter</b> (48 dm³). Wie hoch ist die Füllhöhe <b>c</b> in dm?',
      visual: { type: 'cuboid_blueprint', aLabel: '4 dm', bLabel: '3 dm', cLabel: '? dm', note: 'V = 48 dm³' },
      fields: [{ kind: 'number', label: 'Höhe c (dm)', placeholder: '?' }],
      solution: [4],
      hints: [
        'Berechne zuerst die Grundfläche G = a · b = 4 · 3 = 12 dm².',
        'Teile das Volumen durch die Grundfläche: 48 ÷ 12.',
        'Die Füllhöhe beträgt c = 4 dm!'
      ]
    };
  }
  if (kind === 'vol_surface') {
    return {
      id: `${baseId}_extra`,
      phase,
      title: 'Kurz selbst nachschärfen: Würfel-Oberfläche',
      prompt: 'Ein geschlossener Holzwürfel hat die Kantenlänge <b>a = 3 dm</b>. Wie groß ist seine gesamte <b>Oberfläche O</b> (alle 6 gleich großen Quadrat-Seiten) in dm²?',
      fields: [{ kind: 'number', label: 'Oberfläche O (dm²)', placeholder: '?' }],
      solution: [54],
      hints: [
        'Ein Würfel hat 6 identische Quadrate: O = 6 · a · a.',
        'Eine Seite hat 3 · 3 = 9 dm² → mal 6 Seiten.',
        '6 · 9 = 54 dm²!'
      ]
    };
  }
  return {
    id: `${baseId}_extra`,
    phase,
    title: 'Kurz selbst nachschärfen: Zylinder-Volumen',
    prompt: 'Ein kleiner runder Eimer hat den Radius <b>r = 1 dm</b> und die Höhe <b>h = 10 dm</b>. Berechne sein Volumen <b>V in Litern</b> (rechne mit <b>π = 3,14</b>)!',
    visual: { type: 'cyl_blueprint', rLabel: 'r = 1 dm', hLabel: 'h = 10 dm' },
    fields: [{ kind: 'number', label: 'Volumen V (Liter)', placeholder: '?' }],
    solution: [31.4],
    hints: [
      'Zylinder-Formel: V = π · r² · h = 3,14 · 1 · 1 · 10.',
      '3,14 · 1 = 3,14; dann mal 10.',
      'In den Eimer passen 31,4 Liter!'
    ]
  };
}

/**
 * 100% ORIGINAL Grade-10 MBA Chapter 6:
 * Waldquelle & Bambusbahn — Units (ml, l, cm³, dm³), Cubes, Cuboids, Surface Area, Step Solids & Cylinders!
 * ZERO spoilers in prompts, labels, captions, or placeholders.
 */
export const CH06_TASKS: TaskDef[] = [
  // === PHASE 1: Einheiten & Schöpfgefäße ===
  {
    id: 'c6_liter_pour',
    phase: 1,
    title: 'Schöpf-Station: Liter & Milliliter',
    prompt: 'An der Bambusbahn füllen wir einen <b>1-Liter-Glaskrug</b> mit kleinen <b>250-ml-Bambusbechern</b>. Schöpfe den Krug mit dem Button voll – und berechne dann: Wie viele <b>Milliliter</b> sind <b>2,5 Liter</b>, und wie viele 250-ml-Becher passen in <b>2 Liter</b>?',
    fields: [
      { kind: 'liter_pour', cupMl: 250, targetCups: 4 },
      { kind: 'number', label: '2,5 Liter in Millilitern (ml)', placeholder: '?' },
      { kind: 'number', label: 'Anzahl 250-ml-Becher für 2 Liter', placeholder: '?' }
    ],
    solution: [4, 2500, 8],
    hints: [
      'Fülle zuerst 4 Becher à 250 ml in den Krug (4 · 250 ml = 1.000 ml = 1 Liter).',
      'Für ml nimmst du Liter mal 1.000 (2,5 · 1.000). Für 2 Liter brauchst du doppelt so viele Becher wie für 1 Liter!',
      '2,5 Liter = 2.500 ml und in 2 Liter passen genau 8 Becher!'
    ]
  },
  {
    id: 'c6_unit_bridge',
    phase: 1,
    title: 'Die große Eselsbrücke: 1 dm³ = 1 Liter!',
    prompt: 'Ein Würfel mit <b>10 cm × 10 cm × 10 cm</b> (also <b>1 dm³</b>) fasst exakt <b>1 Liter</b> (= 1.000 cm³). Wandle für unsere Wasser-Rinne <b>3,4 dm³</b> in Liter und <b>4.500 cm³</b> in Liter um!',
    visual: { type: 'unit_ladder' },
    fields: [
      { kind: 'number', label: '3,4 dm³ in Litern (l)', placeholder: '?' },
      { kind: 'number', label: '4.500 cm³ in Litern (l)', placeholder: '?' }
    ],
    solution: [3.4, 4.5],
    hints: [
      'Weil 1 dm³ exakt 1 Liter ist, bleibt die Zahl bei dm³ → Liter unverändert! Bei cm³ → dm³ (Liter) teilst du durch 1.000.',
      '3,4 dm³ = 3,4 l · und 4.500 ÷ 1.000 = 4,5.',
      '3,4 Liter und 4,5 Liter – das Holz-Wasserrad dreht sich an der Waldquelle!'
    ],
    meta: { adaptiveKind: 'vol_units' },
    clearingStage: 1
  },

  // === PHASE 2: Würfel & Quader-Volumen ===
  {
    id: 'c6_cuboid_layers',
    phase: 2,
    title: 'Schichten-Trick: Quader-Volumen V = a · b · c',
    prompt: 'Unser kleiner Holz-Wassertrog ist <b>4 dm lang</b>, <b>2 dm breit</b> und <b>3 dm hoch</b>. Tippe auf <b>„3 Schichten aufstapeln“</b>, zähle die Liter-Würfel in <b>einer Schicht</b> und berechne das gesamte <b>Volumen V</b> in Litern (dm³)!',
    fields: [
      { kind: 'cuboid_layers', a: 4, b: 2, c: 3 },
      { kind: 'number', label: 'Liter-Würfel in 1 Schicht (Grundfläche G)', placeholder: '?' },
      { kind: 'number', label: 'Gesamtes Volumen V (dm³ / Liter)', placeholder: '?' }
    ],
    solution: [1, 8, 24],
    hints: [
      'Tippe zuerst auf den Button, um alle 3 Schichten übereinander zu sehen!',
      '1 Schicht = 4 · 2 = 8 Würfel (dm²). Mal 3 Schichten Höhe: 8 · 3.',
      '1 Schicht hat 8 Würfel und insgesamt passen 24 Liter (dm³) in den Trog!'
    ]
  },
  {
    id: 'c6_cube_volume',
    phase: 2,
    title: 'Würfel-Falle: Kante verdoppeln!',
    prompt: 'Ein würfelförmiges Wasserbecken hat die Kantenlänge <b>a = 5 dm</b>. Berechne sein <b>Volumen V</b> in Litern – und überlege: Was passiert mit dem Volumen eines Würfels, wenn man seine Kantenlänge <b>verdoppelt</b>?',
    visual: { type: 'cube_box', edgeLabel: '5 dm' },
    fields: [
      { kind: 'number', label: 'Volumen V des 5-dm-Würfels (Liter)', placeholder: '?' },
      {
        kind: 'choices',
        options: [
          'Es verachtfacht sich (2 × 2 × 2 = 8-mal so viel Volumen)',
          'Es verdoppelt sich nur (2-mal so viel Volumen)',
          'Es vervierfacht sich (4-mal so viel Volumen)'
        ]
      }
    ],
    solution: [125, 0],
    hints: [
      'Beim Würfel gilt V = a · a · a (also 5 · 5 · 5). Beim Verdoppeln verdoppeln sich Länge, Breite UND Höhe!',
      '5 · 5 = 25, dann 25 · 5 = 125. Und 2 · 2 · 2 = 8.',
      '125 Liter und 8-faches Volumen – das Bambus-Messbecher-Regal steht bereit!'
    ],
    clearingStage: 2
  },
  {
    id: 'c6_cuboid_reverse',
    phase: 2,
    title: 'Rückwärts rechnen: Wie hoch steht das Wasser?',
    prompt: 'In einen rechteckigen Matschtrog (<b>Länge a = 5 dm</b>, <b>Breite b = 4 dm</b>) gießen die Kinder genau <b>60 Liter</b> (= 60 dm³) Wasser. Berechne zuerst die <b>Grundfläche G</b> (dm²) und dann die <b>Wasserhöhe c</b> (dm)!',
    visual: { type: 'cuboid_blueprint', aLabel: '5 dm', bLabel: '4 dm', cLabel: '? dm', note: 'V = 60 Liter' },
    fields: [
      { kind: 'number', label: 'Grundfläche G = a · b (dm²)', placeholder: '?' },
      { kind: 'number', label: 'Wasserhöhe c (dm)', placeholder: '?' }
    ],
    solution: [20, 3],
    hints: [
      'Grundfläche G = 5 · 4. Weil V = G · c gilt, findest du c durch Teilen: V ÷ G!',
      'G = 20 dm². Jetzt 60 ÷ 20 rechnen!',
      'Grundfläche G = 20 dm² und Wasserhöhe c = 3 dm!'
    ],
    meta: { adaptiveKind: 'vol_cuboid' }
  },

  // === PHASE 3: Oberfläche & Zusammengesetzte Körper ===
  {
    id: 'c6_surface_net',
    phase: 3,
    title: 'Körpernetz aufklappen: Oberfläche O',
    prompt: 'Wir wollen eine geschlossene Holz-Schatzkiste (<b>4 dm × 3 dm × 2 dm</b>) außen rundherum mit Leinöl streichen. Klappe das <b>Körpernetz</b> auf: Wie groß sind <b>Boden + Deckel (beide 4 × 3) zusammen</b> – und wie groß ist die <b>gesamte Oberfläche O</b> (alle 6 Flächen)?',
    fields: [
      { kind: 'surface_net', a: 4, b: 3, c: 2 },
      { kind: 'number', label: 'Boden + Deckel zusammen (dm²)', placeholder: '?' },
      { kind: 'number', label: 'Gesamte Oberfläche O (dm²)', placeholder: '?' }
    ],
    solution: [1, 24, 52],
    hints: [
      'Tippe zuerst auf den Button, damit alle 6 Rechtecke im Körpernetz sichtbar werden!',
      '2 · (4·3) = 24 dm² · 2 · (4·2) = 16 dm² · 2 · (3·2) = 12 dm². Addiere alle drei Paare!',
      '24 + 16 + 12 = 52 dm² Gesamtoberfläche!'
    ]
  },
  {
    id: 'c6_open_trough',
    phase: 3,
    title: 'Praxis-Falle: Oben offener Wassertrog!',
    prompt: 'Ein <b>oben offener</b> Wassertrog (<b>kein Deckel!</b>) ist <b>a = 6 dm</b> lang, <b>b = 3 dm</b> breit und <b>c = 2 dm</b> hoch. Berechne die <b>Bodenfläche</b> und die gesamte <b>Innenfläche</b> (Boden + 4 Seitenwände), die abgedichtet werden muss!',
    visual: { type: 'cuboid_blueprint', aLabel: '6 dm', bLabel: '3 dm', cLabel: '2 dm', note: 'oben offen (5 Flächen!)' },
    fields: [
      { kind: 'number', label: 'Bodenfläche (dm²)', placeholder: '?' },
      { kind: 'number', label: 'Gesamte Fläche ohne Deckel (dm²)', placeholder: '?' }
    ],
    solution: [18, 54],
    hints: [
      'Achtung: Ohne Deckel zählt der Boden nur EINMAL (6 · 3)! Dazu kommen 2 lange Wände (6 · 2) und 2 kurze Wände (3 · 2).',
      'Boden = 18 dm² · 2 lange Wände = 24 dm² · 2 kurze Wände = 12 dm². Addiere 18 + 24 + 12!',
      '54 dm² Abdichtfläche – das große Eichen-Regenfass steht an der Waldquelle!'
    ],
    meta: { adaptiveKind: 'vol_surface' },
    clearingStage: 3
  },
  {
    id: 'c6_step_body',
    phase: 3,
    title: 'Stufen-Becken in 2 Quader zerlegen',
    prompt: 'Unser zweistufiges Bambus-Wasserbecken besteht aus einem tiefen Teil (<b>5 dm × 2 dm × 2 dm</b>) und einer flacheren Stufe (<b>3 dm × 2 dm × 2 dm</b>). Teile das Becken per Button in <b>2 Quader</b> und berechne das Volumen des <b>großen Teils</b> sowie das <b>Gesamtvolumen</b>!',
    fields: [
      { kind: 'step_trough', a1: 5, b1: 2, c1: 2, a2: 3, b2: 2, c2: 2 },
      { kind: 'number', label: 'Volumen Quader 1 (dm³ / Liter)', placeholder: '?' },
      { kind: 'number', label: 'Gesamtvolumen beider Teile (Liter)', placeholder: '?' }
    ],
    solution: [1, 20, 32],
    hints: [
      'Tippe zuerst auf den Zerlege-Button, damit beide Quader farbig getrennt erscheinen!',
      'Quader 1: 5 · 2 · 2 = 20 Liter. Quader 2: 3 · 2 · 2 = 12 Liter. Danach beide addieren!',
      '20 + 12 = 32 Liter Gesamtvolumen!'
    ]
  },

  // === PHASE 4: Zylinder & Regenfass (π = 3,14) ===
  {
    id: 'c6_cyl_base',
    phase: 4,
    title: 'Regenfass-Kreis: Radius r & Grundfläche G',
    prompt: 'Unser neues rundes Eichen-Regenfass hat oben einen <b>Durchmesser d = 6 dm</b>. Bestimme zuerst den <b>Radius r</b> (halber Durchmesser!) und berechne dann die <b>Kreis-Grundfläche G = π · r²</b> (rechne mit <b>π = 3,14</b>)!',
    visual: { type: 'cyl_blueprint', rLabel: 'd = 6 dm', hLabel: 'h = 10 dm' },
    fields: [
      { kind: 'number', label: 'Radius r (dm)', placeholder: '?' },
      { kind: 'number', label: 'Grundfläche G (dm²)', placeholder: '?' }
    ],
    solution: [3, 28.26],
    hints: [
      'Achtung, MBA-Klassiker: Gegeben ist der Durchmesser d = 6 dm — der Radius ist die Hälfte (r = d ÷ 2)!',
      'r = 3 dm → G = 3,14 · 3 · 3 = 3,14 · 9.',
      'r = 3 dm und Grundfläche G = 28,26 dm²!'
    ]
  },
  {
    id: 'c6_cyl_slider',
    phase: 4,
    title: 'Regenfass füllen: Zylinder-Volumen V = π · r² · h',
    prompt: 'Ein zylindrisches Regenfass hat den Radius <b>r = 2 dm</b> (Kreis-Grundfläche <b>G = 3,14 · 4 = 12,56 dm²</b>). Ziehe den Wasserstand-Regler genau auf <b>h = 5 dm</b> und berechne, wie viele <b>Liter (dm³)</b> Wasser dann im Fass sind!',
    fields: [
      { kind: 'cyl_fill', radiusDm: 2, maxH: 10, targetH: 5 },
      { kind: 'number', label: 'Wasser-Volumen V bei h = 5 dm (Liter)', placeholder: '?' }
    ],
    solution: [5, 62.8],
    hints: [
      'Schiebe den Pegel-Regler genau auf h = 5 dm und rechne V = G · h = 12,56 · 5!',
      '12,56 · 5 = 62,8 (Tipp: erst mal 10 = 125,6 und dann halbieren!).',
      '62,8 Liter – der kleine Seerosen-Steg mit Holz-Ente schwimmt an der Quelle!'
    ],
    meta: { adaptiveKind: 'vol_cyl' },
    clearingStage: 4
  },
  {
    id: 'c6_spring_finale',
    phase: 4,
    title: 'Quellen-Finale: Schmales vs. breites Regenfass!',
    prompt: 'Lio vergleicht zwei Fässer (mit <b>π = 3,14</b>):<br><b>Fass A (schmal & hoch):</b> r = 2 dm, h = 10 dm<br><b>Fass B (breit & halb so hoch):</b> r = 4 dm, h = 5 dm<br>Vergleiche beide Fässer per Button: Welches fasst <b>mehr Wasser</b> – und wie viele <b>Liter</b> passen in <b>Fass A</b>?',
    fields: [
      { kind: 'barrel_compare', rA: 2, hA: 10, rB: 4, hB: 5 },
      {
        kind: 'choices',
        options: [
          'Fass B fasst doppelt so viel (doppelter Radius → 4-fache Grundfläche r²!)',
          'Beide Fässer fassen exakt gleich viel Wasser',
          'Fass A fasst mehr, weil es doppelt so hoch ist'
        ]
      },
      { kind: 'number', label: 'Volumen von Fass A (Liter)', placeholder: '?' }
    ],
    solution: [1, 0, 125.6],
    hints: [
      'Tippe zuerst auf den Vergleichs-Button! Weil der Radius im Quadrat (r²) steht, vervierfacht doppelter Radius die Grundfläche.',
      'Fass A: 3,14 · 2² · 10 = 3,14 · 4 · 10 = 125,6 l. Fass B: 3,14 · 16 · 5 = 251,2 l (doppelt so viel!).',
      'Fass B fasst doppelt so viel und Fass A hält 125,6 Liter – alle Wasser-Laternen erstrahlen!'
    ],
    clearingStage: 5
  },

  // === PHASE 5: Ehrlicher 5-teiliger MBA-Kompetenzcheck Volumen & Körper (ohne Hilfe!) ===
  {
    id: 'ex6_units',
    phase: 5,
    isExam: true,
    examLabel: 'Volumen-Einheiten umrechnen',
    title: 'Milliliter, dm³ & Liter',
    prompt: 'Wie viele <b>Liter</b> sind <b>3.500 ml + 1,5 dm³</b> zusammen?',
    fields: [{ kind: 'number', label: 'Gesamtmenge (Liter)', placeholder: '?' }],
    solution: [5],
    hints: ['3.500 ml = 3,5 l und 1,5 dm³ = 1,5 l.', '3,5 + 1,5.', 'Zusammen genau 5 Liter.']
  },
  {
    id: 'ex6_cuboid',
    phase: 5,
    isExam: true,
    examLabel: 'Quader-Volumen berechnen',
    title: 'Wassertrog ausrechnen',
    prompt: 'Ein quaderförmiger Holztrog ist <b>6 dm</b> lang, <b>3 dm</b> breit und <b>4 dm</b> hoch. Berechne sein <b>Volumen V in Litern</b> (dm³)!',
    fields: [{ kind: 'number', label: 'Volumen V (Liter)', placeholder: '?' }],
    solution: [72],
    hints: ['V = a · b · c = 6 · 3 · 4.', '18 · 4.', 'V = 72 Liter.']
  },
  {
    id: 'ex6_reverse',
    phase: 5,
    isExam: true,
    examLabel: 'Füllhöhe rückwärts bestimmen',
    title: 'Höhe aus Volumen berechnen',
    prompt: 'In einen Quader (<b>a = 5 dm</b>, <b>b = 3 dm</b>) passen genau <b>90 Liter</b> Wasser. Wie hoch ist der Quader (<b>c in dm</b>)?',
    fields: [{ kind: 'number', label: 'Höhe c (dm)', placeholder: '?' }],
    solution: [6],
    hints: ['Grundfläche G = 5 · 3 = 15 dm².', 'c = 90 ÷ 15.', 'Die Höhe beträgt c = 6 dm.']
  },
  {
    id: 'ex6_surface',
    phase: 5,
    isExam: true,
    examLabel: 'Würfel-Oberfläche',
    title: 'Oberflächeninhalt eines Würfels',
    prompt: 'Berechne den gesamten <b>Oberflächeninhalt O</b> eines geschlossenen Würfels mit Kantenlänge <b>a = 4 cm</b> (in cm²)!',
    fields: [{ kind: 'number', label: 'Oberfläche O (cm²)', placeholder: '?' }],
    solution: [96],
    hints: ['O = 6 · a · a = 6 · 4 · 4.', '6 · 16.', 'O = 96 cm².']
  },
  {
    id: 'ex6_cylinder',
    phase: 5,
    isExam: true,
    examLabel: 'Zylinder-Volumen (π = 3,14)',
    title: 'Regenfass berechnen',
    prompt: 'Ein rundes Regenfass hat den Radius <b>r = 5 dm</b> und die Höhe <b>h = 4 dm</b>. Berechne sein <b>Volumen V in Litern</b> (rechne mit <b>π = 3,14</b>)!',
    fields: [{ kind: 'number', label: 'Volumen V (Liter)', placeholder: '?' }],
    solution: [314],
    hints: ['V = π · r² · h = 3,14 · 5² · 4.', '3,14 · 25 · 4 = 3,14 · 100.', 'Das Regenfass fasst genau 314 Liter!']
  }
];

export const CH06_EXAM_START = CH06_TASKS.findIndex(t => t.isExam);
