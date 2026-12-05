// What a crash report says about the game's state (README "Crash reports"). public/boot.js sends the report and calls
// window.__catCtx() for the three fields only the game knows: the graphics setting, how far the page got, and the
// maker of the graphics card (a bucket like "nvidia" or "intel", never the model).

/** A graphics card's name (the browser's "unmasked renderer" string) as its maker, nothing finer. */
export function gpuMaker(name: string): string {
  const s = name.toLowerCase();
  if (/swiftshader|llvmpipe|software|basic render|microsoft basic/.test(s)) return 'software';
  if (/nvidia|geforce|quadro|\brtx\b|\bgtx\b/.test(s)) return 'nvidia';
  if (/\bamd\b|radeon|\bati\b/.test(s)) return 'amd';
  if (/intel/.test(s)) return 'intel';
  if (/apple/.test(s)) return 'apple';
  if (/adreno|qualcomm/.test(s)) return 'qualcomm';
  if (/\bmali\b|\barm\b|immortalis/.test(s)) return 'arm';
  return 'other';
}

export interface CrashContextSource {
  quality: () => string;
  started: () => boolean;
  /** The title screen says "Ready" (the first-load time is known). */
  loaded: () => boolean;
  gl: () => WebGLRenderingContext | WebGL2RenderingContext;
}

export function installCrashContext(src: CrashContextSource): void {
  let gpu: string | null = null;
  window.__catCtx = () => {
    if (gpu === null) {
      gpu = 'other';
      try {
        const gl = src.gl();
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        if (ext) gpu = gpuMaker(String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)));
      } catch {
        /* a lost context or a blocked extension: "other" */
      }
    }
    return { q: src.quality(), phase: src.started() ? 'playing' : src.loaded() ? 'title' : 'loading', gpu };
  };
}
