import type { IntroComic } from './intro';

/**
 * Has the browser draw what will lie over the game (the display, then the comic's pages) while the title card still says it is loading.
 * What it draws for the first time it must prepare first, and the picture stands still meanwhile: 0.1 to 0.3 s when that is in play.
 */
export async function warmScreen(intro: IntroComic): Promise<void> {
  const root = document.getElementById('game-root');
  root?.classList.add('is-warming');
  await intro.warm();
  root?.classList.remove('is-warming');
}
