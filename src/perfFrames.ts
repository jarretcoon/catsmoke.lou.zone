// `?frames=1`, on the live build too: every frame over 100 ms is written down with what it was drawing, so a stop can be named
// without a profiler (the live build is minified). Loaded only with the flag (main.ts). It holds names of districts and objects and
// timings: nothing about the player, not even where they are, and it sends nothing. Read it in the console, or `__slowFrames`.

const OVER_MS = 100;
const KEEP = 200;

export interface SlowDraw {
  ms: number;
  district: string | null;
  object: string;
  vertices: number;
}

export interface SlowFrame {
  ms: number;
  /** The draw call that took longest, and all draw calls together: a long frame with little of either was not drawing. */
  draw: SlowDraw | null;
  drawMs: number;
  /** Time spent building districts in this frame. */
  buildMs: number;
  /** Districts that reached the scene in this frame. */
  arrived: string[];
  /** What the renderer gained: geometries, textures, shader programs. */
  gained: Record<string, number>;
}

interface Named {
  name: string;
  type?: string;
  parent: Named | null;
}

interface Watched {
  renderBufferDirect(camera: never, scene: never, geometry: never, material: never, object: never, group: never): void;
  info: { memory: { geometries: number; textures: number }; programs: unknown[] | null };
}

interface Host {
  finish(def: never, ctx: never): unknown;
  prepStats(): { buildMs: number };
}

export interface FrameClock {
  now(): number;
  frame(run: (t: number) => void): void;
  /** After the frame's work: every animation frame callback of the frame has run. */
  after(run: () => void): void;
  log(line: string): void;
}

const pageClock = (): FrameClock => ({
  now: () => Performance.prototype.now.call(performance),
  frame: (run) => void requestAnimationFrame(run),
  after: (run) => void setTimeout(run, 0),
  log: (line) => console.warn(line),
});

const districtOf = (o: Named | null): string | null => {
  for (let n = o; n; n = n.parent) if (n.name.startsWith('district:')) return n.name.slice('district:'.length);
  return null;
};

export function watchFrames(renderer: Watched, host: Host, clock: FrameClock = pageClock()): SlowFrame[] {
  const slow: SlowFrame[] = [];
  let draw: SlowDraw | null = null;
  let drawMs = 0;
  let arrived: string[] = [];

  const drawing = renderer.renderBufferDirect.bind(renderer);
  renderer.renderBufferDirect = (...args: Parameters<Watched['renderBufferDirect']>): void => {
    const from = clock.now();
    drawing(...args);
    const ms = clock.now() - from;
    drawMs += ms;
    if (draw && ms <= draw.ms) return;
    const [, , geometry, material, object] = args as unknown as [unknown, unknown, { attributes: { position?: { count: number } } }, { type: string; name: string }, Named];
    draw = { ms, district: districtOf(object), object: `${[object.type, object.name].filter(Boolean).join(' ')} (${[material.type, material.name].filter(Boolean).join(' ')})`, vertices: geometry.attributes.position?.count ?? 0 };
  };

  const finishing = host.finish.bind(host);
  host.finish = (def: never, ctx: never): unknown => {
    arrived.push((def as { id: string }).id);
    return finishing(def, ctx);
  };

  const totals = () => ({ geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures, programs: renderer.info.programs?.length ?? 0 });
  let was = totals();
  let built = host.prepStats().buildMs;
  let sealed: Omit<SlowFrame, 'ms'> | null = null;
  const seal = (): void => {
    const is = totals();
    const buildMs = host.prepStats().buildMs;
    const gained = Object.fromEntries(Object.entries(is).map(([k, v]) => [k, v - was[k as keyof typeof is]] as const).filter(([, v]) => v > 0));
    sealed = { draw: draw && { ...draw, ms: Math.round(draw.ms) }, drawMs: Math.round(drawMs), buildMs: Math.round(buildMs - built), arrived, gained };
    was = is;
    built = buildMs;
    draw = null;
    drawMs = 0;
    arrived = [];
  };

  let last: number | null = null;
  const tick = (t: number): void => {
    // the time since the last frame began is what the last frame's work cost
    if (last !== null && sealed && t - last > OVER_MS) {
      const f: SlowFrame = { ms: Math.round(t - last), ...sealed };
      slow.push(f);
      if (slow.length > KEEP) slow.shift();
      const d = f.draw;
      clock.log(`slow frame ${f.ms} ms: drawing ${f.drawMs} ms${d ? ` (most, ${d.ms} ms: ${d.district ?? 'no district'}, ${d.object}, ${d.vertices} vertices)` : ''}, building ${f.buildMs} ms, arrived ${f.arrived.join(' ') || '-'}, gained ${JSON.stringify(f.gained)}`);
    }
    last = t;
    clock.after(seal);
    clock.frame(tick);
  };
  clock.frame(tick);
  return slow;
}
