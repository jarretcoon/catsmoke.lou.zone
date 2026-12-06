/**
 * A phone button opens a dialog (the casino, a shop, a bar menu) the instant the finger goes DOWN (src/hud.ts presses the key on
 * pointerdown, like holding a key). The dialogs are `closedby="any"`, so Chromium then reads the finger LIFT, which lands on the
 * dialog that just appeared, as a tap outside it and closes the dialog again: it flashes open and shut.
 *
 * The fix is about order, not timing (a busy frame can hold the open back for a second): a dialog that opens while a touch press
 * is down loses its light dismiss (`closedby="closerequest"`: Escape and the Close buttons still work) until the NEXT press
 * begins, and that press's pointerdown gives it back before its own lift, so a tap outside still closes it. Only touch and pen
 * presses count, so a mouse or the keyboard never changes a dialog. Installed from the touch HUD only.
 */
export function guardTouchOpen(): void {
  let pressing = false; // a touch or pen is down right now
  const held = new Set<HTMLDialogElement>();
  const give = () => {
    for (const d of held) d.setAttribute('closedby', 'any');
    held.clear();
  };
  document.addEventListener(
    'pointerdown',
    (e) => {
      give(); // a new press: tapping outside closes again
      pressing = e.pointerType === 'touch' || e.pointerType === 'pen';
    },
    true
  );
  const lifted = () => (pressing = false);
  document.addEventListener('pointerup', lifted, true);
  document.addEventListener('pointercancel', lifted, true);
  new MutationObserver((records) => {
    if (!pressing) return;
    for (const r of records) {
      const d = r.target as HTMLDialogElement;
      if (d.open && d.getAttribute('closedby') === 'any') {
        held.add(d);
        d.setAttribute('closedby', 'closerequest');
      }
    }
  }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open'] });
}
