/** The floor Lou is on, for the radar and the phone's Map: walls, doors, moving stairs, counters, the ways to the seats and the seats themselves. */
import type { DistrictBuilder } from '../../../streaming/districtBuilder.ts';
import { roomPlans } from '../../../realMap/mapDrawing.ts';
import {
  AISLES, ATRIUM_HALF, BRIDGE, COLUMNS, COLUMN_R, COUNTERS, DOORS, ER, ET, FIXTURES, FLIGHTS, LANDING, LOBBY, PORTALS, R, RING_HALF, ROBOTS, SEAT_HALF, STAGE, STANDS, WALL_IN, WALL_OUT, Y,
  standEnd, toXZ,
} from './plan.ts';

const PX = 4;
const HALF = WALL_OUT + 1.6;
const ICON: Record<string, string> = {
  'box-office': '🎟️', store: '🛍️', 'lobby-bar': '🥨', 'atrium-bar': '🍹', 'west-bar': '🌭', 'east-bar': '🍗', 'west-200': '🍺', 'east-200': '🍕', 'west-300': '🍺', 'east-300': '🌮', 'gallery-bar': '🍿',
};
/** The storeys as the map shows them: the floor in front, the stand reached from it, how far in and out its floor goes. */
const FLOORS = [
  { y: Y.l1, stand: 0 },
  { y: Y.l2, stand: 0 },
  { y: Y.l4, stand: 1 },
  { y: Y.l6, stand: 2 },
  { y: Y.l7, stand: 3 },
] as const;

export interface FloorMap {
  /** He is at height y; `stand` is the stand he is in, or -1. */
  at(y: number, stand: number): void;
  dispose(): void;
}

export function floorMap(b: DistrictBuilder, cx: number, cz: number): FloorMap {
  const size = Math.ceil(HALF * 2 * PX);
  const canvas = b.res.canvas(size, size);
  const g = canvas.getContext('2d')!;
  let shown = -1;
  /** From (t, s) to the sheet, which lies as the world does. */
  const frame = (): void => g.setTransform(ET[0] * PX, ET[1] * PX, ER[0] * PX, ER[1] * PX, size / 2, size / 2);
  const angle = (phi: number): number => Math.PI / 2 - phi;
  const ring = (r0: number, r1: number, p0: number, p1: number, color: string): void => {
    g.fillStyle = color;
    g.beginPath();
    g.arc(0, 0, r1, angle(p0), angle(p1), true);
    g.arc(0, 0, r0, angle(p1), angle(p0), false);
    g.closePath();
    g.fill();
  };
  const ray = (phi: number, r0: number, r1: number, w: number, color: string): void => {
    g.strokeStyle = color;
    g.lineWidth = w;
    g.beginPath();
    g.moveTo(Math.sin(phi) * r0, Math.cos(phi) * r0);
    g.lineTo(Math.sin(phi) * r1, Math.cos(phi) * r1);
    g.stroke();
  };
  const FLOOR = '#c9bda6';
  const draw = (k: number): void => {
    const { y, stand } = FLOORS[k];
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, size, size);
    frame();
    g.lineCap = 'butt';
    g.fillStyle = '#3a342c';
    g.beginPath();
    g.arc(0, 0, WALL_OUT, 0, Math.PI * 2);
    g.fill();
    // the bowl: the floor, the stage, the screen's foot, the seats
    ring(0, R.screen, -Math.PI, Math.PI, '#57503f');
    g.fillStyle = '#2f7fc4';
    g.fillRect(-STAGE.half, STAGE.back, STAGE.half * 2, STAGE.front - STAGE.back);
    g.strokeStyle = '#7fd0ff';
    g.lineWidth = 1.2;
    g.beginPath();
    g.arc(0, 0, R.screen, angle(SEAT_HALF + 0.14), angle(2 * Math.PI - SEAT_HALF - 0.14), true);
    g.stroke();
    const st = STANDS[stand];
    for (let i = 0; i <= stand; i++) {
      const q = STANDS[i];
      ring(q.r0, standEnd(q), -SEAT_HALF, SEAT_HALF, i === stand ? '#5a4a8a' : '#443c58');
      g.strokeStyle = '#2a2535';
      g.lineWidth = 0.5;
      g.beginPath();
      g.arc(0, 0, q.r0, angle(-SEAT_HALF), angle(SEAT_HALF), true);
      g.stroke();
    }
    for (const phi of AISLES) ray(phi, st.r0, standEnd(st) - 0.4, 1.1, FLOOR);
    // the floor in front
    const A = ATRIUM_HALF;
    if (y === Y.l1) ring(R.lobbyIn, WALL_IN, LOBBY[0], LOBBY[1], FLOOR);
    else if (y === Y.l2) {
      ring(R.back2, R.front, -A, A, FLOOR);
      for (const s of [-1, 1]) ring(R.back2, R.ring2, Math.min(s * A, s * RING_HALF), Math.max(s * A, s * RING_HALF), FLOOR);
      ring(R.front - 0.1, WALL_OUT, BRIDGE.phi - BRIDGE.half / R.front, BRIDGE.phi + BRIDGE.half / R.front, FLOOR);
    } else if (y === Y.l4) {
      ring(R.back4, R.edge4, -A, A, FLOOR);
      g.fillStyle = FLOOR;
      g.fillRect(LANDING.t0, LANDING.s0, LANDING.t1 - LANDING.t0, LANDING.s1 - LANDING.s0);
      for (const s of [-1, 1]) ring(R.back4, R.ring2, Math.min(s * A, s * RING_HALF), Math.max(s * A, s * RING_HALF), FLOOR);
    } else {
      const back = y === Y.l6 ? R.back6 : R.back7;
      ring(back, R.front, -A, A, FLOOR);
      for (const s of [-1, 1]) ring(back, R.ring6, Math.min(s * A, s * RING_HALF), Math.max(s * A, s * RING_HALF), FLOOR);
    }
    if (y !== Y.l1) for (const phi of PORTALS) ray(phi, st.r0 + st.portal * st.depth, st.back + 0.3, 2.7, '#f4ecd8');
    if (y < Y.l6 - 1)
      for (const [t, s] of COLUMNS) {
        if (y === Y.l4) continue;
        g.fillStyle = '#3a342c';
        g.beginPath();
        g.arc(t, s, COLUMN_R, 0, Math.PI * 2);
        g.fill();
      }
    for (const c of [...COUNTERS, ...FIXTURES]) {
      if (c.y !== y || c.id === 'desk') continue;
      g.save();
      g.rotate(-c.phi);
      g.fillStyle = c.id.startsWith('store-') ? '#8a7a60' : '#7a3b2a';
      g.fillRect(-c.w / 2, c.r - c.d / 2, c.w, c.d);
      g.restore();
    }
    if (y === Y.l1) for (const d of DOORS) ring(WALL_IN - 0.2, WALL_OUT + 0.4, d.phi - d.half / WALL_OUT, d.phi + d.half / WALL_OUT, '#6ee08a');
    for (const f of FLIGHTS) {
      if (f.y0 !== y && f.y1 !== y) continue;
      g.fillStyle = '#e0a02a';
      g.fillRect(Math.min(f.t0, f.t1), f.s0, Math.abs(f.t1 - f.t0), f.s1 - f.s0);
      g.strokeStyle = '#5a3c08';
      g.lineWidth = 0.3;
      for (let i = 1; i < 12; i++) {
        const t = f.t0 + ((f.t1 - f.t0) * i) / 12;
        g.beginPath();
        g.moveTo(t, f.s0);
        g.lineTo(t, f.s1);
        g.stroke();
      }
    }
    // the words and signs stand upright on the sheet
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const word = (t: number, s: number, text: string, px: number, color = '#fff'): void => {
      const [x, z] = toXZ(t, s);
      g.font = `bold ${px}px system-ui, sans-serif`;
      g.lineWidth = px * 0.22;
      g.strokeStyle = 'rgba(0,0,0,0.75)';
      g.fillStyle = color;
      g.strokeText(text, size / 2 + x * PX, size / 2 + z * PX);
      g.fillText(text, size / 2 + x * PX, size / 2 + z * PX);
    };
    const P = (phi: number, r: number): [number, number] => [Math.sin(phi) * r, Math.cos(phi) * r];
    for (const c of COUNTERS) if (c.y === y) word(...P(c.phi, c.r - 0.6), ICON[c.id], 17);
    if (y === Y.l1) for (const d of DOORS) word(...P(d.phi, WALL_IN - 3), 'EXIT', 11, '#8affa6');
    if (y === Y.l2) {
      word(...P(BRIDGE.phi, R.front - 1.5), 'BRIDGE', 11, '#8affa6');
      for (const p of ROBOTS) word(p.t, p.s, '🤖', 12);
    }
    for (const f of FLIGHTS) {
      if (f.y0 === y) word(f.t0 + (f.t1 - f.t0) * 0.25, (f.s0 + f.s1) / 2, '▲', 13, '#ffe9a8');
      if (f.y1 === y) word(f.t1 - (f.t1 - f.t0) * 0.25, (f.s0 + f.s1) / 2, '▼', 13, '#ffe9a8');
    }
    word(0, (STAGE.front + STAGE.back) / 2, 'STAGE', 14);
    for (const deg of [-41, 0.01, 41]) word(...P((deg * Math.PI) / 180 + 0.12, (st.r0 + standEnd(st)) / 2), `${st.tier}`, 15, '#e3d8ff');
  };
  const paint = (c: CanvasRenderingContext2D): void => {
    if (shown >= 0) c.drawImage(canvas, cx - size / PX / 2, cz - size / PX / 2, size / PX, size / PX);
  };
  roomPlans.add(paint);
  return {
    at(y, stand) {
      let k = stand >= 0 ? (stand === 0 ? 1 : stand + 1) : 0;
      if (stand < 0) for (const [i, f] of FLOORS.entries()) if (y > f.y - 1.2) k = i;
      if (k === shown) return;
      shown = k;
      draw(k);
    },
    dispose() {
      roomPlans.delete(paint);
    },
  };
}
