// The front doors of the valley's real banks and car dealers (data/street/money-spots.json, made by scripts/money-spots.mjs): each gets a lit entrance, its name over
// the door and a cash machine beside it when Lou comes near, on the wall that faces its street. The car tower on Twain Avenue is a landmark of its own.
import * as THREE from 'three';
import file from '../../data/street/money-spots.json';
import type { ShopSpot } from '../world/builder';
import { fitText } from '../world/themedKit';

export interface MoneyPlace {
  bank: boolean;
  name: string;
  x: number;
  z: number;
  /** The way out of its wall. */
  yaw: number;
  /** It stands in the map already (the car tower). */
  own?: boolean;
}
export const PLACES: readonly MoneyPlace[] = [
  ...(file.spots as [number, string, number, number, number][]).map(([k, name, x, z, yaw]) => ({ bank: k === 0, name, x, z, yaw })),
  { bank: false, name: 'Carvana', x: -778.7, z: -812.6, yaw: 0, own: true },
];

/** The nearest bank or dealer, and how far, metres. */
export function nearestPlace(bank: boolean, x: number, z: number): { place: MoneyPlace; far: number } {
  let place = PLACES[0], far = Infinity;
  for (const p of PLACES) {
    const d = p.bank === bank ? Math.hypot(p.x - x, p.z - z) : Infinity;
    if (d < far) [place, far] = [p, d];
  }
  return { place, far };
}
const WAYS = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'];
/** "U.S. Bank, 0.7 miles east". */
export function wayTo(bank: boolean, x: number, z: number): string {
  const { place: p, far } = nearestPlace(bank, x, z), miles = far / 1609.34;
  const way = WAYS[(Math.round(Math.atan2(p.x - x, -(p.z - z)) / (Math.PI / 4)) + 8) % 8];
  return `${p.name}, ${miles < 0.1 ? `${Math.round(far * 1.0936)} yards` : `${miles.toFixed(1)} miles`} ${way}`;
}

const NEAR = 170, FAR = 230;

export class MoneySpots {
  private readonly up = new Map<MoneyPlace, { group: THREE.Group; spots: ShopSpot[]; art: { dispose(): void }[] }>();
  private readonly mats: Record<'frame' | 'glass' | 'lamp' | 'mat', THREE.Material>;
  private wait = 0;
  constructor(private readonly scene: THREE.Scene, private readonly shops: ShopSpot[]) {
    this.mats = {
      frame: new THREE.MeshStandardMaterial({ color: 0x39424c, roughness: 0.45, metalness: 0.5 }),
      glass: new THREE.MeshStandardMaterial({ color: 0x6f98a8, roughness: 0.12, metalness: 0.4, emissive: 0xffe2b0, emissiveIntensity: 0.28 }),
      lamp: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff3d8, emissiveIntensity: 0.9 }),
      mat: new THREE.MeshStandardMaterial({ color: 0x2a2c30, roughness: 0.95 }),
    };
  }

  /** Every frame; it looks round twice a second. */
  tick(dt: number, at: { x: number; z: number }): void {
    this.wait -= dt;
    if (this.wait > 0) return;
    this.wait = 0.5;
    for (const [p, had] of this.up) {
      if (Math.hypot(p.x - at.x, p.z - at.z) < FAR) continue;
      this.scene.remove(had.group);
      for (const a of had.art) a.dispose();
      for (const s of had.spots) this.shops.splice(this.shops.indexOf(s), 1);
      this.up.delete(p);
    }
    // one a look: a corner with three banks is not a hitch
    const next = PLACES.find((p) => !p.own && !this.up.has(p) && Math.hypot(p.x - at.x, p.z - at.z) < NEAR);
    if (next) this.build(next);
  }

  private build(p: MoneyPlace): void {
    const group = new THREE.Group(), art: { dispose(): void }[] = [];
    group.name = 'money door';
    group.position.set(p.x, 0, p.z);
    group.rotation.y = p.yaw;
    const box = (w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material): void => {
      const g = new THREE.BoxGeometry(w, h, d), o = new THREE.Mesh(g, m);
      o.position.set(x, y, z);
      o.castShadow = d > 0.5;
      art.push(g);
      group.add(o);
    };
    const { frame, glass, lamp, mat } = this.mats;
    // two leaves of glass in a dark frame, a lit canopy over them, a mat before them
    box(2.7, 2.62, 0.1, 0, 1.31, 0.05, frame);
    for (const s of [-1, 1]) {
      box(1.14, 2.34, 0.04, s * 0.62, 1.25, 0.11, glass);
      box(0.05, 1.1, 0.07, s * 0.14, 1.2, 0.17, lamp);
    }
    box(3.6, 0.2, 1.1, 0, 2.86, 0.55, frame);
    box(3.2, 0.03, 0.8, 0, 2.75, 0.55, lamp);
    box(2.4, 0.03, 1.1, 0, 0.16, 0.72, mat);
    const picture = (w: number, h: number, wide: number, tall: number, x: number, y: number, z: number, draw: (g: CanvasRenderingContext2D) => void, glow: number): void => {
      const c = document.createElement('canvas');
      [c.width, c.height] = [w, h];
      draw(c.getContext('2d')!);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      const m = new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: glow, roughness: 0.5 }), g = new THREE.PlaneGeometry(wide, tall), o = new THREE.Mesh(g, m);
      o.position.set(x, y, z);
      art.push(t, m, g);
      group.add(o);
    };
    const back = p.bank ? '#12324f' : '#7c1420';
    picture(768, 128, 4.8, 0.8, 0, 3.42, 0.62, (g) => {
      g.fillStyle = back;
      g.fillRect(0, 0, 768, 128);
      g.fillStyle = '#ffffff';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      fitText(g, p.name.toUpperCase(), 384, 68, 72, 720);
    }, 0.55);
    box(4.9, 0.9, 0.56, 0, 3.42, 0.32, frame);
    const out = (x: number, z: number): THREE.Vector3 => new THREE.Vector3(p.x + Math.cos(p.yaw) * x + Math.sin(p.yaw) * z, 0.15, p.z - Math.sin(p.yaw) * x + Math.cos(p.yaw) * z);
    const spots: ShopSpot[] = [{ kind: 'store', position: out(0, 1.2), radius: 2, label: p.name, catalog: p.bank ? 'bank' : 'dealer', hint: p.bank ? 'an account, cards, loans' : 'cars to buy, or to pay by the month' }];
    if (p.bank) {
      // the machine in the wall
      box(1.02, 1.5, 0.16, 2.35, 1.12, 0.06, frame);
      picture(256, 384, 0.86, 1.3, 2.35, 1.14, 0.145, (g) => {
        g.fillStyle = '#1b2530';
        g.fillRect(0, 0, 256, 384);
        g.fillStyle = back;
        g.fillRect(0, 0, 256, 60);
        g.fillStyle = '#ffffff';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.font = 'bold 44px Arial, sans-serif';
        g.fillText('ATM', 128, 32);
        g.fillStyle = '#3fb7ea';
        g.fillRect(34, 78, 188, 120);
        g.fillStyle = '#ffffff';
        g.font = 'bold 22px Arial, sans-serif';
        g.fillText('Insert card', 128, 126);
        g.fillText('or paw', 128, 156);
        g.fillStyle = '#c9d2d8';
        for (let i = 0; i < 12; i++) g.fillRect(52 + (i % 3) * 32, 222 + Math.floor(i / 3) * 24, 24, 17);
        g.fillStyle = '#7be08a';
        g.fillRect(168, 226, 54, 10);
        g.fillStyle = '#0a0d10';
        g.fillRect(40, 338, 176, 18);
      }, 0.5);
      spots.push({ kind: 'store', position: out(2.35, 0.9), radius: 1.1, label: `${p.name} ATM`, catalog: 'atm-branch', hint: 'cash from his account' });
    }
    this.scene.add(group);
    this.shops.push(...spots);
    this.up.set(p, { group, spots, art });
  }
}
