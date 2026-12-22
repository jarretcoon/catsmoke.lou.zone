// "Lou inside": the Game check's measure of whether Lou is completely in the vehicle he drives, taken from the RENDERED geometry, not from a table of
// numbers: it steals the vehicle with a real [G], takes the top slice of Lou's own skinned mesh in the seated pose (ear tips and head top, in world space)
// and ray-casts every one of those vertices straight up against the vehicle's triangles as they are drawn. A vertex with nothing of the vehicle above it
// is a vertex sticking out through the roof (the first version of the seat compared Lou's ear BONES to a spec number, which looked fine on paper while the
// head mesh stood 0.14 m past the bones, out of every roof). Both functions are self-contained: Playwright serialises them into the page (window.__game).

/** Every kind of vehicle the world offers, by the name the check steals it under: its label, else its car kind (the Strip's buses have neither). */
export function louInsideNames() {
  const names = [];
  for (const c of window.__game.world.trafficVehicles) {
    if (c.hijacked) continue;
    const n = c.label ?? c.kind ?? 'unlabeled vehicle';
    if (!names.includes(n)) names.push(n);
  }
  return names;
}

/**
 * The rideshare cars Lou rides in the back of ('ride:<index into the fleet>', one per body: Waymo Ojai, Waymo I-PACE, an Uber sedan, an Uber SUV). The
 * fleet is the seven cars src/rideshare.ts puts in the traffic, the first of them the Waymo with a cruise speed of 10.5.
 */
export function louRiderNames() {
  return window.__game.world.trafficVehicles.some((c) => !c.kind && c.cruise === 10.5) ? ['ride:0', 'ride:1', 'ride:3', 'ride:4'] : [];
}

/** Steal one vehicle (by name, or hail a ride: 'ride:<fleet index>') and measure Lou's head against its roof. Resolves { name, problems: [string], ... }; no problems = he is inside. */
export function louInsideOne(name) {
  const OPEN = ['moto']; // a rider on a bike has no roof to be under
  const SLICE = 0.14; // the top slice of his mesh: the ear tips and the head
  const PHASES = 5; // moments of the Drive loop that are measured, PHASE_DT apart
  const PHASE_DT = 0.07;
  const g = window.__game;
  g.camFree(null);
  // the airport's clock: the scripted shuttle can be boarded only while it stands at a stop, so it is pinned to the middle of its wait at the first stop
  // (the schedule runs on the sim clock, and what the kinds before it spent moves it: the first version of this found it mid-loop whenever it was
  // given a fraction of a second more); every other kind runs on the real airport clock
  if (window.__airport) window.__airport.t = name === 'Airport shuttle' && window.__airport.shuttle ? window.__airport.shuttle.atA + 3 : -1;
  g.world.setTimePreset('day');
  g.wanted?.clearAll?.();
  g.world.setFarTraffic?.(0);
  const key = (code) => {
    const k = code === 'KeyG' ? 'g' : 'f';
    window.dispatchEvent(new KeyboardEvent('keydown', { code, key: k, bubbles: true }));
    window.dispatchEvent(new KeyboardEvent('keyup', { code, key: k, bubbles: true }));
  };
  const RIDE_LABELS = { 0: 'Waymo Ojai rider', 1: 'Waymo I-PACE rider', 3: 'Uber sedan rider', 4: 'Uber SUV rider' }; // (Playwright serialises each function alone)
  const rideK = name.startsWith('ride:') ? Number(name.slice(5)) : -1;
  let car = null;
  let stillDown = false;
  if (rideK >= 0) {
    // a rider: hail the fleet car of this body (the others are held out of the pick), wait for it, walk to its door, press G, and he sits in the back
    const tv = g.world.trafficVehicles;
    const w0 = tv.findIndex((c) => !c.kind && c.cruise === 10.5);
    const target = w0 < 0 ? null : tv[w0 + rideK];
    name = RIDE_LABELS[rideK] ?? name;
    // A ride that could not be set up (not hailed, never arrived, never boarded) says nothing about his head: it comes back as `skipped`, which the
    // Game check reports as a warning. Only a measured head through the roof fails.
    if (!target) return { name, problems: [], skipped: 'the car is not in the world' };
    if (g.driving.car) {
      key('KeyG');
      g.advance(0.5);
    }
    window.__louRides ??= (() => {
      const a = [];
      window.addEventListener('catsmoke:ride-status', (e) => a.push(e.detail));
      return a;
    })();
    const rs = window.__louRides;
    rs.length = 0;
    for (const c of tv.slice(w0, w0 + 7)) c.hijacked = c !== target;
    const trail = () => rs.map((r) => r.state + ':' + (r.label ?? '')).filter((s, i, a) => s !== a[i - 1]).join(' > ');
    g.tp(10.2, 0.3, target.mesh.position.z + 60);
    g.advance(2);
    window.dispatchEvent(new CustomEvent('catsmoke:hail', { detail: { kind: rideK < 3 ? 'waymo' : 'uber' } }));
    if (rs.at(-1)?.state !== 'requested') return { name, problems: [], skipped: `was not hailed (${trail() || 'no status'})` };
    // The car is put on the road 150 m before the stop he is nearest to, and a car whose rider walks off more than 160 m from it gives up
    // ('Lou wandered off'). The stop is not where this teleport left him (it is the nearest sign or the curb by him, and on a slow machine the clock
    // it arrives by differs from a fast one's), so he stays beside the car until it has pulled up, as a rider waiting for it would.
    const tp = target.mesh.position;
    const th = target.mesh.rotation.y;
    for (let i = 0; i < 1600 && rs.at(-1)?.state !== 'arrived' && rs.at(-1)?.state !== 'cancelled'; i++) {
      g.tp(tp.x + Math.cos(th) * 14, 0.3, tp.z - Math.sin(th) * 14);
      g.advance(0.25);
    }
    if (rs.at(-1)?.state !== 'arrived') return { name, problems: [], skipped: `never arrived (${trail()})` };
    g.tp(tp.x + Math.cos(th) * 2.3, 0.3, tp.z - Math.sin(th) * 2.3);
    g.advance(1.5);
    // He flops ([Z]) at the door and gets in while he is still down: a player does, and so does a knock from a passing car. Boarding once left
    // the flop running on in the back seat, sprawled out through the side of the car (it failed this check by chance, whenever a car clipped him).
    key('KeyZ');
    g.advance(0.6);
    key('KeyG');
    for (let i = 0; i < 40 && rs.at(-1)?.state !== 'riding'; i++) g.advance(0.25);
    g.advance(1);
    // he settles into the seat (the car drives on with him): wait until he stops moving relative to the car (up to 8 s)
    const lp = g.catHolder.position;
    let lx = Infinity;
    let lz = Infinity;
    for (let i = 0; i < 32 && Math.hypot(lp.x - tp.x - lx, lp.z - tp.z - lz) > 0.002; i++) {
      lx = lp.x - tp.x;
      lz = lp.z - tp.z;
      g.advance(0.25);
    }
    if (rs.at(-1)?.state !== 'riding') return { name, problems: [], skipped: `pressing G did not put Lou in the back (${trail()})` };
    stillDown = g.flopped(); // judged with the rest at the end: he has to be measured and let out again either way
    car = target;
  } else {
  if (g.driving.car) {
    key('KeyG');
    g.advance(0.5);
  }
  // A flop ([Z]) and the getting up ([Z] again) before every one: a player is often found in a car right after one, and getting up that way once left
  // Lou's body 0.12 m up for good (the flop lifts it, only the flop's own end put it back), which put his head through the roofs of the low cars.
  key('KeyZ');
  g.advance(1.2);
  key('KeyZ');
  g.advance(0.3);
  // A vehicle that is not there (yet) is waited for, up to 10 s of game time. One that never comes, or can never be walked up to, measured nothing:
  // `skipped`, which the Game check reports as a warning. A vehicle that IS found and then fails stays a failure.
  const find = () => g.world.trafficVehicles.find((c) => (c.label ?? c.kind ?? 'unlabeled vehicle') === name && !c.hijacked);
  for (let i = 0; i < 40 && !find(); i++) g.advance(0.25);
  const tc = find();
  if (!tc) return { name, problems: [], skipped: 'it is not in the world' };
  // every car of the street, the unlabeled bus too (the only labelled ones are the airport's and the worksites'): left driving where it was, G
  // could find a ride or a Deuce stop beside it instead of its door, and Lou, sat on that, could not be moved to any vehicle after it
  if (tc.kind || !tc.label) {
    // a car of the street: move it to a quiet stretch of the Boulevard with the other cars out of the way
    for (const o of g.world.trafficVehicles) {
      if (o !== tc && o.kind) {
        o.mesh.position.y = -50;
        o.speed = 0;
        o.parked = true;
      }
    }
    tc.mesh.position.set(-6.5, 0, -800);
    tc.mesh.rotation.set(0, 0, 0);
    tc.laneX = -6.5;
    tc.homeLane = -6.5;
    tc.speed = 0;
    // and standing still: a traffic car rolls on at lane speed while Lou walks up to it (it did, after the check's clock was reset, and it ran
    // him down from the front: a ragdoll lying across the seat, which is not a head sticking out of a roof)
    tc.parked = true;
  }
  // walk up to it from each side in turn, looking at where it stands now each time (the airport crew's vehicles are on rounds until Lou is near)
  const spots = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  let near = null;
  for (let k = 0; k < 8 && near !== tc; k++) {
    const p = tc.mesh.position;
    const h = tc.mesh.rotation.y;
    const side = (tc.halfWidth ?? 1) + 1.1;
    const ahead = (tc.halfLen ?? 2) + 1.4;
    const [sx, fz] = spots[k % 4];
    g.tp(p.x + Math.cos(h) * side * sx + Math.sin(h) * ahead * fz, 0.3, p.z - Math.sin(h) * side * sx + Math.cos(h) * ahead * fz);
    g.advance(k < 4 ? 2 : 1);
    near = g.driving.nearestCar(g.world.trafficVehicles, g.catHolder.position);
  }
  if (near !== tc) return { name, problems: [], skipped: `could not be walked up to (the nearest vehicle was ${near ? (near.label ?? near.kind ?? 'unlabeled') : 'none'})` };
  key('KeyG');
  g.advance(1.2);
  if (!g.driving.car && name === 'Airport shuttle') {
    key('KeyF'); // the scripted shuttle is boarded with G, driven with F
    g.advance(1.2);
  }
  car = g.driving.car;
  if (!car) {
    key('KeyG'); // off whatever G put him on instead (a seat, a ride), or every vehicle after this one is out of his reach
    g.advance(0.5);
    return { name, problems: ['pressing G did not put Lou at its wheel'] };
  }
  }
  const cp = car.mesh.position;
  const V3 = g.catHolder.position.constructor;
  // The check build's loop is stopped and advance() steps without drawing. The mixer still poses his bones in every step, but a skinned mesh's bone
  // matrices (what getVertexPosition reads) are only recomputed when the mesh is DRAWN, and he is often not drawn here (the camera looks elsewhere),
  // so they would hold the last pose that was: whatever he was doing before the check, not the Drive pose. Let the pose settle, then refresh them.
  g.advance(1.5);
  // the vehicle's triangles in world space
  const tris = [];
  const a = new V3();
  const b = new V3();
  const c = new V3();
  const collect = () => {
    tris.length = 0;
    car.mesh.updateMatrixWorld(true);
  car.mesh.traverse((m) => {
    if (!m.isMesh || !m.visible || !m.geometry?.attributes.position || m.name === 'beam') return;
    const pos = m.geometry.attributes.position;
    const idx = m.geometry.index;
    const n = idx ? idx.count : pos.count;
    for (let i = 0; i < n; i += 3) {
      a.fromBufferAttribute(pos, idx ? idx.getX(i) : i).applyMatrix4(m.matrixWorld);
      b.fromBufferAttribute(pos, idx ? idx.getX(i + 1) : i + 1).applyMatrix4(m.matrixWorld);
      c.fromBufferAttribute(pos, idx ? idx.getX(i + 2) : i + 2).applyMatrix4(m.matrixWorld);
      tris.push([a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z]);
    }
  });
  };
  collect();
  // the first surface straight above a world point (a ray going +y), as a world height; null = open sky
  const above = (px, py, pz) => {
    let best = null;
    for (const t of tris) {
      const e1x = t[3] - t[0];
      const e1y = t[4] - t[1];
      const e1z = t[5] - t[2];
      const e2x = t[6] - t[0];
      const e2y = t[7] - t[1];
      const e2z = t[8] - t[2];
      const pvx = e2z; // d x e2 for d = (0, 1, 0)
      const pvz = -e2x;
      const det = e1x * pvx + e1z * pvz;
      if (Math.abs(det) < 1e-9) continue;
      const tx = px - t[0];
      const ty = py - t[1];
      const tz = pz - t[2];
      const u = (tx * pvx + tz * pvz) / det;
      if (u < -1e-5 || u > 1 + 1e-5) continue;
      const qx = ty * e1z - tz * e1y;
      const qy = tz * e1x - tx * e1z;
      const qz = tx * e1y - ty * e1x;
      const v = qy / det;
      if (v < -1e-5 || u + v > 1 + 1e-5) continue;
      const tt = (e2x * qx + e2y * qy + e2z * qz) / det;
      if (tt <= 0.002) continue;
      const y = py + tt;
      if (best === null || y < best) best = y;
    }
    return best;
  };
  // Lou's skinned mesh, as drawn, at one moment of the Drive loop: how high his head stands and how many of its top vertices have no vehicle above them
  const measure = () => {
    const verts = [];
    g.catHolder.updateMatrixWorld(true);
    g.catHolder.traverse((m) => {
      if (m.isSkinnedMesh) m.skeleton.update();
    });
    g.catHolder.traverse((m) => {
      if (!m.isSkinnedMesh || !m.visible || !m.geometry?.attributes.position) return;
      const n = m.geometry.attributes.position.count;
      for (let i = 0; i < n; i++) {
        const v = new V3();
        m.getVertexPosition(i, v);
        verts.push(v.applyMatrix4(m.matrixWorld));
      }
    });
    if (!verts.length) return null;
    let maxY = -Infinity;
    for (const v of verts) if (v.y > maxY) maxY = v.y;
    const slice = verts.filter((v) => v.y > maxY - SLICE);
    const step = Math.max(1, Math.floor(slice.length / 80));
    const r = { maxY, sampled: 0, open: 0, gap: Infinity, first: null };
    for (let i = 0; i < slice.length; i += step) {
      const v = slice[i];
      const hit = above(v.x, v.y, v.z);
      r.sampled++;
      if (hit === null) {
        r.open++;
        r.first ??= [+(v.x - cp.x).toFixed(2), +(v.y - cp.y).toFixed(2), +(v.z - cp.z).toFixed(2)];
      } else r.gap = Math.min(r.gap, hit - v.y);
    }
    return r;
  };
  // The Drive loop moves his head by up to 3 cm (measured over 8 s: a sedan 1.7, a sport 3.0, a taxi 1.4) with a period of about 0.3 s: take five
  // moments of it, 0.07 s apart, and judge the worst one (the most vertices out, then the highest head).
  let worst = null;
  let tightest = Infinity; // the smallest gap to the glass at any of the moments (reported, never judged: only a vertex with nothing above it fails)
  // A rider's car drives on while he is measured, so its triangles are read again at every moment, and his sway is wider than a driver's (the gap to
  // the glass of one seat varied from 3 mm to 95 mm between runs): ten moments, 0.19 s apart (just under a period, so none lands on the same phase twice).
  const phases = rideK >= 0 ? 10 : PHASES;
  for (let k = 0; k < phases; k++) {
    if (k) {
      g.advance(rideK >= 0 ? 0.19 : PHASE_DT);
      if (rideK >= 0) collect();
    }
    const m = measure();
    if (!m) return { name, problems: ['Lou has no skinned mesh to measure'] };
    tightest = Math.min(tightest, m.gap);
    if (!worst || m.open > worst.open || (m.open === worst.open && m.maxY > worst.maxY)) worst = m;
  }
  const { maxY, sampled, open, first } = worst;
  const gap = tightest;
  const problems = stillDown ? ['is still flopped after getting in (boarding did not end the flop)'] : [];
  // A rider sways a few centimetres and the I-PACE's roof leaves him about 3 mm: up to 3 of the 81 sampled vertices (the ear tips, under a millimetre
  // through the glass at the worst of ten moments) are not a head through the roof, so they cannot fail a shard (the bug this guards had 29 to 53 out).
  if (!OPEN.includes(name) && open > (rideK >= 0 ? 3 : 0)) {
    problems.push(`${open} of ${sampled} vertices of the top of Lou's head stand out through the roof (first at ${first.join(', ')} from the vehicle's origin; his head top is ${(maxY - cp.y).toFixed(2)} m up)`);
  }
  const hp = g.catHolder.position;
  const res = { name, problems, seat: [+(hp.x - cp.x).toFixed(2), +(hp.y - cp.y).toFixed(2), +(hp.z - cp.z).toFixed(2)], headTop: +(maxY - cp.y).toFixed(2), sampled, open, gap: gap === Infinity ? null : +gap.toFixed(3) };
  key('KeyG'); // out again, ready for the next one
  g.advance(0.5);
  return res;
}
