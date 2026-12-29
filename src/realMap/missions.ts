// The missions of the real-size map: the old map's (src/missionDefs.ts), with the same ids, rewards and number of steps, so that a save fits both, but at the
// real places and with words that are true there. A mission is here once everything it asks for is on this map; MISSIONS_NOT_YET says why the others wait.
// Pure data (node reads it in checks/unit/real-missions.test.mjs). World metres, x east, z south (src/realScale.ts).
import { MISSIONS } from '../missionDefs.ts';
import type { MissionCtx, MissionDef, Step } from '../missionDefs.ts';

type Point = readonly [x: number, z: number];

/** Doors and places the missions send Lou to. */
export const PLACES = {
  fountains: [-50, 318],
  abcMiracleMile: [29, 637],
  eiffel: [5, 270],
  innOutLinq: [243.7, -287],
  /** LINQ Lane, at the foot of the High Roller: a street, for a car. */
  highRoller: [426.5, -270],
  slotsAFun: [891.6, -2327.4],
  /** Beside the VIP host, at the rope at the west end of the Cosmopolitan's casino. */
  vipHost: [-94.4, 574],
  /** Where the High Roller is boarded: in its hall, at the far end of the Promenade. */
  wheelHall: [409.2, -310],
} as const satisfies Record<string, Point>;

const at = (p: Point): [number, number, number] => [p[0], 0, p[1]];
const near = (p: Point, m: number) => (_d: Record<string, unknown>, c: MissionCtx) => Math.hypot(c.catPos.x - p[0], c.catPos.z - p[1]) < m;

interface Real {
  giver?: string;
  at: Point;
  intro?: string;
  outro?: string;
  /** What changes in each step; a step nobody names stays as it is. */
  steps?: ReadonlyArray<Partial<Step> | null>;
  /** null: open from the start. */
  after?: string | null;
}

const REAL: Record<string, Real> = {
  welcome: {
    at: [-7.7, 3650.4],
    intro: '“Well hey there, little fella. 3:47 in the morning and you’ve got two cigarettes and no money? Kid, you’re gonna fit right in. Get your picture at the sign, then head on up the Strip. It’s two miles to the Bellagio fountains, so borrow yourself a car.”',
    steps: [null, { text: 'Head north up the Strip to the Bellagio fountains (a car helps: [G])', target: at(PLACES.fountains), within: 26 }],
  },
  'first-hustle': {
    at: [-51.8, 302.4],
    intro: '“Well thank you, kitty. New in town? Rule one: Vegas runs on cash. Hustle up $30, grab smokes at the ABC in the Miracle Mile, then light one at the foot of the Eiffel Tower like a classy cat.”',
    steps: [
      null,
      { text: 'Buy smokes at ABC Stores in the Miracle Mile (across the Strip, going south)', target: at(PLACES.abcMiracleMile), within: 12 },
      { text: 'Light up at the foot of the Eiffel Tower [E]', target: at(PLACES.eiffel), within: 16, filter: near(PLACES.eiffel, 16) },
    ],
  },
  'double-double': {
    giver: 'Hungry tourist (LINQ Promenade)',
    at: [228, -289],
    intro: '“Bro. The In-N-Out down here on the Promenade. The line never ends and people are FIGHTING for seats. Get a burger and actually finish it. I believe in you, cat.”',
    outro: '“You ate the whole thing, sitting down? In THAT crowd? Legend.”',
    steps: [
      { text: 'Get to the In-N-Out on the LINQ Promenade', target: at(PLACES.innOutLinq), within: 9 },
      { text: 'Order a burger, wait for your number, find a seat and finish it', event: 'burger-eaten' },
    ],
  },
  'whataburger-pity': {
    giver: 'Whataburger cashier (Waldorf Astoria corner)',
    at: [-66, 970.5],
    intro: '“Hi. Hello. Welcome. You’re… our first customer since Tuesday. Everybody goes to the In-N-Out across the street. Could you just… eat something here? Anything? Please?”',
    steps: [{ text: 'Eat at Whataburger, by the Waldorf Astoria (it has tables. all of them.)' }],
  },
  'table-wars': {
    at: [252.5, -289],
    intro: '“Look, I can’t officially endorse seat combat. Unofficially? Win three seats during the rush and lunch is on me.”',
    outro: '“Three seats. I’ve never seen anything like it. Please never come back during the lunch rush.”',
    steps: [{ text: 'Win a seat at In-N-Out 3 times [F]' }],
  },
  'slots-a-fun': {
    giver: 'Old-timer (Slots-A-Fun)',
    at: [902.5, -2333],
  },
  'card-sharp': {
    giver: 'Showgirl (Caesars corner)',
    at: [-39.5, -157],
    steps: [{ text: 'Win 2 hands of blackjack (the Bellagio’s tables are open)' }],
  },
  'the-whale': {
    at: PLACES.vipHost,
  },
  'high-roller-smoke': {
    giver: 'Card slapper (The LINQ)',
    at: [-1.2, -325],
    intro: '“Bet you can’t ride the whole High Roller loop with a lit cig. It’s the big wheel at the far end of the Promenade. They have smoke detectors up there. Probably.”',
    steps: [{ text: 'Ride the whole High Roller loop with a lit cigarette. It takes four minutes: bring five smokes. (Far end of the LINQ Promenade)' }],
  },
  'smoke-screen': {
    giver: 'Card slapper (Horseshoe)',
    at: [1.6, 184.5],
    intro: '*slap slap* “Animal Control’s been asking about a fat brown tabby. Show ’em you can vanish. Get some heat, then hide in a big vape cloud (hold [E]) till they give up.”',
  },
  'grand-theft-uber': {
    at: [0.2, 562.8],
    intro: '“My ride bailed and my show at the High Roller starts in three minutes. Borrow us a car, kitty. Don’t ask whose.”',
    outro: '“You drove HOW? …I’ve never been prouder.”',
    steps: [null, { text: 'Drive up to the High Roller before time runs out (LINQ Lane, off Flamingo Road)', target: at(PLACES.highRoller), within: 22, timeLimit: 180 }],
  },
  'vape-god': {
    at: [64.5, -757],
    intro: '“The gondola tourists want a show. You need the Neon Vape Mod from ABC Stores, then four vape tricks: keys 1 to 4, the Trick button on a phone, or R3 and the D-pad on a controller. And make it look effortless, darling.”',
    steps: [{ text: 'Get the Neon Vape Mod at ABC Stores in the Miracle Mile' }, null],
  },
};

/** What each of the others waits for. */
export const MISSIONS_NOT_YET: Record<string, string> = {};

export const REAL_MISSIONS: MissionDef[] = MISSIONS.filter((m) => m.id in REAL).map((m) => {
  const { steps, at: where, after, ...words } = REAL[m.id];
  const made: MissionDef = { ...m, ...words, at: [where[0], where[1]], steps: m.steps.map((s, i) => ({ ...s, ...steps?.[i] })) };
  if (after !== undefined) made.after = after ?? undefined;
  return made;
});
