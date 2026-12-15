import type { AwningTheme, ChapterId, SaveState, SpriteRect, WorldZone } from '../types';
import { playSfx } from '../core/audio';
import { CHAPTER_GUIDES, getRecommendedNext } from '../core/progression';
import { AtmosphereSystem } from './atmosphere';
import {
  ACTOR_RECTS, CH02_PROP_RECTS, CH03_PROP_RECTS, CH04_PROP_RECTS, CH05_PROP_RECTS, CH06_PROP_RECTS, KID_RECTS, LANDMARKS, PROP_RECTS, WORLD_H, WORLD_W, WORLD_ZONES,
  buildOcclusionMasks, isWalkable
} from './mapData';
import { type GridPoint, findPath } from './pathfinder';

export interface WorldEngineCallbacks {
  onZoneArrived: (zone: WorldZone, preferredChapter?: ChapterId) => void;
  onSaveRequested: () => void;
  isModalOpen: () => boolean;
  onPanBanner?: (msg: string | null) => void;
}

interface Sparkle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  col: string;
}

export class WorldEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private st: SaveState;
  private cb: WorldEngineCallbacks;
  private atmo = new AtmosphereSystem();
  private masks = buildOcclusionMasks();

  private worldImg = new Image();
  private actorsImg = new Image();
  private propsImg = new Image();
  private kidsImg = new Image();
  private ch02PropsImg = new Image();
  private ch03PropsImg = new Image();
  private ch04PropsImg = new Image();
  private ch05PropsImg = new Image();
  private ch06PropsImg = new Image();
  public ready = false;

  // Viewport & smooth camera
  private viewW = 0;
  private viewH = 0;
  private scale = 1;
  private camX = 760;
  private camY = 480;
  private left = 0;
  private top = 0;
  private focusClearing = false;
  private panTarget: { x: number; y: number } | null = null;
  private panTimer = 0;

  // Player state
  private face: 0 | 1 | 2 = 1;
  private flip = false;
  private travel = 0;
  private walking = false;
  private path: GridPoint[] = [];
  private arrivalAction: (() => void) | null = null;
  private keys = new Set<string>();

  // Autonomous cozy Waldfuchs Fips living independently on the clearing (NEVER stalks player!)
  private fipsSpots: Array<{ x: number; y: number }> = [
    { x: 540, y: 540 }, // sunny meadow flowers
    { x: 468, y: 570 }, // warming near Morgenkreis fire
    { x: 655, y: 665 }, // watching the daisies & forest spring
    { x: 1030, y: 475 }, // exploring near the grand oak
    { x: 760, y: 465 }  // visiting Lio near Bauwagen
  ];
  private fips = {
    x: 540,
    y: 540,
    targetX: 540,
    targetY: 540,
    spotIdx: 0,
    flip: false,
    running: false,
    hop: 0,
    restTimer: 5.5
  };
  private propDataCache = new Map<string, string>();
  private sparkles: Sparkle[] = [];

  private rafId = 0;
  private lastSec = 0;
  private lastModalFrame = -Infinity;

  constructor(canvas: HTMLCanvasElement, st: SaveState, cb: WorldEngineCallbacks) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.st = st;
    this.cb = cb;

    this.camX = st.player.x + 90;
    this.camY = st.player.y - 30;

    this.resize();
    window.addEventListener('resize', () => this.resize());
    this.bindInput();
  }

  /** Extract a crisp real watercolor prop from props.webp as DataURL for NotebookDialog workbenches! */
  public getPropImage(key: keyof typeof PROP_RECTS): string {
    const cached = this.propDataCache.get(key);
    if (cached) return cached;
    if (!this.ready) return '';
    const r = PROP_RECTS[key];
    const c = document.createElement('canvas');
    c.width = r.w;
    c.height = r.h;
    c.getContext('2d')!.drawImage(this.propsImg, r.x, r.y, r.w, r.h, 0, 0, r.w, r.h);
    const url = c.toDataURL('image/png');
    this.propDataCache.set(key, url);
    return url;
  }

  async loadAssets(assetUrls?: { world?: string; actors?: string; props?: string; kids?: string; ch02_props?: string; ch03_props?: string; ch04_props?: string; ch05_props?: string; ch06_props?: string }): Promise<void> {
    this.worldImg.src = assetUrls?.world || './assets/world_map.webp';
    this.actorsImg.src = assetUrls?.actors || './assets/actors.webp';
    this.propsImg.src = assetUrls?.props || './assets/props.webp';
    this.kidsImg.src = assetUrls?.kids || './assets/kids.webp';
    this.ch02PropsImg.src = assetUrls?.ch02_props || './assets/ch02_props.webp';
    this.ch03PropsImg.src = assetUrls?.ch03_props || './assets/ch03_props.webp';
    this.ch04PropsImg.src = assetUrls?.ch04_props || './assets/ch04_props.webp';
    this.ch05PropsImg.src = assetUrls?.ch05_props || './assets/ch05_props.webp';
    this.ch06PropsImg.src = assetUrls?.ch06_props || './assets/ch06_props.webp';
    await Promise.all([
      this.worldImg.decode(),
      this.actorsImg.decode(),
      this.propsImg.decode(),
      this.kidsImg.decode(),
      this.ch02PropsImg.decode(),
      this.ch03PropsImg.decode(),
      this.ch04PropsImg.decode(),
      this.ch05PropsImg.decode(),
      this.ch06PropsImg.decode()
    ]);
    this.ready = true;
    this.startLoop();
  }

  public setState(next: SaveState): void {
    this.st = next;
    this.path = [];
    this.arrivalAction = null;
    this.focusClearing = false;
    this.clearCameraPan();
    this.face = 1;
    this.flip = false;
    this.fips.x = this.fipsSpots[0].x;
    this.fips.y = this.fipsSpots[0].y;
    this.fips.targetX = this.fipsSpots[0].x;
    this.fips.targetY = this.fipsSpots[0].y;
    this.fips.restTimer = 5.5;
  }

  public stopWalking(): void {
    this.keys.clear();
    this.path = [];
    this.arrivalAction = null;
    this.walking = false;
  }

  public focusOnClearing(on: boolean): void {
    this.focusClearing = on;
  }

  private clearCameraPan(): void {
    if (this.panTarget || this.panTimer > 0) {
      this.panTarget = null;
      this.panTimer = 0;
      this.cb.onPanBanner?.(null);
    }
  }

  public celebrate(worldX = this.st.player.x, worldY = this.st.player.y - 45): void {
    this.fips.hop = 1.0;
    playSfx('fox');
    const cols = ['#f7cf62', '#8fd48a', '#f2956b', '#fff6d1'];
    for (let i = 0; i < 18; i++) {
      const a = (Math.PI * 2 * i) / 18 + Math.random() * 0.3;
      const spd = 45 + Math.random() * 75;
      this.sparkles.push({
        x: worldX,
        y: worldY,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 45,
        life: 1.0,
        col: cols[i % cols.length]
      });
    }
  }

  public walkToZone(zoneId: string, openOnArrive = true, preferredChapter?: ChapterId): void {
    const z = WORLD_ZONES.find(item => item.id === zoneId);
    if (!z) return;
    this.routeTo(z.stand.x, z.stand.y, () => {
      this.face = z.face;
      this.flip = z.flip;
      if (openOnArrive) this.cb.onZoneArrived(z, preferredChapter);
    });
  }

  /** Walk smoothly along the clearing path to a chapter's station (or open immediately if already standing right next to it). */
  public walkToChapter(chapterId: ChapterId, withCameraPeek = false): void {
    const guide = CHAPTER_GUIDES[chapterId];
    if (!guide) return;
    const z = WORLD_ZONES.find(item => item.id === guide.zoneId);
    if (!z) return;
    this.st.activeChapter = chapterId;

    // Guide Waldfuchs Fips naturally toward the target station too
    this.fips.targetX = guide.fipsSpot.x;
    this.fips.targetY = guide.fipsSpot.y;
    this.fips.restTimer = 14;

    if (withCameraPeek) {
      this.panTarget = { ...guide.cameraFocus };
      this.panTimer = 1.5;
      this.cb.onPanBanner?.(guide.bannerText);
      this.celebrate(guide.cameraFocus.x, guide.cameraFocus.y - 10);
    }

    const dist = Math.hypot(this.st.player.x - z.stand.x, this.st.player.y - z.stand.y);
    if (dist < 48 && !withCameraPeek) {
      this.face = z.face;
      this.flip = z.flip;
      this.cb.onZoneArrived(z, chapterId);
      return;
    }

    this.walkToZone(guide.zoneId, true, chapterId);
  }

  public routeTo(targetX: number, targetY: number, onArrive?: () => void): void {
    this.focusClearing = false;
    this.keys.clear();
    this.arrivalAction = onArrive || null;
    const hasTable = this.st.ch01.clearingStage >= 2;
    this.path = findPath(this.st.player.x, this.st.player.y, targetX, targetY, hasTable);
    if (this.path.length === 0) {
      this.finishArrival();
    }
  }

  private finishArrival(): void {
    this.clearCameraPan();
    this.cb.onSaveRequested();
    const fn = this.arrivalAction;
    this.arrivalAction = null;
    if (fn) fn();
  }

  public isWindActive(): boolean {
    return Boolean(this.st.windEnabled);
  }

  private resize(): void {
    this.viewW = this.canvas.clientWidth || window.innerWidth;
    this.viewH = this.canvas.clientHeight || window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(this.viewW * dpr);
    this.canvas.height = Math.round(this.viewH * dpr);
    // Cover-scale cleanly on mobile portrait & wide desktop without black bars!
    this.scale = Math.max(
      this.viewW / WORLD_W,
      this.viewH / WORLD_H,
      Math.min(this.viewW / 1180, this.viewH / 680)
    );
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  private bindInput(): void {
    const moveMap: Record<string, [number, number]> = {
      arrowup: [0, -1], w: [0, -1],
      arrowdown: [0, 1], s: [0, 1],
      arrowleft: [-1, 0], a: [-1, 0],
      arrowright: [1, 0], d: [1, 0]
    };

    this.canvas.addEventListener('pointerdown', e => {
      if (!this.ready || this.cb.isModalOpen()) return;
      this.clearCameraPan();
      const wx = this.left + e.clientX / this.scale;
      const wy = this.top + e.clientY / this.scale;

      // Tapping Fips the fox cub gives a joyful little hop!
      if (Math.hypot(wx - this.fips.x, wy - (this.fips.y - 28)) < 38) {
        this.celebrate(this.fips.x, this.fips.y - 34);
        return;
      }

      // Tapping waiting Mia (Ch2) or Ben (Ch3) walks directly to their station!
      const rec = getRecommendedNext(this.st);
      if (rec?.waitingKid && Math.hypot(wx - rec.waitingKid.x, wy - (rec.waitingKid.y - 44)) < 46) {
        playSfx('tap');
        this.walkToChapter(rec.chapterId, false);
        return;
      }

      // Tapping Lio or the central picnic clearing triggers Chapter 1 (Bauwagen)!
      const hitLio = Math.hypot(wx - LANDMARKS.lioPos.x, wy - (LANDMARKS.lioPos.y - 42)) < 44;
      const hitPicnic = this.st.ch01.clearingStage >= 1 &&
        wx >= 760 && wx <= 1025 && wy >= 460 && wy <= 665;
      if (hitLio || hitPicnic) {
        playSfx('tap');
        this.walkToZone('bauwagen', true);
        return;
      }

      // Check all 6 world station hitboxes
      const hitZone = WORLD_ZONES.find(
        z => wx >= z.hit.x && wx <= z.hit.x + z.hit.w && wy >= z.hit.y && wy <= z.hit.y + z.hit.h
      );
      if (hitZone) {
        playSfx('tap');
        this.walkToZone(hitZone.id, true);
      } else {
        this.routeTo(wx, wy);
      }
    });

    window.addEventListener('keydown', e => {
      if (!this.ready || this.cb.isModalOpen() || e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (moveMap[k]) {
        e.preventDefault();
        this.clearCameraPan();
        this.path = [];
        this.arrivalAction = null;
        this.focusClearing = false;
        this.keys.add(k);
      } else if (k === 'e' && !e.repeat) {
        let best = WORLD_ZONES[0];
        let bestD = Infinity;
        for (const z of WORLD_ZONES) {
          const d = Math.hypot(this.st.player.x - z.stand.x, this.st.player.y - z.stand.y);
          if (d < bestD) { bestD = d; best = z; }
        }
        this.walkToZone(best.id, true);
      }
    });

    window.addEventListener('keyup', e => {
      const k = e.key.toLowerCase();
      if (this.keys.delete(k) && this.keys.size === 0) {
        this.cb.onSaveRequested();
      }
    });

    window.addEventListener('blur', () => {
      this.keys.clear();
      this.cb.onSaveRequested();
    });
  }

  /** Public step for automated route/physics testing */
  public stepPhysics(dt: number): void {
    this.walking = false;
    if (this.cb.isModalOpen()) return;

    if (this.panTimer > 0) {
      this.panTimer = Math.max(0, this.panTimer - dt);
      if (this.panTimer === 0) {
        this.clearCameraPan();
      }
    }

    const moveMap: Record<string, [number, number]> = {
      arrowup: [0, -1], w: [0, -1],
      arrowdown: [0, 1], s: [0, 1],
      arrowleft: [-1, 0], a: [-1, 0],
      arrowright: [1, 0], d: [1, 0]
    };

    let dx = 0;
    let dy = 0;
    if (this.keys.size > 0) {
      for (const k of this.keys) {
        const v = moveMap[k];
        if (v) { dx += v[0]; dy += v[1]; }
      }
    } else if (this.path.length > 0) {
      const next = this.path[this.path.length - 1];
      dx = next.x - this.st.player.x;
      dy = next.y - this.st.player.y;
    }

    const len = Math.hypot(dx, dy);
    const hasTable = this.st.ch01.clearingStage >= 2;
    if (len > 0.001) {
      const speed = 248;
      const step = this.keys.size > 0 ? dt * speed : Math.min(len, dt * speed);
      const nx = this.st.player.x + (dx / len) * step;
      const ny = this.st.player.y + (dy / len) * step;

      if (isWalkable(nx, ny, hasTable) || (this.path.length > 0 && isWalkable(this.path[this.path.length - 1].x, this.path[this.path.length - 1].y, hasTable))) {
        this.st.player.x = nx;
        this.st.player.y = ny;
        this.travel += step;
        this.walking = true;
      } else if (this.path.length > 0) {
        this.path = [];
        this.arrivalAction = null;
      }

      this.face = Math.abs(dx) >= Math.abs(dy) - 0.02 ? 1 : (dy > 0 ? 0 : 2);
      this.flip = this.face === 1 && dx < 0;

      if (this.path.length > 0 && len <= step + 0.5) {
        this.path.pop();
        if (this.path.length === 0) this.finishArrival();
      }
    }

    // Calm, independent Waldfuchs Fips: gently guides near the next open Festwoche station without ever stalking the player!
    const fx = this.fips.targetX - this.fips.x;
    const fy = this.fips.targetY - this.fips.y;
    const fDist = Math.hypot(fx, fy);
    if (fDist > 8) {
      const fStep = Math.min(fDist, dt * 88);
      this.fips.x += (fx / fDist) * fStep;
      this.fips.y += (fy / fDist) * fStep;
      this.fips.flip = fx < -1;
      this.fips.running = true;
    } else {
      this.fips.running = false;
      this.fips.restTimer -= dt;
      const playerDist = Math.hypot(this.st.player.x - this.fips.x, this.st.player.y - this.fips.y);
      if (playerDist < 120) {
        this.fips.flip = this.st.player.x < this.fips.x;
      }
      if (this.fips.restTimer <= 0) {
        const rec = getRecommendedNext(this.st);
        const guideSpot = rec?.fipsSpot;
        const farFromGuide = guideSpot && Math.hypot(this.fips.x - guideSpot.x, this.fips.y - guideSpot.y) > 42;
        if (guideSpot && farFromGuide) {
          this.fips.targetX = guideSpot.x;
          this.fips.targetY = guideSpot.y;
          this.fips.restTimer = 13.5;
        } else {
          this.fips.spotIdx = (this.fips.spotIdx + 1) % this.fipsSpots.length;
          const spot = this.fipsSpots[this.fips.spotIdx];
          this.fips.targetX = spot.x;
          this.fips.targetY = spot.y;
          this.fips.restTimer = 8.0 + (this.fips.spotIdx % 3) * 2.5;
        }
      }
    }

    if (this.fips.hop > 0) {
      this.fips.hop = Math.max(0, this.fips.hop - dt * 1.9);
    }

    // Update celebration sparkles
    this.sparkles = this.sparkles.filter(p => {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 120 * dt;
      p.life -= dt * 1.15;
      return p.life > 0;
    });
  }

  private drawRectSprite(
    ctx: CanvasRenderingContext2D,
    img: HTMLImageElement,
    r: SpriteRect,
    x: number,
    bottomY: number,
    targetH: number,
    flipX = false,
    filter?: string
  ): void {
    const drawW = (r.w / r.h) * targetH;
    ctx.save();
    ctx.translate(x, bottomY);
    if (flipX) ctx.scale(-1, 1);
    if (filter) ctx.filter = filter;
    ctx.drawImage(img, r.x, r.y, r.w, r.h, -drawW / 2, -targetH, drawW, targetH);
    ctx.restore();
  }

  private awningFilter(theme: AwningTheme): string | undefined {
    if (theme === 'honey') return 'hue-rotate(-58deg) saturate(1.35) brightness(1.04)';
    if (theme === 'berry') return 'hue-rotate(195deg) saturate(1.25) brightness(0.98)';
    return undefined;
  }

  /** Render the 8-stage progressive Bauwagen clearing setup into any canvas context */
  private drawClearingProps(ctx: CanvasRenderingContext2D, t: number): void {
    const stage = this.st.ch01.clearingStage;
    const { x: px, y: py } = LANDMARKS.picnicCenter;

    // Stage 3+: Colorful fabric bunting strung from Bauwagen toward oak tree
    if (stage >= 3) {
      const sway = this.isWindActive() ? Math.sin(t * 2.4) * 3 : 0;
      ctx.save();
      ctx.translate(988, 294 + sway * 0.4);
      ctx.rotate(0.08 + sway * 0.005);
      const r = KID_RECTS.bunting;
      ctx.drawImage(this.kidsImg, r.x, r.y, r.w, r.h, -135, -35, 270, 95);
      ctx.restore();
    }

    // Stage 6+: Neat row of kids' forest hiking backpacks beside the Bauwagen
    if (stage >= 6) {
      const hues = [undefined, 'hue-rotate(95deg)', 'hue-rotate(-85deg)'];
      hues.forEach((flt, idx) => {
        this.drawRectSprite(ctx, this.propsImg, PROP_RECTS.backpack, 540 + idx * 34, 444 + (idx % 2) * 4, 46, false, flt);
      });
    }

    // Stage 2..6: Empty wooden picnic table; Stage 7..8: Festively set gingham table!
    if (stage >= 2) {
      const tableRect = stage >= 7 ? PROP_RECTS.table_set : PROP_RECTS.table_empty;
      // Soft ground shadow under picnic table
      ctx.fillStyle = 'rgba(38, 48, 30, 0.24)';
      ctx.beginPath();
      ctx.ellipse(px, py + 2, 118, 30, 0, 0, Math.PI * 2);
      ctx.fill();
      this.drawRectSprite(ctx, this.propsImg, tableRect, px, py + 24, 152);
    }

    // Stage 4..6: Golden apple sheet cake on wooden board sitting on the table
    if (stage >= 4 && stage < 7) {
      this.drawRectSprite(ctx, this.propsImg, PROP_RECTS.cake_board, px - 6, py - 34, 62);
    }

    // Stage 5+: Enamel apple-juice pitcher & wild-berry wicker basket beside the table!
    if (stage >= 5) {
      this.drawRectSprite(ctx, this.propsImg, PROP_RECTS.pitcher, px + 84, py - 24, 44);
      this.drawRectSprite(ctx, this.propsImg, PROP_RECTS.basket, px - 92, py + 24, 52);
    }

    // Chapter 1B Stage 1+: Warm glowing golden string lights along Bauwagen roof eave!
    const bStage = this.st.ch01b.clearingStage;
    if (bStage >= 1) {
      ctx.save();
      const sway = this.isWindActive() ? Math.sin(t * 2.1) * 1.4 : 0;
      ctx.strokeStyle = 'rgba(92, 62, 34, 0.72)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(524, 244);
      ctx.quadraticCurveTo(688, 224 + sway, 856, 198);
      ctx.stroke();

      const bulbs = bStage >= 2 ? 7 : 5;
      for (let i = 1; i <= bulbs; i++) {
        const u = i / (bulbs + 1);
        const bx = (1 - u) * (1 - u) * 524 + 2 * (1 - u) * u * 688 + u * u * 856;
        const by = (1 - u) * (1 - u) * 244 + 2 * (1 - u) * u * (224 + sway) + u * u * 198 + 4;
        const pulse = 0.78 + Math.sin(t * 3.1 + i * 1.1) * 0.22;
        const glow = ctx.createRadialGradient(bx, by, 1, bx, by, bStage >= 2 ? 15 : 11);
        glow.addColorStop(0, `rgba(255, 232, 138, ${0.85 * pulse})`);
        glow.addColorStop(0.5, `rgba(246, 186, 72, ${0.32 * pulse})`);
        glow.addColorStop(1, 'rgba(246, 186, 72, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(bx, by, bStage >= 2 ? 15 : 11, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = bStage >= 2 && i % 2 === 0 ? '#f08b5c' : '#ffe999';
        ctx.strokeStyle = '#6f4c24';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(bx, by, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    // Stage 7..8: Mia & Ben arrive to celebrate the big forest picnic (unless currently waiting at the next Festwoche station!)
    if (stage >= 7) {
      const recKid = getRecommendedNext(this.st)?.waitingKid?.kind;
      const showMia = recKid !== 'mia';
      const showBen = recKid !== 'ben';
      const bob1 = Math.sin(t * 3.8) * 2.5;
      const bob2 = Math.sin(t * 3.4 + 1.4) * 2.2;
      ctx.fillStyle = 'rgba(36, 46, 28, 0.28)';
      ctx.beginPath();
      if (showMia) ctx.ellipse(px - 122, py + 12, 22, 7, 0, 0, Math.PI * 2);
      if (showBen) ctx.ellipse(px + 124, py + 14, 22, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      if (showMia) {
        const miaR = stage >= 8 || Math.sin(t * 1.4) > 0.35 ? KID_RECTS.mia_cheer : KID_RECTS.mia_idle;
        this.drawRectSprite(ctx, this.kidsImg, miaR, px - 122, py + 14 + bob1, 92);
      }
      if (showBen) {
        this.drawRectSprite(ctx, this.kidsImg, KID_RECTS.ben_idle, px + 124, py + 16 + bob2, 88, true);
      }
    }
  }

  /** Render the progressive watercolor Baumhaus-Atelier (2A & 2B) upgrades right on the grand oak treehouse! */
  private drawTreehouseProps(ctx: CanvasRenderingContext2D, t: number): void {
    const stage = this.st.ch02.clearingStage;
    const bStage = this.st.ch02b.clearingStage;
    if (stage < 1 && bStage < 1) return;
    const windOn = this.isWindActive();

    // Stage 1+: Cozy patchwork reading rug & 3 round cushions beside the oak ladder
    if (stage >= 1) {
      ctx.fillStyle = 'rgba(38, 48, 30, 0.22)';
      ctx.beginPath();
      ctx.ellipse(1042, 464, 52, 16, -0.08, 0, Math.PI * 2);
      ctx.fill();
      this.drawRectSprite(ctx, this.ch02PropsImg, CH02_PROP_RECTS.reading_rug, 1042, 470, 62);
    }

    // Stage 2+: Braided hemp safety rope net along right treehouse railing
    if (stage >= 2) {
      this.drawRectSprite(ctx, this.ch02PropsImg, CH02_PROP_RECTS.rope_net, 1338, 308, 72);
    }

    // Stage 3+: Triangular sage-and-cream watercolor sun sail above left treehouse deck
    if (stage >= 3) {
      const sway = windOn ? Math.sin(t * 2.2) * 1.8 : 0;
      ctx.save();
      ctx.translate(1158, 258);
      ctx.rotate(sway * 0.008);
      const r = CH02_PROP_RECTS.sun_sail;
      const th = 104;
      const tw = (r.w / r.h) * th;
      ctx.drawImage(this.ch02PropsImg, r.x, r.y, r.w, r.h, -tw / 2, -th, tw, th);
      ctx.restore();
    }

    // Stage 4+: Swinging wicker pulley basket filled with illustrated picture books!
    if (stage >= 4) {
      const swing = windOn ? Math.sin(t * 1.9 + 0.7) * 0.055 : 0;
      ctx.save();
      ctx.translate(1366, 294);
      ctx.rotate(swing);
      const r = CH02_PROP_RECTS.book_basket;
      const th = 74;
      const tw = (r.w / r.h) * th;
      ctx.drawImage(this.ch02PropsImg, r.x, r.y, r.w, r.h, -tw / 2, 0, tw, th);
      ctx.restore();
    }

    // Stage 5: Warm glowing paper lanterns strung across the Baumhaus eaves!
    if (stage >= 5) {
      const sway = windOn ? Math.sin(t * 2.4 + 1.1) * 1.5 : 0;
      ctx.save();
      ctx.translate(1224, 240 + sway * 0.4);
      const r = CH02_PROP_RECTS.tree_lanterns;
      const th = 52;
      const tw = (r.w / r.h) * th;
      ctx.drawImage(this.ch02PropsImg, r.x, r.y, r.w, r.h, -tw / 2, -th, tw, th);
      const pulse = 0.75 + Math.sin(t * 3.0) * 0.25;
      const glow = ctx.createRadialGradient(0, -18, 4, 0, -18, 66);
      glow.addColorStop(0, `rgba(255, 224, 128, ${0.42 * pulse})`);
      glow.addColorStop(1, 'rgba(255, 210, 96, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, -18, 66, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Chapter 2B Stage 1+: Colorful geometric shape pennants strung across the upper oak branch!
    if (bStage >= 1) {
      ctx.save();
      const sway = windOn ? Math.sin(t * 2.5 + 0.4) * 2.2 : 0;
      ctx.strokeStyle = 'rgba(92, 62, 34, 0.78)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(1118, 224);
      ctx.quadraticCurveTo(1238, 208 + sway, 1362, 220);
      ctx.stroke();

      const shapes = 6;
      const palette = ['#d86c44', '#eab34b', '#568d65', '#4c7e95', '#c86a76', '#e09f3e'];
      for (let i = 1; i <= shapes; i++) {
        const u = i / (shapes + 1);
        const sx = (1 - u) * (1 - u) * 1118 + 2 * (1 - u) * u * 1238 + u * u * 1362;
        const sy = (1 - u) * (1 - u) * 224 + 2 * (1 - u) * u * (208 + sway) + u * u * 220;
        const flutter = windOn ? Math.sin(t * 3.6 + i * 0.9) * 0.09 : 0;
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(flutter);
        ctx.fillStyle = palette[i - 1];
        ctx.strokeStyle = 'rgba(66, 44, 24, 0.65)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        if (i % 3 === 1) {
          // Square
          ctx.rect(-5, 2, 10, 10);
        } else if (i % 3 === 2) {
          // Parallelogram
          ctx.moveTo(-4, 2);
          ctx.lineTo(7, 2);
          ctx.lineTo(4, 12);
          ctx.lineTo(-7, 12);
          ctx.closePath();
        } else {
          // Rhombus
          ctx.moveTo(0, 1);
          ctx.lineTo(6, 7);
          ctx.lineTo(0, 14);
          ctx.lineTo(-6, 7);
          ctx.closePath();
        }
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    }

    // Chapter 2B Stage 2+: Warm wooden trapezoid canopy protecting the treehouse book crate!
    if (bStage >= 2) {
      ctx.save();
      ctx.fillStyle = 'rgba(42, 28, 16, 0.22)';
      ctx.beginPath();
      ctx.moveTo(1337, 270);
      ctx.lineTo(1395, 270);
      ctx.lineTo(1414, 294);
      ctx.lineTo(1318, 294);
      ctx.closePath();
      ctx.fill();

      const grad = ctx.createLinearGradient(1320, 266, 1412, 292);
      grad.addColorStop(0, '#c88c4b');
      grad.addColorStop(0.5, '#b6783b');
      grad.addColorStop(1, '#985f2b');
      ctx.fillStyle = grad;
      ctx.strokeStyle = '#5b3c1f';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(1338, 266);
      ctx.lineTo(1394, 266);
      ctx.lineTo(1412, 290);
      ctx.lineTo(1320, 290);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Subtle wooden plank lines inside the trapezoid canopy
      ctx.strokeStyle = 'rgba(91, 60, 31, 0.45)';
      ctx.lineWidth = 1.1;
      for (const u of [0.25, 0.5, 0.75]) {
        const tx = 1338 + (1394 - 1338) * u;
        const bx = 1320 + (1412 - 1320) * u;
        ctx.beginPath();
        ctx.moveTo(tx, 266);
        ctx.lineTo(bx, 290);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Chapter 2B Stage 3+: Fluttering diamond Waldkita kite in sky + swaying rhombus felt banner on oak rail!
    if (bStage >= 3) {
      // Swaying rhombus felt banner along the left treehouse deck
      ctx.save();
      ctx.translate(1198, 274);
      ctx.rotate(windOn ? Math.sin(t * 2.2 + 0.6) * 0.045 : 0);
      ctx.strokeStyle = '#5b3c1f';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-11, 0);
      ctx.lineTo(11, 0);
      ctx.stroke();
      ctx.fillStyle = '#cf6544';
      ctx.strokeStyle = '#5b3c1f';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, 2);
      ctx.lineTo(13, 18);
      ctx.lineTo(0, 34);
      ctx.lineTo(-13, 18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f2c15a';
      ctx.beginPath();
      ctx.moveTo(0, 9);
      ctx.lineTo(7, 18);
      ctx.lineTo(0, 27);
      ctx.lineTo(-7, 18);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      const bobX = windOn ? Math.sin(t * 1.8) * 6 : 0;
      const bobY = windOn ? Math.cos(t * 2.3) * 4 : 0;
      const kx = 1352 + bobX;
      const ky = 124 + bobY;
      ctx.save();
      ctx.strokeStyle = 'rgba(108, 82, 52, 0.55)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(1332, 260);
      ctx.quadraticCurveTo(1330, 194, kx, ky + 16);
      ctx.stroke();

      // Tail ribbon with little bows
      ctx.strokeStyle = '#7e5630';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(kx, ky + 22);
      const tailSway = windOn ? Math.sin(t * 4.2) * 8 : 3;
      ctx.quadraticCurveTo(kx - 10 + tailSway, ky + 40, kx - 14 - tailSway * 0.5, ky + 58);
      ctx.stroke();
      ctx.fillStyle = '#e58e4c';
      ctx.beginPath();
      ctx.arc(kx - 6 + tailSway * 0.4, ky + 38, 3.2, 0, Math.PI * 2);
      ctx.arc(kx - 12 - tailSway * 0.3, ky + 52, 3.0, 0, Math.PI * 2);
      ctx.fill();

      // Kite diamond body
      ctx.translate(kx, ky);
      ctx.rotate(windOn ? 0.14 + Math.sin(t * 2.1) * 0.08 : 0.14);
      const top = -20;
      const bot = 22;
      const side = 15;
      ctx.fillStyle = '#e8b64d';
      ctx.beginPath();
      ctx.moveTo(0, top); ctx.lineTo(side, 0); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#d46642';
      ctx.beginPath();
      ctx.moveTo(0, top); ctx.lineTo(-side, 0); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#528e64';
      ctx.beginPath();
      ctx.moveTo(-side, 0); ctx.lineTo(0, bot); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#4c819b';
      ctx.beginPath();
      ctx.moveTo(side, 0); ctx.lineTo(0, bot); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();

      ctx.strokeStyle = '#4a321b';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, top); ctx.lineTo(side, 0); ctx.lineTo(0, bot); ctx.lineTo(-side, 0); ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, top); ctx.lineTo(0, bot);
      ctx.moveTo(-side, 0); ctx.lineTo(side, 0);
      ctx.stroke();
      ctx.restore();
    }

    // Chapter 2B Stage 4: Glowing circular flower & lantern wreath on the oak deck!
    if (bStage >= 4) {
      const wx = 1106;
      const wy = 286;
      const pulse = 0.78 + Math.sin(t * 2.8 + 0.5) * 0.22;
      ctx.save();
      ctx.translate(wx, wy);
      const glow = ctx.createRadialGradient(0, 0, 3, 0, 0, 28);
      glow.addColorStop(0, `rgba(255, 224, 130, ${0.46 * pulse})`);
      glow.addColorStop(1, 'rgba(255, 210, 96, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, 28, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#3f6f4c';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.stroke();

      const petals = ['#f3b54a', '#e06e58', '#fff4cc', '#f3b54a', '#e06e58', '#fff4cc'];
      for (let i = 0; i < 6; i++) {
        const ang = (i * Math.PI) / 3 + (windOn ? Math.sin(t * 1.4) * 0.04 : 0);
        ctx.fillStyle = petals[i];
        ctx.beginPath();
        ctx.arc(Math.cos(ang) * 12, Math.sin(ang) * 12, 3.1, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  /** Render the 5 progressive watercolor Waldrand & Tausch-Tisch bazaar upgrades! */
  private drawWaldrandProps(ctx: CanvasRenderingContext2D, t: number): void {
    const stage = this.st.ch03.clearingStage;
    if (stage < 1) return;
    const windOn = this.isWindActive();

    // Stage 1+: Woven wicker baskets filled with chestnuts, pinecones & felt wool
    if (stage >= 1) {
      ctx.fillStyle = 'rgba(38, 48, 30, 0.24)';
      ctx.beginPath();
      ctx.ellipse(378, 375, 34, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      this.drawRectSprite(ctx, this.ch03PropsImg, CH03_PROP_RECTS.craft_baskets, 378, 376, 48);
    }

    // Stage 2+: Rustic oak-leaf A-frame chalkboard easel beside the forest path
    if (stage >= 2) {
      ctx.fillStyle = 'rgba(38, 48, 30, 0.24)';
      ctx.beginPath();
      ctx.ellipse(324, 371, 22, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      this.drawRectSprite(ctx, this.ch03PropsImg, CH03_PROP_RECTS.chalk_board, 324, 372, 60);
    }

    // Stage 3+: Terracotta-and-cream striped market canopy over the swap table
    if (stage >= 3) {
      const sway = windOn ? Math.sin(t * 2.1 + 0.4) * 1.1 : 0;
      ctx.fillStyle = 'rgba(36, 46, 28, 0.22)';
      ctx.beginPath();
      ctx.ellipse(448, 373, 74, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      this.drawRectSprite(ctx, this.ch03PropsImg, CH03_PROP_RECTS.swap_canopy, 448 + sway * 0.4, 376, 134);
    }

    // Stage 4+: Forest honey jars, stacked enamel mugs & wildflowers tray on the table
    if (stage >= 4) {
      this.drawRectSprite(ctx, this.ch03PropsImg, CH03_PROP_RECTS.market_tray, 446, 326, 46);
    }

    // Stage 5: Warm festive bazaar fairy lights draped under the canopy front eave!
    if (stage >= 5) {
      ctx.save();
      const sway = windOn ? Math.sin(t * 2.5 + 0.8) * 1.3 : 0;
      ctx.strokeStyle = 'rgba(92, 58, 30, 0.72)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(394, 297);
      ctx.quadraticCurveTo(448, 305 + sway, 502, 297);
      ctx.stroke();

      const bulbs = 6;
      for (let i = 1; i <= bulbs; i++) {
        const u = i / (bulbs + 1);
        const bx = (1 - u) * (1 - u) * 394 + 2 * (1 - u) * u * 448 + u * u * 502;
        const by = (1 - u) * (1 - u) * 297 + 2 * (1 - u) * u * (305 + sway) + u * u * 297 + 3;
        const pulse = 0.76 + Math.sin(t * 3.3 + i * 1.15) * 0.24;
        const glow = ctx.createRadialGradient(bx, by, 1, bx, by, 14);
        glow.addColorStop(0, `rgba(255, 234, 142, ${0.88 * pulse})`);
        glow.addColorStop(0.55, `rgba(244, 182, 74, ${0.34 * pulse})`);
        glow.addColorStop(1, 'rgba(244, 182, 74, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(bx, by, 14, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = i % 2 === 0 ? '#f2956b' : '#fff0a6';
        ctx.strokeStyle = '#6f4c24';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.arc(bx, by, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  /** Render the 5 progressive watercolor Morgenkreis & Tipi upgrades right around the campfire circle! */
  private drawMorgenkreisProps(ctx: CanvasRenderingContext2D, t: number): void {
    const stage = this.st.ch04.clearingStage;
    if (stage < 1) return;
    const windOn = this.isWindActive();

    // Stage 1+: Rustic mossy-roof wooden weather board beside the pinwheel & tipi
    if (stage >= 1) {
      ctx.fillStyle = 'rgba(38, 48, 30, 0.24)';
      ctx.beginPath();
      ctx.ellipse(154, 594, 28, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      this.drawRectSprite(ctx, this.ch04PropsImg, CH04_PROP_RECTS.weather_board, 154, 596, 72);
    }

    // Stage 2+: Cozy hand-knitted wool cushions & plaid forest blanket beside the lower logs
    if (stage >= 2) {
      ctx.fillStyle = 'rgba(38, 48, 30, 0.22)';
      ctx.beginPath();
      ctx.ellipse(214, 622, 34, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      this.drawRectSprite(ctx, this.ch04PropsImg, CH04_PROP_RECTS.seat_cushions, 214, 624, 48);
    }

    // Stage 3+: Carved wooden chestnut bowl & handmade dice beside the tipi entrance
    if (stage >= 3) {
      ctx.fillStyle = 'rgba(38, 48, 30, 0.22)';
      ctx.beginPath();
      ctx.ellipse(234, 514, 22, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      this.drawRectSprite(ctx, this.ch04PropsImg, CH04_PROP_RECTS.chestnut_bowl, 234, 516, 40);
    }

    // Stage 4+: Birch/hazel tripod & sage-green forest tea kettle hanging above the live campfire!
    if (stage >= 4) {
      const fx = LANDMARKS.campfireCenter.x;
      const fy = LANDMARKS.campfireCenter.y;
      this.drawRectSprite(ctx, this.ch04PropsImg, CH04_PROP_RECTS.kettle_tripod, fx, fy + 16, 98);
      // Gentle wisps of cozy tea steam rising off the kettle spout
      ctx.save();
      for (let i = 0; i < 3; i++) {
        const phase = (t * 0.55 + i * 0.33) % 1;
        const sx = fx - 14 + Math.sin(t * 2 + i * 2) * (windOn ? 6 : 2.5) + (windOn ? phase * 10 : 0);
        const sy = fy - 24 - phase * 26;
        ctx.fillStyle = `rgba(255, 250, 238, ${((1 - phase) * 0.34).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, 3.2 + phase * 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Stage 5: Warm glowing evening fairy lights strung from the Tipi poles across the Morgenkreis!
    if (stage >= 5) {
      ctx.save();
      const sway = windOn ? Math.sin(t * 2.3 + 0.5) * 2.0 : 0;
      ctx.strokeStyle = 'rgba(92, 58, 30, 0.72)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(188, 368);
      ctx.quadraticCurveTo(282, 412 + sway, 376, 424);
      ctx.stroke();

      const bulbs = 6;
      for (let i = 1; i <= bulbs; i++) {
        const u = i / (bulbs + 1);
        const bx = (1 - u) * (1 - u) * 188 + 2 * (1 - u) * u * 282 + u * u * 376;
        const by = (1 - u) * (1 - u) * 368 + 2 * (1 - u) * u * (412 + sway) + u * u * 424 + 3;
        const pulse = 0.78 + Math.sin(t * 3.1 + i * 1.2) * 0.22;
        const glow = ctx.createRadialGradient(bx, by, 1, bx, by, 15);
        glow.addColorStop(0, `rgba(255, 230, 134, ${0.9 * pulse})`);
        glow.addColorStop(0.55, `rgba(244, 174, 68, ${0.35 * pulse})`);
        glow.addColorStop(1, 'rgba(244, 174, 68, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(bx, by, 15, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = i % 2 === 0 ? '#f08b5c' : '#ffe999';
        ctx.strokeStyle = '#6f4c24';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.arc(bx, by, 3.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  /** Draw progressive Chapter 5A & 5B (Holz- & Parabel-Werkstatt) props, zipline, parabola arch, and lanterns. */
  private drawWerkstattProps(ctx: CanvasRenderingContext2D, t: number): void {
    const stage = this.st.ch05?.clearingStage ?? 0;
    const bStage = this.st.ch05b?.clearingStage ?? 0;
    if (stage <= 0 && bStage <= 0) return;

    // 1. Vogelhaus-Pfosten neben der Werkbank
    if (stage >= 1) {
      this.drawRectSprite(ctx, this.ch05PropsImg, CH05_PROP_RECTS.birdhouse_post, 1238, 654, 84);
    }

    // 2. Klapp-Staffelei mit Lern-Skizzen vor der Werkstatt
    if (stage >= 2) {
      this.drawRectSprite(ctx, this.ch05PropsImg, CH05_PROP_RECTS.wood_easel, 1342, 650, 74);
    }

    // 3. Geschnitzte Holztiere auf der Bank
    if (stage >= 3) {
      this.drawRectSprite(ctx, this.ch05PropsImg, CH05_PROP_RECTS.carved_animals, 1386, 694, 40);
    }

    // 4. Sortiertes Balken- & Brettergestell rechts neben der Werkstatt
    if (stage >= 4) {
      this.drawRectSprite(ctx, this.ch05PropsImg, CH05_PROP_RECTS.timber_rack, 1450, 744, 72);
    }

    // Chapter 5B Stage 1+: Gerahmtes 4-teiliges (a + b)²-Holzmosaikbrett vor der Werkbank
    if (bStage >= 1) {
      ctx.save();
      ctx.fillStyle = 'rgba(38, 48, 30, 0.22)';
      ctx.beginPath();
      ctx.ellipse(1306, 758, 17, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      // Holzrahmen
      ctx.fillStyle = '#8b5a2b';
      ctx.strokeStyle = '#4a2e16';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(1290, 728, 32, 30, 3);
      ctx.fill();
      ctx.stroke();

      // a² (grün), ab + ab (gold), b² (terrakotta)
      ctx.fillStyle = '#568d65';
      ctx.fillRect(1293, 731, 16, 15);
      ctx.fillStyle = '#e7b952';
      ctx.fillRect(1310, 731, 9, 15);
      ctx.fillRect(1293, 747, 16, 8);
      ctx.fillStyle = '#d4694a';
      ctx.fillRect(1310, 747, 9, 8);
      ctx.strokeStyle = '#5c3c1e';
      ctx.lineWidth = 1;
      ctx.strokeRect(1293, 731, 26, 24);
      ctx.restore();
    }

    // Chapter 5B Stage 2+: Kleine Holz-Rechentafel mit Parabel & Scheitelpunkt
    if (bStage >= 2) {
      ctx.save();
      ctx.fillStyle = 'rgba(38, 48, 30, 0.22)';
      ctx.beginPath();
      ctx.ellipse(1358, 770, 18, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Holzbeine
      ctx.strokeStyle = '#6b4228';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(1346, 756);
      ctx.lineTo(1342, 770);
      ctx.moveTo(1370, 756);
      ctx.lineTo(1374, 770);
      ctx.stroke();

      // Tafel-Rahmen & Schieferfläche
      ctx.fillStyle = '#8b5a2b';
      ctx.strokeStyle = '#4a2e16';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(1340, 728, 36, 28, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#2d4638';
      ctx.fillRect(1343, 731, 30, 22);

      // Kreide-Parabel + Scheitelpunkt
      ctx.strokeStyle = '#f5eedc';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(1348, 749);
      ctx.quadraticCurveTo(1358, 726, 1368, 749);
      ctx.stroke();
      ctx.fillStyle = '#f6c344';
      ctx.beginPath();
      ctx.arc(1358, 737.5, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Chapter 5B Stage 3+: Gebogener Birkenholz-Parabelbogen über dem Werkstatt-Eingang
    const archX1 = 1288;
    const archY1 = 636;
    const archCtrlX = 1339;
    const archCtrlY = 516;
    const archX2 = 1390;
    const archY2 = 636;
    if (bStage >= 3) {
      ctx.save();
      // Pfosten-Sockel links und rechts
      ctx.fillStyle = '#6b4228';
      ctx.strokeStyle = '#3d2515';
      ctx.lineWidth = 1.4;
      ctx.fillRect(archX1 - 3, archY1 - 4, 6, 10);
      ctx.fillRect(archX2 - 3, archY2 - 4, 6, 10);

      // Birkenholz-Bogen (weißlich mit dunklen Rinden-Strichen)
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#4f3a28';
      ctx.lineWidth = 7.2;
      ctx.beginPath();
      ctx.moveTo(archX1, archY1);
      ctx.quadraticCurveTo(archCtrlX, archCtrlY, archX2, archY2);
      ctx.stroke();

      ctx.strokeStyle = '#efe6d5';
      ctx.lineWidth = 4.6;
      ctx.beginPath();
      ctx.moveTo(archX1, archY1);
      ctx.quadraticCurveTo(archCtrlX, archCtrlY, archX2, archY2);
      ctx.stroke();

      // Kleine grüne Birkenblätter am Scheitel & an den Seiten
      const leafSpots: Array<[number, number, number]> = [
        [1308, 600, -0.5],
        [1339, 574, 0.15],
        [1370, 600, 0.55]
      ];
      for (const [lx, ly, rot] of leafSpots) {
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(rot);
        ctx.fillStyle = '#5c9c64';
        ctx.strokeStyle = '#2d5734';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(0, -4, 4.2, 2.5, 0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    }

    // Chapter 5B Stage 4: Hölzerner Zapfen-Zielkorb + warm leuchtende Lichter am Parabelbogen!
    if (bStage >= 4) {
      ctx.save();
      // Zapfen-Zielkorb bei (1222, 706)
      ctx.fillStyle = 'rgba(38, 48, 30, 0.24)';
      ctx.beginPath();
      ctx.ellipse(1222, 711, 14, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#c88d4e';
      ctx.strokeStyle = '#5b391d';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(1210, 692);
      ctx.lineTo(1234, 692);
      ctx.lineTo(1230, 710);
      ctx.lineTo(1214, 710);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Rand & Zapfen im Korb
      ctx.fillStyle = '#784622';
      for (const [px, py] of [[1218, 691], [1225, 690], [1222, 693]]) {
        ctx.beginPath();
        ctx.ellipse(px, py, 3.2, 4.4, 0.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Warm glühende goldene Lichter entlang des Parabelbogens
      const glowScale = this.st.daylight === 'evening' ? 1.25 : this.st.daylight === 'golden' ? 1.0 : 0.78;
      for (let i = 1; i <= 5; i++) {
        const u = i / 6;
        const omt = 1 - u;
        const bx = omt * omt * archX1 + 2 * omt * u * archCtrlX + u * u * archX2;
        const by = omt * omt * archY1 + 2 * omt * u * archCtrlY + u * u * archY2;
        const pulse = 0.8 + Math.sin(t * 3.0 + i * 1.1) * 0.2;
        const grad = ctx.createRadialGradient(bx, by, 1.5, bx, by, 16 * glowScale);
        grad.addColorStop(0, `rgba(255, 228, 128, ${0.58 * pulse * glowScale})`);
        grad.addColorStop(1, 'rgba(255, 200, 72, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(bx, by, 16 * glowScale, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = i % 2 === 0 ? '#f6a84c' : '#ffe98a';
        ctx.strokeStyle = '#5c3c1e';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(bx, by, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    // 5. Diagonale Seilbahn (Baumhaus-Eiche 1268,286 -> Birke 1494,520) mit Laufkatze & Lampions
    if (stage >= 5) {
      const windPush = this.isWindActive() ? Math.sin(t * 1.9) * 2.2 : Math.sin(t * 0.9) * 0.7;
      const x1 = 1268;
      const y1 = 286;
      const x2 = 1494;
      const y2 = 520;
      const midX = (x1 + x2) * 0.5;
      const midY = (y1 + y2) * 0.5 + 14 + windPush * 0.45;

      ctx.save();
      // Wooden anchor collars at oak treehouse & birch trunk
      ctx.fillStyle = '#6b4228';
      ctx.strokeStyle = '#3d2515';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(x1, y1, 4.2, 0, Math.PI * 2);
      ctx.arc(x2, y2, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Main tensioned zipline cable (quadratic curve)
      ctx.strokeStyle = '#4f3a28';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo(midX, midY, x2, y2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(235, 224, 198, 0.55)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x1, y1 - 1);
      ctx.quadraticCurveTo(midX, midY - 1, x2, y2 - 1);
      ctx.stroke();

      // Animated pulley trolley & tiny timber crate riding smoothly along the cable
      const u = 0.5 + 0.36 * Math.sin(t * 0.65);
      const omt = 1 - u;
      const px = omt * omt * x1 + 2 * omt * u * midX + u * u * x2;
      const py = omt * omt * y1 + 2 * omt * u * midY + u * u * y2;
      const swing = (this.isWindActive() ? 0.08 : 0.03) * Math.cos(t * 0.65);

      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(swing);
      // Wheel housing
      ctx.fillStyle = '#8b5e34';
      ctx.strokeStyle = '#3d2515';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(-7, -5, 14, 7, 3);
      ctx.fill();
      ctx.stroke();
      // Brass wheel
      ctx.fillStyle = '#eab308';
      ctx.beginPath();
      ctx.arc(0, -1.5, 2.4, 0, Math.PI * 2);
      ctx.fill();
      // Hanging rope & tiny wood basket
      ctx.strokeStyle = '#5c3c22';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, 2);
      ctx.lineTo(0, 11);
      ctx.stroke();
      ctx.fillStyle = '#c8925a';
      ctx.beginPath();
      ctx.roundRect(-6, 11, 12, 8, 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // 5 warm glowing workshop lanterns anchored inside the birch canopy -> trunk (1366..1494)
      const lx1 = 1366;
      const ly1 = 562;
      const lx2 = 1494;
      const ly2 = 578;
      const lMidX = (lx1 + lx2) * 0.5;
      const lMidY = (ly1 + ly2) * 0.5 + 11 + windPush * 0.45;
      ctx.strokeStyle = '#573c26';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(lx1, ly1);
      ctx.quadraticCurveTo(lMidX, lMidY, lx2, ly2);
      ctx.stroke();

      const glowBoost = this.st.daylight === 'evening' ? 1.18 : this.st.daylight === 'golden' ? 0.96 : 0.74;
      const lanternColors = ['#fbbf24', '#fb923c', '#fde047', '#f59e0b', '#fbbf24'];
      for (let i = 0; i < 5; i++) {
        const lu = (i + 0.5) / 5;
        const lOmt = 1 - lu;
        const lx = lOmt * lOmt * lx1 + 2 * lOmt * lu * lMidX + lu * lu * lx2;
        const ly = lOmt * lOmt * ly1 + 2 * lOmt * lu * lMidY + lu * lu * ly2 + 4;
        const flicker = 0.88 + 0.12 * Math.sin(t * 3.1 + i * 1.4);

        const grad = ctx.createRadialGradient(lx, ly + 4, 2, lx, ly + 4, 22 * glowBoost);
        grad.addColorStop(0, `rgba(253, 224, 71, ${0.42 * flicker * glowBoost})`);
        grad.addColorStop(1, 'rgba(251, 191, 36, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(lx, ly + 4, 22 * glowBoost, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = lanternColors[i];
        ctx.strokeStyle = '#5c3c22';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.roundRect(lx - 4.5, ly, 9, 10, 3.5);
        ctx.fill();
        ctx.stroke();
      }

      ctx.restore();
    }
  }

  /** Draw progressive Chapter 6 (Waldquelle & Bambusbahn) watercolor props & glowing water lanterns! */
  private drawQuelleProps(ctx: CanvasRenderingContext2D, t: number): void {
    const stage = this.st.ch06?.clearingStage ?? 0;
    if (stage <= 0) return;

    // 1. Holz-Wasserrad direkt am Wasserfall-Becken mit spritzenden Tropfen
    if (stage >= 1) {
      this.drawRectSprite(ctx, this.ch06PropsImg, CH06_PROP_RECTS.waterwheel, 206, 770, 82);
      ctx.save();
      for (let i = 0; i < 4; i++) {
        const phase = (t * 2.4 + i * 0.25) % 1;
        const dx = 194 + i * 7 + Math.sin(t * 3 + i) * 2;
        const dy = 748 + phase * 18;
        ctx.fillStyle = `rgba(218, 242, 255, ${(1 - phase) * 0.8})`;
        ctx.beginPath();
        ctx.arc(dx, dy, 2.2 - phase * 0.9, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 2. Bambus-Messbecher-Regal sauber auf dem Sandplatz rechts neben dem Matschtisch
    if (stage >= 2) {
      ctx.save();
      ctx.fillStyle = 'rgba(42, 48, 30, 0.22)';
      ctx.beginPath();
      ctx.ellipse(676, 800, 34, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      this.drawRectSprite(ctx, this.ch06PropsImg, CH06_PROP_RECTS.measure_shelf, 676, 804, 74);
    }

    // 3. Eichen-Regenfass auf festem Boden oberhalb der Bambus-Rinne
    if (stage >= 3) {
      ctx.save();
      ctx.fillStyle = 'rgba(42, 48, 30, 0.24)';
      ctx.beginPath();
      ctx.ellipse(396, 691, 24, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      this.drawRectSprite(ctx, this.ch06PropsImg, CH06_PROP_RECTS.rain_barrel, 396, 694, 70);
    }

    // 4. Kleiner Seerosen-Steg mit Holz-Ente mitten im Quellteich
    if (stage >= 4) {
      const bob = Math.sin(t * 1.8) * 1.1;
      this.drawRectSprite(ctx, this.ch06PropsImg, CH06_PROP_RECTS.lily_dock, 170, 848 + bob, 64);
    }

    // 5. 5 leuchtende Wasser-Laternen an zwei geerdeten Bambuspfosten über der Waldquelle
    if (stage >= 5) {
      const windPush = this.isWindActive() ? Math.sin(t * 1.8 + 0.6) * 2.1 : Math.sin(t * 0.8) * 0.6;
      const lx1 = 242;
      const ly1 = 668;
      const lx2 = 626;
      const ly2 = 688;
      const midX = (lx1 + lx2) * 0.5;
      const midY = (ly1 + ly2) * 0.5 + 22 + windPush * 0.45;

      ctx.save();
      // Two grounded bamboo support poles so the lantern cord never floats in mid-air
      const drawPost = (px: number, topY: number, baseY: number) => {
        ctx.fillStyle = 'rgba(40, 44, 28, 0.24)';
        ctx.beginPath();
        ctx.ellipse(px, baseY, 7, 3, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#5c4328';
        ctx.lineWidth = 4.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(px, baseY);
        ctx.lineTo(px, topY);
        ctx.stroke();
        ctx.strokeStyle = '#a88754';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(px - 0.5, baseY - 1);
        ctx.lineTo(px - 0.5, topY + 1);
        ctx.stroke();
      };
      drawPost(lx1, ly1 - 4, 720);
      drawPost(lx2, ly2 - 4, 756);

      ctx.strokeStyle = '#573c26';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(lx1, ly1);
      ctx.quadraticCurveTo(midX, midY, lx2, ly2);
      ctx.stroke();

      const glowBoost = this.st.daylight === 'evening' ? 1.2 : this.st.daylight === 'golden' ? 0.98 : 0.76;
      const colors = ['#7dd3fc', '#fde047', '#a7f3d0', '#fbbf24', '#7dd3fc'];
      for (let i = 0; i < 5; i++) {
        const u = (i + 0.5) / 5;
        const omt = 1 - u;
        const lx = omt * omt * lx1 + 2 * omt * u * midX + u * u * lx2;
        const ly = omt * omt * ly1 + 2 * omt * u * midY + u * u * ly2 + 4;
        const flicker = 0.86 + 0.14 * Math.sin(t * 2.9 + i * 1.3);

        const grad = ctx.createRadialGradient(lx, ly + 4, 2, lx, ly + 4, 21 * glowBoost);
        grad.addColorStop(0, `rgba(224, 242, 254, ${0.44 * flicker * glowBoost})`);
        grad.addColorStop(1, 'rgba(125, 211, 252, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(lx, ly + 4, 21 * glowBoost, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = colors[i];
        ctx.strokeStyle = '#4f3a28';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.roundRect(lx - 4.5, ly, 9, 10, 4);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  /** Draw the striped awning canopy with warm glowing lanterns above the clearing! */
  private drawAwningOverlay(ctx: CanvasRenderingContext2D): void {
    if (this.st.ch01.clearingStage < 1) return;
    const { x, y } = LANDMARKS.awningCenter;
    this.drawRectSprite(
      ctx,
      this.propsImg,
      PROP_RECTS.awning,
      x,
      y + 62,
      235,
      false,
      this.awningFilter(this.st.ch01.awningTheme)
    );
  }

  /** Render a single world frame at timestamp `ms` (also usable deterministically by tests!) */
  public renderFrame(ms: number): void {
    const t = ms / 1000;
    const dt = this.lastSec === 0 ? 0.016 : Math.min(0.045, Math.max(0.001, t - this.lastSec));
    this.lastSec = t;

    this.stepPhysics(dt);

    const vw = this.viewW / this.scale;
    const vh = this.viewH / this.scale;

    const targetCamX = this.panTarget && this.panTimer > 0
      ? this.panTarget.x
      : this.focusClearing
        ? ((this.st.activeChapter === 'ch02' || this.st.activeChapter === 'ch02b') ? 1200 : this.st.activeChapter === 'ch03' ? 410 : this.st.activeChapter === 'ch04' ? 295 : (this.st.activeChapter === 'ch05' || this.st.activeChapter === 'ch05b') ? 1345 : this.st.activeChapter === 'ch06' ? 355 : LANDMARKS.picnicCenter.x - 68)
        : this.st.player.x + Math.min(95, vw * 0.14);
    const targetCamY = this.panTarget && this.panTimer > 0
      ? this.panTarget.y
      : this.focusClearing
        ? ((this.st.activeChapter === 'ch02' || this.st.activeChapter === 'ch02b') ? 320 : this.st.activeChapter === 'ch03' ? 340 : this.st.activeChapter === 'ch04' ? 500 : (this.st.activeChapter === 'ch05' || this.st.activeChapter === 'ch05b') ? 690 : this.st.activeChapter === 'ch06' ? 720 : LANDMARKS.picnicCenter.y - 42)
        : this.st.player.y - 32;

    const lerp = Math.min(1, dt * (this.panTarget && this.panTimer > 0 ? 3.8 : 5.2));
    this.camX += (targetCamX - this.camX) * lerp;
    this.camY += (targetCamY - this.camY) * lerp;

    this.left = Math.max(0, Math.min(WORLD_W - vw, this.camX - vw / 2));
    this.top = Math.max(0, Math.min(WORLD_H - vh, this.camY - vh / 2));

    const ctx = this.ctx;
    const windOn = this.isWindActive();
    const daylight = this.st.daylight;

    ctx.save();
    ctx.scale(this.scale, this.scale);
    ctx.translate(-this.left, -this.top);

    // 1. Hand-painted Ghibli watercolor master map
    ctx.drawImage(this.worldImg, 0, 0, WORLD_W, WORLD_H);

    // 2. Flowing forest spring & bamboo water channels
    this.atmo.drawSpringWater(ctx, t);

    // 3. Soft drifting dappled tree shadows & back foliage layer
    if (windOn) this.atmo.drawWindShadows(ctx, t, daylight);
    this.atmo.drawSwayingFoliage(ctx, t, windOn, 'back', this.left, this.top, vw, vh);

    // 4. Fluttering tipi bunting + spinning pinwheel + Bauwagen chimney smoke + organic campfire inside existing stones!
    this.atmo.drawTipiBunting(ctx, t, windOn);
    this.atmo.drawPinwheel(ctx, t, dt, windOn);
    this.atmo.drawChimneySmoke(ctx, t, windOn);
    this.atmo.drawCampfire(ctx, t, daylight, this.st.ch01.clearingStage >= 7 || this.st.ch04.clearingStage >= 4);

    // 4b. Progressive Chapter 2..6 station upgrades!
    this.drawTreehouseProps(ctx, t);
    this.drawWaldrandProps(ctx, t);
    this.drawMorgenkreisProps(ctx, t);
    this.drawWerkstattProps(ctx, t);
    this.drawQuelleProps(ctx, t);

    // 5. Soft golden stepping-dot trail + walk destination ripple ring
    if (this.path.length > 0) {
      for (let i = 1; i < this.path.length; i += 2) {
        const pt = this.path[i];
        const fade = 0.25 + (1 - i / Math.max(1, this.path.length)) * 0.45;
        ctx.fillStyle = `rgba(255, 240, 178, ${fade.toFixed(2)})`;
        ctx.beginPath();
        ctx.ellipse(pt.x, pt.y, 4.5, 2.3, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      const dest = this.path[0];
      ctx.strokeStyle = 'rgba(255, 245, 198, 0.85)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(dest.x, dest.y, 13 + Math.sin(t * 7) * 3, 6 + Math.sin(t * 7) * 1.4, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    const rec = getRecommendedNext(this.st);

    // 6. Y-sorted entities: Lio, Waiting Kid (Mia/Ben), Clearing Props, Waldfuchs Fips, Educator
    const entities: Array<{ y: number; draw: () => void }> = [
      {
        y: LANDMARKS.lioPos.y,
        draw: () => {
          const { x, y } = LANDMARKS.lioPos;
          const cheer = this.st.ch01.clearingStage >= 7 || (t % 6.5 < 1.1);
          const bob = Math.sin(t * 3.1) * 1.5;
          ctx.fillStyle = 'rgba(34, 46, 28, 0.30)';
          ctx.beginPath();
          ctx.ellipse(x, y, 22, 7, 0, 0, Math.PI * 2);
          ctx.fill();
          this.drawRectSprite(ctx, this.actorsImg, cheer ? ACTOR_RECTS.lio_cheer : ACTOR_RECTS.lio_idle, x, y + 3 + bob, 90);
        }
      },
      {
        y: LANDMARKS.picnicCenter.y + 8,
        draw: () => this.drawClearingProps(ctx, t)
      },
      {
        y: this.fips.y,
        draw: () => {
          const hopY = Math.sin(this.fips.hop * Math.PI) * 26;
          const trotBob = this.fips.running ? Math.abs(Math.sin(t * 14)) * 4.5 : Math.sin(t * 2.8) * 1.1;
          ctx.fillStyle = 'rgba(34, 46, 28, 0.28)';
          ctx.beginPath();
          ctx.ellipse(this.fips.x, this.fips.y, 18, 6, 0, 0, Math.PI * 2);
          ctx.fill();
          const rect = this.fips.running || this.fips.hop > 0.1 ? ACTOR_RECTS.fips_run : ACTOR_RECTS.fips_sit;
          this.drawRectSprite(ctx, this.actorsImg, rect, this.fips.x, this.fips.y + 2 - hopY - trotBob, 56, this.fips.flip);
        }
      },
      {
        y: this.st.player.y,
        draw: () => {
          const { x, y } = this.st.player;
          const frame = this.walking ? Math.floor(this.travel / 26) % 4 : 0;
          const idleBob = this.walking ? 0 : Math.sin(t * 2.9) * 1.4;
          ctx.fillStyle = 'rgba(34, 46, 28, 0.32)';
          ctx.beginPath();
          ctx.ellipse(x + 2, y, 26, 8, 0, 0, Math.PI * 2);
          ctx.fill();
          const rect = ACTOR_RECTS[`ed_${this.face}_${frame}`] || ACTOR_RECTS.ed_0_0;
          this.drawRectSprite(ctx, this.actorsImg, rect, x, y + 4 + idleBob, 118, this.flip);
        }
      }
    ];

    if (rec?.waitingKid) {
      const wk = rec.waitingKid;
      entities.push({
        y: wk.y,
        draw: () => {
          const bob = Math.sin(t * 3.2 + 0.7) * 1.8;
          ctx.fillStyle = 'rgba(34, 46, 28, 0.28)';
          ctx.beginPath();
          ctx.ellipse(wk.x, wk.y, 21, 7, 0, 0, Math.PI * 2);
          ctx.fill();
          const spr = wk.kind === 'mia'
            ? (t % 5.5 < 1.6 ? KID_RECTS.mia_cheer : KID_RECTS.mia_idle)
            : KID_RECTS.ben_idle;
          this.drawRectSprite(ctx, this.kidsImg, spr, wk.x, wk.y + 3 + bob, wk.kind === 'mia' ? 92 : 88, Boolean(wk.flip));
        }
      });
    }

    entities.sort((a, b) => a.y - b.y);
    for (const ent of entities) ent.draw();

    // 7. Awning canopy roof & fairy lights layered smoothly above table & walkers behind it
    if (this.st.ch01.clearingStage >= 1) {
      this.drawAwningOverlay(ctx);
    }

    // 8. 2.5D Foreground Occlusion Masks (walkers tuck naturally behind tipi roof & tree canopies!)
    if (this.st.player.x < 330 && this.st.player.y < 515) {
      this.paintForegroundMask(ctx, this.masks.tipiRoof);
    }
    if (this.st.player.x > 1240 && this.st.player.y > 320 && this.st.player.y < 630) {
      this.paintForegroundMask(ctx, this.masks.birchCanopy);
    }
    if (this.st.player.x > 980 && this.st.player.y < 320) {
      this.paintForegroundMask(ctx, this.masks.oakCanopy);
    }

    // 9. Front swaying canopy foliage + drifting leaves & pollen
    this.atmo.drawSwayingFoliage(ctx, t, windOn, 'front', this.left, this.top, vw, vh);
    this.atmo.drawBreezeParticles(ctx, t, windOn, daylight);

    // 10. Single calm diegetic story cue bubble above the currently waiting character (Lio / Mia / Ben)
    if (rec) {
      const bx = rec.waitingKid ? rec.waitingKid.x : rec.cuePos.x;
      const by = (rec.waitingKid ? rec.waitingKid.y - 104 : rec.cuePos.y) + Math.sin(t * 3.1) * 3.8;
      // Subtle warm golden aura behind bubble
      const aura = ctx.createRadialGradient(bx, by, 4, bx, by, 34);
      aura.addColorStop(0, 'rgba(255, 236, 158, 0.42)');
      aura.addColorStop(1, 'rgba(255, 236, 158, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(bx, by, 34, 0, Math.PI * 2);
      ctx.fill();

      // Parchment speech bubble
      ctx.fillStyle = '#5c3c24';
      ctx.beginPath();
      ctx.ellipse(bx, by + 2, 24, 17, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff9ea';
      ctx.beginPath();
      ctx.ellipse(bx, by, 22, 15, 0, 0, Math.PI * 2);
      ctx.fill();

      // Gentle animated dots inside bubble (or calm icon for later chapters)
      const pulseIdx = Math.floor(t * 2.4) % 3;
      [-7, 0, 7].forEach((ox, idx) => {
        ctx.fillStyle = idx === pulseIdx ? '#3c6f4d' : '#8cb393';
        ctx.beginPath();
        ctx.arc(bx + ox, by + (idx === pulseIdx ? -1.2 : 0), idx === pulseIdx ? 3.0 : 2.4, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    // 11. Celebration sparkles
    for (const sp of this.sparkles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, sp.life);
      ctx.fillStyle = sp.col;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 4.2 * sp.life, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 12. Golden Ghibli sunbeams OR cozy evening twilight + glowing windows/lanterns/fireflies!
    this.atmo.drawDaylightLighting(ctx, t, daylight, this.st.ch01.clearingStage >= 1);

    // 13. Grand Lampionfest Finale: drifting warm glowing paper sky lanterns across the clearing!
    if (this.st.festivalMode) {
      this.drawFestivalLanterns(ctx, t, windOn);
    }

    ctx.restore();
  }

  private drawFestivalLanterns(ctx: CanvasRenderingContext2D, t: number, windOn: boolean): void {
    ctx.save();
    const count = 14;
    for (let i = 0; i < count; i++) {
      const seed = i * 1.37 + 0.4;
      const speed = 11 + (i % 4) * 3.4;
      const cycle = ((t * speed + i * 79) % (WORLD_H + 140));
      const ly = WORLD_H + 55 - cycle;
      const baseX = ((i * 119 + 86) % (WORLD_W - 140)) + 70;
      const swayAmp = windOn ? 24 + (i % 3) * 8 : 8;
      const lx = baseX + Math.sin(t * 0.65 + seed) * swayAmp + (windOn ? (cycle * 0.06) : 0);
      const scale = 0.72 + (i % 4) * 0.16;
      const fadeIn = Math.min(1, cycle / 90);
      const fadeOut = Math.min(1, (WORLD_H + 140 - cycle) / 110);
      const alpha = Math.max(0, Math.min(fadeIn, fadeOut));
      const flicker = 0.88 + 0.12 * Math.sin(t * 3.4 + i * 2.1);

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(lx, ly);
      ctx.rotate(Math.sin(t * 0.9 + seed) * 0.08);
      ctx.scale(scale, scale);

      // Soft golden sky glow
      const glow = ctx.createRadialGradient(0, 2, 3, 0, 2, 46);
      glow.addColorStop(0, `rgba(255, 228, 128, ${0.56 * flicker})`);
      glow.addColorStop(0.5, `rgba(249, 174, 72, ${0.22 * flicker})`);
      glow.addColorStop(1, 'rgba(249, 174, 72, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 2, 46, 0, Math.PI * 2);
      ctx.fill();

      // Translucent warm paper lantern body (tapered watercolor trapezoid)
      const bodyGrad = ctx.createLinearGradient(0, -14, 0, 14);
      bodyGrad.addColorStop(0, '#f4a24c');
      bodyGrad.addColorStop(0.55, '#ffd978');
      bodyGrad.addColorStop(1, '#fff6cc');
      ctx.fillStyle = bodyGrad;
      ctx.strokeStyle = 'rgba(122, 68, 22, 0.75)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-10, -13);
      ctx.quadraticCurveTo(0, -17, 10, -13);
      ctx.lineTo(7, 12);
      ctx.quadraticCurveTo(0, 15, -7, 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Inner warm candle core
      ctx.fillStyle = `rgba(255, 250, 220, ${0.9 * flicker})`;
      ctx.beginPath();
      ctx.ellipse(0, 7, 3.8, 4.8, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
    ctx.restore();
  }

  private paintForegroundMask(ctx: CanvasRenderingContext2D, mask: Path2D): void {
    ctx.save();
    ctx.clip(mask);
    ctx.drawImage(this.worldImg, 0, 0, WORLD_W, WORLD_H);
    ctx.restore();
  }

  /** Render a live Polaroid snapshot of any world region (with live clearing props & daylight!) */
  public drawPolaroid(target: HTMLCanvasElement, crop: { x: number; y: number; w: number; h: number }): void {
    const c = target.getContext('2d');
    if (!c || !this.ready) return;
    const tw = target.width;
    const th = target.height;
    c.save();
    c.clearRect(0, 0, tw, th);
    const sx = tw / crop.w;
    const sy = th / crop.h;
    c.scale(sx, sy);
    c.translate(-crop.x, -crop.y);
    c.drawImage(this.worldImg, 0, 0, WORLD_W, WORLD_H);
    this.drawTreehouseProps(c, 1.5);
    this.drawWaldrandProps(c, 1.5);
    this.drawClearingProps(c, 1.5);
    if (this.st.ch01.clearingStage >= 1) this.drawAwningOverlay(c);
    this.atmo.drawCampfire(c, 1.5, this.st.daylight, this.st.ch01.clearingStage >= 7 || this.st.ch04.clearingStage >= 4);
    this.drawMorgenkreisProps(c, 1.5);
    this.drawWerkstattProps(c, 1.5);
    this.drawQuelleProps(c, 1.5);
    // Draw Lio smiling in Bauwagen Polaroids
    this.drawRectSprite(c, this.actorsImg, ACTOR_RECTS.lio_cheer, LANDMARKS.lioPos.x, LANDMARKS.lioPos.y + 3, 90);
    this.drawRectSprite(c, this.actorsImg, ACTOR_RECTS.fips_sit, LANDMARKS.lioPos.x - 58, LANDMARKS.lioPos.y + 18, 56);
    this.atmo.drawDaylightLighting(c, 1.5, this.st.daylight, this.st.ch01.clearingStage >= 1);
    c.restore();
  }

  private startLoop(): void {
    const tick = (ms: number) => {
      // Gently throttle background canvas while notebook modal is open to save phone battery
      if (this.cb.isModalOpen() && ms - this.lastModalFrame < 110) {
        this.rafId = requestAnimationFrame(tick);
        return;
      }
      this.lastModalFrame = ms;
      this.renderFrame(ms);
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public destroy(): void {
    cancelAnimationFrame(this.rafId);
  }
}
