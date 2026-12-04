// Shared by both device probes: the live log box, the facts about the phone, and the "RESULT" block Jarret copies and sends.
// Nothing here stores or sends anything: the result only goes where he pastes it.
const out = document.getElementById('out');
const lines = [];
export const say = (s) => {
  lines.push(s);
  out.textContent = lines.join('\n');
};

/** What the browser will tell us about the phone (the GPU name is hidden by some browsers: then it says so). */
export function deviceFacts(gl) {
  const dbg = gl.getExtension('WEBGL_debug_renderer_info');
  const heap = performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) + ' MB used of ' + Math.round(performance.memory.jsHeapSizeLimit / 1048576) + ' MB allowed' : 'hidden by this browser (Safari and Firefox do not show it)';
  return {
    ua: String(navigator.userAgent),
    gpu: dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : 'hidden by the browser',
    gpuVendor: dbg ? String(gl.getParameter(dbg.UNMASKED_VENDOR_WEBGL)) : 'hidden by the browser',
    maxTexture: gl.getParameter(gl.MAX_TEXTURE_SIZE),
    maxRenderbuffer: gl.getParameter(gl.MAX_RENDERBUFFER_SIZE),
    maxTextureUnits: gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS),
    maxVertexUniforms: gl.getParameter(gl.MAX_VERTEX_UNIFORM_VECTORS),
    depthBits: gl.getParameter(gl.DEPTH_BITS),
    dpr: devicePixelRatio,
    cores: navigator.hardwareConcurrency || 'n/a',
    deviceMemory: navigator.deviceMemory ? navigator.deviceMemory + ' GB (rounded by the browser)' : 'n/a (this browser hides it)',
    jsHeap: heap,
    screen: screen.width + 'x' + screen.height + ' css px, ' + innerWidth + 'x' + innerHeight + ' window',
  };
}

export const factLines = (f) => [
  'device: ' + f.ua,
  'gpu: ' + f.gpu + (f.gpuVendor !== f.gpu ? '  (vendor ' + f.gpuVendor + ')' : ''),
  'max texture ' + f.maxTexture + ', max renderbuffer ' + f.maxRenderbuffer + ', texture units ' + f.maxTextureUnits + ', vertex uniform vectors ' + f.maxVertexUniforms + ', depth bits ' + f.depthBits,
  'screen ' + f.screen + ', devicePixelRatio ' + f.dpr + ', cores ' + f.cores,
  'memory: deviceMemory ' + f.deviceMemory + '; JS heap ' + f.jsHeap,
];

/** Shows the RESULT block in a box with a Copy button (and Share where the phone has it). `body` = the lines after the header. */
export function showResult(title, body) {
  const text = ['SMOKINGCAT PROBE ' + title + '  ' + new Date().toISOString(), 'page: ' + location.href.split('#')[0], ...body].join('\n');
  const wrap = document.createElement('div');
  wrap.innerHTML = '<h2 style="font-size:16px;margin:14px 0 4px">Result to send (tap Copy, paste it into the chat)</h2>';
  const ta = document.createElement('textarea');
  ta.readOnly = true;
  ta.value = text;
  ta.rows = Math.min(40, text.split('\n').length + 1);
  ta.style.cssText = 'width:100%;box-sizing:border-box;font:12px/1.4 ui-monospace,Menlo,Consolas,monospace;background:#000;color:#e8e8e8;border:1px solid #f4c542;border-radius:6px;padding:10px';
  wrap.appendChild(ta);
  const row = document.createElement('p');
  const copy = document.createElement('button');
  copy.textContent = 'Copy result';
  copy.onclick = async () => {
    let ok = false;
    try {
      await navigator.clipboard.writeText(text);
      ok = true;
    } catch {
      ta.focus();
      ta.select();
      ta.setSelectionRange(0, text.length);
      try {
        ok = document.execCommand('copy');
      } catch {
        ok = false;
      }
    }
    copy.textContent = ok ? 'Copied' : 'Select the text above and copy it by hand';
  };
  row.appendChild(copy);
  if (navigator.share) {
    const share = document.createElement('button');
    share.textContent = 'Share';
    share.style.marginLeft = '10px';
    share.onclick = () => navigator.share({ title: 'Smoking Cat probe result', text }).catch(() => {});
    row.appendChild(share);
  }
  wrap.appendChild(row);
  out.after(wrap);
  window.__probeResult = text;
  return text;
}

export const verdict = (ok) => (ok ? 'PASS' : 'FAIL');
