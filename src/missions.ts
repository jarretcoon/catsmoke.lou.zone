import * as THREE from 'three';
import { MISSIONS as OLD_MISSIONS, type MissionCtx, type MissionDef, type MissionEvent, type Step } from './missionDefs';
import type { MapMarker } from './minimap';
import { REAL_MISSIONS } from './realMap/missions.ts';
import { isRealMap } from './realMap/places.ts';
import type { GameState, MissionSave } from './state';
import { LEG_STYLE_COMPRESSED, type LegStyle, legLine } from './travel';
import { beamMaterial } from './world/skyLife';

const REAL = typeof location !== 'undefined' && isRealMap(location.search);
/** The missions of the map in use. The data lives in missionDefs.ts and realMap/missions.ts (pure, so the check can pin it). */
export const MISSIONS: MissionDef[] = REAL ? REAL_MISSIONS : OLD_MISSIONS;
export type { MissionCtx, MissionDef, MissionEvent };

/** A gold exclamation mark with a dark rim, its foot at -0.5. Shaded in its own colours, so it reads the same at noon and at night. */
function bangShapes(): [THREE.BufferGeometry, THREE.BufferGeometry] {
  const outline = [[0, -0.12], [0.07, -0.1], [0.1, -0.04], [0.19, 0.42], [0.18, 0.52], [0.11, 0.59], [0, 0.61]];
  const stroke = new THREE.LatheGeometry(outline.map(([r, y]) => new THREE.Vector2(r, y)), 20);
  const dot = new THREE.SphereGeometry(0.125, 20, 12).translate(0, -0.36, 0);
  const pos: number[] = [], col: number[] = [], hull: number[] = [];
  const [low, high, c] = [new THREE.Color(0xe07a00), new THREE.Color(0xffe070), new THREE.Color()];
  for (const shape of [stroke, dot]) {
    const g = shape.toNonIndexed();
    const p = g.getAttribute('position'), n = g.getAttribute('normal');
    for (let i = 0; i < p.count; i++) {
      pos.push(p.getX(i), p.getY(i), p.getZ(i));
      hull.push(p.getX(i) + n.getX(i) * 0.035, p.getY(i) + n.getY(i) * 0.035, p.getZ(i) + n.getZ(i) * 0.035);
      c.lerpColors(low, high, Math.min(1, Math.max(0, 0.5 + 0.35 * n.getY(i) + 0.55 * p.getY(i))));
      col.push(c.r, c.g, c.b);
    }
    g.dispose();
    shape.dispose();
  }
  const mark = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)).setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return [mark, new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(hull, 3))];
}
let bangs: ReturnType<typeof bangShapes> | null = null;

/** The mark over a mission's giver. It thins out as the camera comes near: right behind Lou it stood in front of everything he had come to see. */
function makeBang(): THREE.Group {
  const [mark, hull] = (bangs ??= bangShapes());
  const g = new THREE.Group();
  const gold = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true });
  const rim = new THREE.MeshBasicMaterial({ color: 0x3a1c00, side: THREE.BackSide, transparent: true });
  const at = new THREE.Vector3();
  for (const [shape, material, order] of [[hull, rim, 1], [mark, gold, 2]] as const) {
    const m = new THREE.Mesh(shape, material);
    m.renderOrder = order;
    m.onBeforeRender = (_r, _s, camera) => {
      material.opacity = Math.min(1, Math.max(0.12, (at.setFromMatrixPosition(m.matrixWorld).distanceTo(camera.position) - 2.5) / 4));
    };
    g.add(m);
  }
  return g;
}

export class MissionManager {
  /** How the goal line says the distance (and, on the real-size Strip, the times): the compressed map's metres until the flip switches it. */
  legStyle: LegStyle = REAL ? { units: 'imperial', etas: false } : LEG_STYLE_COMPRESSED;
  private readonly hud: HTMLElement;
  private readonly dialog: HTMLElement;
  private readonly markers = new Map<string, THREE.Group>();
  private readonly beacon: THREE.Group;
  private active: MissionDef | null = null;
  private stepIdx = 0;
  private progress = 0;
  private timer = 0;
  private dialogTimer = 0;

  constructor(
    private readonly scene: THREE.Scene,
    private readonly getState: () => GameState,
    private readonly onComplete: (m: MissionDef) => void,
    private readonly onToast: (msg: string) => void
  ) {
    const host = document.getElementById('game-root')!;
    this.hud = document.createElement('div');
    this.hud.className = 'mission-hud';
    this.hud.hidden = true;
    this.dialog = document.createElement('div');
    this.dialog.className = 'mission-dialog';
    this.dialog.hidden = true;
    this.dialog.addEventListener('click', () => (this.dialog.hidden = true));
    host.append(this.hud, this.dialog);
    this.beacon = this.makeBeacon(0x5cff8a);
    this.beacon.visible = false;
    scene.add(this.beacon);
    this.refreshMarkers();
  }

  /** `low`: it stands before something to be looked at (MissionDef.markerY), and its light ends under that. */
  private makeBeacon(color: number, low = false): THREE.Group {
    const g = new THREE.Group();
    // Soft light shaft (bright core, fading upward) rather than a solid tube.
    // Fades out once the camera is within ~6 m of the shaft: a new game starts right at the first marker, and from
    // inside the cylinder its walls covered the whole screen in a yellow haze.
    const beamMat = beamMaterial(color, 1.1, 6);
    beamMat.uniforms.opacity.value = 0.42;
    const high = low ? 2.1 : 40;
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(low ? 1 : 0.75, 1.05, high, 16, 1, true), beamMat));
    g.children[0].position.y = high / 2;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.12, 8, 32), new THREE.MeshBasicMaterial({ color }));
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.15;
    g.add(ring);
    return g;
  }

  private available(): MissionDef[] {
    const done = this.getState().stats.missionsDone;
    return MISSIONS.filter((m) => !done.includes(m.id) && (!m.after || done.includes(m.after)));
  }

  refreshMarkers(): void {
    for (const g of this.markers.values()) this.scene.remove(g);
    this.markers.clear();
    if (this.active) return;
    for (const m of this.available()) {
      const g = this.makeBeacon(0xffd24d, m.markerY !== undefined);
      g.position.set(m.at[0], 0, m.at[1]);
      const bang = makeBang();
      bang.position.y = m.markerY ?? 3.2;
      bang.userData.baseY = bang.position.y;
      bang.name = 'bang';
      g.add(bang);
      this.scene.add(g);
      this.markers.set(m.id, g);
    }
  }

  markers2D(): MapMarker[] {
    const out: MapMarker[] = [];
    for (const m of this.available()) if (!this.active) out.push({ x: m.at[0], z: m.at[1], color: '#ffd24d', glyph: '!', size: 3.2 });
    const t = this.currentTarget();
    if (t) out.push({ x: t[0], z: t[2], color: '#5cff8a', glyph: '◆', size: 3.4 });
    return out;
  }

  private currentTarget(): [number, number, number] | null {
    return this.active ? this.active.steps[this.stepIdx].target ?? null : null;
  }

  nearbyOffer(pos: THREE.Vector3): MissionDef | null {
    if (this.active) return null;
    for (const m of this.available()) if (Math.hypot(pos.x - m.at[0], pos.z - m.at[1]) < 2.6) return m;
    return null;
  }

  isActive(): boolean {
    return !!this.active;
  }

  start(m: MissionDef): void {
    this.active = m;
    this.stepIdx = 0;
    this.beginStep();
    this.refreshMarkers();
    this.say(`${m.giver}`, m.intro);
  }

  /** The mission in progress, for the save (null when none). */
  snapshot(): MissionSave | null {
    return this.active ? { id: this.active.id, step: this.stepIdx, progress: this.progress } : null;
  }

  /** Pick a saved mission back up (after a refresh). Returns false when it no longer exists or can't be resumed. */
  restore(save: MissionSave | null): boolean {
    const m = save && MISSIONS.find((x) => x.id === save.id);
    if (!save || !m || save.step >= m.steps.length || this.getState().stats.missionsDone.includes(m.id)) return false;
    this.active = m;
    this.stepIdx = save.step;
    this.beginStep();
    this.progress = save.progress;
    this.refreshMarkers();
    this.onToast(`Mission back on: ${m.title}`);
    return true;
  }

  abandon(): void {
    if (!this.active) return;
    this.onToast(`Mission abandoned: ${this.active.title}`);
    this.active = null;
    this.beacon.visible = false;
    this.hud.hidden = true;
    this.refreshMarkers();
  }

  private beginStep(): void {
    this.progress = 0;
    const step = this.active!.steps[this.stepIdx];
    this.timer = step.timeLimit ?? 0;
    const t = step.target;
    this.beacon.visible = !!t;
    if (t) this.beacon.position.set(t[0], t[1], t[2]);
  }

  private say(who: string, text: string): void {
    this.dialog.innerHTML = `<strong>${who}</strong><p>${text}</p><small>click to close</small>`;
    this.dialog.hidden = false;
    this.dialogTimer = 9;
  }

  emit(event: MissionEvent, data: Record<string, unknown>, ctx: MissionCtx): void {
    if (!this.active) return;
    const step = this.active.steps[this.stepIdx];
    if (step.event !== event) return;
    if (step.filter && !step.filter(data, ctx)) return;
    if (step.target && !this.atTarget(step, ctx)) return;
    this.progress += step.sum ? Number(data.amount ?? 0) : 1;
    if (this.progress >= (step.need ?? 1)) this.advance();
  }

  private atTarget(step: Step, ctx: MissionCtx): boolean {
    const t = step.target!;
    return Math.hypot(ctx.catPos.x - t[0], ctx.catPos.z - t[2]) < (step.within ?? 9);
  }

  update(dt: number, t: number, ctx: MissionCtx): void {
    if (this.dialogTimer > 0) {
      this.dialogTimer -= dt;
      if (this.dialogTimer <= 0) this.dialog.hidden = true;
    }
    for (const g of this.markers.values()) {
      const bang = g.getObjectByName('bang');
      if (bang) {
        bang.rotation.y = t * 2;
        bang.position.y = (bang.userData.baseY ?? 3.2) + Math.sin(t * 3) * 0.25;
      }
    }
    if (!this.active) {
      this.hud.hidden = true;
      return;
    }
    const step = this.active.steps[this.stepIdx];
    if (step.timeLimit) {
      this.timer -= dt;
      if (this.timer <= 0) {
        this.onToast(`Mission failed: ${this.active.title}. Out of time. The marker is back where you got it.`);
        this.active = null;
        this.beacon.visible = false;
        this.refreshMarkers();
        return;
      }
    }
    if (!step.event) {
      const reached = step.target ? this.atTarget(step, ctx) && (!step.requireDriving || ctx.driving) : true;
      if (reached && (!step.check || step.check(ctx))) this.advance();
      if (!this.active) return; // (that was the last step)
    }
    this.beacon.rotation.y = t;
    const need = step.need && step.need > 1 ? ` (${step.sum ? '$' : ''}${Math.min(this.progress, step.need)}/${step.sum ? '$' : ''}${step.need})` : '';
    const time = step.timeLimit ? ` • ${Math.ceil(this.timer)}s` : '';
    const dist = step.target ? legLine(Math.hypot(ctx.catPos.x - step.target[0], ctx.catPos.z - step.target[2]), this.legStyle) : '';
    this.hud.hidden = false;
    this.hud.innerHTML = `<b>${this.active.title}</b><span>${step.text}${need}${time}${dist}</span>`;
  }

  private advance(): void {
    const m = this.active!;
    this.stepIdx += 1;
    if (this.stepIdx >= m.steps.length) {
      const s = this.getState();
      if (!s.stats.missionsDone.includes(m.id)) s.stats.missionsDone.push(m.id);
      this.active = null;
      this.beacon.visible = false;
      this.hud.hidden = true;
      this.say(m.giver, m.outro);
      this.onComplete(m);
      this.refreshMarkers();
      return;
    }
    this.onToast(`✔ ${m.steps[this.stepIdx - 1].text}`);
    this.beginStep();
  }
}
