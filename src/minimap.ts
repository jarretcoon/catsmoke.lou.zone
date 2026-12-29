export interface MapFeature {
  kind: 'road' | 'building' | 'water' | 'plaza' | 'park';
  x: number;
  z: number;
  w: number;
  d: number;
  color: string;
  label?: string;
}

export interface MapMarker {
  x: number;
  z: number;
  color: string;
  size?: number;
  shape?: 'dot' | 'square' | 'diamond';
  glyph?: string;
  /** The one place he is being led to: a ring round it, and on the radar it stays at the edge, with a point toward it, while it is out of range. */
  pin?: boolean;
}

import { boulevardX, roomPlans, spread, valley, valleySquares, type MapBase, type MapName, type MapView } from './realMap/mapDrawing.ts';
import { RadarZoom } from './radarSpan';

const RADAR_PX = 200;
/** How much ground the big map round Lou shows from top to bottom: about a mile. */
const NEAR_SPAN_M = 1600;
/** What the page of the whole valley shows: from Centennial Hills to Anthem, from Red Rock to Henderson. */
export const VALLEY: MapView = { minX: -18600, maxX: 20200, minZ: -21600, maxZ: 17600 };

/**
 * North-up radar. World +x = east, +z = south, so screen x = world x and screen y = world z.
 * M cycles: local radar → whole-Strip map → hidden. With `?map=real`: radar → a big map of the streets round Lou → a big map of the whole Strip → one of the whole valley → hidden.
 */
export class Minimap {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private mode: 'local' | 'near' | 'full' | 'valley' | 'off' = 'local';
  private staticLayer: HTMLCanvasElement | null = null;
  private bounds = { minX: -100, maxX: 100, minZ: -100, maxZ: 100 };
  /** `?map=real`: a drawing painted fresh each time, in place of the pre-rendered features. */
  private base: MapBase | null = null;
  /** The drawing as last painted for a big map: thousands of streets, so it is painted again only when the view has moved on. */
  private sheet: { canvas: HTMLCanvasElement; key: string } | null = null;
  /** Canvas pixels per CSS pixel. The radar is drawn at one size and stretched. */
  private dpr = 1;

  constructor(private readonly features: MapFeature[]) {
    this.canvas = document.getElementById('minimap') as HTMLCanvasElement;
    this.ctx = this.canvas.getContext('2d')!;
    for (const f of features) {
      this.bounds.minX = Math.min(this.bounds.minX, f.x - f.w / 2);
      this.bounds.maxX = Math.max(this.bounds.maxX, f.x + f.w / 2);
      this.bounds.minZ = Math.min(this.bounds.minZ, f.z - f.d / 2);
      this.bounds.maxZ = Math.max(this.bounds.maxZ, f.z + f.d / 2);
    }
    this.buildStaticLayer();
  }

  setBase(base: MapBase): void {
    this.base = base;
    this.bounds = { ...base.bounds };
  }

  cycle(): string {
    const order: (typeof this.mode)[] = this.base ? ['local', 'near', 'full', 'valley', 'off'] : ['local', 'full', 'off'];
    this.mode = order[(order.indexOf(this.mode) + 1) % order.length];
    this.canvas.hidden = this.mode === 'off';
    const big = !!this.base && (this.mode === 'near' || this.mode === 'full' || this.mode === 'valley');
    this.canvas.classList.toggle('minimap--big', big);
    this.canvas.classList.toggle('minimap--full', !big && this.mode === 'full');
    if (!big) {
      this.sheet = null;
      this.dpr = 1;
      if (this.canvas.width !== RADAR_PX || this.canvas.height !== RADAR_PX) this.canvas.width = this.canvas.height = RADAR_PX;
    }
    if (this.mode === 'local') return 'Radar';
    if (this.mode === 'off') return 'Map hidden';
    return !big ? 'Strip map' : this.mode === 'near' ? 'Map around Lou. M again for the whole Strip' : this.mode === 'full' ? 'The whole Strip. M again for the whole valley' : 'The whole valley. M again to close';
  }

  /** The big maps, at the size they have on the screen. */
  private drawBig(base: MapBase, catX: number, catZ: number, heading: number, markers: MapMarker[]): void {
    const ctx = this.ctx;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    const pw = Math.round(w * this.dpr);
    const ph = Math.round(h * this.dpr);
    if (this.canvas.width !== pw || this.canvas.height !== ph) [this.canvas.width, this.canvas.height] = [pw, ph];
    const [whole, wide] = [this.mode === 'full', this.mode === 'valley'];
    const page = whole || wide;
    const b = wide ? VALLEY : whole ? base.frame : base.bounds;
    const k = wide ? Math.min(h / (b.maxZ - b.minZ), w / (b.maxX - b.minX)) : whole ? (h - 24) / (b.maxZ - b.minZ) : h / NEAR_SPAN_M; // CSS px per metre
    const cx = page ? (b.minX + b.maxX) / 2 : catX;
    const cz = page ? (b.minZ + b.maxZ) / 2 : catZ;
    const at = (x: number, z: number): [number, number] => [(x - cx) * k + w / 2, (z - cz) * k + h / 2];

    const margin = page ? 0 : 60;
    const step = margin / k;
    const [sx, sz] = page ? [cx, cz] : [Math.round(cx / step) * step, Math.round(cz / step) * step];
    const key = `${this.mode} ${pw} ${ph} ${sx} ${sz} ${roomPlans.size} ${valleySquares.size} ${valley.map ? 1 : 0}`;
    if (this.sheet?.key !== key) {
      const canvas = this.sheet?.canvas ?? document.createElement('canvas');
      canvas.width = Math.round((w + margin * 2) * this.dpr);
      canvas.height = Math.round((h + margin * 2) * this.dpr);
      const g = canvas.getContext('2d')!;
      g.fillStyle = '#100e0b';
      g.fillRect(0, 0, canvas.width, canvas.height);
      const f = k * this.dpr;
      g.setTransform(f, 0, 0, f, canvas.width / 2 - sx * f, canvas.height / 2 - sz * f);
      const [rx, rz] = [(w / 2 + margin) / k, (h / 2 + margin) / k];
      base.paint(g, k, { minX: sx - rx, maxX: sx + rx, minZ: sz - rz, maxZ: sz + rz });
      this.sheet = { canvas, key };
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(this.sheet.canvas, ((sx - cx) * k - margin) * this.dpr, ((sz - cz) * k - margin) * this.dpr);
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.lineJoin = 'round';
    ctx.textBaseline = 'middle';

    if (whole) {
      ctx.fillStyle = 'rgba(16,14,11,0.35)'; // the streets step back behind the names
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#ffb84d';
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let z = b.minZ; z <= b.maxZ; z += 100) ctx.lineTo(...at(boulevardX(z), z));
      ctx.stroke();
    }

    // marks: up close every one with its sign; over the whole Strip only what he is after, what is after him, and homes; over the valley his own home before those for sale
    const HOME = /^(🏠|🔑)$/u;
    const marks = markers.filter((m) => !page || m.pin || m.shape === 'diamond' || m.glyph === '◆' || (whole && m.glyph === '!') || HOME.test(m.glyph ?? ''));
    if (wide) marks.sort((p, q) => Number(q.glyph === '🏠') - Number(p.glyph === '🏠'));
    const taken: [number, number, number, number][] = [];
    const free = (x0: number, y0: number, x1: number, y1: number): boolean => !taken.some((t) => x0 < t[2] && x1 > t[0] && y0 < t[3] && y1 > t[1]);
    for (const m of marks) {
      let [px, py] = at(m.x, m.z);
      if (m.pin) {
        const [dx, dy] = [px - w / 2, py - h / 2];
        const out = Math.max(Math.abs(dx) / (w / 2 - 24), Math.abs(dy) / (h / 2 - 24));
        if (out > 1) [px, py] = [w / 2 + dx / out, h / 2 + dy / out];
        this.drawPin(px, py, out > 1 ? Math.atan2(dy, dx) : null);
      }
      if (px < -8 || py < -8 || px > w + 8 || py > h + 8) continue;
      if (page && HOME.test(m.glyph ?? '') && !free(px - 10, py - 10, px + 10, py + 10)) continue;
      this.mark(m, px, py, wide ? 1.4 : whole ? 1.3 : 1.6);
      if (m.glyph) taken.push([px - 10, py - 10, px + 10, py + 10]);
    }

    const write = (n: MapName, px: number, py: number, align: CanvasTextAlign, font: string, color: string): void => {
      ctx.font = font;
      ctx.textAlign = align;
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = 'rgba(0,0,0,0.9)';
      ctx.strokeText(n.label, px, py);
      ctx.fillStyle = color;
      ctx.fillText(n.label, px, py);
    };
    const NAME = 'bold 12px system-ui, sans-serif';
    const STREET = 'italic 11px system-ui, sans-serif';
    if (wide) this.valleyNames(at, free, taken, w, h);
    else if (whole) {
      // (every line and dot first, then the names, so that none runs through one)
      const texts: (() => void)[] = [];
      const wideOf = (n: MapName, font: string): number => {
        ctx.font = font;
        return ctx.measureText(n.label).width;
      };
      /** How far the names along the Boulevard reach, to the west and to the east. */
      const reach: [number, number] = [w, 0];
      for (const side of ['w', 'e'] as const) {
        const row = base.labels.filter((n) => n.side === side).sort((a, c) => a.z - c.z);
        const ys = spread(row.map((n) => at(0, n.z)[1]), 14);
        const out = side === 'w' ? -1 : 1;
        row.forEach((n, i) => {
          const road = at(boulevardX(n.z), n.z);
          const px = at(boulevardX((ys[i] - h / 2) / k + cz), 0)[0] + out * 20;
          ctx.strokeStyle = 'rgba(255,244,214,0.55)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(road[0] + out * 3, road[1]);
          ctx.lineTo(px - out * 3, ys[i]);
          ctx.stroke();
          const end = px + out * wideOf(n, NAME);
          if (out < 0) reach[0] = Math.min(reach[0], end);
          else reach[1] = Math.max(reach[1], end);
          texts.push(() => write(n, px, ys[i], side === 'w' ? 'right' : 'left', NAME, '#fff4d6'));
        });
      }
      // down the two edges: the streets, and the places that stand off the Boulevard, each with a line to its dot
      const far = base.labels.filter((n) => !n.side);
      for (const out of [-1, 1]) {
        const off = far.filter((n) => Math.sign(n.x - boulevardX(n.z)) === out);
        const row = [...off, ...(out < 0 ? base.streets.filter((n) => n.side) : [])].sort((a, c) => a.z - c.z);
        const ys = spread(row.map((n) => at(0, n.z)[1]), 14);
        // clear of the names along the Boulevard, and with room for its own
        const widest = Math.max(0, ...row.map((n) => wideOf(n, off.includes(n) ? NAME : STREET)));
        const beside = at(out < 0 ? b.minX : b.maxX, 0)[0] + out * (out < 0 ? 26 : 6);
        const edge = out < 0 ? Math.max(widest + 5, Math.min(beside, reach[0] - 9)) : Math.min(w - widest - 5, Math.max(beside, reach[1] + 9));
        row.forEach((n, i) => {
          const place = off.includes(n);
          if (place) {
            const [px, py] = at(n.x, n.z);
            ctx.strokeStyle = 'rgba(159,216,255,0.7)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.lineTo(edge - out * 3, ys[i]);
            ctx.stroke();
            ctx.fillStyle = '#9fd8ff';
            ctx.fillRect(px - 2.5, py - 2.5, 5, 5);
          }
          texts.push(() => write(n, edge, ys[i], out < 0 ? 'right' : 'left', place ? NAME : STREET, place ? '#9fd8ff' : '#c9bda3'));
        });
      }
      for (const text of texts) text();
    } else {
      // names round Lou, most important first, never on top of each other or of a mark
      for (const [names, font, color] of [[base.labels, NAME, '#fff4d6'], [base.streets, STREET, '#c9bda3']] as const) {
        ctx.font = font;
        for (const n of names) {
          const [x, y] = at(n.x, n.z);
          const half = ctx.measureText(n.label).width / 2 + 3;
          if (x < -half || x > w + half || y < -8 || y > h + 8) continue;
          const px = Math.min(w - half, Math.max(half, x));
          const py = [0, -15, 15, -30, 30].map((dy) => y + dy).find((q) => free(px - half, q - 8, px + half, q + 8));
          if (py === undefined) continue;
          taken.push([px - half, py - 8, px + half, py + 8]);
          write(n, px, py, 'center', font, color);
        }
      }
    }

    this.arrow(...at(whole ? Math.min(catX, cx + (w / 2 - 10) / k) : catX, catZ), heading, 1.25); // (out at the far end of the airport: at the edge)
    write({ x: 0, z: 0, label: wide ? 'N ↑   Las Vegas Valley' : whole ? 'N ↑   The Strip' : 'N ↑' }, 10, 16, 'left', 'bold 13px system-ui, sans-serif', 'rgba(255,255,255,0.85)');
  }

  /** The freeways' numbers on their shields, the places, and the parts of the valley in wide grey letters; none on top of another. */
  private valleyNames(at: (x: number, z: number) => [number, number], free: (x0: number, y0: number, x1: number, y1: number) => boolean, taken: [number, number, number, number][], w: number, h: number): void {
    const ctx = this.ctx;
    ctx.textAlign = 'center';
    for (const n of valley.map?.names ?? []) {
      const [x, y] = at(n.x, n.z);
      ctx.font = n.kind === 'town' ? '600 11px system-ui, sans-serif' : n.kind === 'road' ? 'bold 10px system-ui, sans-serif' : 'bold 12px system-ui, sans-serif';
      ctx.letterSpacing = n.kind === 'town' ? '1.5px' : '0px';
      const text = n.kind === 'town' ? n.label.toUpperCase() : n.label;
      const half = ctx.measureText(text).width / 2 + (n.kind === 'road' ? 5 : 3);
      const px = Math.min(w - half - 2, Math.max(half + 2, x));
      const py = n.kind === 'road' ? y : [0, -14, 14, -28, 28].map((dy) => y + dy).find((q) => free(px - half, q - 7, px + half, q + 7));
      if (py === undefined || py < 28 || py > h - 8 || !free(px - half, py - 7, px + half, py + 7)) continue;
      taken.push([px - half, py - 7, px + half, py + 7]);
      if (n.kind === 'road') {
        const inter = /^(I-|215)/.test(n.label);
        ctx.fillStyle = inter ? '#24478f' : '#f2efe6';
        ctx.strokeStyle = inter ? '#f2efe6' : '#15130f';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(px - half, py - 7, half * 2, 14, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = inter ? '#ffffff' : '#15130f';
        ctx.fillText(text, px, py + 0.5);
        continue;
      }
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = 'rgba(0,0,0,0.85)';
      ctx.strokeText(text, px, py);
      ctx.fillStyle = n.kind === 'town' ? '#b5aa93' : '#fff4d6';
      ctx.fillText(text, px, py);
    }
    ctx.letterSpacing = '0px';
  }

  private mark(m: MapMarker, px: number, py: number, grow: number): void {
    const ctx = this.ctx;
    const r = (m.size ?? 3) * grow;
    ctx.fillStyle = m.color;
    if (m.glyph) {
      ctx.font = `bold ${Math.round(r * 4)}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(0,0,0,0.8)';
      ctx.strokeText(m.glyph, px, py);
      ctx.fillText(m.glyph, px, py);
    } else if (m.shape === 'square') {
      ctx.fillRect(px - r, py - r, r * 2, r * 2);
    } else if (m.shape === 'diamond') {
      // A different shape with a white edge, so "chasing" doesn't depend on telling red from blue apart.
      const d = r * 1.35;
      ctx.beginPath();
      ctx.moveTo(px, py - d);
      ctx.lineTo(px + d, py);
      ctx.lineTo(px, py + d);
      ctx.lineTo(px - d, py);
      ctx.closePath();
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#fff';
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  /** Lou's arrow (heading: 0 = facing +z / south). */
  private arrow(px: number, py: number, heading: number, grow: number): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(-heading + Math.PI);
    ctx.scale(grow, grow);
    ctx.fillStyle = '#ff9a3c';
    ctx.strokeStyle = '#1b0e02';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -9);
    ctx.lineTo(6, 7);
    ctx.lineTo(0, 3);
    ctx.lineTo(-6, 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  /** Pre-render every static feature once at 2 px per meter. */
  private buildStaticLayer(): void {
    const ppm = 2;
    const b = this.bounds;
    const c = document.createElement('canvas');
    c.width = Math.ceil((b.maxX - b.minX) * ppm);
    c.height = Math.ceil((b.maxZ - b.minZ) * ppm);
    const g = c.getContext('2d')!;
    g.fillStyle = '#1a1712';
    g.fillRect(0, 0, c.width, c.height);
    const order: MapFeature['kind'][] = ['plaza', 'park', 'water', 'road', 'building'];
    for (const kind of order) {
      for (const f of this.features) {
        if (f.kind !== kind) continue;
        g.fillStyle = f.color;
        g.fillRect((f.x - f.w / 2 - b.minX) * ppm, (f.z - f.d / 2 - b.minZ) * ppm, f.w * ppm, f.d * ppm);
        if (kind === 'building') {
          g.strokeStyle = 'rgba(0,0,0,0.55)';
          g.lineWidth = 2;
          g.strokeRect((f.x - f.w / 2 - b.minX) * ppm, (f.z - f.d / 2 - b.minZ) * ppm, f.w * ppm, f.d * ppm);
        }
      }
    }
    g.font = 'bold 22px system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (const f of this.features) {
      if (!f.label) continue;
      const px = (f.x - b.minX) * ppm;
      const pz = (f.z - b.minZ) * ppm;
      g.lineWidth = 5;
      g.strokeStyle = 'rgba(0,0,0,0.85)';
      g.strokeText(f.label, px, pz);
      g.fillStyle = '#fff4d6';
      g.fillText(f.label, px, pz);
    }
    this.staticLayer = c;
  }

  /** The ring under a pinned marker, with a point toward `way` when the place is further out. */
  private drawPin(px: number, py: number, way: number | null): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(px, py);
    ctx.fillStyle = 'rgba(16,14,11,0.75)';
    ctx.strokeStyle = '#ffd24d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (way !== null) {
      ctx.rotate(way);
      ctx.fillStyle = '#ffd24d';
      ctx.beginPath();
      ctx.moveTo(19, 0);
      ctx.lineTo(13, -5);
      ctx.lineTo(13, 5);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  private readonly zoom = new RadarZoom();

  /** `height`: how far up he flies, 0 for everybody on the ground. */
  draw(catX: number, catZ: number, heading: number, markers: MapMarker[], height = 0): void {
    const near = this.zoom.see(catX, catZ, height, performance.now() / 1000);
    if (this.base && (this.mode === 'near' || this.mode === 'full' || this.mode === 'valley') && this.canvas.offsetWidth) return this.drawBig(this.base, catX, catZ, heading, markers);
    // (hidden by CSS on phone screens, where the map lives in Lou's phone: nothing to draw)
    if (this.mode === 'off' || !this.staticLayer || !this.canvas.offsetWidth) return;
    const ctx = this.ctx;
    const W = this.canvas.width;
    const H = this.canvas.height;
    const b = this.bounds;
    const ppm = 2;

    // World meters visible across the canvas.
    const span = this.mode === 'local' ? near : Math.max(b.maxX - b.minX, b.maxZ - b.minZ) * 1.02;
    const scale = W / span; // canvas px per meter
    const cx = this.mode === 'local' ? catX : (b.minX + b.maxX) / 2;
    const cz = this.mode === 'local' ? catZ : (b.minZ + b.maxZ) / 2;

    ctx.save();
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#100e0b';
    ctx.fillRect(0, 0, W, H);
    const toScreen = (x: number, z: number) => [(x - cx) * scale + W / 2, (z - cz) * scale + H / 2] as const;
    if (this.base) {
      ctx.save();
      ctx.transform(scale, 0, 0, scale, W / 2 - cx * scale, H / 2 - cz * scale);
      const [rx, rz] = [W / 2 / scale, H / 2 / scale];
      this.base.paint(ctx, scale, { minX: cx - rx, maxX: cx + rx, minZ: cz - rz, maxZ: cz + rz });
      ctx.restore();
    } else {
      const sx = (cx - span / 2 - b.minX) * ppm;
      const sz = (cz - span / 2 - b.minZ) * ppm;
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(this.staticLayer, sx, sz, span * ppm, span * ppm, 0, 0, W, H);
    }

    for (const m of markers) {
      let [px, py] = toScreen(m.x, m.z);
      if (m.pin) {
        const [dx, dy] = [px - W / 2, py - H / 2];
        const out = Math.max(Math.abs(dx) / (W / 2 - 20), Math.abs(dy) / (H / 2 - 20));
        if (out > 1) [px, py] = [W / 2 + dx / out, H / 2 + dy / out];
        this.drawPin(px, py, out > 1 ? Math.atan2(dy, dx) : null);
      }
      if (px < -8 || py < -8 || px > W + 8 || py > H + 8) continue;
      this.mark(m, px, py, this.mode === 'full' ? 0.9 : 1.2);
    }
    this.arrow(...toScreen(catX, catZ), heading, 1);
    ctx.restore();

    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('N ↑', 6, 14);
  }
}
