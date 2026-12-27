// What Lou's aircraft (flying.ts), the tour's helicopter (heliTour.ts) and the police's (chaos.ts) look like: the shapes of the ones that stand at the airport
// (districts/airportAircraft.ts, airliner.ts), with what turns apart from what does not.
import * as THREE from 'three';
import { buildDriver } from '../npcs.ts';
import { airlinerGeometry, airlinerMaterial } from '../districts/airliner.ts';
import { FLEETS, HELI, bizJetGeometry, helicopterBody, helicopterFan, helicopterGlass, helicopterLetters, helicopterRotor } from '../districts/airportAircraft.ts';
import { aircraftPaint, fleetPicture } from '../districts/airportParked.ts';
import type { AircraftKind } from '../world/parkedAircraft.ts';

/** Its shape, once: another of the same kind and paint uses it again. */
const shapes = new Map<string, () => { group: THREE.Group; rotor?: THREE.Object3D; fan?: THREE.Object3D; disc?: THREE.Mesh }>();
export function aircraftShape(kind: AircraftKind, paint: number): ReturnType<NonNullable<ReturnType<typeof shapes.get>>> {
  const key = `${kind}/${paint}`;
  let make = shapes.get(key);
  if (!make) {
    const mesh = (g: THREE.BufferGeometry, m: THREE.Material, shadow = true): THREE.Mesh => {
      const o = new THREE.Mesh(g, m);
      o.castShadow = o.receiveShadow = shadow;
      return o;
    };
    if (kind === 'heli') {
      const paintwork = aircraftPaint();
      const [body, glass, letters, rotor, fan] = [helicopterBody(true, FLEETS[paint]), helicopterGlass(), helicopterLetters(), helicopterRotor(), helicopterFan()];
      const pane = new THREE.MeshStandardMaterial({ color: 0x1c2b36, roughness: 0.06, metalness: 0.4, transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false });
      const names = new THREE.MeshStandardMaterial({ map: fleetPicture(paint), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, roughness: 0.4 });
      const blur = new THREE.MeshBasicMaterial({ color: 0x20242a, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false });
      const round = new THREE.CircleGeometry(HELI.reach, 40).rotateX(-Math.PI / 2);
      make = () => {
        const group = new THREE.Group();
        const top = mesh(rotor, paintwork);
        top.position.set(0, HELI.mast, 0.05);
        const tail = mesh(fan, paintwork, false);
        tail.position.set(...HELI.fan);
        const disc = mesh(round, blur.clone(), false);
        disc.position.copy(top.position);
        disc.renderOrder = 3;
        const panes = mesh(glass, pane, false);
        panes.renderOrder = 2;
        group.add(mesh(body, paintwork), panes, mesh(letters, names, false), top, tail, disc);
        return { group, rotor: top, fan: tail, disc };
      };
    } else if (kind === 'jet') {
      const paintwork = aircraftPaint();
      const trim = aircraftPaint();
      trim.color.setHex(paint);
      const jet = bizJetGeometry();
      make = () => {
        const group = new THREE.Group();
        group.add(mesh(jet.body, paintwork), mesh(jet.fixed, paintwork), mesh(jet.accent, trim));
        return { group };
      };
    } else {
      const [g, m] = [airlinerGeometry(paint), airlinerMaterial()];
      make = () => {
        const group = new THREE.Group();
        group.add(mesh(g, m));
        return { group };
      };
    }
    shapes.set(key, make);
  }
  return make();
}

/** Somebody at the helicopter's controls, in this shirt. */
export function heliPilot(seed: number, shirt: number): THREE.Group {
  const pilot = buildDriver(seed, { skin: 0xc98f6b, shirt, hair: 0x2a2019 });
  pilot.position.set(HELI.seat[0], HELI.seat[1] - 0.62, HELI.seat[2] - 0.08);
  pilot.scale.setScalar(0.92);
  return pilot;
}
