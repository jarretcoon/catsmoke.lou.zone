// The other cats of the real-size map: who they are, where each of them lives, how it looks and what comes of saying hello (strays.ts puts them there,
// strayMind.ts moves them, strayCoat.ts paints them). Nothing is imported: the save, the phone and the checks read it.

/** Two colours for the dark and the light of Lou's own stripes; `white`: chest, muzzle and paws; `patch`: a third colour in patches. */
export interface Coat { dark: string; light: string; white?: boolean; patch?: string; eyes: string }
export interface Stray {
  id: string;
  name: string;
  coat: Coat;
  /** Lou is 1.35. */
  size: number;
  /** Where it lives, world metres, and how far from there it strolls. */
  home: readonly [number, number];
  roam: number;
  where: string;
  /** What it says by what it does: the first time, and after that. */
  hello: string;
  again: readonly string[];
  /** What it gives him the first time: smokes or dollars. */
  gift: readonly ['smokes' | 'cash', number, string];
}

export const STRAYS: readonly Stray[] = [
  {
    id: 'sequin', name: 'Sequin', where: 'the Welcome sign', home: [-9.5, 3676], roam: 7, size: 1.08,
    coat: { dark: '#3a2a22', light: '#d98a3e', white: true, patch: '#2a201c', eyes: '#c8d060' },
    hello: 'Sequin has been in four thousand wedding photos. She looks at Lou’s good side and approves of it.',
    again: ['Sequin moves half a step to the left. Now they are both in the picture.', 'She yawns the moment the camera clicks. She always does.'],
    gift: ['cash', 20, 'A groom left it on the grass. She was sitting on it.'],
  },
  {
    id: 'schnitzel', name: 'Schnitzel', where: 'the Hofbräuhaus', home: [1880.6, 795.5], roam: 5.5, size: 1.2,
    coat: { dark: '#a5541c', light: '#f0b468', eyes: '#d0b040' },
    hello: 'Schnitzel smells of butter. He sleeps under the beer wagon and has not paid for a meal since 2019.',
    again: ['He shows Lou which table drops the most. It is the big one.', 'Schnitzel purrs in three-quarter time.'],
    gift: ['cash', 15, 'From under table nine.'],
  },
  {
    id: 'nickel', name: 'Nickel', where: 'Fremont Street', home: [2803.4, -6088.5], roam: 5, size: 1.12,
    coat: { dark: '#3c4046', light: '#a8adb4', eyes: '#9fd070' },
    hello: 'Nickel remembers when the machines still took coins. She will tell him about it. There is no stopping her.',
    again: ['Nickel taps the ground twice. That was the sound a jackpot used to make.', 'She has one good ear, and she keeps it for coins.'],
    gift: ['cash', 5, 'All in nickels. It takes a while.'],
  },
  {
    id: 'pepper', name: 'Pepper', where: 'the Peppermill', home: [855.6, -2110.7], roam: 3.2, size: 1.1,
    coat: { dark: '#101012', light: '#34343a', eyes: '#e8c040' },
    hello: 'Pepper is the colour of the inside of the lounge. Lou only sees her when she blinks.',
    again: ['Two yellow eyes. Then none. Then two.', 'She smells of maraschino cherries and other people’s secrets.'],
    gift: ['smokes', 2, 'She had them behind her ear.'],
  },
  {
    id: 'keno', name: 'Keno', where: 'the LINQ', home: [-37.4, -315.6], roam: 3.6, size: 1.14,
    coat: { dark: '#141416', light: '#3a3a40', white: true, eyes: '#a8d870' },
    hello: 'Keno wears a tuxedo at all hours. He has been waiting for his numbers since Tuesday.',
    again: ['Keno taps out eight, fifteen and forty. Again.', 'He checks Lou’s paws for ink. Just in case.'],
    gift: ['cash', 12, 'Two numbers came in once. This is what is left.'],
  },
  {
    id: 'duchess', name: 'Duchess', where: 'the Bellagio fountains', home: [2, 329.1], roam: 5.5, size: 1.1,
    coat: { dark: '#6a4a36', light: '#f2e6d2', eyes: '#70b8e0' },
    hello: 'Duchess does not live anywhere. She is staying at the Bellagio. She lets Lou sit downwind.',
    again: ['Duchess watches the water go up. She did that, she says with her tail.', 'She has never touched the ground without looking disappointed in it.'],
    gift: ['smokes', 3, 'Long ones. French.'],
  },
  {
    id: 'carousel', name: 'Carousel', where: 'the airport', home: [2109, 3350], roam: 5, size: 1.06,
    coat: { dark: '#5a5046', light: '#c8b8a0', white: true, eyes: '#c0c860' },
    hello: 'Carousel came in a pet carrier in 2023 and has gone round and round since. She likes it here. It is warm and people cry.',
    again: ['She knows every flight that is late. They are all late.', 'Carousel leans on Lou’s suitcase. He has no suitcase.'],
    gift: ['cash', 10, 'Out of a lost sock.'],
  },
  {
    id: 'biscuit', name: 'Biscuit', where: 'Town Square', home: [-400, 5189.5], roam: 4.5, size: 1.1,
    coat: { dark: '#8a5a30', light: '#e8c898', white: true, eyes: '#b0c868' },
    hello: 'Biscuit kneads the lawn at Town Square every morning until the sprinklers come. He has never learned when they come.',
    again: ['Knead, knead, knead. The lawn is nearly ready.', 'He is damp. He does not want to talk about it.'],
    gift: ['cash', 8, 'Found in the grass, folded small.'],
  },
  {
    id: 'ace', name: 'Ace', where: 'the Aztec Inn', home: [1504.8, -3471.2], roam: 3.4, size: 1.16,
    coat: { dark: '#1a1614', light: '#5c4a3c', eyes: '#e0a030' },
    hello: 'Ace won Lou’s respect on the first hand and lost it on the second. He sleeps in the ice machine room.',
    again: ['Ace offers double or nothing. He does not say of what.', 'He has a scar for every parking lot from here to the Strat.'],
    gift: ['smokes', 2, 'He won them. Nobody asks how.'],
  },
  {
    id: 'cone', name: 'Cone', where: 'the Pet Hospital', home: [2866, -2], roam: 5, size: 1.04,
    coat: { dark: '#7a7e86', light: '#dfe2e6', eyes: '#80c0d8' },
    hello: 'Cone got out in April. She sits across from the door so the vet can see that she is fine.',
    again: ['She holds her head very still, out of habit.', 'Cone lifts one paw at the window. The vet waves back.'],
    gift: ['cash', 20, 'Her deposit, she feels.'],
  },
  {
    id: 'gus', name: 'Gus', where: 'Lou’s own street', home: [3935, -905], roam: 8, size: 1.24,
    coat: { dark: '#5c3c24', light: '#c89860', eyes: '#c8b050' },
    hello: 'Gus was here before the houses. He counts the garages every night, and there is always one too many.',
    again: ['Gus has eaten. He would like it known that he has not eaten.', 'He looks Lou over like a man who once had a lawn.'],
    gift: ['cash', 10, 'For the cat who moves in, he says by leaving it there.'],
  },
  {
    id: 'velvet', name: 'Velvet', where: 'the Flamingo', home: [3, -112], roam: 4.5, size: 1.08,
    coat: { dark: '#2c2a34', light: '#7c7a8c', patch: '#c8a070', eyes: '#d0d868' },
    hello: 'Velvet danced at the old Flamingo, or sat near somebody who did. She still walks as if there were stairs.',
    again: ['One paw. Pause. The other paw. It takes her four minutes to cross the drive.', 'She hums. Cats cannot hum. She hums.'],
    gift: ['smokes', 3, 'With a pink filter.'],
  },
];

/** The rival: big, grey, one ear torn, and quick. He comes to where Lou is. */
export const DUKE = {
  id: 'duke', name: 'Duke', size: 1.42,
  coat: { dark: '#2e3238', light: '#7f868f', eyes: '#e8b020' } satisfies Coat,
  /** The most he takes, and what share of it. */
  most: 40, share: 0.2,
  /** Seconds Lou has, how near he must come, and how fast Duke is, metres a second (Lou walks 5.2 and sprints 9). */
  secs: 40, reach: 1.5, speed: 8,
} as const;

export const strayBy = (id: string): Stray | undefined => STRAYS.find((s) => s.id === id);
/** What a save may hold: known cats, each once. */
export const cleanStrays = (v: unknown): string[] => (Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string' && !!strayBy(x)))] : []);
/** What meeting the last of them is worth. */
export const ALL_MET = { cash: 500, text: 'Every stray in town knows Lou now. They left him something: $500, in a shoe.' } as const;
