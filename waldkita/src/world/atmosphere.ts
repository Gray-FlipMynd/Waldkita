import type { DaylightMode } from '../types';
import { LANDMARKS, WORLD_H, WORLD_W } from './mapData';

interface FoliageSprig {
  x: number;
  y: number;
  tile: HTMLCanvasElement;
  scale: number;
  phase: number;
  restAngle: number;
  bendFactor: number;
  layer: 'back' | 'front';
}

export class AtmosphereSystem {
  private foliage: FoliageSprig[] = [];
  private shadowCanvas: HTMLCanvasElement;
  private shadowCtx: CanvasRenderingContext2D;
  private pinwheelAngle = 0;

  constructor() {
    this.shadowCanvas = document.createElement('canvas');
    this.shadowCanvas.width = 800;
    this.shadowCanvas.height = 450;
    this.shadowCtx = this.shadowCanvas.getContext('2d')!;
    this.initFoliage();
  }

  /** Expressive multi-harmonic wind wave traveling left-to-right across the clearing */
  gust(t: number, x: number, y: number): number {
    const u = t * 1.45 - x * 0.0028 - y * 0.001;
    return Math.sin(u * 1.6) + 0.55 * Math.sin(u * 2.9 + 0.4) + 0.25 * Math.sin(u * 4.8);
  }

  private paintSprig(kind: 'oak' | 'fern' | 'daisy' | 'grass' | 'birch', toneIdx: number): HTMLCanvasElement {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 72;
    const g = c.getContext('2d')!;
    const cx = 32;
    const baseY = 66;

    const palettes = [
      { ink: '#3d2c1e', dark: '#3e6232', mid: '#729b46', light: '#bed668' },
      { ink: '#392a1d', dark: '#2f5434', mid: '#588948', light: '#a2c96c' },
      { ink: '#47321e', dark: '#5b722c', mid: '#97b548', light: '#e2e67c' }
    ];
    const pal = palettes[toneIdx % palettes.length];
    g.lineCap = 'round';
    g.lineJoin = 'round';

    if (kind === 'oak' || kind === 'birch') {
      // Hand-inked Ghibli watercolor leaf cluster (matches world_map ink linework!)
      g.strokeStyle = pal.ink;
      g.lineWidth = 1.8;
      g.beginPath();
      g.moveTo(cx, baseY);
      g.quadraticCurveTo(cx - 2, baseY - 24, cx + 1, baseY - 46);
      g.stroke();

      const leaves = kind === 'birch'
        ? [[-12, -20, 10, 6], [12, -24, 10, 6], [-10, -37, 9, 5.5], [10, -40, 9, 5.5], [0, -51, 10, 6.5]]
        : [[-14, -22, 12, 7.5], [13, -24, 12, 7.5], [-11, -39, 11, 7], [11, -41, 11, 7], [0, -52, 13, 8]];

      for (const [lx, ly, rx, ry] of leaves) {
        g.save();
        g.translate(cx + lx, baseY + ly);
        g.rotate(lx * 0.045);
        g.fillStyle = pal.mid;
        g.strokeStyle = 'rgba(61, 44, 30, 0.72)';
        g.lineWidth = 1.4;
        g.beginPath();
        g.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.fillStyle = pal.light;
        g.beginPath();
        g.ellipse(-rx * 0.22, -ry * 0.24, rx * 0.52, ry * 0.46, 0, 0, Math.PI * 2);
        g.fill();
        g.restore();
      }
    } else if (kind === 'fern') {
      g.strokeStyle = pal.ink;
      g.lineWidth = 1.9;
      g.beginPath();
      g.moveTo(cx, baseY);
      g.quadraticCurveTo(cx + 4, baseY - 26, cx + 15, baseY - 48);
      g.stroke();
      for (let i = 1; i <= 6; i++) {
        const p = i / 7;
        const px = cx + p * p * 15;
        const py = baseY - p * 48;
        const len = (1 - p * 0.5) * 13;
        g.fillStyle = i > 4 ? pal.light : pal.mid;
        g.strokeStyle = 'rgba(61, 44, 30, 0.55)';
        g.lineWidth = 1;
        g.beginPath();
        g.ellipse(px - len * 0.65, py, len * 0.72, 3.1, -0.4, 0, Math.PI * 2);
        g.ellipse(px + len * 0.65, py + 1, len * 0.72, 3.1, 0.4, 0, Math.PI * 2);
        g.fill();
        g.stroke();
      }
    } else if (kind === 'daisy') {
      g.strokeStyle = pal.dark;
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(cx, baseY);
      g.quadraticCurveTo(cx - 2, baseY - 16, cx, baseY - 30);
      g.stroke();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        g.fillStyle = '#fff9eb';
        g.strokeStyle = 'rgba(72, 54, 36, 0.5)';
        g.lineWidth = 0.9;
        g.beginPath();
        g.ellipse(cx + Math.cos(a) * 5.8, baseY - 31 + Math.sin(a) * 5, 3.8, 2.3, a, 0, Math.PI * 2);
        g.fill();
        g.stroke();
      }
      g.fillStyle = '#f2b830';
      g.beginPath();
      g.arc(cx, baseY - 31, 3.1, 0, Math.PI * 2);
      g.fill();
    } else {
      for (let i = -2; i <= 2; i++) {
        g.strokeStyle = i === 0 ? pal.light : pal.mid;
        g.lineWidth = 2.4;
        g.beginPath();
        g.moveTo(cx + i * 3.5, baseY);
        g.quadraticCurveTo(cx + i * 5.5, baseY - 12, cx + i * 8, baseY - 22 - (2 - Math.abs(i)) * 3.5);
        g.stroke();
      }
    }
    return c;
  }

  private initFoliage(): void {
    let seed = 4219;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };

    const cache = new Map<string, HTMLCanvasElement>();
    const getTile = (kind: 'oak' | 'fern' | 'daisy' | 'grass' | 'birch', tone: number) => {
      const k = `${kind}_${tone}`;
      let tile = cache.get(k);
      if (!tile) {
        tile = this.paintSprig(kind, tone);
        cache.set(k, tile);
      }
      return tile;
    };

    // Keep ONLY natural ground-level meadow grass, wildflowers & ferns (NO pasted-on blobs on painted trees!)
    const zones: Array<[number, number, number, number, number, 'oak' | 'fern' | 'daisy' | 'grass' | 'birch', number, 'back' | 'front']> = [
      // Forest floor ferns around spring & edges
      [140, 645, 110, 42, 12, 'fern', 0.92, 'back'],
      [70, 820, 75, 45, 10, 'fern', 1.0, 'front'],
      [1515, 810, 85, 55, 11, 'fern', 1.0, 'front'],
      // Wildflowers & swaying grass waves across the sunny meadow
      [685, 625, 105, 48, 14, 'daisy', 0.88, 'back'],
      [985, 655, 110, 50, 14, 'daisy', 0.88, 'back'],
      [1135, 825, 130, 42, 16, 'daisy', 0.92, 'back'],
      [855, 535, 215, 105, 34, 'grass', 0.86, 'back'],
      [480, 465, 65, 48, 9, 'grass', 0.82, 'back'],
      [1045, 365, 80, 42, 10, 'grass', 0.84, 'back']
    ];

    for (const [cx, cy, rx, ry, count, kind, scale, layer] of zones) {
      for (let i = 0; i < count; i++) {
        const a = rand() * Math.PI * 2;
        const r = Math.sqrt(rand());
        const x = Math.round(cx + rx * r * Math.cos(a));
        const y = Math.round(cy + ry * r * Math.sin(a));
        const tone = Math.floor(rand() * 3);
        this.foliage.push({
          x,
          y,
          tile: getTile(kind, tone),
          scale: scale * (0.8 + rand() * 0.42),
          phase: rand() * Math.PI * 2,
          restAngle: (rand() - 0.5) * 0.24,
          bendFactor: kind === 'oak' || kind === 'birch' ? 0.24 : 0.34,
          layer
        });
      }
    }
    this.foliage.sort((a, b) => a.y - b.y);
  }

  /** Noticeably gliding dappled tree shadows across the sunlit grass */
  drawWindShadows(ctx: CanvasRenderingContext2D, t: number, daylight: DaylightMode): void {
    const sc = this.shadowCtx;
    sc.clearRect(0, 0, 800, 450);

    const clusters: Array<[number, number, number, number, number]> = [
      [190, 260, 175, 78, 10],
      [540, 440, 170, 72, 9],
      [980, 460, 180, 76, 10],
      [1310, 540, 150, 85, 9],
      [750, 750, 185, 68, 8]
    ];

    sc.fillStyle = daylight === 'evening' ? '#131d33' : '#213a20';
    for (const [ox, oy, rx, ry, count] of clusters) {
      for (let j = 0; j < count; j++) {
        const ang = j * 2.39996;
        const rad = Math.sqrt((j + 0.3) / count);
        let x = ox + rx * rad * Math.cos(ang);
        let y = oy + ry * rad * Math.sin(ang);
        const f = this.gust(t, x, y);
        x += f * 22;
        y += f * 8;
        sc.save();
        sc.translate(x * 0.5, y * 0.5);
        sc.rotate(ang + f * 0.2);
        sc.globalAlpha = 0.32 * (1 - rad * 0.42);
        sc.beginPath();
        sc.ellipse(0, 0, 27 * (1.1 - rad * 0.35), 10.5, 0, 0, Math.PI * 2);
        sc.fill();
        sc.restore();
      }
    }

    ctx.save();
    ctx.globalAlpha = daylight === 'evening' ? 0.22 : 0.38;
    ctx.drawImage(this.shadowCanvas, 0, 0, WORLD_W, WORLD_H);
    ctx.restore();
  }

  /** Visibly swaying hand-inked watercolor foliage & meadow grass */
  drawSwayingFoliage(
    ctx: CanvasRenderingContext2D,
    t: number,
    windEnabled: boolean,
    layer: 'back' | 'front',
    viewLeft: number,
    viewTop: number,
    viewW: number,
    viewH: number
  ): void {
    const wt = windEnabled ? t : 0;
    for (const s of this.foliage) {
      if (s.layer !== layer) continue;
      if (s.x < viewLeft - 72 || s.x > viewLeft + viewW + 72 || s.y < viewTop - 72 || s.y > viewTop + viewH + 72) continue;
      const g = windEnabled ? this.gust(wt, s.x, s.y) : 0;
      const bend = g * s.bendFactor + (windEnabled ? Math.sin(wt * 3.8 + s.phase) * 0.08 : 0);
      const w = 64 * s.scale;
      const h = 72 * s.scale;
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.restAngle + bend);
      ctx.globalAlpha = layer === 'front' ? 0.92 : 0.88;
      ctx.drawImage(s.tile, -w / 2, -h + 5, w, h);
      ctx.restore();
    }
  }

  /** Fluttering triangular bunting flags strung from the tipi to the left forest trees! */
  drawTipiBunting(ctx: CanvasRenderingContext2D, t: number, windEnabled: boolean): void {
    const flags: Array<[number, number, string]> = [
      [25, 421, '#5fa87c'], [52, 419, '#e8765c'], [78, 413, '#f2ca58'], [104, 405, '#6cb2cf'], [130, 394, '#e8765c'],
      [212, 368, '#f2ca58'], [238, 376, '#5fa87c'], [264, 384, '#e8765c'], [290, 391, '#6cb2cf'], [316, 395, '#f2ca58']
    ];
    ctx.save();
    for (let i = 0; i < flags.length; i++) {
      const [fx, fy, col] = flags[i];
      const flutter = windEnabled ? this.gust(t, fx, fy) * 0.34 + Math.sin(t * 7.2 + i * 1.1) * 0.14 : 0;
      ctx.save();
      ctx.translate(fx, fy);
      ctx.rotate(flutter);
      ctx.fillStyle = col;
      ctx.strokeStyle = '#5a3d28';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-7, 0);
      ctx.lineTo(7, 0);
      ctx.lineTo(flutter * 8, 17);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  /** Rotating colorful pinwheel beside the tipi, driven by live wind gust! */
  drawPinwheel(ctx: CanvasRenderingContext2D, t: number, dt: number, windEnabled: boolean): void {
    const { x, y } = LANDMARKS.pinwheelCenter;
    const speed = windEnabled ? 2.4 + Math.max(0, this.gust(t, x, y) + 1.2) * 2.8 : 0;
    this.pinwheelAngle += dt * speed;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(this.pinwheelAngle);
    const cols = ['#e6725c', '#f5cb5c', '#5fa87c', '#6fb0cf'];
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.fillStyle = cols[i];
      ctx.strokeStyle = '#5a3d28';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(13, -4);
      ctx.quadraticCurveTo(18, 6, 4, 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = '#fff5d6';
    ctx.beginPath();
    ctx.arc(0, 0, 3.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  /** Rising watercolor smoke puffs from the Bauwagen chimney */
  drawChimneySmoke(ctx: CanvasRenderingContext2D, t: number, windEnabled: boolean): void {
    const { x, y } = LANDMARKS.chimneyTip;
    ctx.save();
    for (let i = 0; i < 7; i++) {
      const p = (t * 0.28 + i / 7) % 1;
      const drift = windEnabled ? (28 + this.gust(t, x, y) * 18) * p : 12 * p;
      const px = x + drift + Math.sin(p * 6 + i) * 7;
      const py = y - p * 92;
      const rad = 8 + p * 20;
      const alpha = Math.sin(p * Math.PI) * 0.42;
      ctx.fillStyle = `rgba(255, 251, 242, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(px, py, rad, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  /**
   * Fully animated forest spring: waterfall + BOTH bamboo troughs +
   * continuously flowing curved forest brook/stream + foam + sunlit water sparkles!
   */
  drawSpringWater(ctx: CanvasRenderingContext2D, t: number): void {
    ctx.save();
    ctx.lineCap = 'round';

    // 1. Waterfall cascade down the mossy rocks (148, 704 -> 174, 774)
    for (let i = 0; i < 8; i++) {
      const p = (t * 1.65 + i / 8) % 1;
      const wx = 145 + (i % 4) * 7 + Math.sin(t * 6 + i) * 2.2;
      const wy = 702 + p * 70;
      ctx.strokeStyle = `rgba(242, 253, 255, ${(Math.sin(p * Math.PI) * 0.85).toFixed(2)})`;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(wx, wy);
      ctx.lineTo(wx + 3, wy + 13);
      ctx.stroke();
    }

    // 2. Bubbling white foam where waterfall & bamboo trough splash into the pool!
    const splashPoints: Array<[number, number, number]> = [[172, 774, 15], [270, 778, 12]];
    for (const [sx, sy, rad] of splashPoints) {
      for (let i = 0; i < 4; i++) {
        const p = (t * 1.2 + i * 0.25) % 1;
        ctx.strokeStyle = `rgba(248, 254, 255, ${((1 - p) * 0.78).toFixed(2)})`;
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.ellipse(sx + Math.sin(t * 4 + i) * 3, sy, 3 + p * rad, 1.8 + p * rad * 0.45, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // 3. Upper bamboo trough (230, 677 -> 352, 718)
    for (let i = 0; i < 5; i++) {
      const p = (t * 0.95 + i / 5) % 1;
      const rx = 230 + p * 122;
      const ry = 677 + p * 40;
      ctx.strokeStyle = `rgba(232, 252, 255, ${(Math.sin(p * Math.PI) * 0.82).toFixed(2)})`;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx + 13, ry + 4.5);
      ctx.stroke();
    }

    // 4. Lower bamboo trough pouring into the brook (468, 706 -> 274, 776)
    for (let i = 0; i < 6; i++) {
      const p = (t * 1.05 + i / 6) % 1;
      const rx = 468 - p * 194;
      const ry = 706 + p * 70;
      ctx.strokeStyle = `rgba(232, 252, 255, ${(Math.sin(p * Math.PI) * 0.88).toFixed(2)})`;
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 15, ry + 5.5);
      ctx.stroke();
    }

    // 5. CONTINUOUSLY FLOWING STREAM/BROOK CURVE: (148, 778) -> (235, 816) -> (318, 862) -> (385, 898)!
    const brookSample = (u: number, lane: number): [number, number] => {
      // Smooth cubic curve following the painted turquoise brook in world_map.webp
      const bx = 148 + u * 238 + Math.sin(u * Math.PI * 1.5) * 14 + lane * 14;
      const by = 774 + u * 124 + Math.cos(u * Math.PI) * 6 - lane * 9;
      return [bx, by];
    };

    // Flowing turquoise-white current ribbons moving downstream!
    for (let lane = -1; lane <= 1; lane++) {
      for (let i = 0; i < 7; i++) {
        const u0 = (t * 0.42 + i / 7 + (lane + 1) * 0.08) % 1;
        const u1 = Math.min(0.99, u0 + 0.11);
        if (u1 <= u0 + 0.02) continue;
        const [x0, y0] = brookSample(u0, lane);
        const [x1, y1] = brookSample(u1, lane);
        const alpha = Math.sin(u0 * Math.PI) * (lane === 0 ? 0.72 : 0.48);
        ctx.strokeStyle = lane === 0
          ? `rgba(242, 253, 255, ${alpha.toFixed(2)})`
          : `rgba(176, 234, 245, ${alpha.toFixed(2)})`;
        ctx.lineWidth = lane === 0 ? 2.6 : 3.4;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.quadraticCurveTo((x0 + x1) / 2 + Math.sin(t * 5 + i) * 2.5, (y0 + y1) / 2 - 2, x1, y1);
        ctx.stroke();
      }
    }

    // Shimmering sunlight glints drifting down the brook
    for (let i = 0; i < 9; i++) {
      const u = (t * 0.36 + i * 0.117) % 1;
      const lane = ((i % 3) - 1) * 0.7;
      const [gx, gy] = brookSample(u, lane);
      const twinkle = Math.max(0, Math.sin(t * 7 + i * 2.3)) * Math.sin(u * Math.PI);
      if (twinkle < 0.2) continue;
      ctx.fillStyle = `rgba(255, 255, 244, ${(twinkle * 0.9).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(gx, gy, 2.2 * twinkle, 0, Math.PI * 2);
      ctx.fill();
    }

    // 6. Gentle ripple inside the wooden mud-table washbasin (494, 714)
    const bp = (t * 0.8) % 1;
    ctx.strokeStyle = `rgba(238, 252, 255, ${((1 - bp) * 0.6).toFixed(2)})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(494, 714, 3 + bp * 12, 1.5 + bp * 5, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  }

  /**
   * Native animated campfire dancing directly INSIDE the existing stone ring at (312, 524) —
   * NO double stone ring, NO static cutout! Soft organic watercolor flames + warm glow + rising sparks!
   */
  drawCampfire(ctx: CanvasRenderingContext2D, t: number, daylight: DaylightMode, festive: boolean): void {
    const { x, y } = LANDMARKS.campfireCenter;
    const flick = Math.sin(t * 10.5) * 0.1 + Math.sin(t * 16.7) * 0.06;
    const boost = daylight === 'evening' ? 1.28 : (festive ? 1.12 : 0.96);

    ctx.save();
    // 1. Warm flickering firelight cast onto the surrounding painted stones & tree stumps
    const glowR = (daylight === 'evening' ? 155 : (festive ? 96 : 78)) * (1 + flick * 0.4);
    const grad = ctx.createRadialGradient(x, y - 4, 4, x, y - 4, glowR);
    grad.addColorStop(0, `rgba(255, 206, 98, ${(daylight === 'evening' ? 0.65 : 0.32).toFixed(2)})`);
    grad.addColorStop(0.5, `rgba(245, 134, 46, ${(daylight === 'evening' ? 0.28 : 0.1).toFixed(2)})`);
    grad.addColorStop(1, 'rgba(245, 132, 48, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y - 4, glowR, 0, Math.PI * 2);
    ctx.fill();

    // 2. Soft dark ember core masking the small static painted tips inside the existing stone ring
    ctx.fillStyle = 'rgba(72, 34, 16, 0.72)';
    ctx.beginPath();
    ctx.ellipse(x, y + 3, 19, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // 3. Organic curving watercolor flame wisps (soft curling S-curves, NOT stiff triangles!)
    const drawWisp = (ox: number, baseW: number, h: number, col: string, spd: number, ph: number) => {
      const sway1 = Math.sin(t * spd + ph) * 5.5;
      const sway2 = Math.cos(t * (spd * 0.78) + ph) * 4.5;
      const curH = h * boost * (0.88 + 0.18 * Math.sin(t * (spd * 1.2) + ph));
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(x + ox - baseW, y + 3);
      ctx.bezierCurveTo(
        x + ox - baseW * 1.1 + sway2 * 0.4, y - curH * 0.35,
        x + ox - baseW * 0.3 + sway1, y - curH * 0.75,
        x + ox + sway1 * 1.2, y - curH
      );
      ctx.bezierCurveTo(
        x + ox + baseW * 0.4 + sway2, y - curH * 0.68,
        x + ox + baseW * 1.05, y - curH * 0.3,
        x + ox + baseW, y + 3
      );
      ctx.closePath();
      ctx.fill();
    };

    drawWisp(-7, 10, 24, 'rgba(226, 86, 32, 0.84)', 7.2, 0.2);
    drawWisp(7, 9.5, 22, 'rgba(235, 98, 34, 0.80)', 8.1, 1.9);
    drawWisp(0, 12, 31, 'rgba(248, 152, 40, 0.90)', 6.6, 1.1);
    drawWisp(-2, 7.5, 22, 'rgba(255, 206, 72, 0.92)', 8.9, 2.7);
    drawWisp(1, 5.5, 16, 'rgba(255, 244, 172, 0.95)', 10.4, 0.6);

    // 4. Delicate curling smoke wisps & rising glowing ember sparks
    for (let i = 0; i < 4; i++) {
      const p = (t * 0.32 + i * 0.25) % 1;
      const sx = x + Math.sin(p * 6 + i) * 9 + p * 16;
      const sy = y - 24 - p * 54;
      ctx.fillStyle = `rgba(240, 232, 220, ${(Math.sin(p * Math.PI) * 0.22).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, 6 + p * 11, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 10; i++) {
      const p = (t * 0.6 + i * 0.113) % 1;
      const ex = x + Math.sin(p * 9 + i * 2.1) * 16 + p * 12;
      const ey = y - 16 - p * 74;
      const a = Math.sin(p * Math.PI) * 0.95;
      ctx.fillStyle = i % 2 === 0 ? `rgba(255, 236, 138, ${a.toFixed(2)})` : `rgba(255, 138, 48, ${a.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(ex, ey, 2.1 * (1 - p * 0.35), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  /**
   * Unmistakable Ghibli wind: translucent swirling breeze-streak ribbons +
   * crisp hand-inked tumbling watercolor leaves with ground shadows + golden pollen!
   */
  drawBreezeParticles(ctx: CanvasRenderingContext2D, t: number, windEnabled: boolean, daylight: DaylightMode): void {
    if (!windEnabled) return;
    ctx.save();

    // 1. Translucent Ghibli wind-streak ribbons sweeping across the clearing!
    for (let i = 0; i < 4; i++) {
      const p = (t * 0.22 + i * 0.27) % 1;
      const startX = 100 + p * 1250;
      const baseY = 260 + i * 135 + Math.sin(t * 1.4 + i * 2) * 28;
      const alpha = Math.sin(p * Math.PI) * (daylight === 'evening' ? 0.18 : 0.32);
      if (alpha < 0.03) continue;
      ctx.strokeStyle = `rgba(255, 252, 236, ${alpha.toFixed(2)})`;
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(startX - 95, baseY + 12);
      ctx.bezierCurveTo(
        startX - 45, baseY - 14,
        startX + 18, baseY + 14,
        startX + 68, baseY - 8
      );
      ctx.stroke();
    }

    // 2. Floating golden forest pollen
    const moteCol = daylight === 'evening' ? '255, 232, 130' : '255, 248, 198';
    for (let i = 0; i < 28; i++) {
      const mx = 80 + ((i * 257 + t * 32) % 1440);
      const my = 180 + ((i * 127) % 620) + Math.sin(t * 1.6 + i) * 18;
      const alpha = 0.35 + 0.45 * Math.abs(Math.sin(t * 1.8 + i * 1.7));
      ctx.fillStyle = `rgba(${moteCol}, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(mx, my, i % 3 === 0 ? 3.0 : 1.9, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Crisp hand-inked tumbling watercolor leaves sailing across the clearing!
    const leafCols = ['#8cb844', '#dfb944', '#e38748', '#6da34e', '#f0cf5e'];
    for (let i = 0; i < 18; i++) {
      const p = (t * 0.11 + i * 0.061) % 1;
      const lx = 80 + p * 1440 + Math.sin(p * 11 + i * 1.3) * 34;
      const ly = 160 + (i % 6) * 105 + p * 165 + Math.cos(p * 9 + i * 1.7) * 32;
      const a = Math.min(1, p * 7, (1 - p) * 7) * 0.94;

      // Ground shadow
      ctx.save();
      ctx.globalAlpha = a * 0.24;
      ctx.fillStyle = '#2a2214';
      ctx.beginPath();
      ctx.ellipse(lx - 5, ly + 44, 8, 3, 0, 0, Math.PI * 2);
      ctx.fill();

      // Tumbling painted leaf with midrib vein
      ctx.globalAlpha = a;
      ctx.translate(lx, ly);
      ctx.rotate(Math.sin(p * 14 + i) * 1.25);
      const flipScale = 0.45 + 0.55 * Math.abs(Math.cos(p * 18 + i));
      ctx.scale(1, flipScale);
      ctx.fillStyle = leafCols[i % leafCols.length];
      ctx.strokeStyle = '#47311e';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(-10, 0);
      ctx.quadraticCurveTo(0, -7, 10, 0);
      ctx.quadraticCurveTo(0, 7, -10, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-8, 0);
      ctx.lineTo(8, 0);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  /** Golden Ghibli sunbeams + warm twilight evening lantern glow & fireflies! */
  drawDaylightLighting(ctx: CanvasRenderingContext2D, t: number, daylight: DaylightMode, hasAwning: boolean): void {
    ctx.save();
    if (daylight === 'day' || daylight === 'golden') {
      const baseAlpha = daylight === 'golden' ? 0.14 : 0.085;
      const shafts = [
        { x: 260, w: 120, ph: 0 },
        { x: 640, w: 175, ph: 1.4 },
        { x: 1020, w: 155, ph: 2.8 }
      ];
      for (const s of shafts) {
        const pulse = baseAlpha * (0.75 + 0.25 * Math.sin(t * 0.6 + s.ph));
        const g = ctx.createLinearGradient(s.x, 0, s.x + 260, 740);
        g.addColorStop(0, `rgba(255, 240, 178, ${pulse.toFixed(3)})`);
        g.addColorStop(0.65, `rgba(255, 224, 140, ${(pulse * 0.45).toFixed(3)})`);
        g.addColorStop(1, 'rgba(255, 220, 130, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(s.x, 0);
        ctx.lineTo(s.x + s.w, 0);
        ctx.lineTo(s.x + s.w + 290, 780);
        ctx.lineTo(s.x + 210, 780);
        ctx.closePath();
        ctx.fill();
      }
      // Soft breathing sunlit leaf-dapple shimmer directly over the painted tree canopies (100% native watercolor feel!)
      const canopyGlows: Array<[number, number, number, number]> = [
        [150, 95, 95, 0.2], [480, 70, 75, 1.3], [1220, 95, 125, 2.4], [1470, 440, 88, 3.5]
      ];
      for (const [gx, gy, gr, ph] of canopyGlows) {
        const a = (daylight === 'golden' ? 0.16 : 0.11) * (0.55 + 0.45 * Math.sin(t * 1.3 + ph));
        const cg = ctx.createRadialGradient(gx + Math.sin(t * 0.9 + ph) * 10, gy, 8, gx, gy, gr);
        cg.addColorStop(0, `rgba(255, 246, 178, ${a.toFixed(3)})`);
        cg.addColorStop(1, 'rgba(255, 246, 178, 0)');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(gx, gy, gr, 0, Math.PI * 2);
        ctx.fill();
      }
      if (daylight === 'golden') {
        ctx.fillStyle = 'rgba(235, 152, 58, 0.11)';
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);
      }
    } else {
      ctx.fillStyle = 'rgba(22, 34, 62, 0.38)';
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);

      for (const win of LANDMARKS.bauwagenWindows) {
        const cx = win.x + win.w / 2;
        const cy = win.y + win.h / 2;
        const wg = ctx.createRadialGradient(cx, cy, 4, cx, cy, 68);
        wg.addColorStop(0, 'rgba(255, 222, 128, 0.72)');
        wg.addColorStop(0.5, 'rgba(255, 178, 72, 0.24)');
        wg.addColorStop(1, 'rgba(255, 178, 72, 0)');
        ctx.fillStyle = wg;
        ctx.beginPath();
        ctx.arc(cx, cy, 68, 0, Math.PI * 2);
        ctx.fill();
      }

      if (hasAwning) {
        const { x, y } = LANDMARKS.awningCenter;
        for (let i = -2; i <= 2; i++) {
          const lx = x + i * 42;
          const ly = y - 22 + Math.abs(i) * 4;
          const lg = ctx.createRadialGradient(lx, ly, 2, lx, ly, 42);
          lg.addColorStop(0, 'rgba(255, 232, 145, 0.78)');
          lg.addColorStop(0.5, 'rgba(255, 190, 80, 0.22)');
          lg.addColorStop(1, 'rgba(255, 190, 80, 0)');
          ctx.fillStyle = lg;
          ctx.beginPath();
          ctx.arc(lx, ly, 42, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      for (let i = 0; i < 20; i++) {
        const fx = 140 + ((i * 211) % 1300) + Math.sin(t * 0.9 + i * 2.1) * 32;
        const fy = 420 + ((i * 97) % 380) + Math.cos(t * 1.1 + i * 1.5) * 18;
        const glow = Math.max(0, Math.sin(t * 2.4 + i * 1.9));
        if (glow < 0.08) continue;
        const fg = ctx.createRadialGradient(fx, fy, 1, fx, fy, 14 * glow);
        fg.addColorStop(0, `rgba(255, 248, 165, ${(0.95 * glow).toFixed(2)})`);
        fg.addColorStop(1, 'rgba(255, 224, 90, 0)');
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.arc(fx, fy, 14 * glow, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }
}
