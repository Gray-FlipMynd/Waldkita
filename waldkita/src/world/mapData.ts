import type { SpriteRect, WorldZone } from '../types';

export const WORLD_W = 1600;
export const WORLD_H = 900;

/** Exact measured sprite rectangles from prep_assets.py on actors.webp (1024x1024) */
export const ACTOR_RECTS: Record<string, SpriteRect> = {
  // Educator walk cycles (0=down, 1=right, 2=up) x 4 frames
  ed_0_0: { x: 84, y: 20, w: 112, h: 236 },
  ed_0_1: { x: 326, y: 20, w: 128, h: 236 },
  ed_0_2: { x: 580, y: 20, w: 112, h: 236 },
  ed_0_3: { x: 820, y: 20, w: 128, h: 236 },

  ed_1_0: { x: 82, y: 274, w: 102, h: 234 },
  ed_1_1: { x: 326, y: 274, w: 122, h: 234 },
  ed_1_2: { x: 574, y: 274, w: 122, h: 234 },
  ed_1_3: { x: 820, y: 274, w: 124, h: 234 },

  ed_2_0: { x: 86, y: 528, w: 110, h: 236 },
  ed_2_1: { x: 326, y: 528, w: 126, h: 236 },
  ed_2_2: { x: 580, y: 528, w: 114, h: 236 },
  ed_2_3: { x: 820, y: 528, w: 124, h: 236 },

  // Lio (Waldkita boy)
  lio_idle: { x: 82, y: 786, w: 118, h: 222 },
  lio_cheer: { x: 308, y: 786, w: 160, h: 222 },

  // Fips (Fox cub companion)
  fips_sit: { x: 558, y: 826, w: 148, h: 178 },
  fips_run: { x: 786, y: 834, w: 194, h: 170 }
};

/** Exact measured prop rectangles on props.webp (1024x1024) */
export const PROP_RECTS: Record<string, SpriteRect> = {
  table_empty: { x: 54, y: 78, w: 445, h: 300 },
  table_set: { x: 528, y: 78, w: 445, h: 300 },
  awning: { x: 68, y: 390, w: 428, h: 360 },
  cake_board: { x: 548, y: 444, w: 408, h: 272 },
  backpack: { x: 65, y: 736, w: 188, h: 234 },
  pitcher: { x: 312, y: 778, w: 176, h: 192 },
  basket: { x: 530, y: 766, w: 244, h: 202 },
  campfire: { x: 762, y: 762, w: 206, h: 206 }
};

/** Exact measured rectangles on kids.webp (768x768) */
export const KID_RECTS: Record<string, SpriteRect> = {
  mia_idle: { x: 114, y: 48, w: 200, h: 336 },
  mia_cheer: { x: 456, y: 46, w: 218, h: 338 },
  ben_idle: { x: 144, y: 416, w: 129, h: 322 },
  bunting: { x: 386, y: 496, w: 348, h: 128 }
};

/** Exact measured zero-overlap rectangles on ch02_props.webp (768x768) */
export const CH02_PROP_RECTS: Record<string, SpriteRect> = {
  reading_rug: { x: 26, y: 143, w: 340, h: 173 },
  rope_net: { x: 418, y: 84, w: 307, h: 250 },
  sun_sail: { x: 44, y: 429, w: 299, h: 300 },
  book_basket: { x: 399, y: 444, w: 118, h: 243 },
  tree_lanterns: { x: 563, y: 425, w: 181, h: 85 }
};

/** Exact measured zero-overlap rectangles on ch03_props.webp (768x768) */
export const CH03_PROP_RECTS: Record<string, SpriteRect> = {
  chalk_board: { x: 77, y: 55, w: 232, h: 294 },
  craft_baskets: { x: 419, y: 92, w: 311, h: 238 },
  swap_canopy: { x: 33, y: 435, w: 326, h: 292 },
  market_tray: { x: 417, y: 462, w: 318, h: 242 }
};

/** Exact measured zero-overlap rectangles on ch04_props.webp (768x768) */
export const CH04_PROP_RECTS: Record<string, SpriteRect> = {
  weather_board: { x: 56, y: 68, w: 294, h: 295 },
  seat_cushions: { x: 413, y: 112, w: 300, h: 227 },
  chestnut_bowl: { x: 66, y: 468, w: 283, h: 237 },
  kettle_tripod: { x: 428, y: 399, w: 272, h: 308 }
};

/** Exact measured zero-overlap rectangles on ch05_props.webp (768x768) */
export const CH05_PROP_RECTS: Record<string, SpriteRect> = {
  birdhouse_post: { x: 105, y: 73, w: 187, h: 311 },
  wood_easel: { x: 444, y: 52, w: 241, h: 332 },
  carved_animals: { x: 74, y: 384, w: 273, h: 306 },
  timber_rack: { x: 424, y: 384, w: 266, h: 340 }
};

/** Exact measured zero-overlap rectangles on ch06_props.webp (768x768) */
export const CH06_PROP_RECTS: Record<string, SpriteRect> = {
  waterwheel: { x: 71, y: 56, w: 263, h: 313 },
  measure_shelf: { x: 414, y: 89, w: 281, h: 268 },
  rain_barrel: { x: 81, y: 425, w: 239, h: 283 },
  lily_dock: { x: 403, y: 476, w: 317, h: 230 }
};

/** Key world landmarks measured directly on the 1600x900 debug grid */
export const LANDMARKS = {
  lioPos: { x: 682, y: 446 },
  chimneyTip: { x: 626, y: 148 },
  pinwheelCenter: { x: 123, y: 502 },
  campfireCenter: { x: 312, y: 524 },
  picnicCenter: { x: 892, y: 598 },
  awningCenter: { x: 892, y: 580 },
  bauwagenWindows: [
    { x: 545, y: 278, w: 38, h: 42 },
    { x: 632, y: 262, w: 50, h: 46 },
    { x: 726, y: 246, w: 28, h: 38 },
    { x: 786, y: 234, w: 48, h: 44 }
  ]
} as const;

/** All 6 organic MBA curriculum stations permanently anchored in Waldkita Fuchsbau */
export const WORLD_ZONES: WorldZone[] = [
  {
    id: 'bauwagen',
    name: 'Bauwagen-Backstube',
    ico: '🚐',
    chapterId: 'ch01',
    chapterLabel: 'Kapitel 1 · Aktiv',
    topic: 'Bruchrechnung & Anteile',
    active: true,
    hit: { x: 515, y: 165, w: 360, h: 270 },
    stand: { x: 742, y: 458 },
    face: 2,
    flip: false,
    crop: { x: 490, y: 140, w: 420, h: 290 },
    teaser: 'Lio wartet am Bauwagen! Gemeinsam backt und teilt ihr Apfelkuchen, Beeren und Apfelsaft für das große Waldpicknick.'
  },
  {
    id: 'baumhaus',
    name: 'Baumhaus-Atelier',
    ico: '🌳',
    chapterId: 'ch02',
    chapterLabel: 'Kapitel 2 · Aktiv',
    topic: 'Geometrie, Flächen & Maßstab',
    active: true,
    hit: { x: 1085, y: 120, w: 310, h: 335 },
    stand: { x: 1090, y: 452 },
    face: 1,
    flip: false,
    crop: { x: 1030, y: 80, w: 430, h: 340 },
    teaser: 'Hoch oben in der alten Eiche bauen wir das Baumhaus- & Formen-Atelier auf – mit allen MBA-Flächen (Rechteck, Quadrat, Dreieck, Parallelogramm, Trapez, Drache, Raute, Kreis) und Maßstab!'
  },
  {
    id: 'morgenkreis',
    name: 'Morgenkreis & Tipi',
    ico: '🔥',
    chapterId: 'ch04',
    chapterLabel: 'Kapitel 4 · Aktiv',
    topic: 'Statistik, Mittelwert & Zufall',
    active: true,
    hit: { x: 75, y: 315, w: 385, h: 295 },
    stand: { x: 472, y: 530 },
    face: 1,
    flip: true,
    crop: { x: 55, y: 300, w: 420, h: 310 },
    teaser: 'Am Feuerkreis und im Spiel-Tipi werten wir die Wetterdaten, Kastanien-Sammlungen und das große Glücksspiel der Waldkita aus!'
  },
  {
    id: 'werkstatt',
    name: 'Holz-Werkstatt',
    ico: '🪵',
    chapterId: 'ch05',
    chapterLabel: 'Kapitel 5 · Aktiv',
    topic: 'Lineare & quadratische Funktionen',
    active: true,
    hit: { x: 1225, y: 615, w: 265, h: 185 },
    stand: { x: 1196, y: 716 },
    face: 1,
    flip: false,
    crop: { x: 1180, y: 575, w: 370, h: 270 },
    teaser: 'Unter der hellen Birke warten Werkbank, Holzstämme und Werkzeugkiste! Hier planst du lineare Steigungen & Seilbahn (5A) sowie Binomische Formeln, p-q-Formel, Parabelbogen & Zapfen-Zielwurf (5B).'
  },
  {
    id: 'waldrand',
    name: 'Waldrand & Tausch-Tisch',
    ico: '🪧',
    chapterId: 'ch03',
    chapterLabel: 'Kapitel 3 · Aktiv',
    topic: 'Prozent, Rabatt & Dreisatz',
    active: true,
    hit: { x: 215, y: 240, w: 285, h: 135 },
    stand: { x: 396, y: 402 },
    face: 2,
    flip: false,
    crop: { x: 180, y: 170, w: 350, h: 240 },
    teaser: 'Am Tausch-Tisch am Waldrand organisieren Eltern und Erzieherinnen den Waldkita-Basar – mit Prozenten, Rabatten und Dreisatz!'
  },
  {
    id: 'quelle',
    name: 'Waldquelle & Bambusbahn',
    ico: '💧',
    chapterId: 'ch06',
    chapterLabel: 'Kapitel 6 · Aktiv',
    topic: 'Volumen, Körper & Einheiten',
    active: true,
    hit: { x: 95, y: 650, w: 525, h: 205 },
    stand: { x: 562, y: 692 },
    face: 0,
    flip: false,
    crop: { x: 60, y: 615, w: 540, h: 275 },
    teaser: 'Klares Quellwasser plätschert durch die Bambusrinnen bis zum Matschtisch – hier rechnest du mit Litern, Millilitern, Quadern, Oberfläche und dem großen Regenfass!'
  }
];

/** 2.5D Foreground occlusion masks (repainted over walkers when behind them) */
export function buildOcclusionMasks(): {
  tipiRoof: Path2D;
  birchCanopy: Path2D;
  oakCanopy: Path2D;
} {
  // Tipi roof peak so walkers passing behind the tipi tuck cleanly behind its canvas
  const tipiRoof = new Path2D('M 176 295 L 82 486 L 148 504 L 268 474 Z');
  // Bottom-right birch foliage overhanging the eastern path
  const birchCanopy = new Path2D('M 1345 355 Q 1445 280 1585 320 L 1600 615 L 1365 560 Q 1315 470 1345 355 Z');
  // Grand oak treehouse canopy
  const oakCanopy = new Path2D('M 1010 0 L 1465 0 L 1440 210 Q 1245 270 1055 205 Z');
  return { tipiRoof, birchCanopy, oakCanopy };
}

/**
 * Walkable ground mask for the 1600x900 Waldkita clearing.
 * Keeps movement natural across paths and the open central meadow while colliding cleanly with
 * Bauwagen, oak trunk, tipi/fire circle, spring/mud table, workbench, and dynamic picnic table.
 */
export function isWalkable(x: number, y: number, hasPicnicTable: boolean): boolean {
  // Outer forest framing margins
  if (x < 250 || x > 1345 || y < 305 || y > 812) return false;

  // Top forest treeline (except narrow north-west trail and north-east clearing)
  if (y < 365) {
    const nwTrail = x >= 285 && x <= 440 && y >= 315;
    const neClearing = x >= 910 && x <= 1125 && y >= 310;
    if (!nwTrail && !neClearing) return false;
  }

  // Bauwagen footprint (x: 500..878, y: 150..418)
  if (x > 498 && x < 880 && y < 418) return false;

  // Swap table beside Bauwagen (x: 405..498, y: 280..375)
  if (x > 402 && x < 502 && y < 378) return false;

  // Treehouse grand oak trunk & ladder (x: 1122..1360, y: 260..478)
  if (x > 1122 && y < 482) return false;

  // Far-left Tipi + stone campfire circle + stump ring (x < 458, y: 425..628)
  if (x < 458 && y > 425 && y < 628) return false;
  if (x < 355 && y > 385 && y <= 425) return false;

  // Bottom-left spring, bamboo troughs & mud-play table (x < 626, y > 692)
  if (x < 626 && y > 692) return false;
  if (x < 470 && y > 628) return false;

  // Bottom-right workbench, toolbox & birch tree (x > 1222, y > 618)
  if (x > 1222 && y > 618) return false;
  if (x > 1300 && y > 475) return false;

  // Bottom wildflower edge
  if (y > 785 && (x < 640 || x > 1140)) return false;

  // Lio NPC standing gently near Bauwagen steps
  if (Math.hypot(x - LANDMARKS.lioPos.x, y - LANDMARKS.lioPos.y) < 34) return false;

  // Dynamic picnic table on the central meadow (once built in Stage >= 2)
  if (hasPicnicTable && x > 784 && x < 1000 && y > 542 && y < 642) return false;

  return true;
}
