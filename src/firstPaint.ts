// Imported first by main.ts. main.ts builds the whole Strip the moment it runs (seconds of work on one thread), and
// the browser can't draw anything while that runs: the title card used to appear only once the Strip was built
// (first contentful paint 24 s into a cold load on a busy PC, 65 s with a slowed CPU). Waiting here, with the card
// and its spinner (a transform animation, which keeps turning while the page is busy) already in the HTML, lets the
// browser draw them first. main.ts's own code starts as soon as this module finishes.
import { markStage } from './fatal';

markStage('first'); // the game's modules have started to run (public/boot.js keeps the loading stage for a crash report)
const label = document.getElementById('title-loading');
if (label) label.textContent = 'Building the Strip…';

await new Promise<void>((resolve) => {
  let done = false;
  const go = () => {
    if (done) return;
    done = true;
    performance.mark('first-paint-yield');
    resolve();
  };
  // After the next frame has been drawn; a background tab never runs animation frames, so don't wait on one for long.
  requestAnimationFrame(() => setTimeout(go, 0));
  setTimeout(go, 400);
});

export {};
