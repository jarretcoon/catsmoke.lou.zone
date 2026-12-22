// The steal check of a rebuilt district's parked cars (the Boulevard's stream steal in scripts/check.mjs, for a district): every car that is drawn must be a real car Lou can take.
//
//   bun run build:check && node scripts/district-steal-check.mjs --flag=s2 [--tries=8] [--gpu] [--at=-655,5105] [--no-drive] [--moving]
// --moving: the same for the district's moving traffic (realTraffic.ts) instead of its parked cars.
//
// Opens the rebuild lab (scripts/rebuild-lab.mjs) on the district, walks Lou up to `tries` of the parked cars near `at` (a seeded pick, so the same cars every run) and presses G: each must
// become the full car, taken from where it stood (same kind, colour and place), with the instance and the collider of the car gone. Then it takes Lou far away and checks that the district's
// cars leave the far-car list when the district unloads. Exit code 1 on any failure.
//
// The drive step (one taken car, three seconds on the throttle, in steps of 0.1 s) fails when the car jumps more than 5 m in a step or goes nowhere. Today a driven car is kept inside the old
// map by driving.ts (DRIVE_WEST/DRIVE_EAST, STRIP.north/south), so south of z 960 it is put back at the map edge: that is the failure it reports until driving works in a streamed district.
import { openRebuildLab } from './rebuild-lab.mjs';

const args = process.argv.slice(2);
const arg = (n, d) => args.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? d;
const flag = arg('flag');
if (!flag) throw new Error('--flag=<district flag> is required (for example s2)');
const tries = Number(arg('tries', '8'));
const [ax, az] = arg('at', '-655,5105').split(',').map(Number);
// where to stand so that the district is not loaded (the Strip's tiles reach the old map's middle)
const [awayX, awayZ] = arg('away', '10,-60').split(',').map(Number);
const moving = args.includes('--moving');
const what = moving ? 'moving' : 'parked';

const lab = await openRebuildLab({ flag, gpu: args.includes('--gpu'), extra: moving ? '' : 'life=off' });
const failures = [];
try {
  const page = lab.page;
  const before = await page.evaluate(() => window.__game.farCars.length);
  // the district under the camera, built and drawn
  await lab.view({ id: 'steal-start', time: 'day', at: [ax, 1.7, az], look: [ax + 60, 3, az + 70], fov: 66 });
  const planted = await page.evaluate(() => window.__game.farCars.length) - before;
  console.log(`far cars: ${before} before the district, ${planted} more with it (one per car drawn)`);
  if (planted < 20) failures.push(`only ${planted} far cars in the district (expected hundreds)`);

  let seed = 903;
  const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  let taken = 0;
  for (let k = 0; k < tries; k++) {
    // moving cars are only drawn near the camera: bring Lou back (outside the old map a taken car is clamped back into it, taking him along)
    if (moving) await page.evaluate(([x, z]) => (window.__game.tp(x, 0.3, z), window.__game.advance(0.5)), [ax, az]);
    const pick = await page.evaluate(
      ({ r, ax, az, moving }) => {
        const g = window.__game;
        const near = g.farCars.filter((f) => f.parked !== moving && f.src.live && !f.hidden && !f.taken && Math.hypot(f.x - ax, f.z - az) < 70);
        if (!near.length) return null;
        const f = near[Math.floor(r * near.length)];
        const cs = Math.cos(f.yaw);
        const sn = Math.sin(f.yaw);
        // Lou stands at one end of the car, or beside it, wherever no collider is: the first free spot of four
        const free = (x, z) => !g.world.colliders.some((c) => x > c.minX - 0.3 && x < c.maxX + 0.3 && z > c.minZ - 0.3 && z < c.maxZ + 0.3 && c.topY > 0.5 && c.minY < 1);
        const end = f.halfLen + 1.0;
        const spots = [
          [f.x + sn * end, f.z + cs * end],
          [f.x - sn * end, f.z - cs * end],
          [f.x + cs * 2.2, f.z - sn * 2.2],
          [f.x - cs * 2.2, f.z + sn * 2.2],
        ];
        const spot = spots.find(([x, z]) => free(x, z));
        if (!spot) return { skip: true, x: f.x, z: f.z, kind: f.kind };
        g.tp(spot[0], 0.3, spot[1]);
        // a moving car must not drive out of reach between Lou arriving and his G
        if (!moving) g.advance(0.05);
        return { x: f.x, y: f.y, z: f.z, yaw: f.yaw, kind: f.kind, color: f.color };
      },
      { r: rnd(), ax, az, moving },
    );
    if (!pick) {
      failures.push(`#${k + 1}: no ${what} car near ${ax}, ${az} to walk to`);
      continue;
    }
    if (pick.skip) {
      console.log(`#${k + 1}: a ${pick.kind} at ${pick.x.toFixed(1)}, ${pick.z.toFixed(1)} has no free spot to stand on (skipped)`);
      continue;
    }
    await page.keyboard.press('g');
    const res = await page.evaluate((p) => {
      const g = window.__game;
      const car = g.world.trafficVehicles.find((c) => c.hijacked);
      const far = car && car.far;
      const pos = car && car.mesh.position;
      // the car G takes is the nearest one in reach, which is not always the one he walked to: it is judged by itself
      const stoodAt = far ? Math.hypot(far.x - p.x, far.z - p.z) : null;
      return {
        fx: far ? far.x : 0,
        fz: far ? far.z : 0,
        fyaw: far ? far.yaw : 0,
        active: !!g.driving.active,
        far: !!far,
        taken: !!(far && far.taken),
        parked: !!(far && far.parked),
        kind: car && car.kind,
        color: car && car.color,
        movedFrom: stoodAt,
        at: pos && far ? Math.hypot(pos.x - far.x, pos.z - far.z) : null,
        yawDiff: car && far ? Math.abs(Math.atan2(Math.sin(car.mesh.rotation.y - far.yaw), Math.cos(car.mesh.rotation.y - far.yaw))) : null,
      };
    }, pick);
    // the instance and the collider of that car must be gone (a car drawn twice, or a wall where a car drove away)
    await page.evaluate(() => window.__game.advance(0.2));
    const left = await page.evaluate((p) => {
      const g = window.__game;
      let inst = 0;
      let drawn = 0;
      g.scene.traverse((o) => {
        if (!o.isInstancedMesh || !o.instanceMatrix) return;
        let mount = o.parent;
        while (mount && !mount.name?.startsWith('district:') && mount.name !== 'real-traffic') mount = mount.parent;
        if (!mount) return;
        const f = mount.position;
        const m = o.instanceMatrix.array;
        drawn += o.count;
        for (let i = 0; i < o.count; i++) if (Math.hypot(m[i * 16 + 12] + f.x - p.x, m[i * 16 + 14] + f.z - p.z) < 0.4) inst++;
      });
      if (drawn === 0) inst = -1; // nothing is drawn at all: the look at the instances proves nothing
      const wall = g.world.colliders.filter((c) => p.x > c.minX && p.x < c.maxX && p.z > c.minZ && p.z < c.maxZ && c.topY > 0.5 && c.minY < 1).length;
      return { inst, wall };
    }, { x: res.fx, z: res.fz });
    const ok = res.active && res.far && res.taken && res.parked !== moving && res.kind && res.movedFrom < 8 && res.at < 0.05 && res.yawDiff < 0.02 && left.inst === 0 && left.wall === 0;
    if (ok) taken++;
    else failures.push(`#${k + 1}: a ${pick.kind} at ${pick.x.toFixed(1)}, ${pick.z.toFixed(1)} did not become a car Lou could take (${JSON.stringify({ ...res, ...left })})`);
    if (res.active) await page.keyboard.press('g');
    await page.evaluate(() => window.__game.advance(0.5));
  }
  console.log(`steal: ${taken} of ${tries} ${what} cars were taken as real cars (each the full car of its kind and colour, standing where it stood; its instance and collider gone)`);

  // one he drives: take a car in the open, hold the throttle, and it goes (a car that stood there as scenery would not)
  const drive = await page.evaluate(
    ({ ax, az, moving }) => {
      const g = window.__game;
      const near = g.farCars.filter((f) => f.parked !== moving && f.src.live && !f.hidden && !f.taken && Math.hypot(f.x - ax, f.z - az) < 70);
      const free = (x, z) => !g.world.colliders.some((c) => x > c.minX - 0.3 && x < c.maxX + 0.3 && z > c.minZ - 0.3 && z < c.maxZ + 0.3 && c.topY > 0.5 && c.minY < 1);
      for (const f of near) {
        const cs = Math.cos(f.yaw);
        const sn = Math.sin(f.yaw);
        const spot = [[f.x + sn * (f.halfLen + 1), f.z + cs * (f.halfLen + 1)], [f.x - sn * (f.halfLen + 1), f.z - cs * (f.halfLen + 1)]].find(([x, z]) => free(x, z));
        if (!spot) continue;
        g.tp(spot[0], 0.3, spot[1]);
        g.advance(0.05);
        return { x: f.x, z: f.z };
      }
      return null;
    },
    { ax, az, moving },
  );
  if (args.includes('--no-drive')) console.log('drive: skipped (--no-drive)');
  else if (!drive) failures.push(`no ${what} car with a free end to drive`);
  else if (!args.includes('--no-drive')) {
    await page.keyboard.press('g');
    const moved = await page.evaluate(async () => {
      const g = window.__game;
      const car = g.world.trafficVehicles.find((c) => c.hijacked);
      if (!car) return null;
      let x = car.mesh.position.x;
      let z = car.mesh.position.z;
      const x0 = x;
      const z0 = z;
      let jump = 0;
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', key: 'w', bubbles: true }));
      for (let i = 0; i < 30; i++) {
        g.advance(0.1);
        await new Promise((r) => setTimeout(r, 0));
        jump = Math.max(jump, Math.hypot(car.mesh.position.x - x, car.mesh.position.z - z));
        x = car.mesh.position.x;
        z = car.mesh.position.z;
      }
      window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW', key: 'w', bubbles: true }));
      return { moved: Math.hypot(x - x0, z - z0), jump, x, z };
    });
    console.log(`drive: the taken car ${moved ? `moved ${moved.moved.toFixed(1)} m in three seconds (biggest step ${moved.jump.toFixed(1)} m, now at ${moved.x.toFixed(0)}, ${moved.z.toFixed(0)})` : 'was not there'}`);
    if (!moved || moved.moved < 2 || moved.jump > 5) failures.push(`a taken ${what} car did not drive: ${JSON.stringify(moved)} (driving.ts keeps a driven car inside the old map: DRIVE_WEST/EAST, STRIP.north/south)`);
    await page.keyboard.press('g');
    await page.evaluate(() => window.__game.advance(0.5));
  }

  // away: the district unloads, and its cars leave the list
  await page.evaluate(([x, z]) => {
    const g = window.__game;
    g.resetSim();
    g.tp(x, 0.3, z);
  }, [awayX, awayZ]);
  for (let i = 0; i < 400; i++) {
    const n = await page.evaluate(async () => {
      window.__game.advance(0.5);
      await new Promise((r) => setTimeout(r, 0));
      return window.__game.farCars.length;
    });
    if (n <= before) break;
  }
  const left = await page.evaluate(() => window.__game.farCars.length);
  console.log(`after the unload: ${left} far cars (${before} before the district)`);
  if (left > before + 400) failures.push(`the district's parked cars are still in the far-car list after it unloaded (${left} vs ${before} before)`);
} finally {
  const errs = [...new Set(lab.errors)];
  if (errs.length) failures.push(`console errors: ${errs.slice(0, 5).join(' | ')}`);
  await lab.close();
}
if (failures.length) {
  for (const f of failures) console.error(`FAIL ${f}`);
  process.exit(1);
}
console.log('district steal check: ok');
