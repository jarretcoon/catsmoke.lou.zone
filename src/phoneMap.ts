import type { MapFeature, MapMarker } from './minimap';
import type { MapBase } from './realMap/mapDrawing.ts';
import type { MapLayer } from './streaming/mapPyramid';

/**
 * The phone's Strip map: the same features the minimap uses, drawn as vectors (crisp at every zoom, no big
 * pre-rendered canvas), north up, with names, Lou's arrow and the mission markers. Drag pans, the wheel or a
 * pinch zooms, and it can follow Lou. Draws only while it's on screen.
 */

export interface CatPin {
  x: number;
  z: number;
  /** 0 = facing +z (south), like the minimap. */
  yaw: number;
}

const KIND_ORDER: MapFeature['kind'][] = ['plaza', 'park', 'water', 'road', 'building'];
/** Metres per CSS pixel: zoomed all the way in, and all the way out. */
const MIN_MPP = 0.12;
const MAX_MPP = 6;
/** Zoomed all the way out when a layer shows the valley beyond the Strip (a phone screen then shows about 50 km). */
const MAX_MPP_LAYER = 120;
/** Zoomed all the way out on a drawn base (`?map=real`: the whole valley). */
const MAX_MPP_BASE = 100;

export class StripMap {
  /** Centre of the view (world metres) and the zoom (metres per CSS pixel). */
  cx = 0;
  cz = 0;
  mpp = 0.8;
  /** Keep Lou in the middle (until the player drags). */
  follow = true;
  private readonly sorted: MapFeature[];
  private labelled: MapFeature[];
  readonly bounds = { minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity };
  private ctx: CanvasRenderingContext2D;
  private w = 0;
  private h = 0;
  private dpr = 1;

  /**
   * `layer`: what the map shows beyond the shapes it was given (the streamed valley: hero districts and the tile pyramid, streaming/mapPyramid.ts).
   * Drawn under the Strip's own shapes. While it is idle (nothing is registered) the map is exactly what it was without one.
   */
  constructor(
    private readonly canvas: HTMLCanvasElement,
    features: MapFeature[],
    private readonly layer: MapLayer | null = null,
    /** `?map=real`: the drawing under everything, once it has arrived. */
    private readonly baseOf: () => MapBase | null = () => null
  ) {
    this.ctx = canvas.getContext('2d')!;
    this.sorted = KIND_ORDER.flatMap((k) => features.filter((f) => f.kind === k));
    this.labelled = features.filter((f) => f.label).sort((a, b) => b.w * b.d - a.w * a.d);
    for (const f of features) {
      this.bounds.minX = Math.min(this.bounds.minX, f.x - f.w / 2);
      this.bounds.maxX = Math.max(this.bounds.maxX, f.x + f.w / 2);
      this.bounds.minZ = Math.min(this.bounds.minZ, f.z - f.d / 2);
      this.bounds.maxZ = Math.max(this.bounds.maxZ, f.z + f.d / 2);
    }
    if (!features.length) Object.assign(this.bounds, { minX: -100, maxX: 100, minZ: -100, maxZ: 100 });
    this.takeBase();
  }

  private base: MapBase | null = null;

  /** The drawing is fetched: a map made before it arrived takes it up at its next draw. */
  private takeBase(): void {
    if (this.base) return;
    this.base = this.baseOf();
    if (!this.base) return;
    Object.assign(this.bounds, this.base.bounds);
    this.labelled = this.base.labels.map((n) => ({ kind: 'building', x: n.x, z: n.z, w: 0, d: 0, color: '', label: n.label })); // names only, in the base's order
  }

  /** Match the canvas buffer to its CSS size (call when it's shown or resized). */
  fit(): boolean {
    const r = this.canvas.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return false;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(r.width * dpr);
    const h = Math.round(r.height * dpr);
    if (w !== this.canvas.width || h !== this.canvas.height) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    this.w = r.width;
    this.h = r.height;
    this.dpr = dpr;
    return true;
  }

  /** Zoom by a factor about a screen point (CSS px in the canvas). */
  zoomAt(factor: number, sx = this.w / 2, sy = this.h / 2): void {
    const wx = this.cx + (sx - this.w / 2) * this.mpp;
    const wz = this.cz + (sy - this.h / 2) * this.mpp;
    this.mpp = Math.min(this.maxMpp(), Math.max(MIN_MPP, this.mpp * factor));
    this.cx = wx - (sx - this.w / 2) * this.mpp;
    this.cz = wz - (sy - this.h / 2) * this.mpp;
    this.clamp();
  }

  pan(dxPx: number, dyPx: number): void {
    this.cx -= dxPx * this.mpp;
    this.cz -= dyPx * this.mpp;
    this.follow = false;
    this.clamp();
  }

  centerOn(x: number, z: number, mpp?: number): void {
    this.cx = x;
    this.cz = z;
    if (mpp) this.mpp = Math.min(this.maxMpp(), Math.max(MIN_MPP, mpp));
    this.clamp();
  }

  /** The whole Strip, top to bottom. */
  showAll(): void {
    const b = this.bounds;
    this.follow = false;
    this.centerOn((b.minX + b.maxX) / 2, (b.minZ + b.maxZ) / 2, Math.max((b.maxX - b.minX) / Math.max(1, this.w), (b.maxZ - b.minZ) / Math.max(1, this.h)) * 1.04);
  }

  /** The layer, while it has something to show. */
  private activeLayer(): MapLayer | null {
    return this.layer && !this.layer.idle() ? this.layer : null;
  }

  private maxMpp(): number {
    if (this.activeLayer()?.bounds()) return MAX_MPP_LAYER;
    return this.base ? MAX_MPP_BASE : MAX_MPP;
  }

  private clamp(): void {
    const own = this.base?.world ?? this.bounds;
    const lb = this.activeLayer()?.bounds();
    const b = lb ? { minX: Math.min(own.minX, lb.minX), maxX: Math.max(own.maxX, lb.maxX), minZ: Math.min(own.minZ, lb.minZ), maxZ: Math.max(own.maxZ, lb.maxZ) } : own;
    this.cx = Math.min(b.maxX, Math.max(b.minX, this.cx));
    this.cz = Math.min(b.maxZ, Math.max(b.minZ, this.cz));
  }

  /** Screen point (CSS px) → world x, z. */
  toWorld(sx: number, sy: number): [number, number] {
    return [this.cx + (sx - this.w / 2) * this.mpp, this.cz + (sy - this.h / 2) * this.mpp];
  }

  draw(cat: CatPin, markers: MapMarker[], t: number, opts: { compact?: boolean } = {}): void {
    if (!this.w) return;
    this.takeBase();
    if (this.follow) this.centerOn(cat.x, cat.z);
    const g = this.ctx;
    const k = 1 / this.mpp; // CSS px per metre
    const ox = this.w / 2 - this.cx * k;
    const oz = this.h / 2 - this.cz * k;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    g.fillStyle = '#17140f';
    g.fillRect(0, 0, this.w, this.h);
    // a faint 100 m grid, so empty desert still reads as a map
    if (!opts.compact) {
      g.strokeStyle = 'rgba(255,240,210,0.045)';
      g.lineWidth = 1;
      g.beginPath();
      const step = this.mpp > 2.5 ? 500 : 100;
      for (let x = Math.ceil((this.cx - this.w / 2 * this.mpp) / step) * step; x < this.cx + (this.w / 2) * this.mpp; x += step) {
        g.moveTo(Math.round(ox + x * k) + 0.5, 0);
        g.lineTo(Math.round(ox + x * k) + 0.5, this.h);
      }
      for (let z = Math.ceil((this.cz - this.h / 2 * this.mpp) / step) * step; z < this.cz + (this.h / 2) * this.mpp; z += step) {
        g.moveTo(0, Math.round(oz + z * k) + 0.5);
        g.lineTo(this.w, Math.round(oz + z * k) + 0.5);
      }
      g.stroke();
    }
    const x0 = this.cx - (this.w / 2) * this.mpp;
    const x1 = this.cx + (this.w / 2) * this.mpp;
    const z0 = this.cz - (this.h / 2) * this.mpp;
    const z1 = this.cz + (this.h / 2) * this.mpp;
    if (this.base) {
      g.save();
      g.transform(k, 0, 0, k, ox, oz);
      this.base.paint(g, k, { minX: x0, maxX: x1, minZ: z0, maxZ: z1 });
      g.restore();
    }
    const outline = k > 1.2;
    const paint = (f: MapFeature): void => {
      if (f.x + f.w / 2 < x0 || f.x - f.w / 2 > x1 || f.z + f.d / 2 < z0 || f.z - f.d / 2 > z1) return;
      const sx = ox + (f.x - f.w / 2) * k;
      const sy = oz + (f.z - f.d / 2) * k;
      const sw = Math.max(1, f.w * k);
      const sh = Math.max(1, f.d * k);
      g.fillStyle = f.color;
      g.fillRect(sx, sy, sw, sh);
      if (outline && f.kind === 'building') {
        g.strokeStyle = 'rgba(0,0,0,0.5)';
        g.lineWidth = 1;
        g.strokeRect(sx + 0.5, sy + 0.5, sw - 1, sh - 1);
      }
    };
    // beyond the Strip: the streamed valley, under the Strip's own shapes (nothing here while the layer is idle)
    const layer = this.activeLayer();
    // (so far out that the Strip is a finger wide: the names of the valley)
    let labels = this.base?.farNames(k)?.map((n): MapFeature => ({ kind: 'building', x: n.x, z: n.z, w: 0, d: 0, color: '', label: n.label })) ?? this.labelled;
    let layerMarkers: ReadonlyArray<MapMarker> = [];
    if (layer) {
      const view = { minX: x0, maxX: x1, minZ: z0, maxZ: z1, mpp: this.mpp };
      const extra = layer.features(view);
      for (const kind of KIND_ORDER) for (const f of extra) if (f.kind === kind) paint(f);
      const named = extra.filter((f) => f.label);
      if (named.length) labels = this.labelled.concat(named.slice().sort((a, b) => b.w * b.d - a.w * a.d));
      layerMarkers = layer.markers(view);
    }
    for (const f of this.sorted) paint(f);

    // names, biggest first, never on top of each other
    if (!opts.compact || k > 0.6) {
      const placed: Array<[number, number, number, number]> = [];
      const size = Math.round(Math.min(15, Math.max(10, 9 + k * 2.2)));
      g.font = `700 ${size}px system-ui, sans-serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.lineJoin = 'round';
      // Lou's arrow is drawn last, over everything: a name it would lie on goes under it, or over it where that is taken
      const [lx, ly, lr] = [ox + cat.x * k, oz + cat.z * k, opts.compact ? 9 : 13];
      for (const f of labels) {
        const px = ox + f.x * k;
        let py = oz + f.z * k;
        if (px < -40 || py < -10 || px > this.w + 40 || py > this.h + 10) continue;
        const tw = g.measureText(f.label!).width;
        const boxAt = (y: number): [number, number, number, number] => [px - tw / 2 - 3, y - size / 2 - 2, px + tw / 2 + 3, y + size / 2 + 2];
        const taken = ([a, c, d, e]: readonly number[]): boolean => placed.some((p) => a < p[2] && d > p[0] && c < p[3] && e > p[1]);
        const own = boxAt(py);
        const clear = lr + size / 2 + 3;
        const tries = own[0] < lx + lr && own[2] > lx - lr && own[1] < ly + lr && own[3] > ly - lr ? [ly + clear, ly - clear] : [py];
        const free = tries.find((y) => !taken(boxAt(y)));
        if (free === undefined) continue;
        py = free;
        placed.push(boxAt(py));
        g.lineWidth = 3.5;
        g.strokeStyle = 'rgba(10,8,6,0.9)';
        g.strokeText(f.label!, px, py);
        g.fillStyle = '#fff1d0';
        g.fillText(f.label!, px, py);
      }
    }

    // markers: a fixed size on screen whatever the zoom
    const scale = opts.compact ? 0.8 : 1.15;
    // (with the whole valley on it: where he is led to, his missions and his homes, not every door on the Strip)
    if (this.base?.farNames(k)) markers = markers.filter((m) => m.pin || m.glyph === '◆' || m.glyph === '🏠' || m.shape === 'diamond');
    for (const m of layerMarkers.length ? [...layerMarkers, ...markers] : markers) {
      const px = ox + m.x * k;
      const py = oz + m.z * k;
      if (px < -12 || py < -12 || px > this.w + 12 || py > this.h + 12) continue;
      const r = (m.size ?? 3) * scale;
      if (m.pin) {
        // the door the place text leads to
        g.beginPath();
        g.arc(px, py, 11, 0, Math.PI * 2);
        g.fillStyle = 'rgba(16,14,11,0.75)';
        g.fill();
        g.lineWidth = 2;
        g.strokeStyle = '#ffd24d';
        g.stroke();
      }
      if (m.glyph === '!' || m.glyph === '◆') {
        // missions: a big badge (gold "!" to start one, green diamond = where to go now)
        g.fillStyle = m.color;
        g.beginPath();
        g.arc(px, py, r * 2.1, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = 'rgba(0,0,0,0.75)';
        g.lineWidth = 2;
        g.stroke();
        g.fillStyle = '#1a1206';
        g.font = `900 ${Math.round(r * 2.6)}px system-ui, sans-serif`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(m.glyph, px, py + 0.5);
      } else if (m.glyph) {
        // shops, food, stops: small, like the minimap draws them
        g.font = `800 ${opts.compact ? 9 : 11}px system-ui, sans-serif`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.lineWidth = 3;
        g.strokeStyle = 'rgba(0,0,0,0.85)';
        g.strokeText(m.glyph, px, py);
        g.fillStyle = m.color;
        g.fillText(m.glyph, px, py);
      } else {
        g.fillStyle = m.color;
        if (m.shape === 'square') g.fillRect(px - r, py - r, r * 2, r * 2);
        else {
          g.beginPath();
          g.arc(px, py, r, 0, Math.PI * 2);
          g.fill();
        }
      }
    }

    // Lou: a pulsing halo and an arrow
    const px = ox + cat.x * k;
    const py = oz + cat.z * k;
    const pulse = 0.5 + 0.5 * Math.sin(t * 4);
    g.fillStyle = `rgba(255,154,60,${0.18 + 0.14 * pulse})`;
    g.beginPath();
    g.arc(px, py, (opts.compact ? 10 : 15) + pulse * 4, 0, Math.PI * 2);
    g.fill();
    g.save();
    g.translate(px, py);
    g.rotate(-cat.yaw + Math.PI);
    const a = opts.compact ? 0.85 : 1.25;
    g.fillStyle = '#ff9a3c';
    g.strokeStyle = '#1b0e02';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(0, -10 * a);
    g.lineTo(7 * a, 8 * a);
    g.lineTo(0, 3.5 * a);
    g.lineTo(-7 * a, 8 * a);
    g.closePath();
    g.fill();
    g.stroke();
    g.restore();

    if (!opts.compact) {
      // scale bar
      const [metres, says] = this.base ? this.base.scale(this.mpp) : ((m): [number, string] => [m, `${m} m`])(this.mpp > 2.5 ? 500 : this.mpp > 0.9 ? 200 : this.mpp > 0.4 ? 50 : 20);
      const len = metres * k;
      const y = this.h - 44; // clear of the phone's home bar
      g.fillStyle = 'rgba(10,8,6,0.65)';
      g.fillRect(10, y - 8, len + 56, 18);
      g.fillStyle = '#fff1d0';
      g.fillRect(16, y, len, 3);
      g.font = '600 11px system-ui, sans-serif';
      g.textAlign = 'left';
      g.textBaseline = 'middle';
      g.fillText(says, 22 + len, y + 1.5);
    }
  }
}
