/**
 * The menus' sounds, added to the whole page at once instead of one call per button: a click on any button in the
 * pause menu, the goals list, a shop or casino dialog, the title screen or the comic; a tick for a slider; a swish
 * when a menu or dialog opens and closes. The phone and the touch-screen's game buttons have sounds of their own.
 */
import { bus } from './bus';
import { renderUi, type UiKind } from './voices';

/** Where these sounds apply. */
const ROOTS = 'dialog, [popover], #title-screen, .intro';

export function playUi(kind: UiKind, gain = 0.2, rate = 1): void {
  bus.play(
    bus.buffer(`ui:${kind}`, (sr) => renderUi(kind, sr)),
    { gain, rate },
  );
}

let installed = false;

export function installUiSounds(): void {
  if (installed || typeof document === 'undefined') return;
  installed = true;

  document.addEventListener(
    'click',
    (e) => {
      const el = (e.target as Element | null)?.closest?.('button, [role="button"], summary, a[href]');
      if (!el || !el.closest(ROOTS) || (el as HTMLButtonElement).disabled) return;
      // A button that closes its menu is answered by the menu's own closing swish below.
      if (el.hasAttribute('data-close') || el.getAttribute('popovertargetaction') === 'hide') return;
      if (el.closest('.seg')) playUi('tick', 0.22, 0.92 + Math.random() * 0.16);
      else if (el.closest('.setting-row')) {
        // A switch in Settings ("Sound: On", "Hints: Hidden"): the sound says which way it went, once its label has changed.
        setTimeout(() => {
          const label = el.textContent ?? '';
          playUi(/\b(?:Off|Hidden)\b/.test(label) ? 'off' : /\b(?:On|Shown)\b/.test(label) ? 'on' : 'click', 0.2);
        }, 0);
      } else playUi('click', 0.2, 0.96 + Math.random() * 0.08);
    },
    true,
  );

  // A slider: a tick as it moves, higher as it goes up (not more than 20 a second).
  let lastTick = 0;
  document.addEventListener(
    'input',
    (e) => {
      const el = e.target as HTMLInputElement | null;
      if (!el || el.type !== 'range' || !el.closest(ROOTS)) return;
      const now = performance.now();
      if (now - lastTick < 50) return;
      lastTick = now;
      const min = parseFloat(el.min || '0');
      const max = parseFloat(el.max || '1');
      const k = max > min ? (parseFloat(el.value) - min) / (max - min) : 0.5;
      playUi('tick', 0.2, 0.8 + 0.6 * k);
    },
    true,
  );

  // A menu (popover) opening and closing.
  document.addEventListener(
    'toggle',
    (e) => {
      const t = e.target as HTMLElement | null;
      if (!t?.hasAttribute?.('popover')) return;
      playUi((e as ToggleEvent).newState === 'open' ? 'open' : 'close', 0.2);
    },
    true,
  );

  // A dialog (a shop, a casino table) opening: `open` is set on it. Closing fires `close`.
  const watch = new MutationObserver((records) => {
    for (const r of records) {
      const t = r.target as HTMLElement;
      if (t.tagName === 'DIALOG' && t.hasAttribute('open') && r.oldValue === null) playUi('open', 0.2);
    }
  });
  watch.observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open'], attributeOldValue: true });
  document.addEventListener(
    'close',
    (e) => {
      if ((e.target as HTMLElement | null)?.tagName === 'DIALOG') playUi('close', 0.2);
    },
    true,
  );
}
