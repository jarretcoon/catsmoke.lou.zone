import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { POSE, PROP } from '../humanKit';
import { lifeSpots } from './lifeSpots';
import type { Slot } from './streetCrowd';
import { CROSSWALKS, STRIP } from './strip';

/**
 * The places on the Strip where people stop for a reason, beyond the performer rings and the crosswalk corners
 * (streetCrowd.ts's own slots): conversations, group photos, someone gawking up at a tower, a call, a coffee, a bench
 * (every one of them sits two people), the valet and the bellhop at the hotel doors, and the line at each taxi stand.
 * Every group is a run of slots that streetCrowd claims and lets go of together.
 */

/** A child's height scale from their kid factor (1 = a toddler of about 3 feet, 0.2 = a ten-year-old of 4.5 feet; adults are 1). */
export const kidScale = (kid: number): number => 0.86 - 0.3 * kid;

const left = (yaw: number): [number, number] => [Math.cos(yaw), -Math.sin(yaw)];

/**
 * A baby stroller, facing +z with its handle at the back (-z): frame, seat, a canopy over the front, a handlebar and
 * four wheels. White parts take the instance colour (the canopy and seat cloth); the frame and wheels stay dark.
 */
export function strollerGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const put = (g: THREE.BufferGeometry, col: number, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1): void => {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
    const c = g.clone().applyMatrix4(m);
    const n = c.attributes.position.count;
    const color = new THREE.Color(col);
    const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) arr.set([color.r, color.g, color.b], i * 3);
    c.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    for (const k of Object.keys(c.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'color') c.deleteAttribute(k);
    parts.push(c.index ? c.toNonIndexed() : c);
  };
  const FRAME = 0x2c2d33;
  put(new THREE.BoxGeometry(0.46, 0.035, 0.78), FRAME, 0, 0.33, 0.02); // the chassis
  put(new THREE.BoxGeometry(0.44, 0.13, 0.4), 0xffffff, 0, 0.42, 0.1); // the seat
  put(new THREE.BoxGeometry(0.44, 0.34, 0.05), 0xffffff, 0, 0.58, -0.12, -0.3); // its back, leaning
  put(new THREE.BoxGeometry(0.4, 0.04, 0.16), 0xffffff, 0, 0.36, 0.38, 0.25); // the footrest
  // the hood: a half dome over the back of the seat, open to the front (a hemisphere's pole points up; turned to point back)
  put(new THREE.SphereGeometry(1, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2), 0xffffff, 0, 0.68, -0.04, -Math.PI / 2, 0, 0, 0.26, 0.26, 0.32);
  put(new THREE.BoxGeometry(0.46, 0.035, 0.035), FRAME, 0, 1.04, -0.44); // the handlebar
  for (const s of [-1, 1]) {
    put(new THREE.CylinderGeometry(0.017, 0.017, 0.72, 5), FRAME, s * 0.22, 0.7, -0.36, 0.2, 0, 0); // the push handle's struts
    put(new THREE.CylinderGeometry(0.15, 0.15, 0.035, 12), 0x151515, s * 0.26, 0.15, -0.28, 0, 0, Math.PI / 2); // big wheels behind
    put(new THREE.CylinderGeometry(0.1, 0.1, 0.035, 10), 0x151515, s * 0.23, 0.1, 0.32, 0, 0, Math.PI / 2); // small ones in front
  }
  const out = mergeGeometries(parts, false)!;
  for (const g of parts) g.dispose();
  return out;
}

export function lifeSlots(R: () => number, inStreet: (z: number) => boolean, deuceStops: Array<{ z: number; side: 1 | -1 }>): Slot[] {
  const slots: Slot[] = [];
  /** A run of slots that belong together: claimed and let go of as one. */
  const group = (list: Array<Partial<Slot> & { x: number; z: number; yaw: number }>, busy: number): void => {
    const gStart = slots.length;
    for (const p of list) slots.push({ y: 0, busy, phone: 0, gStart, gSize: list.length, ...p });
  };
  const nearCrossing = (z: number): boolean => CROSSWALKS.some((c) => Math.abs(c.z - z) < 12);
  const pick = <T,>(a: readonly T[]): T => a[Math.floor(R() * a.length) % a.length];

  // ---- along both sidewalks, everywhere: a conversation, a group photo, a gawk, a call, a coffee
  for (const s of [-1, 1]) {
    for (let z = STRIP.north + 40 + R() * 30; z < STRIP.south - 40; z += 34 + R() * 46) {
      if (inStreet(z) || nearCrossing(z)) continue;
      const busy = 0.1 + R() * 0.8;
      const k = R();
      if (k < 0.42) {
        // a conversation: two to four people in a ring, the odd child with them
        const cx = s * (14.3 + R() * 3.4);
        const n = 2 + Math.floor(R() * 2.6);
        const kidAt = R() < 0.24 ? n - 1 : -1;
        const a0 = R() * Math.PI * 2;
        const r = 0.5 + 0.12 * n;
        const pts = Array.from({ length: n }, (_, i) => {
          const a = a0 + (i / n) * Math.PI * 2 + (R() - 0.5) * 0.4;
          return { x: cx + Math.sin(a) * r, z: z + Math.cos(a) * r };
        });
        group(
          pts.map((p, i) => {
            const nx = pts[(i + 1) % n];
            const yaw = Math.atan2(cx - p.x, z - p.z) + (R() - 0.5) * 0.4;
            const [lx, lz] = left(yaw);
            const side = (nx.x - p.x) * lx + (nx.z - p.z) * lz >= 0 ? 1 : -1;
            const isKid = i === kidAt;
            return {
              x: p.x,
              z: p.z,
              yaw,
              side,
              kid: isKid ? 0.3 + R() * 0.7 : undefined,
              pose: isKid ? (R() < 0.35 ? POSE.jump : POSE.free) : R() < 0.78 ? POSE.talk : POSE.free,
              prop: isKid ? (R() < 0.4 ? PROP.balloon : R() < 0.3 ? PROP.iceCream : PROP.none) : R() < 0.3 ? pick([PROP.coffee, PROP.yard, PROP.bags, PROP.camera]) : PROP.none,
            };
          }),
          busy,
        );
      } else if (k < 0.62) {
        // a photo: one holds the phone up at the curb, two or three pose against the buildings (a child in front, sometimes)
        const n = 2 + Math.floor(R() * 2);
        const x0 = s * (13.5 + R() * 0.5);
        const x1 = x0 + s * (3.0 + R() * 1.2);
        const faceFront = s > 0 ? Math.PI / 2 : -Math.PI / 2;
        const list: Array<Partial<Slot> & { x: number; z: number; yaw: number }> = [{ x: x0, z, yaw: faceFront, pose: POSE.photo }];
        for (let i = 0; i < n; i++) {
          const kidHere = i === 0 && R() < 0.35;
          list.push({
            x: x1 + s * (kidHere ? -0.3 : 0),
            z: z + (i - (n - 1) / 2) * 0.62 + (R() - 0.5) * 0.15,
            yaw: faceFront + Math.PI + (R() - 0.5) * 0.3,
            kid: kidHere ? 0.3 + R() * 0.6 : undefined,
            pose: kidHere ? POSE.jump : R() < 0.6 ? POSE.cheer : POSE.free,
            side: R() < 0.5 ? 1 : -1,
          });
        }
        group(list, busy);
      } else if (k < 0.78) {
        // tourists gawking up at a tower and pointing, two or three of them
        const n = 1 + Math.floor(R() * 2.4);
        const x = s * (14.6 + R() * 3);
        group(
          Array.from({ length: n }, (_, i) => ({ x: x + (R() - 0.5) * 0.4, z: z + (i - (n - 1) / 2) * 1.0, yaw: (s > 0 ? Math.PI / 2 : -Math.PI / 2) + (R() - 0.5) * 0.8, pose: POSE.gawk, prop: R() < 0.3 ? PROP.camera : PROP.none })),
          busy,
        );
      } else if (k < 0.9) {
        // somebody on a call
        group([{ x: s * (14.2 + R() * 3.8), z, yaw: R() * Math.PI * 2, pose: POSE.call }], busy);
      } else {
        // a coffee and a look round
        group([{ x: s * (14.2 + R() * 3.8), z, yaw: R() * Math.PI * 2, pose: POSE.sip, prop: PROP.coffee }], busy);
      }
    }
  }

  // ---- the benches: a couple of people on each, side by side, facing the way the bench does
  for (const bn of lifeSpots.benches) {
    if (Math.abs(bn.x) > 30 || inStreet(bn.z)) continue;
    const [lx, lz] = left(bn.yaw);
    const two = R() < 0.55;
    const busy = 0.12 + R() * 0.7;
    const list: Array<Partial<Slot> & { x: number; z: number; yaw: number }> = [];
    for (const off of two ? [-0.45, 0.45] : [(R() - 0.5) * 0.9]) {
      const kidHere = R() < 0.1;
      list.push({
        x: bn.x + lx * off - Math.sin(bn.yaw) * 0.04,
        z: bn.z + lz * off - Math.cos(bn.yaw) * 0.04,
        y: bn.y,
        yaw: bn.yaw,
        pose: POSE.sit,
        kid: kidHere ? 0.35 + R() * 0.5 : undefined,
        prop: R() < 0.28 ? pick([PROP.coffee, PROP.bags, PROP.iceCream]) : PROP.none,
      });
    }
    group(list, busy);
  }

  // ---- the hotel doors: a valet at each podium, a bellhop at each luggage cart, a line at each taxi stand
  for (const v of lifeSpots.valets) group([{ x: v.x, z: v.z, yaw: v.yaw, uni: { top: 0xf2f0eb, vest: 0x1a1a22 }, pose: POSE.free }], 0.05);
  for (const v of lifeSpots.bellhops) group([{ x: v.x, z: v.z, yaw: v.yaw, uni: { top: 0xf2f0eb, vest: 0x6a1420 }, pose: POSE.free }], 0.08);
  let q = 0;
  for (const t of lifeSpots.taxiLines) {
    // the dispatcher in a hi-vis vest ahead of the front (looking back down the line), then the people waiting, a suitcase or two among them
    const gStart = slots.length;
    slots.push({ x: t.x + Math.sin(t.yaw) * 1.6, y: 0, z: t.z + Math.cos(t.yaw) * 1.6, yaw: t.yaw + Math.PI, busy: 0.05, phone: 0, uni: { top: 0x1a1a22, vest: 0xd8f020 }, pose: POSE.free, gStart, gSize: 1 });
    for (let i = 0; i < t.n; i++) {
      const kidHere = i === 2 && R() < 0.3;
      slots.push({
        x: t.x + t.dx * i * 0.95,
        y: 0,
        z: t.z + t.dz * i * 0.95,
        yaw: t.yaw + (R() - 0.5) * 0.3,
        busy: i === 0 ? 0.1 : 0.2 + i * 0.18,
        phone: 0.4,
        kid: kidHere ? 0.35 + R() * 0.5 : undefined,
        prop: kidHere ? PROP.none : R() < 0.5 ? PROP.suitcase : R() < 0.3 ? PROP.bags : PROP.none,
        pose: kidHere ? POSE.free : undefined,
        q,
        qi: i,
      });
    }
    q++;
  }
  // ---- the show doors: people waiting to go in, most of them with a phone out for the marquee, an usher ahead of the front
  for (const t of lifeSpots.showLines) {
    if (t.usher !== undefined) {
      const gStart = slots.length;
      slots.push({ x: t.x + Math.sin(t.yaw) * 1.5, y: 0, z: t.z + Math.cos(t.yaw) * 1.5, yaw: t.yaw + Math.PI, busy: 0.05, phone: 0, uni: { top: 0x15151c, vest: t.usher }, pose: POSE.free, gStart, gSize: 1 });
    }
    for (let i = 0; i < t.n; i++) {
      const kidHere = i === 3 && R() < 0.25;
      slots.push({
        x: t.x + t.dx * i * 0.95,
        y: 0,
        z: t.z + t.dz * i * 0.95,
        yaw: t.yaw + (R() - 0.5) * 0.3,
        busy: i === 0 ? 0.1 : 0.15 + i * 0.14,
        phone: 0.6,
        kid: kidHere ? 0.35 + R() * 0.5 : undefined,
        prop: kidHere ? PROP.none : R() < 0.25 ? PROP.bags : PROP.none,
        pose: kidHere ? POSE.free : undefined,
        q,
        qi: i,
      });
    }
    q++;
  }
  // ---- the Deuce stops: a line along the curb, the front at the bus's door; it boards, one by one, only while a bus really stands there
  for (const st of deuceStops) {
    const dir = st.side < 0 ? 1 : -1; // the way the bus travels, so the door end is ahead of the stop's mark
    for (let i = 0; i < 5; i++) {
      const kidHere = i === 2 && R() < 0.25;
      slots.push({
        x: st.side * (STRIP.curb + 1.5 + R() * 0.25),
        y: 0,
        z: st.z + dir * (2.6 - i * 0.95) + (R() - 0.5) * 0.2,
        yaw: (st.side > 0 ? -Math.PI / 2 : Math.PI / 2) + (R() - 0.5) * 0.3,
        busy: i === 0 ? 0 : 0.15 + i * 0.16,
        phone: 0.5,
        kid: kidHere ? 0.35 + R() * 0.5 : undefined,
        prop: kidHere ? PROP.none : R() < 0.3 ? PROP.suitcase : R() < 0.3 ? PROP.bags : PROP.none,
        pose: kidHere ? POSE.free : undefined,
        q,
        qi: i,
        stopZ: st.z,
        stopSide: st.side,
      });
    }
    q++;
  }
  // ---- the construction gates: a flagger in a hi-vis vest at the gap in the fence, and two hands talking just inside it
  // (the Hard Rock site's gate on the west Strip at z -252, the ballpark's on the east at z 500; the fences are in westSide.ts and southStrip.ts)
  const HIVIS = { top: 0x2a2f38, vest: 0xd8f020 };
  const ORANGE = { top: 0x3a3f4a, vest: 0xf26a1b };
  for (const g of [{ side: -1, z: -252 }, { side: 1, z: 500 }]) {
    const face = g.side < 0 ? Math.PI / 2 : -Math.PI / 2; // out toward the Strip
    group([{ x: g.side * 19.0, z: g.z - 2.4, yaw: face, uni: HIVIS, pose: POSE.free }], 0.05);
    group(
      [
        { x: g.side * 23.2, z: g.z - 0.45, yaw: 0, uni: ORANGE, pose: POSE.talk, side: 1, prop: PROP.coffee },
        { x: g.side * 23.2, z: g.z + 0.45, yaw: Math.PI, uni: HIVIS, pose: POSE.talk, side: -1 },
      ],
      0.25,
    );
  }
  return slots;
}
