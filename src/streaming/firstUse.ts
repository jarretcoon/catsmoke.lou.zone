// What a shader still costs after the GPU says it is linked, taken before a district is shown instead of inside the first frame that draws it:
//
//   first use   three.js asks the driver for a program's uniforms and attributes the first time it draws with it, and the page stands still
//               until the GPU process has worked through everything queued before the question (15 to 60 ms each, measured). `programsOf`
//               lists the programs not asked about yet; the host asks one a step (`useOnce`), and only when `GpuQueue` says that nothing is
//               queued before the question, so that there is no wait in it (2 s on a machine that draws without a graphics card).
//   shadows     what casts a shadow is drawn with a depth shader that hangs on no object, so `renderer.compile` never sees it: the first
//               person, tree or batch of a new kind to reach the shadow map had its shader written, linked and waited for in that draw.
//               `shadowPrograms` has them made with the rest.
import * as THREE from 'three';

interface Program {
  isReady(): boolean;
  getUniforms(): unknown;
  getAttributes(): unknown;
}

const met = new WeakSet<Program>();

const materialsOf = (o: THREE.Object3D): THREE.Material[] => {
  const m = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
  return m ? (Array.isArray(m) ? m : [m]) : [];
};

const programsIn = (renderer: THREE.WebGLRenderer, m: THREE.Material): Iterable<Program> => (renderer.properties.get(m) as { programs?: Map<string, Program> }).programs?.values() ?? [];

/** The programs of everything under `roots` (and of `also`) nobody has asked about yet, each once. */
export function programsOf(renderer: THREE.WebGLRenderer, roots: readonly THREE.Object3D[], also: Iterable<THREE.Material> = []): Program[] {
  const found = new Set<Program>();
  const add = (m: THREE.Material): void => {
    for (const p of programsIn(renderer, m)) if (!met.has(p)) found.add(p);
  };
  for (const r of roots) r.traverse((o) => materialsOf(o).forEach(add));
  for (const m of also) add(m);
  return [...found];
}

/** Asks the driver what the program has, as its first draw would. */
export function useOnce(p: Program): void {
  if (met.has(p)) return;
  met.add(p);
  p.getUniforms();
  p.getAttributes();
}

/** The longest a district waits for one answer about the queue. The question is there to save a pause, so no answer must never keep a building away. */
export const QUEUE_WAIT_MS = 5000;
/** After no answer, nobody asks for this long: every district after it would wait in vain as well. */
const QUEUE_MUTE_MS = 30000;
let muteUntil = -Infinity;

/** Tells when the GPU has worked through what was queued up to now, without waiting for it. */
export class GpuQueue {
  private readonly gl: WebGL2RenderingContext | null;
  private marker: WebGLSync | null = null;
  private clear = false;
  private askedAt = 0;
  /** How often the browser gave no answer in time. */
  gaveUp = 0;
  private readonly now: () => number;
  constructor(renderer: THREE.WebGLRenderer, now: () => number = () => Performance.prototype.now.call(performance)) {
    this.now = now;
    this.gl = (renderer.getContext?.() as WebGL2RenderingContext | undefined) ?? null;
  }
  /** False until all that was queued when it was first asked is done; then true for the rest of this turn of the page (a frame), and the next question is about what is queued by then. */
  done(): boolean {
    const gl = this.gl;
    if (this.clear || !gl?.fenceSync || this.now() < muteUntil) return true;
    if (!this.marker) {
      this.askedAt = this.now();
      this.marker = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      if (!this.marker) return true; // the graphics context is lost: nothing to wait for
    }
    if (!gl.isContextLost() && gl.getSyncParameter(this.marker, gl.SYNC_STATUS) !== gl.SIGNALED) {
      if (this.now() - this.askedAt < QUEUE_WAIT_MS) return false;
      this.gaveUp++;
      muteUntil = this.now() + QUEUE_MUTE_MS;
    }
    this.drop();
    this.clear = true;
    queueMicrotask(() => (this.clear = false));
    return true;
  }
  drop(): void {
    if (this.marker) this.gl!.deleteSync(this.marker);
    this.marker = null;
  }
}

/** The side the shadow map draws of a material's own (three's WebGLShadowMap). */
const SHADOW_SIDE: Record<number, THREE.Side> = { [THREE.FrontSide]: THREE.BackSide, [THREE.BackSide]: THREE.FrontSide, [THREE.DoubleSide]: THREE.DoubleSide };

/** What decides which depth shader the shadow map draws an object with. Coarser than this misses one; finer only looks twice. */
export function shadowSig(o: THREE.Object3D, m: THREE.Material): string {
  const mesh = o as THREE.Mesh & Partial<THREE.InstancedMesh & THREE.SkinnedMesh & THREE.BatchedMesh>;
  const s = m as THREE.MeshStandardMaterial;
  const g = mesh.geometry;
  const flag = (v: unknown): string => (v ? '1' : '0');
  const parts = [m.shadowSide ?? SHADOW_SIDE[m.side], flag(mesh.isSkinnedMesh), flag(mesh.isInstancedMesh), flag(mesh.isInstancedMesh && mesh.instanceColor), flag(mesh.isBatchedMesh), flag((mesh as { _colorsTexture?: unknown })._colorsTexture)];
  parts.push(flag(g?.attributes.normal), String(g?.morphAttributes.position?.length ?? 0), s.map ? `m${s.map.channel}` : '-', s.alphaMap ? `a${s.alphaMap.channel}` : '-', flag(m.alphaTest > 0 || m.alphaToCoverage));
  return parts.join('|');
}

/** One stand-in a kind of shadow, kept for good: a program goes with the last material that has it. */
const standIns = new Map<string, THREE.MeshDepthMaterial>();
let shadowTarget: THREE.WebGLRenderTarget | null = null;

/** Hands `compile` the casters one by one, each wearing its depth material for as long as it is looked at. */
class Casters extends THREE.Object3D {
  private readonly list: { o: THREE.Mesh; depth: THREE.Material }[];
  constructor(list: { o: THREE.Mesh; depth: THREE.Material }[]) {
    super();
    this.list = list;
  }
  override traverseVisible(): void {} // no lights of its own
  override traverse(look: (o: THREE.Object3D) => void): void {
    for (const { o, depth } of this.list) {
      const own = o.material;
      o.material = depth;
      try {
        look(o);
      } finally {
        o.material = own;
      }
    }
  }
}

/** Starts the depth shaders that what is under `roots` will cast its shadow with and that nothing before it needed; the materials that hold them. */
export function shadowPrograms(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera, roots: readonly THREE.Object3D[]): THREE.Material[] {
  if (!renderer.shadowMap.enabled) return [];
  const list: { o: THREE.Mesh; depth: THREE.Material }[] = [];
  const lent: THREE.MeshDepthMaterial[] = [];
  for (const r of roots)
    r.traverse((x) => {
      const o = x as THREE.Mesh;
      if (!o.isMesh || !o.castShadow || o.customDepthMaterial) return;
      for (const m of materialsOf(o)) {
        const sig = shadowSig(o, m);
        if (standIns.has(sig)) continue;
        const s = m as THREE.MeshStandardMaterial;
        const depth = new THREE.MeshDepthMaterial({ side: m.shadowSide ?? SHADOW_SIDE[m.side], map: s.map ?? null, alphaMap: s.alphaMap ?? null, alphaTest: m.alphaToCoverage ? 0.5 : m.alphaTest });
        standIns.set(sig, depth);
        lent.push(depth);
        list.push({ o, depth });
      }
    });
  if (!list.length) return [];
  shadowTarget ??= new THREE.WebGLRenderTarget(1, 1);
  const prev = renderer.getRenderTarget();
  const fog = scene.fog;
  try {
    renderer.setRenderTarget(shadowTarget); // (a shader is written for a target or for the screen)
    scene.fog = null; // the shadow map has none, and it is part of the shader
    renderer.compile(new Casters(list), camera, scene);
  } finally {
    scene.fog = fog;
    renderer.setRenderTarget(prev);
    for (const d of lent) d.map = d.alphaMap = null; // the pictures are the district's: only the program is kept
  }
  return lent;
}
