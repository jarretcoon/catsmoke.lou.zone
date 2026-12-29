import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { chaseBeamColor } from './motionPref';
import { applyHeft, BONE, Body, bodyGeometry, boneShift, FACE, faceExtras, faceKey, FLAG, HEAD_C, JOINT, npcMaterial, PARENT, PRINT, recipeBody, setNpcClock, SLOT, type HairStyle, type Palette, type Recipe } from './humanKit';
import { ABOVE_POOLS } from './world/drawOrder.ts';
import { wayRound, type Way } from './pursuerWay.ts';
/** How high a living statue stands: its plinth is part of the figure, so the act is lifted by this much (the worlds add a matching solid box). */
export const STATUE_STAND = 0.26;

export type TouristProp = 'yard-drink' | 'camera' | 'cig' | 'bag' | 'none';
export type Outfit = 'tourist' | 'guard' | 'elvis' | 'showgirl' | 'slapper' | 'officer' | 'animal-control' | 'worker' | 'robot' | 'statue' | 'water' | 'drummer' | 'firefighter' | 'medic';
/** Street performers. robot/statue are generic costumed acts; water = a bottled-water seller with a cooler; drummer = a bucket drummer on a milk crate. */
export type PerformerKind = 'elvis' | 'showgirl' | 'slapper' | 'robot' | 'statue' | 'water' | 'drummer';

export interface TouristRoute {
  pts: Array<[number, number]>;
  prop: TouristProp;
  /** The height of the ground they walk on (0: the old map's; the true-size map has raised sidewalks). */
  y?: number;
}
export interface PerformerSpot {
  kind: PerformerKind;
  x: number;
  z: number;
  facing: number;
  /** Standing height (living statues stand on a pedestal). */
  y?: number;
}
export interface GuardRoute {
  name: string;
  pts: Array<[number, number]>;
  kick: [number, number];
  /** Casino floor rectangle the guard protects (chases end when the cat leaves it). */
  zone: { minX: number; maxX: number; minZ: number; maxZ: number };
}
export interface CrowdConfig {
  tourists: TouristRoute[];
  performers: PerformerSpot[];
  guards: GuardRoute[];
}

/** Knocked-over state (Goat-Simulator style): fall, slide, lie there, get back up. */
export interface KnockState {
  t: number;
  vx: number;
  vz: number;
  yaw: number;
  y0: number;
  /** fell forward onto hands and knees (else onto their back) */
  fwd?: boolean;
}

export interface Rig {
  knock?: KnockState | null;
  group: THREE.Group;
  /** Upper arms, thighs and the head (bones: rotate them to pose the person). */
  leftArm: THREE.Object3D;
  rightArm: THREE.Object3D;
  leftLeg: THREE.Object3D;
  rightLeg: THREE.Object3D;
  head: THREE.Object3D;
  /** Hips, spine, forearms and shins: the rest of the skeleton (see poseRig / idleRig / sitRig). */
  hips: THREE.Object3D;
  spine: THREE.Object3D;
  leftFore: THREE.Object3D;
  rightFore: THREE.Object3D;
  leftShin: THREE.Object3D;
  rightShin: THREE.Object3D;
  cigMesh: THREE.Object3D | null;
  /** A street act's tip bucket (a drummer's whole kit): moves with the group, pulses when a tip lands. `tipMouth` is the bucket's mouth in the group's frame. */
  tipMesh?: THREE.Mesh | null;
  tipMouth?: THREE.Vector3;
}

export interface TouristNPC extends Rig {
  id: number;
  mesh: THREE.Group;
  waypoints: THREE.Vector3[];
  wpIndex: number;
  speed: number;
  pauseTimer: number;
  begCooldown: number;
  reactCooldown: number;
  hasCig: boolean;
  hasCamera: boolean;
  /** Carrying a yard-long drink in the right hand. */
  holdsDrink: boolean;
  cigStolen: boolean;
  speechSprite: THREE.Sprite | null;
  speechTimer: number;
  walkPhase: number;
  lookAtCat: number;
}

export interface PerformerNPC extends Rig {
  id: number;
  kind: PerformerKind;
  mesh: THREE.Group;
  begCooldown: number;
  speechSprite: THREE.Sprite | null;
  speechTimer: number;
  chatterTimer: number;
  /** seconds until the next passer-by drops something in the bucket */
  tipTimer: number;
  /** counts down from 1 after a tip lands: the bucket bumps and the act nods thanks */
  thanks: number;
}

export interface GuardNPC extends Rig {
  id: number;
  mesh: THREE.Group;
  waypoints: THREE.Vector3[];
  wpIndex: number;
  casinoName: string;
  kickPoint: THREE.Vector3;
  zone: GuardRoute['zone'];
  walkPhase: number;
  mode: 'patrol' | 'chase' | 'return';
  lostTimer: number;
  flashMat: THREE.MeshBasicMaterial | null;
  speechSprite: THREE.Sprite | null;
  speechTimer: number;
}

export interface PursuerNPC extends Rig {
  id: number;
  kind: 'ac' | 'cop';
  mesh: THREE.Group;
  speed: number;
  walkPhase: number;
  speechSprite: THREE.Sprite | null;
  speechTimer: number;
  shoutTimer: number;
  way: Way;
}

const PURSUER_LINES: Record<'ac' | 'cop', string[]> = {
  ac: ['Animal Control! Drop the cigarette!', 'Here kitty kitty… GOTCHA— no.', 'That cat is NOT chipped!', 'Get the net! The NET!', 'Suspect is a large brown tabby!'],
  cop: ['LVMPD! Stop right there… cat!', 'Dispatch, it’s the smoking cat again', 'Freeze! …Do cats freeze?', 'Suspect fleeing on four legs!'],
};

// weighted on purpose, as the sidewalk crowd's (humanKit CROWD_SKIN): a Strip crowd is mostly fair to medium, with real tan, brown and dark shares
const SKIN_TONES = [0xf6d3b8, 0xe8b894, 0xcc9468, 0xf0c3a0, 0xa06a46, 0xd9a47c, 0xf2c8a8, 0xbd8258, 0xe2ae88, 0x6e422b, 0xf6d3b8, 0xcc9468, 0x84543a, 0xe8b894, 0x56331f, 0xd9a47c];
const HAIR_COLORS = [0x1c1512, 0x4a2e1b, 0x9c6b30, 0xd8b158, 0x7b2c25, 0x8e939e, 0x2a1a10, 0x6b4426, 0x111111, 0xa0482a, 0xc9ccd2];
const SHIRT_COLORS = [0xff5a7a, 0x2ec4ff, 0xffc83d, 0x4de088, 0xb874ff, 0xff7b3b, 0xf2f0eb, 0x26354d];
const PANTS_COLORS = [0x212c42, 0x2c2b30, 0x453b31, 0x3b4d6b, 0xd6cbb8];

const PERFORMER_LINES: Record<PerformerKind, string[]> = {
  elvis: ['Thank you, thank you very much', 'Photo with the King? $20!', 'Viva Las Vegas, baby!', 'Ain’t nothin’ but a hound cat'],
  showgirl: ['Photos with the showgirls!', 'Tips appreciated, darling', 'Strike a pose, kitty!', 'Feathers out!'],
  slapper: ['*slap slap* Free entry tonight!', 'VIP list, VIP list!', 'Club promos here!', '*slap* *slap*'],
  robot: ['*beep boop* PHOTO: $5', 'DANCE MODE: ENGAGED', 'I AM NOT A ROBOT. TIPS.', '*servo whirr*'],
  statue: ['…', '*blinks*', '(does not move)', '*winks at the cat*'],
  water: ['Water! One dollar! Ice cold!', 'Stay hydrated, kitty', 'Water, water, water!', 'Gatorade three bucks!'],
  drummer: ['*ba-da-boom ba-da-bap*', 'Bucket beats! Tips are love', 'Free show, kitty. Tips keep the sticks coming', '*rim shot*'],
};

// ---------------------------------------------------------------- the acts' own props: a tip bucket, a bucket drum kit
// Built once each as one vertex-coloured mesh, so a street act costs one draw call for its props.
interface ActPart { g: THREE.BufferGeometry; col: number; p?: [number, number, number]; r?: [number, number, number]; s?: [number, number, number] }
const actM = new THREE.Matrix4();
const actQ = new THREE.Quaternion();
const actE = new THREE.Euler();
const actV = new THREE.Vector3();
const actS = new THREE.Vector3();
function mergeAct(parts: ActPart[]): THREE.BufferGeometry {
  const list = parts.map(({ g, col, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1] }) => {
    const out = g.index ? g.toNonIndexed() : g.clone();
    for (const n of Object.keys(out.attributes)) if (n !== 'position' && n !== 'normal' && n !== 'color') out.deleteAttribute(n);
    out.applyMatrix4(actM.compose(actV.set(p[0], p[1], p[2]), actQ.setFromEuler(actE.set(r[0], r[1], r[2])), actS.set(s[0], s[1], s[2])));
    if (!out.attributes.color) {
      const c = new THREE.Color(col);
      const n = out.attributes.position.count;
      const a = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        a[i * 3] = c.r;
        a[i * 3 + 1] = c.g;
        a[i * 3 + 2] = c.b;
      }
      out.setAttribute('color', new THREE.BufferAttribute(a, 3));
    }
    return out;
  });
  const merged = mergeGeometries(list, false)!;
  for (const g of list) g.dispose();
  return merged;
}
const GLYPH: Record<string, string[]> = { T: ['111', '010', '010', '010', '010'], I: ['111', '010', '010', '010', '111'], P: ['111', '101', '111', '100', '100'], S: ['111', '100', '111', '001', '111'] };
/** A cardboard sign with TIPS in block letters, in its own frame (centre at the origin, facing +z). */
function tipSign(): THREE.BufferGeometry {
  const c = 0.0155;
  const parts: ActPart[] = [{ g: new THREE.BoxGeometry(0.3, 0.17, 0.012), col: 0xefe6c8 }];
  let x0 = -((4 * 3 + 3) * c) / 2 + c / 2;
  for (const ch of 'TIPS') {
    GLYPH[ch].forEach((row, j) => {
      for (let i = 0; i < 3; i++) if (row[i] === '1') parts.push({ g: new THREE.BoxGeometry(c * 1.02, c * 1.02, 0.006), col: 0x1d1d22, p: [x0 + i * c, (2 - j) * c, 0.008] });
    });
    x0 += 4 * c;
  }
  return mergeAct(parts);
}
const actGeo = new Map<string, THREE.BufferGeometry>();
function tipBucketGeo(): THREE.BufferGeometry {
  let g = actGeo.get('tips');
  if (!g) {
    const bill = (x: number, y: number, z: number, ry: number, rz: number, col: number): ActPart => ({ g: new THREE.BoxGeometry(0.115, 0.003, 0.05), col, p: [x, y, z], r: [0.1, ry, rz] });
    g = mergeAct([
      { g: new THREE.CylinderGeometry(0.14, 0.108, 0.3, 16), col: 0xd02a22, p: [0, 0.15, 0] },
      { g: new THREE.TorusGeometry(0.14, 0.009, 5, 18), col: 0xa81f19, p: [0, 0.3, 0], r: [Math.PI / 2, 0, 0] },
      { g: new THREE.TorusGeometry(0.075, 0.005, 4, 10, Math.PI), col: 0x3a3a40, p: [0.138, 0.27, 0], r: [0, Math.PI / 2, 0], s: [1, 1.2, 1] },
      { g: new THREE.CylinderGeometry(0.128, 0.118, 0.07, 16, 1, true), col: 0xf0efe6, p: [0, 0.13, 0] },
      // the tips: bills and coins sticking out of the top
      bill(-0.04, 0.325, 0.02, 0.5, 0.25, 0x74b45e),
      bill(0.045, 0.32, -0.025, -0.7, -0.3, 0xdde8d0),
      bill(0.0, 0.335, 0.05, 2.2, 0.15, 0x74b45e),
      bill(-0.02, 0.318, -0.045, 1.2, -0.2, 0xdde8d0),
      bill(0.05, 0.33, 0.045, -1.8, 0.3, 0x74b45e),
      { g: tipSign(), col: 0, p: [0, 0.105, 0.205], r: [-0.28, 0, 0] },
    ]);
    actGeo.set('tips', g);
  }
  return g;
}
/** Bucket drummer's kit: the milk crate he sits on, three upside-down buckets, a spare stack and a tip bucket. Local frame: the drummer faces +z. */
function drumKitGeo(): THREE.BufferGeometry {
  let g = actGeo.get('kit');
  if (!g) {
    const drum = (x: number, z: number, col: number, h = 0.34): ActPart[] => [
      { g: new THREE.CylinderGeometry(0.124, 0.152, h, 18), col, p: [x, h / 2, z] },
      { g: new THREE.TorusGeometry(0.124, 0.007, 4, 18), col: 0xd8d8d0, p: [x, h + 0.001, z], r: [Math.PI / 2, 0, 0] },
      { g: new THREE.CylinderGeometry(0.152, 0.152, 0.02, 18), col: 0xbdbdb4, p: [x, 0.01, z] },
    ];
    const tb = tipBucketGeo();
    g = mergeAct([
      { g: new THREE.BoxGeometry(0.36, 0.3, 0.34), col: 0xc22a24, p: [0, 0.15, -0.03] },
      { g: new THREE.BoxGeometry(0.37, 0.016, 0.35), col: 0x9a1f1a, p: [0, 0.305, -0.03] },
      ...[-0.09, 0.09].map((x): ActPart => ({ g: new THREE.BoxGeometry(0.1, 0.1, 0.006), col: 0x2a0d0b, p: [x, 0.15, 0.143] })),
      ...drum(0, 0.64, 0xf1f1ea),
      ...drum(-0.34, 0.52, 0xe9731c),
      ...drum(0.34, 0.52, 0xf1f1ea),
      { g: tb, col: 0, p: [0.9, 0, 0.35], r: [0, -0.5, 0] },
    ]);
    actGeo.set('kit', g);
  }
  return g;
}
let actMaterial: THREE.MeshStandardMaterial | null = null;
function actMat(): THREE.MeshStandardMaterial {
  return (actMaterial ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.04 }));
}
/** The two bills in flight when a street act is tipped (reused; at most two at once). */
const billGeo = new THREE.BoxGeometry(0.17, 0.004, 0.08);
let billMat: THREE.MeshStandardMaterial | null = null;
const billMaterial = (): THREE.MeshStandardMaterial => (billMat ??= new THREE.MeshStandardMaterial({ color: 0x8fc47a, roughness: 0.8 }));

export function makeSpeechTexture(text: string, accent = '#ffd25a'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 160;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = 'rgba(18, 22, 36, 0.94)';
    ctx.strokeStyle = accent;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(14, 14, 484, 108, 28);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(234, 120);
    ctx.lineTo(256, 150);
    ctx.lineTo(278, 120);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fff5e0';
    ctx.font = 'bold 28px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 256, 68, 456);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ---------------------------------------------------------------- people
// Every person is ONE skinned mesh on an 11-bone skeleton (hips, spine, head, upper arms, forearms, thighs, shins):
// the body comes from humanKit's recipe (real proportions, a shaped head with a painted face, hair, hands, shoes)
// with the outfit's extras baked in, coloured per vertex and shared by everyone who looks the same. Two levels of
// detail swap by camera distance. Only special bits (glowing yard cups, the cigarette, the guard's torch beam)
// add their own small meshes. The bones ARE the Rig's limbs, so `leftLeg.rotation.x = …` still poses them.
const CLOSE_IN = 6 * 6;
const CLOSE_OUT = 7.5 * 7.5;
const NEAR_IN = 19 * 19;
const NEAR_OUT = 23 * 23;
const BONE_INV = JOINT.map(([x, y, z]) => new THREE.Matrix4().makeTranslation(-x, -y, -z));
const ID4 = new THREE.Matrix4();
const npcGeoCache = new Map<string, THREE.BufferGeometry>();
const _wp = new THREE.Vector3();

let cigParts: { paper: THREE.BufferGeometry; ember: THREE.BufferGeometry; paperMat: THREE.Material; emberMat: THREE.Material } | null = null;
const cupMats = new Map<number, THREE.MeshStandardMaterial>();

const MALE_HAIR: HairStyle[] = ['short', 'side', 'buzz', 'bald', 'curly', 'short', 'side'];
const FEMALE_HAIR: HairStyle[] = ['long', 'pony', 'bun', 'curly', 'long', 'side', 'long'];

/** A small deterministic random stream per person. */
function personRng(seed: number): () => number {
  let s = (Math.imul(seed + 0x9e37, 2654435761) ^ 0x5bd1e995) >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5;
    s >>>= 0;
    return s / 4294967296;
  };
}
const pick = <T,>(r: () => number, a: readonly T[]): T => a[Math.floor(r() * a.length) % a.length];

interface Look {
  recipe: Recipe;
  pal: Palette;
  paint: { face: number; print: number; brow: number; printAcc: number };
  hatCol: number;
  outfit: Outfit;
  prop: TouristProp;
  camera: boolean;
}

/** What a person wears, from their outfit and seed (tourists vary a lot; uniforms don't). */
function lookFor(seed: number, outfit: Outfit, prop: TouristProp): Look {
  const R = personRng(seed * 31 + outfit.length);
  const tourist = outfit === 'tourist';
  const female = outfit === 'showgirl' || (tourist && seed % 2 === 1) || (outfit === 'worker' && seed % 2 === 1);
  const painted = outfit === 'robot' ? 0xc4c8d0 : outfit === 'statue' ? (seed % 2 ? 0x6fae9d : 0xc8a24a) : 0;
  const skin = painted || SKIN_TONES[seed % SKIN_TONES.length];
  const hairCol = painted || (outfit === 'elvis' ? 0x0b0b10 : HAIR_COLORS[(seed * 3) % HAIR_COLORS.length]);
  const r: Recipe = { female, legs: 'pants', arms: 'short', skirt: 'none', hair: 'short', hat: 'none', collar: false, jacket: false, bag: 'none', phone: false, heft: 1, shoe: 'sneaker' };
  const pal: Palette = { skin, top: 0xffffff, bottom: 0x22252c, shoe: 0x1a1a1e, hair: hairCol, acc: 0xf2f2f0 };
  const paint: Look['paint'] = { face: 0, print: PRINT.plain, brow: hairCol === 0xd8b158 || hairCol === 0xe6cf8a ? 0x8a6a3a : hairCol, printAcc: 0xffffff };
  let hatCol = 0x111111;
  let camera = false;
  if (painted) {
    Object.assign(pal, { top: painted, bottom: painted, shoe: painted, acc: painted });
    r.arms = 'long';
    r.hair = outfit === 'statue' ? 'curly' : 'buzz';
    paint.brow = painted;
  } else if (outfit === 'guard' || outfit === 'officer') {
    Object.assign(pal, { top: outfit === 'guard' ? 0x1a2340 : 0x1b2433, bottom: outfit === 'guard' ? 0x10141f : 0x141a26, shoe: 0x0c0d12 });
    Object.assign(r, { arms: 'long', collar: true, hair: 'buzz', hat: 'none', heft: [1, 1.08, 1.18][seed % 3], shoe: 'boot' });
    paint.face = FACE.shades | (seed % 2 ? FACE.stubble : 0);
  } else if (outfit === 'animal-control') {
    Object.assign(pal, { top: 0xc2a878, bottom: 0x4a4f36, shoe: 0x2a2018 });
    Object.assign(r, { arms: 'long', collar: true, hair: 'buzz', hat: 'cap', shoe: 'boot', heft: 1.1 });
    hatCol = 0x4a4f36;
    paint.face = FACE.shades | FACE.stubble;
  } else if (outfit === 'firefighter') {
    Object.assign(pal, { top: 0xb4965c, bottom: 0xa88a52, shoe: 0x14140f });
    Object.assign(r, { arms: 'long', hair: 'buzz', shoe: 'boot', heft: [1.1, 1.16][seed % 2] });
    paint.face = seed % 2 ? FACE.stubble : 0;
  } else if (outfit === 'medic') {
    Object.assign(pal, { top: 0xe9edf2, bottom: 0x1b2433, shoe: 0x0e0f12 });
    Object.assign(r, { collar: true, hair: 'short', shoe: 'boot' });
  } else if (outfit === 'worker') {
    Object.assign(pal, { top: 0xf4f4f4, bottom: 0x2a2a2e, shoe: 0x111111 });
    Object.assign(r, { hair: female ? 'pony' : 'short', collar: true });
    paint.face = female ? FACE.lashes : 0;
  } else if (outfit === 'elvis') {
    Object.assign(pal, { top: 0xf4f1ea, bottom: 0xf4f1ea, shoe: 0xf4f1ea });
    Object.assign(r, { arms: 'long', hair: 'short', heft: 1.12, shoe: 'boot' });
    paint.face = FACE.shades;
    paint.print = PRINT.sequins;
    paint.printAcc = 0xf4c44e;
  } else if (outfit === 'showgirl') {
    // red and purple (as on the Strip) or pink and white: a corset top, short black bottoms and knee boots (outfitExtras)
    const red = seed % 2 === 0;
    Object.assign(pal, { top: red ? 0xb80f2a : 0xff3fa4, bottom: 0x14141a, shoe: 0x14141a });
    Object.assign(r, { arms: 'bare', legs: 'bare', hair: 'bun', shoe: 'boot', heft: 0.94 });
    paint.face = FACE.lipstick | FACE.lashes;
    paint.print = PRINT.sequins;
    paint.printAcc = red ? 0xffd34d : 0xffd0f0;
  } else if (outfit === 'slapper') {
    Object.assign(pal, { top: 0x8cff3a, bottom: 0x1c1f2a, shoe: 0x0c0d12 });
    Object.assign(r, { hat: 'cap', hair: 'short' });
    hatCol = 0x111111;
    paint.print = PRINT.logo;
    paint.printAcc = 0x111111;
  } else if (outfit === 'drummer') {
    Object.assign(pal, { top: [0xe8486b, 0x2ec4ff, 0xf2f0eb, 0xffc83d][seed % 4], bottom: 0x3b4d6b, shoe: 0xe9e6de });
    Object.assign(r, { arms: 'short', legs: 'pants', hair: 'short', hat: seed % 2 ? 'cap' : 'none' });
    hatCol = 0x1e1e24;
    paint.face = FACE.stubble;
  } else if (outfit === 'water') {
    Object.assign(pal, { top: 0xf4f4f0, bottom: 0x2a3a5a, shoe: 0xe9e6de });
    Object.assign(r, { hat: 'cap', hair: 'short', heft: 1.1 });
    hatCol = 0x1e5fb8;
    paint.face = FACE.stubble;
  } else {
    // tourists: what people really wear on the Strip (shorts and tees by day, going-out clothes at night,
    // Hawaiian shirts, cowboy hats, sundresses, bachelorette sashes, fanny packs)
    const brights = [0xff5a7a, 0x2ec4ff, 0xffc83d, 0x4de088, 0xb874ff, 0xff7b3b, 0xf2f0eb, 0x26354d, 0x111111, 0xd8352b, 0x1e8c5a, 0xe8486b, 0x6a2a8a, 0x7fb8e0, 0xf4e04a, 0x8a5a3a];
    const bottoms = [0x2b3c5c, 0x3b4d6b, 0x5a6f8a, 0x1a1a1e, 0x2c2b30, 0xd6cbb8, 0x8a7a5a, 0x453b31, 0xf2f0eb, 0x6a6a70];
    pal.top = SHIRT_COLORS[(seed * 5) % SHIRT_COLORS.length];
    if (R() < 0.5) pal.top = pick(R, brights);
    pal.bottom = PANTS_COLORS[(seed * 7) % PANTS_COLORS.length];
    if (R() < 0.5) pal.bottom = pick(R, bottoms);
    pal.shoe = [0xe9e6de, 0x2a2b30, 0x8a5a34, 0xd23b3b, 0xf4f4f4, 0x1a1a1e][(seed * 11) % 6];
    pal.acc = pick(R, [0x2b2b33, 0xe8486b, 0x2e7bd8, 0xc8a070, 0x1a1a1e, 0xf2efe6]);
    r.heft = pick(R, [0.92, 1, 1, 1, 1.08, 1.16, 1.26]);
    {
      // (seed * 7 + 3) % 7 is always 3: every man was bald and every woman had the same curls. Hash the seed instead.
      const list = female ? FEMALE_HAIR : MALE_HAIR;
      r.hair = list[(Math.imul(seed + 17, 2654435761) >>> 12) % list.length];
    }
    {
      // each person's own hair length and fullness (the crowd's shader draws the same ranges)
      const hk = personRng(seed * 13 + 9);
      const h1 = hk();
      r.hairLen = r.hair === 'long' ? 0.5 + 0.7 * h1 : r.hair === 'pony' ? 0.75 + 0.5 * h1 : 0.92 + 0.16 * h1;
      r.hairWid = 0.95 + 0.12 * hk();
    }
    if (female) {
      const k = R();
      if (k < 0.2) {
        r.skirt = 'dress';
        r.arms = 'bare';
        r.shoe = R() < 0.5 ? 'heel' : 'sandal';
        if (R() < 0.35) {
          paint.print = PRINT.sequins;
          paint.printAcc = 0xffffff;
          pal.top = pick(R, [0x111111, 0xc8c8d0, 0xd4af37, 0xb0103a, 0x2a1a6a]);
        } else if (R() < 0.4) {
          paint.print = PRINT.floral;
          paint.printAcc = pick(R, [0xfff4f0, 0xff8ab0, 0xffd84a]);
        }
      } else if (k < 0.36) {
        r.skirt = 'skirt';
        r.arms = R() < 0.5 ? 'bare' : 'short';
        r.shoe = R() < 0.4 ? 'sandal' : 'sneaker';
      } else if (k < 0.68) {
        r.legs = 'shorts';
        r.arms = R() < 0.45 ? 'bare' : 'short';
        if (R() < 0.3) r.shoe = 'sandal';
      } else r.arms = R() < 0.25 ? 'long' : 'short';
      if (R() < 0.1) {
        paint.print = PRINT.sash; // the bachelorette
        paint.printAcc = pick(R, [0xffffff, 0xff7ac8]);
      }
      paint.face = (R() < 0.55 ? FACE.lipstick : 0) | FACE.lashes;
      if (R() < 0.25) r.bag = 'shoulder';
    } else {
      if (R() < 0.42) r.legs = 'shorts';
      r.arms = R() < 0.1 ? 'bare' : 'short';
      if (R() < 0.12) {
        r.jacket = true;
        r.arms = 'long';
        r.legs = 'pants';
        pal.acc = pick(R, [0xf2f0eb, 0x111111, 0x9ab8d8]);
      } else if (R() < 0.22) r.collar = true;
      if (r.legs === 'shorts' && R() < 0.25) r.shoe = 'sandal';
      if (R() < 0.4) paint.face |= FACE.stubble;
    }
    if (R() < 0.22) {
      paint.print = PRINT.floral; // the Hawaiian shirt
      paint.printAcc = pick(R, [0xffe066, 0xff6b9e, 0x63f5b8, 0xffffff]);
      r.arms = 'short';
      r.collar = !female;
      r.jacket = false;
    } else if (r.jacket) {
      paint.print = PRINT.suit;
      paint.printAcc = pal.acc;
    } else if (!paint.print) {
      const pr = R();
      if (pr < 0.12) {
        paint.print = PRINT.stripes;
        paint.printAcc = pick(R, [0xffffff, 0x111111, 0x26354d]);
      } else if (pr < 0.2 && !female) {
        paint.print = PRINT.plaid;
        paint.printAcc = pick(R, [0x111111, 0xd8352b, 0xf2f0eb]);
        r.arms = 'long';
      } else if (pr < 0.36) {
        paint.print = PRINT.logo;
        paint.printAcc = pick(R, [0xffffff, 0x111111, 0xffc83d]);
      }
    }
    if (seed % 4 === 0) paint.face |= FACE.shades;
    if (R() < 0.2 && skin === 0xf6d3b8) paint.face |= FACE.blueEyes;
    {
      // smiles, glasses, thick brows, beards, older faces: drawn from the look, so no other roll moves
      const fx = faceExtras(faceKey(seed, skin, hairCol), { female, shades: (paint.face & FACE.shades) !== 0 });
      paint.face |= fx.bits;
      if (fx.bits & (FACE.beard | FACE.goatee | FACE.moustache)) paint.face &= ~FACE.stubble;
      if (fx.grey) {
        pal.hair = fx.grey;
        paint.brow = fx.grey;
      }
    }
    if (seed % 4 === 1) {
      r.hat = 'cap';
      hatCol = [0xd9362b, 0x2665d8, 0x28995a, 0xf2f2f0, 0x111111][seed % 5];
    } else if (seed % 9 === 4 || (female && seed % 5 === 3)) {
      r.hat = 'wide'; // a cowboy hat, or a sun hat
      hatCol = female ? 0xe6cf98 : [0xd8c49a, 0x2a2018, 0xf2efe6][seed % 3];
    }
    if (r.bag === 'none' && seed % 17 === 5) r.bag = 'fanny'; // about one in seventeen (one in six before), a dark belt bag
    else if (r.bag === 'none' && R() < 0.08) r.bag = 'backpack';
    {
      // each person's own cut of clothes (looseness, hems, dress length): the same ranges as the crowd shader draws
      const fk = personRng(seed * 29 + 5);
      const f1 = fk();
      const f2 = fk();
      const f3 = fk();
      const q = (v: number, st = 0.02) => Math.round(v / st) * st;
      const sh = r.legs === 'shorts';
      r.fit = {
        leg: q(sh ? (female ? 0.07 * f1 : 0.06 + 0.2 * f1) : female ? 0.18 * f1 * f1 : 0.03 + 0.17 * f1),
        shirt: q(female ? -0.04 + 0.11 * f2 : 0.26 * f2 * f2),
        hem: q(female ? 0.6 + 0.16 * f3 : 0.47 + 0.12 * f3),
        sleeve: q(female ? 1.27 + 0.09 * f1 : 1.19 + 0.14 * f2),
        dress: q(0.82 + 0.3 * f3),
      };
    }
    camera = prop === 'camera';
  }
  return { recipe: r, pal, paint, hatCol, outfit, prop, camera };
}

/** The outfit's own bits on top of the recipe body (badges, the King's cape, feathers, props carried in a hand). */
function outfitExtras(b: Body, L: Look, seed: number): void {
  const near = b.lod === 0;
  const o = L.outfit;
  const gold = 0xf4c44e;
  const [, hy, hz] = HEAD_C;
  const S = BONE.spine;
  const Hd = BONE.head;
  const chestZ = L.recipe.female ? 0.104 : 0.112;
  if (o === 'guard' || o === 'officer') {
    b.fixed(new THREE.BoxGeometry(0.036, 0.25, 0.012), S, o === 'officer' ? 0x0c0f16 : 0x5a1018, 0, 1.3, chestZ + 0.006); // tie
    b.fixed(new THREE.CylinderGeometry(0.022, 0.022, 0.008, 10), S, gold, 0.072, 1.33, chestZ + 0.004, Math.PI / 2); // badge
    b.fixed(new THREE.BoxGeometry(0.05, 0.03, 0.01), S, 0xd8d8d8, -0.075, 1.34, chestZ + 0.002); // name tag
    b.fixed(new THREE.BoxGeometry(0.035, 0.09, 0.03), S, 0x111111, -0.13, 1.36, 0.07, 0, 0, 0.2); // radio
    if (o === 'officer') {
      b.fixed(new THREE.CylinderGeometry(0.195, 0.18, 0.36, 14, 1, true), S, 0x22262e, 0, 1.22, 0, 0, 0, 0, 1, 1, 0.72); // vest
      b.fixed(new THREE.CylinderGeometry(0.18, 0.18, 0.07, 14, 1, true), BONE.hips, 0x111111, 0, 0.98, 0, 0, 0, 0, 1, 1, 0.74); // duty belt
      b.fixed(new THREE.BoxGeometry(0.06, 0.15, 0.1), BONE.hips, 0x111111, -0.18, 0.92, 0.02);
      b.fixed(new THREE.BoxGeometry(0.08, 0.05, 0.02), S, 0x9fb4d0, 0.1, 1.33, chestZ + 0.03);
    }
    // the peaked cap
    b.fixed(new THREE.CylinderGeometry(0.1, 0.092, 0.07, near ? 16 : 8), Hd, 0x13192b, 0, hy + 0.075, hz - 0.005);
    b.fixed(new THREE.CylinderGeometry(0.115, 0.1, 0.03, near ? 16 : 8), Hd, 0x13192b, 0, hy + 0.12, hz, -0.08);
    b.fixed(new THREE.SphereGeometry(1, near ? 12 : 6, 3, 0, Math.PI * 2, 0, Math.PI / 2), Hd, 0x080a10, 0, hy + 0.052, hz + 0.07, 0.25, 0, 0, 0.085, 0.012, 0.07);
    b.fixed(new THREE.BoxGeometry(0.03, 0.035, 0.008), Hd, gold, 0, hy + 0.1, hz + 0.105, -0.08);
    const [ex, ey, ez] = JOINT[BONE.foreR];
    b.fixed(new THREE.CylinderGeometry(0.022, 0.026, 0.24, 8), BONE.foreR, 0x1a1e26, ex, ey - 0.34, ez + 0.035); // the torch, along the forearm
  } else if (o === 'animal-control') {
    b.fixed(new THREE.BoxGeometry(0.09, 0.06, 0.012), S, 0x2d5a2d, -0.08, 1.3, chestZ + 0.004);
    b.fixed(new THREE.BoxGeometry(0.07, 0.05, 0.012), S, 0x2d5a2d, 0.08, 1.3, chestZ + 0.004);
    const [ex, ey, ez] = JOINT[BONE.foreR];
    b.fixed(new THREE.CylinderGeometry(0.016, 0.016, 1.9, 6), BONE.foreR, 0xb8bcc6, ex, ey - 0.3, ez + 0.9, Math.PI / 2);
    b.fixed(new THREE.TorusGeometry(0.13, 0.012, 4, 12), BONE.foreR, 0x222222, ex, ey - 0.3, ez + 1.88, 0, Math.PI / 2);
  } else if (o === 'firefighter') {
    // the long coat with its bright bands, a helmet with a brim and a shield, the air bottle on the back
    const coat = 0xb4965c, band = 0xdcf04a;
    b.fixed(new THREE.CylinderGeometry(0.2, 0.222, 0.36, near ? 18 : 10, 1, true), BONE.hips, coat, 0, 0.92, 0, 0, 0, 0, 1, 1, 0.76);
    for (const [y, r] of [[0.79, 0.224], [1.1, 0.202]]) b.fixed(new THREE.CylinderGeometry(r, r, 0.05, near ? 18 : 10, 1, true), BONE.hips, band, 0, y, 0, 0, 0, 0, 1, 1, 0.77);
    b.fixed(new THREE.CylinderGeometry(0.203, 0.203, 0.045, near ? 18 : 10, 1, true), S, band, 0, 1.3, 0, 0, 0, 0, 1, 1, 0.68);
    for (const j of [BONE.shinL, BONE.shinR]) b.fixed(new THREE.CylinderGeometry(0.086, 0.086, 0.05, 10, 1, true), j, band, JOINT[j][0], JOINT[j][1] - 0.2, JOINT[j][2] - 0.01);
    for (const j of [BONE.foreL, BONE.foreR]) {
      b.fixed(new THREE.CylinderGeometry(0.054, 0.052, 0.04, 10, 1, true), j, band, JOINT[j][0], JOINT[j][1] - 0.15, JOINT[j][2]);
      b.fixed(new THREE.SphereGeometry(0.055, 8, 6), j, 0x2a2620, JOINT[j][0], JOINT[j][1] - 0.27, JOINT[j][2] + 0.005);
    }
    b.fixed(new THREE.CylinderGeometry(0.072, 0.072, 0.44, near ? 14 : 8), S, 0xe8c020, 0, 1.2, -0.2);
    b.fixed(new THREE.SphereGeometry(0.072, 10, 6), S, 0xe8c020, 0, 1.42, -0.2);
    for (const s of [-1, 1]) b.fixed(new THREE.BoxGeometry(0.035, 0.46, 0.02), S, 0x16171a, s * 0.1, 1.27, chestZ + 0.012);
    b.fixed(new THREE.SphereGeometry(0.128, near ? 18 : 10, near ? 10 : 6, 0, Math.PI * 2, 0, Math.PI / 2), Hd, 0xf0c21c, 0, hy + 0.035, hz - 0.004, 0, 0, 0, 1, 0.98, 1.12);
    b.fixed(new THREE.CylinderGeometry(0.15, 0.176, 0.022, near ? 20 : 10), Hd, 0xf0c21c, 0, hy + 0.036, hz - 0.02, 0.06, 0, 0, 1, 1, 1.16);
    b.fixed(new THREE.BoxGeometry(0.024, 0.02, 0.26), Hd, 0xd8a810, 0, hy + 0.16, hz - 0.004);
    b.fixed(new THREE.BoxGeometry(0.085, 0.1, 0.012), Hd, 0x14151a, 0, hy + 0.1, hz + 0.135, -0.16);
    b.fixed(new THREE.BoxGeometry(0.05, 0.05, 0.014), Hd, 0xf4f0e8, 0, hy + 0.1, hz + 0.138, -0.16);
  } else if (o === 'medic') {
    b.fixed(new THREE.CylinderGeometry(0.18, 0.18, 0.05, 14, 1, true), BONE.hips, 0x111111, 0, 0.98, 0, 0, 0, 0, 1, 1, 0.74);
    b.fixed(new THREE.BoxGeometry(0.06, 0.06, 0.01), S, 0x1d4fa8, -0.08, 1.34, chestZ + 0.004);
    b.fixed(new THREE.CylinderGeometry(0.022, 0.022, 0.008, 10), S, gold, 0.072, 1.34, chestZ + 0.004, Math.PI / 2);
    b.fixed(new THREE.TorusGeometry(0.075, 0.007, 5, 16, Math.PI * 1.5), S, 0x15161a, 0, 1.4, chestZ - 0.02, 0.35, 0, -Math.PI * 1.25);
    for (const j of [BONE.foreL, BONE.foreR]) b.fixed(new THREE.SphereGeometry(0.047, 8, 6), j, 0x3a6ad0, JOINT[j][0], JOINT[j][1] - 0.27, JOINT[j][2] + 0.005);
    const [ex, ey, ez] = JOINT[BONE.foreR];
    b.fixed(new THREE.BoxGeometry(0.17, 0.26, 0.4), BONE.foreR, 0xe8641c, ex - 0.02, ey - 0.46, ez + 0.02); // the kit, by its handle
    b.fixed(new THREE.BoxGeometry(0.174, 0.05, 0.404), BONE.foreR, 0xf2f4f6, ex - 0.02, ey - 0.44, ez + 0.02);
  } else if (o === 'worker') {
    b.fixed(new THREE.BoxGeometry(0.3, 0.5, 0.012), BONE.hips, 0xffffff, 0, 0.92, 0.125); // apron
    b.fixed(new THREE.BoxGeometry(0.31, 0.03, 0.014), BONE.hips, 0xd81e2a, 0, 1.06, 0.127);
    b.fixed(new THREE.BoxGeometry(0.2, 0.07, 0.15), Hd, 0xffffff, 0, hy + 0.095, hz - 0.005, -0.1); // paper hat
    b.fixed(new THREE.BoxGeometry(0.205, 0.02, 0.155), Hd, 0xd81e2a, 0, hy + 0.07, hz - 0.002, -0.1);
  } else if (o === 'elvis') {
    // the jumpsuit of the Strip Elvises: white, a high flared collar, stones down the arms and legs, a wide jewelled belt, bell bottoms
    const blue = 0x2a5ac8;
    const red = 0xd0202a;
    const gem = (bone: number, x: number, y: number, z: number, c: number, rad = 0.0125) => b.fixed(new THREE.SphereGeometry(rad, 6, 4), bone, c, x, y, z);
    for (const s of [-1, 1]) b.fixed(new THREE.BoxGeometry(0.1, 0.17, 0.025), S, 0xf4f1ea, s * 0.075, 1.48, 0.05, 0, 0, s * 0.35); // the high collar
    b.fixed(new THREE.ConeGeometry(0.045, 0.2, 3), S, L.pal.skin, 0, 1.37, chestZ + 0.002, Math.PI, 0, 0, 1, 1, 0.25); // the deep V
    for (let i = 0; i < 10; i++) b.fixed(new THREE.SphereGeometry(0.011, 5, 4), S, gold, (i % 2 ? 1 : -1) * (0.05 + (i % 4) * 0.012), 1.08 + i * 0.03, chestZ + 0.006);
    const stones = near ? 6 : 3;
    for (const s of [-1, 1]) {
      const up = s > 0 ? BONE.armL : BONE.armR;
      const fore = s > 0 ? BONE.foreL : BONE.foreR;
      const th = s > 0 ? BONE.legL : BONE.legR;
      const sh = s > 0 ? BONE.shinL : BONE.shinR;
      const [kx] = JOINT[sh];
      for (let i = 0; i < stones; i++) {
        const c = [blue, gold, red][i % 3];
        gem(up, s * 0.262, 1.36 - i * (near ? 0.04 : 0.08), 0, c);
        gem(fore, s * 0.255, 1.07 - i * (near ? 0.036 : 0.07), 0, c);
        gem(th, s * 0.172, 0.86 - i * (near ? 0.06 : 0.12), 0, c);
      }
      for (let i = 0; i < stones - 2; i++) gem(sh, kx + s * 0.067, 0.45 - i * (near ? 0.045 : 0.09), 0, [gold, blue, red][i % 3]);
      b.fixed(new THREE.CylinderGeometry(0.058, 0.1, 0.22, 10, 1, true), sh, 0xf4f1ea, kx, 0.2, 0); // bell bottoms
      if (near) gem(sh, kx + s * 0.095, 0.18, 0, gold, 0.016);
    }
    b.fixed(new THREE.CylinderGeometry(0.173, 0.173, 0.075, 16, 1, true), BONE.hips, gold, 0, 1.0, 0, 0, 0, 0, 1, 1, 0.72); // the belt
    b.fixed(new THREE.BoxGeometry(0.15, 0.1, 0.02), BONE.hips, gold, 0, 1.0, 0.127); // the buckle
    gem(BONE.hips, 0, 1.0, 0.14, blue, 0.024);
    if (near) for (let i = -3; i <= 3; i++) if (i) gem(BONE.hips, Math.sin(i * 0.3) * 0.176, 1.0, Math.cos(i * 0.3) * 0.127, i % 2 ? red : blue, 0.011);
    // the cape: from shoulder to shoulder, hanging in folds to the back of the knees, white outside, red inside, gold round its edge
    b.fixed(capeGeo(0, 1, 0, 1, 0.006, near), S, 0xf4f1ea, 0, 0, 0);
    b.fixed(capeGeo(0, 1, 0, 1, -0.006, near), S, 0xa3141f, 0, 0, 0);
    for (const [u0, u1, v0, v1] of [[0, 1, 0.94, 1], [0, 0.05, 0, 0.94], [0.95, 1, 0, 0.94], [0, 1, 0, 0.035]] as const) b.fixed(capeGeo(u0, u1, v0, v1, 0.011, near), S, gold, 0, 0, 0);
    // and the sunburst of stones across its back
    const on = (u: number, v: number, c: number, rad: number): void => gem(S, ...capeAt(u, v, 0.012), c, rad);
    on(0.5, 0.36, blue, 0.026);
    const rays = near ? 12 : 6;
    for (let i = 0; i < rays; i++) {
      const a = (i / rays) * Math.PI * 2;
      for (let k = 1; k <= (near ? 4 : 2); k++) on(0.5 + Math.cos(a) * 0.075 * k, 0.36 + Math.sin(a) * 0.06 * k, [gold, red, gold, blue][k - 1], 0.013 - k * 0.001);
    }
    if (seed % 2) b.fixed(new THREE.TorusGeometry(0.07, 0.017, 6, 14), S, 0xd02030, 0, 1.44, 0.012, Math.PI / 2 - 0.15); // a red lei, as at the Welcome sign
    else {
      b.fixed(new THREE.TorusGeometry(0.066, 0.017, 6, 14), S, 0x2fb5b0, 0, 1.465, 0.01, Math.PI / 2 - 0.2); // the teal scarf
      b.fixed(new THREE.BoxGeometry(0.05, 0.22, 0.012), S, 0x2fb5b0, 0.03, 1.36, chestZ + 0.012, 0, 0, 0.1);
    }
    b.fixed(new THREE.SphereGeometry(1, 12, 8), Hd, 0x0b0b10, 0, hy + 0.1, hz + 0.05, 0, 0, 0, 0.092, 0.072, 0.105); // the pompadour
    b.fixed(new THREE.SphereGeometry(1, 10, 6), Hd, 0x0b0b10, 0, hy + 0.1, hz + 0.115, 0, 0, 0, 0.065, 0.04, 0.045); // the front roll
    for (const s of [-1, 1]) {
      b.fixed(new THREE.BoxGeometry(0.03, 0.13, 0.05), Hd, 0x0b0b10, s * 0.085, hy - 0.045, hz + 0.02, 0, 0, s * 0.1); // mutton-chop sideburns, down to the jaw
      if (near) b.fixed(new THREE.BoxGeometry(0.044, 0.03, 0.052), Hd, 0x0b0b10, s * 0.092, hy - 0.115, hz + 0.022, 0, 0, s * 0.16); // flaring at the bottom
    }
  } else if (o === 'showgirl') {
    // a feathered back-piece and headpiece (red and purple, or pink and white), a corset, short black bottoms, knee boots
    const red = L.pal.top === 0xb80f2a;
    const c1 = red ? 0xc4102a : 0xff5fb6;
    const c2 = red ? 0x6a2a9a : 0xfff0f8;
    const c3 = red ? 0xe0344c : 0xffa8dc;
    const feather = (bone: number, px: number, py: number, pz: number, len: number, wid: number, a: number, col: number): void => {
      b.fixed(new THREE.SphereGeometry(1, near ? 10 : 6, near ? 7 : 4), bone, col, px + Math.sin(a) * len * 0.9, py + Math.cos(a) * len * 0.9, pz, 0, 0, -a, wid, len, 0.02);
    };
    for (let i = 0; i < 9; i++) feather(S, 0, 1.25, -0.2 - (i % 2) * 0.014, 0.5, 0.13, -1.2 + i * 0.3, i % 3 === 1 ? c3 : c1);
    for (let i = 0; i < 8; i++) feather(S, 0, 1.25, -0.17, 0.36, 0.11, -1.0 + i * 0.285, i % 2 ? c3 : c2);
    b.fixed(new THREE.CylinderGeometry(0.176, 0.176, 0.045, 14, 1, true), BONE.hips, gold, 0, 1.0, 0, 0, 0, 0, 1, 1, 0.74);
    b.fixed(new THREE.CylinderGeometry(0.172, 0.178, 0.17, 16, 1, true), BONE.hips, 0x14141a, 0, 0.925, 0, 0, 0, 0, 1, 1, 0.8); // short black bottoms
    for (const s of [-1, 1]) {
      const th = s > 0 ? BONE.legL : BONE.legR;
      const sh = s > 0 ? BONE.shinL : BONE.shinR;
      const [kx] = JOINT[sh];
      b.fixed(new THREE.CylinderGeometry(0.095, 0.097, 0.1, 12, 1, true), th, 0x14141a, kx, 0.865, 0.0);
      b.fixed(new THREE.CylinderGeometry(0.083, 0.066, 0.42, 14, 1, true), sh, 0x14141a, kx, 0.27, 0.0); // the knee boot
      b.fixed(new THREE.CylinderGeometry(0.086, 0.086, 0.025, 14, 1, true), sh, gold, kx, 0.485, 0.0);
      const f = s > 0 ? BONE.foreL : BONE.foreR;
      const [ex, ey, ez] = JOINT[f];
      b.fixed(new THREE.CylinderGeometry(0.036, 0.036, 0.04, 8, 1, true), f, gold, ex, ey - 0.22, ez);
    }
    if (near) for (let i = 0; i < 5; i++) b.fixed(new THREE.BoxGeometry(0.05, 0.008, 0.008), S, gold, 0, 1.15 + i * 0.04, chestZ + 0.004); // the corset lacing
    b.fixed(new THREE.CylinderGeometry(0.11, 0.1, 0.05, 14), Hd, gold, 0, hy + 0.09, hz, -0.15);
    b.fixed(new THREE.IcosahedronGeometry(0.075, near ? 2 : 1), Hd, c2, 0, hy + 0.175, hz - 0.012); // the pom-pom
    for (let i = 0; i < 5; i++) feather(Hd, 0, hy + 0.1, hz - 0.03, 0.2, 0.04, -0.8 + i * 0.4, i % 2 ? c3 : c1);
    for (const f of [BONE.foreL, BONE.foreR]) {
      // a small fan of feathers in each hand, as the Strip showgirls carry: it trails the arm as she sways
      const [fx, fy, fz] = JOINT[f];
      const n = near ? 4 : 2;
      for (let i = 0; i < n; i++) feather(f, fx, fy - 0.28, fz, 0.17, 0.045, Math.PI + (i - (n - 1) / 2) * 0.4, i % 2 ? c3 : c1);
    }
  } else if (o === 'slapper') {
    const [ex, ey, ez] = JOINT[BONE.foreR];
    b.fixed(new THREE.BoxGeometry(0.012, 0.09, 0.13), BONE.foreR, 0xffffff, ex - 0.03, ey - 0.33, ez + 0.05, 0.3); // the cards
  } else if (o === 'water') {
    const [ex, ey, ez] = JOINT[BONE.foreR];
    b.fixed(new THREE.CylinderGeometry(0.032, 0.032, 0.21, 8), BONE.foreR, 0xdff2ff, ex, ey - 0.34, ez + 0.05);
    b.fixed(new THREE.CylinderGeometry(0.016, 0.016, 0.03, 8), BONE.foreR, 0x1e5fb8, ex, ey - 0.22, ez + 0.05);
  } else if (o === 'robot') {
    // a silver box robot, as the Strip's costume acts are built: a boxy helmet with a lit visor and an antenna, a chest plate with
    // buttons and a dial, ring joints at the shoulders, elbows and knees, box mitts and box boots
    const steel = 0x8d939e;
    const dark = 0x5d636e;
    const lamp = (g: THREE.BufferGeometry, bone: number, col: number, x: number, y: number, z: number, pattern: number): void => b.add(g, bone, SLOT.fixed, col, x, y, z, 0, 0, 0, 1, 1, 1, FLAG.lamp + pattern);
    b.fixed(new THREE.BoxGeometry(0.28, 0.3, 0.28), Hd, 0xb8bcc6, 0, hy + 0.01, hz);
    lamp(new THREE.BoxGeometry(0.21, 0.07, 0.02), Hd, 0x30e0ff, 0, hy + 0.02, hz + 0.145, 0); // the visor: a glow that breathes
    b.fixed(new THREE.CylinderGeometry(0.012, 0.012, 0.18, 5), Hd, 0x9aa0aa, 0, hy + 0.24, hz);
    lamp(new THREE.SphereGeometry(0.034, near ? 8 : 6, near ? 6 : 4), Hd, 0xff3030, 0, hy + 0.34, hz, 1); // the beacon: one slow flash
    for (const s of [-1, 1]) b.fixed(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 10), Hd, dark, s * 0.15, hy + 0.01, hz, 0, 0, Math.PI / 2); // ear discs
    b.fixed(new THREE.CylinderGeometry(0.06, 0.065, 0.05, 10), Hd, dark, 0, 1.5, 0.004); // the neck ring
    b.fixed(new THREE.BoxGeometry(0.32, 0.34, 0.1), S, steel, 0, 1.24, chestZ + 0.03); // the chest plate
    for (let i = 0; i < 4; i++) lamp(new THREE.SphereGeometry(0.018, 8, 6), S, [0xff3b30, 0x34c759, 0x2f80ff, 0xffd60a][i], -0.105 + i * 0.07, 1.33, chestZ + 0.09, 2); // four lamps chasing
    b.fixed(new THREE.CylinderGeometry(0.04, 0.04, 0.02, 14), S, dark, -0.08, 1.2, chestZ + 0.085, Math.PI / 2);
    lamp(new THREE.BoxGeometry(0.14, 0.05, 0.015), S, 0x30e0ff, 0.07, 1.2, chestZ + 0.082, 3); // the display: on and off
    for (let i = 0; i < 3; i++) b.fixed(new THREE.BoxGeometry(0.2, 0.01, 0.012), S, dark, 0, 1.12 - i * 0.025, chestZ + 0.082);
    b.fixed(new THREE.BoxGeometry(0.34, 0.09, 0.22), BONE.hips, dark, 0, 0.98, 0.0); // the belt box
    for (const s of [-1, 1]) {
      const up = s > 0 ? BONE.armL : BONE.armR;
      const fore = s > 0 ? BONE.foreL : BONE.foreR;
      const sh = s > 0 ? BONE.shinL : BONE.shinR;
      const [ex, ey, ez] = JOINT[fore];
      const [kx] = JOINT[sh];
      b.fixed(new THREE.BoxGeometry(0.13, 0.13, 0.13), up, steel, s * 0.2, 1.33, 0); // shoulder blocks
      b.fixed(new THREE.CylinderGeometry(0.055, 0.055, 0.05, 10), fore, dark, ex, ey, ez, 0, 0, Math.PI / 2);
      b.fixed(new THREE.CylinderGeometry(0.052, 0.052, 0.04, 10), fore, dark, ex, ey - 0.2, ez); // wrist ring
      b.fixed(new THREE.BoxGeometry(0.085, 0.1, 0.095), fore, steel, ex + s * 0.006, ey - 0.3, ez + 0.006); // the mitt
      b.fixed(new THREE.CylinderGeometry(0.07, 0.07, 0.05, 10), sh, dark, kx, 0.49, 0.008, 0, 0, Math.PI / 2); // the knee ring
      b.fixed(new THREE.BoxGeometry(0.115, 0.075, 0.3), sh, dark, kx, 0.04, 0.06); // the boot
    }
  } else if (o === 'statue') {
    // a living Statue of Liberty (verdigris green, or gold): a spiked crown, a draped toga with a sash, the torch held high, a tablet
    const verd = L.pal.top === 0x6fae9d;
    const cloth = verd ? 0x8fc9b6 : 0xe6cf8a;
    const trim = verd ? 0x4f8f80 : 0xa8822a;
    const flame = 0xffa626;
    // the box a living statue stands on (so the figure is lifted by STATUE_STAND): a base, the block, a cap slab in the statue's trim colour
    const stone = verd ? 0x3d434b : 0x2a2a30;
    b.fixed(new THREE.BoxGeometry(0.6, 0.03, 0.6), BONE.hips, trim, 0, -0.245, 0);
    b.fixed(new THREE.BoxGeometry(0.52, 0.2, 0.52), BONE.hips, stone, 0, -0.13, 0);
    b.fixed(new THREE.BoxGeometry(0.6, 0.03, 0.6), BONE.hips, trim, 0, -0.015, 0);
    b.fixed(new THREE.TorusGeometry(0.098, 0.014, 5, 14), Hd, trim, 0, hy + 0.075, hz - 0.005, Math.PI / 2 - 0.08);
    const rays = near ? 7 : 5;
    for (let i = 0; i < rays; i++) {
      const a = (-0.5 + i / (rays - 1)) * 2.5 + Math.PI; // across the back and sides of the crown, as the real one
      const tilt = 0.7;
      b.fixed(new THREE.ConeGeometry(0.014, 0.15, 5), Hd, trim, Math.sin(a) * 0.12, hy + 0.12, hz - 0.005 + Math.cos(a) * 0.12, 0, a - Math.PI / 2, -tilt);
    }
    b.fixed(new THREE.CylinderGeometry(0.175, 0.23, 0.56, 16, 1, true), BONE.hips, cloth, 0, 0.7, 0, 0, 0, 0, 1, 1, 0.8); // the toga skirt
    b.fixed(new THREE.CylinderGeometry(0.178, 0.178, 0.03, 16, 1, true), BONE.hips, trim, 0, 0.995, 0, 0, 0, 0, 1, 1, 0.74);
    b.fixed(new THREE.BoxGeometry(0.09, 0.6, 0.014), S, cloth, 0.02, 1.22, chestZ + 0.014, 0, 0, 0.62); // the sash
    b.fixed(new THREE.SphereGeometry(1, 10, 6), S, cloth, 0.17, 1.38, 0.0, 0, 0, 0, 0.1, 0.07, 0.11); // the drape over the shoulder
    const [fx, fy, fz] = JOINT[BONE.foreR];
    b.fixed(new THREE.CylinderGeometry(0.018, 0.018, 0.34, 8), BONE.foreR, trim, fx, fy - 0.39, fz + 0.02); // the torch
    b.fixed(new THREE.CylinderGeometry(0.048, 0.024, 0.06, 10), BONE.foreR, verd ? 0x7ab8a5 : 0xc8a24a, fx, fy - 0.58, fz + 0.02);
    b.fixed(new THREE.ConeGeometry(0.04, 0.15, 8), BONE.foreR, flame, fx, fy - 0.68, fz + 0.02, Math.PI);
    const [tx, ty, tz] = JOINT[BONE.foreL];
    b.fixed(new THREE.BoxGeometry(0.2, 0.27, 0.035), BONE.foreL, trim, tx - 0.01, ty - 0.2, tz + 0.09, -0.35); // the tablet
    b.fixed(new THREE.BoxGeometry(0.16, 0.22, 0.04), BONE.foreL, cloth, tx - 0.01, ty - 0.2, tz + 0.092, -0.35);
  } else if (o === 'drummer') {
    for (const f of [BONE.foreL, BONE.foreR]) {
      const [ex, ey, ez] = JOINT[f];
      b.fixed(new THREE.CylinderGeometry(0.0085, 0.0065, 0.38, 6), f, 0xd9b27c, ex, ey - 0.43, ez + 0.02); // the sticks
    }
  }
  if (L.camera) {
    b.fixed(new THREE.BoxGeometry(0.13, 0.085, 0.065), S, 0x1c1f28, 0, 1.16, chestZ + 0.045);
    b.fixed(new THREE.CylinderGeometry(0.03, 0.033, 0.06, 12), S, 0x0b0e14, 0, 1.16, chestZ + 0.1, Math.PI / 2);
    b.fixed(new THREE.BoxGeometry(0.012, 0.3, 0.012), S, 0x1c1f28, 0.06, 1.31, chestZ - 0.005, 0.25);
  }
  if (L.prop === 'bag') {
    // a shopping bag in the left hand
    const [ex, ey, ez] = JOINT[BONE.foreL];
    b.fixed(new THREE.BoxGeometry(0.1, 0.28, 0.24), BONE.foreL, [0xe8486b, 0xf2efe6, 0x2b2b33][seed % 3], ex + 0.03, ey - 0.5, ez + 0.01);
    b.fixed(new THREE.TorusGeometry(0.06, 0.007, 4, 10, Math.PI), BONE.foreL, 0x2b2b33, ex + 0.03, ey - 0.36, ez + 0.01, 0, Math.PI / 2, 0);
  }
}

function prepGeo(g: THREE.BufferGeometry): THREE.BufferGeometry {
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 1.6);
  return g;
}
function npcGeometry(L: Look, seed: number, lod: number, close = false): THREE.BufferGeometry {
  const key = `${lod}${close ? 'c' : ''}|${JSON.stringify(L)}|${L.prop === 'bag' ? seed % 3 : 0}`;
  let g = npcGeoCache.get(key);
  if (!g) {
    const b = recipeBody(lod, L.recipe, L.hatCol, L.pal.acc, close);
    outfitExtras(b, L, seed);
    applyHeft(b, L.recipe.heft, L.recipe.female);
    // geometry made with `new` in outfitExtras is single-use: index it the way bodyGeometry expects
    for (const p of b.parts) {
      if (!p.g.index) {
        const idx: number[] = [];
        for (let i = 0; i < p.g.attributes.position.count; i++) idx.push(i);
        p.g.setIndex(idx);
      }
      for (const n of Object.keys(p.g.attributes)) if (n !== 'position' && n !== 'normal' && n !== 'aW') p.g.deleteAttribute(n);
    }
    g = prepGeo(bodyGeometry(b, L.pal, L.paint));
    npcGeoCache.set(key, g);
  }
  return g;
}

/** How dark it is outside, 0 to 1 (main.ts sets it every frame): a guard's torch is only on in the dark. */
export const torch = { dark: 1 };
/** The beam, brightest at the torch and gone at its far end. */
function torchBeam(): THREE.BufferGeometry {
  const g = new THREE.ConeGeometry(1.4, 4.4, 20, 6, true), y = g.getAttribute('position'), c = new Float32Array(y.count * 4).fill(1);
  // (thin long before its end: where it met the road it was a plate with a sharp rim)
  for (let i = 0; i < y.count; i++) c[i * 4 + 3] = Math.max(0, y.getY(i) / 4.4 + 0.5) ** 2.4;
  return g.setAttribute('color', new THREE.BufferAttribute(c, 4));
}

export function buildHuman(seed: number, outfit: Outfit, prop: TouristProp, over?: { skin?: number; shirt?: number; hair?: number }): Rig & { flashMat: THREE.MeshBasicMaterial | null } {
  const g = new THREE.Group();
  g.rotation.order = 'YXZ';
  const L = lookFor(seed, outfit, prop);
  if (over) {
    if (over.skin !== undefined) L.pal.skin = over.skin;
    if (over.shirt !== undefined) L.pal.top = over.shirt;
    if (over.hair !== undefined) L.pal.hair = L.paint.brow = over.hair;
    L.recipe.hat = 'none';
    L.recipe.bag = 'none';
  }
  const tourist = outfit === 'tourist';
  const isGuard = outfit === 'guard' || outfit === 'officer';
  const isAC = outfit === 'animal-control';

  // the skeleton: bones at the joints (moved apart for a heavier build), parented like the body
  const bones = JOINT.map(() => new THREE.Bone());
  bones.forEach((bn, i) => {
    const sh = boneShift(i, L.recipe.heft, L.recipe.female);
    const p = PARENT[i];
    const [x, y, z] = JOINT[i];
    if (p < 0) {
      bn.position.set(x, y, z);
      g.add(bn);
    } else {
      const [px, py, pz] = JOINT[p];
      bn.position.set(x + sh - px - boneShift(p, L.recipe.heft, L.recipe.female), y - py, z - pz);
      bones[p].add(bn);
    }
  });
  const inv = BONE_INV.map((m, i) => {
    const sh = boneShift(i, L.recipe.heft, L.recipe.female);
    return sh ? m.clone().setPosition(-JOINT[i][0] - sh, -JOINT[i][1], -JOINT[i][2]) : m;
  });
  const far = npcGeometry(L, seed, 1);
  let near: THREE.BufferGeometry | null = null;
  const mesh = new THREE.SkinnedMesh(far, npcMaterial());
  mesh.castShadow = true;
  mesh.renderOrder = ABOVE_POOLS;
  mesh.frustumCulled = true;
  mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 1.6);
  g.add(mesh);
  mesh.bind(new THREE.Skeleton(bones, inv), ID4);
  // swap to the detailed body up close, and to the close-up one (lids, lips, ears, jointed hands) right beside the camera: each built the first time it is needed
  let close: THREE.BufferGeometry | null = null;
  let level = 0;
  mesh.onBeforeRender = (_r, _s, cam) => {
    mesh.getWorldPosition(_wp);
    const d2 = _wp.distanceToSquared(cam.position);
    const want = d2 < (level === 2 ? CLOSE_OUT : CLOSE_IN) ? 2 : d2 < (level ? NEAR_OUT : NEAR_IN) ? 1 : 0;
    if (want === level) return;
    level = want;
    mesh.geometry = want === 2 ? (close ??= npcGeometry(L, seed, 0, true)) : want === 1 ? (near ??= npcGeometry(L, seed, 0)) : far;
  };

  const [hips, spine, head, leftArm, leftFore, rightArm, rightFore, leftLeg, leftShin, rightLeg, rightShin] = bones;
  leftArm.rotation.z = 0.07;
  rightArm.rotation.z = -0.07;
  leftFore.rotation.x = rightFore.rotation.x = -0.15;
  const hand = (fore: THREE.Bone, o: THREE.Object3D, x: number, y: number, z: number) => {
    o.position.set(x, y, z);
    fore.add(o);
  };

  let flashMat: THREE.MeshBasicMaterial | null = null;
  let cigMesh: THREE.Object3D | null = null;
  if (isGuard) {
    flashMat = new THREE.MeshBasicMaterial({ color: 0xffe69c, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false, vertexColors: true });
    const m = flashMat, beam = new THREE.Mesh(torchBeam(), m);
    m.userData.bright = 0.2;
    beam.onBeforeRender = () => (m.opacity = (m.userData.bright as number) * torch.dark);
    hand(rightFore, beam, 0, -0.46 - 2.2, 0.035); // tip at the torch, opening along the forearm
  }
  if (tourist && prop === 'yard-drink') {
    const k = seed % 3;
    let cm = cupMats.get(k);
    if (!cm) cupMats.set(k, (cm = new THREE.MeshStandardMaterial({ color: [0xff33a6, 0x2de2ff, 0x7aff47][k], roughness: 0.15, emissive: [0xff1e8a, 0x00b7ff, 0x45d618][k], emissiveIntensity: 0.4 })));
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.032, 0.44, 10), cm);
    cup.rotation.x = 1.35; // upright while the forearm is raised
    const straw = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.2, 5), cigParts?.paperMat ?? new THREE.MeshStandardMaterial({ color: 0xffffff }));
    straw.position.set(0.02, 0.27, 0);
    straw.rotation.z = -0.2;
    cup.add(straw);
    hand(rightFore, cup, 0, -0.3, 0.06);
  }
  if (tourist && prop === 'cig') {
    cigParts ??= {
      paper: new THREE.CylinderGeometry(0.01, 0.01, 0.11, 8).rotateX(Math.PI / 2),
      ember: new THREE.CylinderGeometry(0.0105, 0.008, 0.018, 8).rotateX(Math.PI / 2).translate(0, 0, 0.06),
      paperMat: new THREE.MeshStandardMaterial({ color: 0xf7f5f0, roughness: 0.7 }),
      emberMat: new THREE.MeshBasicMaterial({ color: 0xff5a1f }),
    };
    const cigGroup = new THREE.Group();
    cigGroup.add(new THREE.Mesh(cigParts.paper, cigParts.paperMat), new THREE.Mesh(cigParts.ember, cigParts.emberMat));
    hand(rightFore, cigGroup, -0.01, -0.33, 0.05);
    cigMesh = cigGroup;
  }
  if (tourist && prop === 'yard-drink') {
    rightArm.rotation.x = -0.3;
    rightFore.rotation.x = -1.05;
  }
  if (tourist && prop === 'cig') {
    rightArm.rotation.x = -0.3;
    rightFore.rotation.x = -0.9;
  }
  if (isAC) rightArm.rotation.x = -1.1;

  // a street act's tip bucket (the drummer's whole kit), standing on the pavement in front of them
  let tipMesh: THREE.Mesh | null = null;
  const tipMouth = new THREE.Vector3();
  if (outfit === 'drummer') {
    tipMesh = new THREE.Mesh(drumKitGeo(), actMat());
    tipMouth.set(0.9, 0.33, 0.35);
  } else if (outfit === 'elvis' || outfit === 'showgirl' || outfit === 'robot' || outfit === 'statue') {
    tipMesh = new THREE.Mesh(tipBucketGeo(), actMat());
    const side = seed % 2 ? 1 : -1;
    tipMesh.position.set(side * 0.62, outfit === 'statue' ? -STATUE_STAND : 0, outfit === 'statue' ? 0.95 : 0.55); // a statue's bucket stands on the pavement beside the plinth
    tipMesh.rotation.y = side * -0.5;
    tipMouth.set(tipMesh.position.x, tipMesh.position.y + 0.32, tipMesh.position.z);
  }
  if (tipMesh) {
    tipMesh.castShadow = true;
    g.add(tipMesh);
  }

  if (outfit === 'tourist') {
    // head width, height and depth vary from person to person (the crowd's shader does the same)
    const hv = personRng(seed * 7 + 3);
    head.scale.set(0.94 + 0.15 * hv(), 0.96 + 0.1 * hv(), 0.97 + 0.06 * hv());
  }
  return { group: g, leftArm, rightArm, leftLeg, rightLeg, head, hips, spine, leftFore, rightFore, leftShin, rightShin, cigMesh, flashMat, tipMesh, tipMouth };
}

/** A driver for a car seat: seated, leaning back a little, both hands up on the wheel. */
export function buildDriver(seed: number, c: { skin: number; shirt: number; hair: number }): THREE.Group {
  const r = buildHuman(seed, 'tourist', 'none', c);
  sitRig(r, true);
  r.leftArm.rotation.set(-0.85, 0, 0.12);
  r.rightArm.rotation.set(-0.85, 0, -0.12);
  r.leftFore.rotation.x = r.rightFore.rotation.x = -0.6;
  r.spine.rotation.x = -0.08;
  return r.group;
}

const HIPS_Y = JOINT[BONE.hips][1];
/**
 * Walk (or run) a rig: `w` 0 = standing … 1 = a stroll … 2 = a run. The same stride the crowd shader draws:
 * thighs swing, the knee folds through the swing, arms swing against the legs with a soft elbow, the hips
 * twist and drop, the shoulders counter-twist, a little bob. `armR` false leaves the right arm alone (props, chases).
 */
export function poseRig(r: Rig, phase: number, w: number, armR = true): void {
  const s = Math.sin(phase);
  const c = Math.cos(phase);
  r.leftLeg.rotation.set(-0.44 * w * s, 0, 0);
  r.rightLeg.rotation.set(0.44 * w * s, 0, 0);
  r.leftShin.rotation.x = w * (0.06 + 0.8 * Math.max(c, 0) ** 2);
  r.rightShin.rotation.x = w * (0.06 + 0.8 * Math.max(-c, 0) ** 2);
  r.leftArm.rotation.set(0.36 * w * s, 0, 0.07);
  r.leftFore.rotation.x = -0.15 - 0.32 * w * Math.max(-s, 0);
  if (armR) {
    r.rightArm.rotation.set(-0.36 * w * s, 0, -0.07);
    r.rightFore.rotation.x = -0.15 - 0.32 * w * Math.max(s, 0);
  }
  r.hips.rotation.set(0, -0.1 * w * s, -0.045 * w * c);
  r.hips.position.set(0, HIPS_Y + w * (0.022 * Math.abs(c) - 0.011), 0);
  r.spine.rotation.set(0.05 * w + 0.06 * Math.max(w - 1.2, 0), 0.17 * w * s, 0.035 * w * c);
}
/** Standing about: weight on one leg then the other, the other knee soft, hips and shoulders tilting. */
export function idleRig(r: Rig, t: number, seed: number, dt: number): void {
  const ws = Math.sin(t * 0.5 + seed * 17);
  const k = Math.min(1, dt * 6);
  const lerp = (o: THREE.Object3D, x: number) => (o.rotation.x += (x - o.rotation.x) * k);
  lerp(r.leftLeg, -0.08 * Math.max(-ws, 0));
  lerp(r.rightLeg, -0.08 * Math.max(ws, 0));
  lerp(r.leftShin, 0.16 * Math.max(-ws, 0));
  lerp(r.rightShin, 0.16 * Math.max(ws, 0));
  r.hips.rotation.set(0, 0, 0.05 * ws);
  r.hips.position.set(0.022 * ws, HIPS_Y, 0);
  r.spine.rotation.set(0, 0, -0.035 * ws);
}
/** A point of Elvis's cape: `u` from his right shoulder's edge round the back to the left, `v` from the collar down to the hem, `out` off the cloth. */
function capeAt(u: number, v: number, out: number): [number, number, number] {
  const a = (u - 0.5) * 2; // -1 to 1 across the back
  const half = 0.2 + 0.19 * v ** 0.8;
  const fold = Math.cos(a * Math.PI * 4) * 0.022 * v;
  const back = 0.115 + 0.13 * v + fold + out;
  // it wraps a little round the arms
  return [Math.sin(a * 1.15) * (half + out) * 1.05, 1.45 - 0.045 * a * a * (1 - v) - 0.8 * v - 0.02 * Math.cos(a * Math.PI * 4) * v, -back * Math.cos(a * 1.05) - 0.01];
}

/** The part of the cape between those edges, facing away from him where `out` is over 0 and toward him where it is under. */
function capeGeo(u0: number, u1: number, v0: number, v1: number, out: number, near: boolean): THREE.BufferGeometry {
  const across = Math.max(1, Math.round((u1 - u0) * (near ? 32 : 16)));
  const down = Math.max(1, Math.round((v1 - v0) * (near ? 10 : 5)));
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let j = 0; j <= down; j++) {
    for (let i = 0; i <= across; i++) {
      pos.push(...capeAt(u0 + ((u1 - u0) * i) / across, v0 + ((v1 - v0) * j) / down, out));
      uv.push(i / across, j / down);
      if (i === across || j === down) continue;
      const p = j * (across + 1) + i;
      const q = p + across + 1;
      if (out > 0) idx.push(p, p + 1, q, p + 1, q + 1, q);
      else idx.push(p, q, p + 1, p + 1, q, q + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/**
 * What each street act is doing at time `t` (seconds); `n` keeps two of a kind apart. Shared by the game and the people lab. Each reads apart
 * at street distance by motion alone: Elvis swivels his hips and now and then kicks, the showgirl sways in long slow waves, the robot snaps
 * between poses on a beat with no easing, the statue never moves, the drummer's sticks go.
 */
export function actRig(kind: PerformerKind, p: Rig, t: number, n: number): void {
  if (kind === 'elvis') {
    // the hip swivel (knees soft and rolling, the shoulders turning the other way), one hand pointing at the crowd, the other swinging;
    // every 8 seconds the karate kick of the Welcome-sign photos
    const sw = t * 4.2 + n;
    const s = Math.sin(sw);
    const u = (t + n * 2.3) % 8;
    const kick = u < 1 ? Math.sin(u * Math.PI) : 0;
    p.hips.rotation.set(0, s * 0.34 * (1 - kick), s * 0.07);
    p.hips.position.set(s * 0.03, HIPS_Y - 0.022, 0);
    p.spine.rotation.set(0.04 - kick * 0.2, -s * 0.22 * (1 - kick), -s * 0.05);
    p.leftLeg.rotation.set(-0.22 - kick * 1.1, 0, 0.04);
    p.leftShin.rotation.x = 0.44 * (1 - kick);
    p.rightLeg.rotation.set(-0.22 + kick * 0.15, 0, -0.04);
    p.rightShin.rotation.x = 0.44;
    p.rightArm.rotation.set(-1.4 + Math.sin(t * 3 + n) * 0.5 - kick * 0.8, 0, -0.3);
    p.rightFore.rotation.x = -0.25;
    p.leftArm.rotation.set(-0.2 + Math.sin(sw + 1.2) * 0.3 - kick * 0.3, 0, 0.35 + kick * 0.6);
    p.leftFore.rotation.x = -0.5;
    p.head.rotation.set(0.05, Math.sin(t * 0.7 + n) * 0.25, 0);
  } else if (kind === 'showgirl') {
    // the sway: weight rolls from hip to hip, the free knee gives, the shoulders answer the hips, the arms rise and fall in long waves
    // (the fans on the hands trail them) and now and then comes a flourish: arms high, chin up
    const ph = t * 1.7 + n * 2.1;
    const w = Math.sin(ph);
    const fl = Math.max(0, Math.sin(t * 0.35 + n * 1.3) - 0.55) / 0.45;
    p.hips.rotation.set(0, w * 0.22, w * 0.16);
    p.hips.position.set(w * 0.09, HIPS_Y - 0.01 - Math.abs(w) * 0.01, 0);
    p.spine.rotation.set(-0.03 - fl * 0.12, -w * 0.18, -w * 0.2);
    p.leftLeg.rotation.set(-0.1 * Math.max(-w, 0), 0, 0);
    p.leftShin.rotation.x = 0.2 * Math.max(-w, 0);
    p.rightLeg.rotation.set(-0.1 * Math.max(w, 0), 0, 0);
    p.rightShin.rotation.x = 0.2 * Math.max(w, 0);
    p.leftArm.rotation.set(Math.sin(ph + 1) * 0.18, 0, 1.15 + 0.3 * Math.sin(ph + 0.5) + fl * 0.4);
    p.rightArm.rotation.set(Math.sin(ph + 2.4) * 0.18, 0, -(1.15 + 0.3 * Math.sin(ph + 2.1) + fl * 0.4));
    p.leftFore.rotation.x = -0.3 - 0.2 * Math.sin(ph + 1.6);
    p.rightFore.rotation.x = -0.3 - 0.2 * Math.sin(ph + 3);
    p.head.rotation.set(-fl * 0.25, Math.sin(t * 0.8 + n) * 0.3, w * 0.1);
  } else if (kind === 'robot') {
    // no easing at all: on each beat the body snaps to the next of eight poses (arms up in right angles, the box head and the torso turning in jumps,
    // a step to the side, a dip at the knees on the off-beats)
    const beat = Math.floor(t * 2.5 + n) % 8;
    const a = beat % 4;
    p.leftArm.rotation.set([-1.5, 0, -1.5, -0.8][a], 0, a === 3 ? 0.6 : 0);
    p.rightArm.rotation.set([0, -1.5, -1.5, -0.8][a], 0, a === 3 ? -0.6 : 0);
    p.leftFore.rotation.x = [-1.2, -0.15, -1.2, -0.6][a];
    p.rightFore.rotation.x = [-0.15, -1.2, -1.2, -0.6][a];
    p.head.rotation.set(0, [0.4, -0.4, 0, 0][a], 0);
    p.spine.rotation.set(0, [0.3, 0.3, -0.3, -0.3, 0, 0.3, -0.3, 0][beat], 0);
    const dip = beat % 2;
    p.hips.rotation.set(0, 0, 0);
    p.hips.position.set([0, 0.05, 0, -0.05][a], HIPS_Y - dip * 0.014, 0);
    p.leftLeg.rotation.set(-0.17 * dip, 0, 0);
    p.rightLeg.rotation.set(-0.17 * dip, 0, 0);
    p.leftShin.rotation.x = p.rightShin.rotation.x = 0.34 * dip;
  } else if (kind === 'statue') {
    // frozen pose; every ~9 s a tiny bow
    p.rightArm.rotation.set(-2.85, 0, -0.18);
    p.rightFore.rotation.x = -0.12;
    p.leftArm.rotation.set(-0.6, 0, 0.12);
    p.leftFore.rotation.x = -1.35;
    const c = (t + n * 3) % 9;
    p.head.rotation.x = c < 0.8 ? Math.sin((c / 0.8) * Math.PI) * 0.35 : 0;
  } else if (kind === 'drummer') {
    // on the crate, knees up, sticks going on the three buckets (left, left, right, a break, then the pair)
    const tt = t * 5.2 + n * 1.7;
    const beat = Math.floor(tt) % 8;
    const ph = tt % 1;
    const hit = (k: number) => (beat === k ? Math.max(0, 1 - ph * 2.6) : 0); // the stick is up right after a strike and comes down
    const l = hit(0) + hit(1) + hit(4) * 0.6 + hit(6) * 0.6 + hit(7) * 0.6;
    const r = hit(2) + hit(3) * 0.7 + hit(5) + hit(6) * 0.6 + hit(7) * 0.6;
    p.hips.position.set(0, 0.385, -0.03);
    p.hips.rotation.set(0, 0, 0);
    p.leftLeg.rotation.set(-1.79, 0.1, 0);
    p.rightLeg.rotation.set(-1.79, -0.1, 0);
    p.leftShin.rotation.x = p.rightShin.rotation.x = 1.5;
    p.spine.rotation.set(0.28 + Math.sin(tt * 2) * 0.02, Math.sin(t * 0.9 + n) * 0.1, 0);
    p.leftArm.rotation.set(-0.62 - l * 0.38, 0, 0.2 + l * 0.05);
    p.rightArm.rotation.set(-0.62 - r * 0.38, 0, -0.2 - r * 0.05);
    p.leftFore.rotation.x = -0.5 - l * 0.55;
    p.rightFore.rotation.x = -0.5 - r * 0.55;
    p.head.rotation.set(0.12 + Math.sin(tt * 2) * 0.05, Math.sin(t * 0.6 + n) * 0.4, Math.sin(tt) * 0.04);
  } else if (kind === 'water') {
    p.rightArm.rotation.x = -1.2 - Math.max(0, Math.sin(t * 2.2 + n)) * 1.1;
    p.head.rotation.y = Math.sin(t * 0.9 + n) * 0.6;
  } else {
    const slap = Math.max(0, Math.sin(t * 7 + n * 3));
    p.rightArm.rotation.x = -0.9 + slap * 0.5;
    p.head.rotation.y = Math.sin(t * 1.3 + n) * 0.5;
  }
}
/** Seated: thighs forward, shins down. */
export function sitRig(r: Rig, on: boolean): void {
  r.leftLeg.rotation.x = r.rightLeg.rotation.x = on ? -1.45 : 0;
  r.leftShin.rotation.x = r.rightShin.rotation.x = on ? 1.4 : 0;
}

const tmpV = new THREE.Vector3();
/** How close a chaser comes while Lou's on his phone (catching is 0.95 m): near enough to feel the heat. */
const HOLD_DIST = 2.6;

/** The people of a crowd that is not the whole world's: what a streamed district holds (src/streaming/districtBuilder.ts). */
export interface PeopleSet {
  readonly tourists: TouristNPC[];
  readonly performers: PerformerNPC[];
  readonly guards: GuardNPC[];
}

/**
 * Builds the people of `config` into `out`: the tourists, the performers and the guards, in that order, with a `yield` after every `every` people.
 * `first` is the number the first of each gets (it picks who they are), `add` puts a person's group in the scene.
 */
export function* peopleSteps(config: CrowdConfig, out: PeopleSet, add: (g: THREE.Group) => void, first: number, every: number): Generator<void> {
  let batch = 0;

  for (const [k, r] of config.tourists.entries()) {
    const idx = first + k;
    const built = buildHuman(idx + 3, 'tourist', r.prop);
    const waypoints = r.pts.map(([x, z]) => new THREE.Vector3(x, r.y ?? 0, z));
    built.group.position.copy(waypoints[0]);
    add(built.group);
    out.tourists.push({
      ...built,
      id: idx,
      mesh: built.group,
      waypoints,
      wpIndex: 1 % waypoints.length,
      speed: 1.35 + (idx % 4) * 0.25,
      pauseTimer: 0,
      begCooldown: 0,
      reactCooldown: 0,
      hasCig: r.prop === 'cig',
      hasCamera: r.prop === 'camera',
      holdsDrink: r.prop === 'yard-drink',
      cigStolen: false,
      speechSprite: null,
      speechTimer: 0,
      walkPhase: idx * 1.1,
      lookAtCat: 0,
    });
    if (++batch % every === 0) yield;
  }

  for (const [k, p] of config.performers.entries()) {
    const idx = first + k;
    const built = buildHuman(idx * 7 + 2, p.kind, 'none');
    built.group.position.set(p.x, (p.y ?? 0) + (p.kind === 'statue' ? STATUE_STAND : 0), p.z);
    built.group.rotation.y = p.facing;
    add(built.group);
    out.performers.push({
      ...built,
      id: idx,
      kind: p.kind,
      mesh: built.group,
      begCooldown: 0,
      speechSprite: null,
      speechTimer: 0,
      chatterTimer: 3 + idx * 2.3,
      tipTimer: 5 + ((idx * 3.7) % 9),
      thanks: 0,
    });
    if (++batch % every === 0) yield;
  }

  for (const [k, gr] of config.guards.entries()) {
    const idx = first + k;
    const built = buildHuman(idx + 1, 'guard', 'none');
    const waypoints = gr.pts.map(([x, z]) => new THREE.Vector3(x, 0, z));
    built.group.position.copy(waypoints[0]);
    add(built.group);
    out.guards.push({
      ...built,
      id: idx,
      mesh: built.group,
      waypoints,
      wpIndex: 1,
      casinoName: gr.name,
      kickPoint: new THREE.Vector3(gr.kick[0], 0, gr.kick[1]),
      zone: gr.zone,
      walkPhase: idx * 2.0,
      mode: 'patrol',
      lostTimer: 0,
      speechSprite: null,
      speechTimer: 0,
    });
    if (++batch % every === 0) yield;
  }
}

/** Frees what each person has of their own (the bones' texture, a speech bubble); bodies and materials are everyone's. */
export function freePeople(p: PeopleSet): void {
  for (const n of [...p.tourists, ...p.performers, ...p.guards]) {
    if (n.speechSprite) {
      n.speechSprite.material.map?.dispose();
      n.speechSprite.material.dispose();
      n.speechSprite.removeFromParent();
      n.speechSprite = null;
    }
    n.mesh.traverse((o) => (o as THREE.SkinnedMesh).skeleton?.dispose());
  }
}

export class StripCrowdSystem {
  public readonly tourists: TouristNPC[] = [];
  public readonly performers: PerformerNPC[] = [];
  public readonly guards: GuardNPC[] = [];
  public readonly pursuers: PursuerNPC[] = [];
  /**
   * Lou has his phone out (main.ts sets this): he can't run with it in his paws, so whoever's after him can't
   * grab him. They still come, but stop at arm's length ({@link HOLD_DIST}) and wait for him to put it away.
   */
  public hold = false;
  private pursuerSeq = 0;
  /** Dollar bills in flight into a street act's bucket (a few at most; the meshes are reused). */
  private readonly bills: Array<{ m: THREE.Mesh; p: PerformerNPC | null; t: number; from: THREE.Vector3; to: THREE.Vector3; spin: number }> = [];
  private readonly scene: THREE.Scene;

  private readonly config: CrowdConfig;

  /**
   * Builds the people here, as it always did; `later` leaves that to the caller, who runs {@link buildSteps} (the loading screen draws
   * between its steps instead of freezing for the second or so the crowd takes).
   */
  constructor(scene: THREE.Scene, config: CrowdConfig, later = false) {
    this.scene = scene;
    this.config = config;
    if (!later) for (const step of this.buildSteps()) void step;
  }

  /** The tourists, the performers and the guards, in that order, with a `yield` after every 6 people. The one way to build them (the constructor runs it to the end unless told `later`). */
  public buildSteps(): Generator<void> {
    return peopleSteps(this.config, this, (g) => this.scene.add(g), 0, 6);
  }

  /** People a streamed district brings (built with {@link peopleSteps}, already in the scene) join the street, and leave it when the district unloads. */
  public join(p: PeopleSet): void {
    this.tourists.push(...p.tourists);
    this.performers.push(...p.performers);
    this.guards.push(...p.guards);
  }

  public leave(p: PeopleSet): void {
    const gone = new Set<unknown>([...p.tourists, ...p.performers, ...p.guards]);
    for (const list of [this.tourists, this.performers, this.guards] as unknown[][]) {
      let n = 0;
      for (const x of list) if (!gone.has(x)) list[n++] = x;
      list.length = n;
    }
    for (const b of this.bills) if (b.p && gone.has(b.p)) b.p = null;
  }

  private setSpeech(holder: { mesh: THREE.Group; speechSprite: THREE.Sprite | null; speechTimer: number }, text: string, duration: number, accent?: string): void {
    if (holder.speechSprite) {
      holder.mesh.remove(holder.speechSprite);
      holder.speechSprite.material.map?.dispose();
      holder.speechSprite.material.dispose();
    }
    const mat = new THREE.SpriteMaterial({ map: makeSpeechTexture(text, accent), transparent: true, depthWrite: false });
    const sprite = new THREE.Sprite(mat);
    sprite.position.set(0, 2.32, 0);
    sprite.scale.set(2.3, 0.72, 1);
    holder.mesh.add(sprite);
    // one right before the camera would fill the screen: it fades out over the last two metres
    sprite.onBeforeRender = (_r, _s, camera) => {
      const d = Math.hypot(camera.matrixWorld.elements[12] - sprite.matrixWorld.elements[12], camera.matrixWorld.elements[13] - sprite.matrixWorld.elements[13], camera.matrixWorld.elements[14] - sprite.matrixWorld.elements[14]);
      mat.opacity = Math.min(1, Math.max(0, (d - 1.8) / 1.4));
    };
    holder.speechSprite = sprite;
    holder.speechTimer = duration;
  }

  public tickSpeech(holder: { mesh: THREE.Group; speechSprite: THREE.Sprite | null; speechTimer: number }, dt: number): void {
    if (holder.speechTimer <= 0) return;
    holder.speechTimer -= dt;
    if (holder.speechTimer <= 0 && holder.speechSprite) {
      holder.mesh.remove(holder.speechSprite);
      holder.speechSprite.material.map?.dispose();
      holder.speechSprite.material.dispose();
      holder.speechSprite = null;
    }
  }

  public spawnPursuer(kind: 'ac' | 'cop', x: number, z: number): PursuerNPC {
    const built = buildHuman(40 + this.pursuerSeq, kind === 'ac' ? 'animal-control' : 'officer', 'none');
    built.group.position.set(x, 0, z);
    this.scene.add(built.group);
    const p: PursuerNPC = {
      ...built,
      id: this.pursuerSeq++,
      kind,
      mesh: built.group,
      speed: kind === 'ac' ? 6.0 : 6.7,
      walkPhase: 0,
      speechSprite: null,
      speechTimer: 0,
      shoutTimer: 1 + Math.random() * 2,
      way: { side: 0, keep: 0 },
    };
    this.pursuers.push(p);
    return p;
  }

  /** A one-off pedestrian (e.g. the driver Lou just yanked out of their car). */
  public spawnBystander(x: number, z: number, toX: number, toZ: number, line: string, knockDir?: [number, number]): TouristNPC {
    const idx = this.tourists.length;
    const built = buildHuman(idx + 77, 'tourist', 'none');
    built.group.position.set(x, 0, z);
    this.scene.add(built.group);
    const t: TouristNPC = {
      ...built,
      id: idx,
      mesh: built.group,
      waypoints: [new THREE.Vector3(toX, 0, toZ), new THREE.Vector3(toX + 6, 0, toZ + 6)],
      wpIndex: 0,
      speed: 2.6,
      pauseTimer: 0,
      begCooldown: 30,
      reactCooldown: 20,
      hasCig: false,
      hasCamera: false,
      holdsDrink: false,
      cigStolen: false,
      speechSprite: null,
      speechTimer: 0,
      walkPhase: 0,
      lookAtCat: 0,
    };
    this.tourists.push(t);
    if (knockDir) this.knockdown(t, knockDir[0], knockDir[1], 3.5);
    this.setSpeech(t, line, 3.2, '#ff8a3d');
    return t;
  }

  /**
   * PR check only (`__game.resetSim`): note where everyone stands and what they are doing once the game is up (nothing
   * has moved yet); the function it returns puts them all back, and drops whoever was added or chasing since.
   */
  public captureHome(): () => void {
    const people: Array<TouristNPC | PerformerNPC | GuardNPC> = [...this.tourists, ...this.performers, ...this.guards];
    const homes = people.map((n) => {
      const scalars: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(n)) if (typeof v !== 'function') scalars[k] = v; // numbers, flags and the references (knock, speechSprite, cigMesh...) as they stand
      // every bone and attachment as it stands now: the walk, idle and sit poses ease from the last pose, so a view must start them all at rest
      const nodes: Array<{ o: THREE.Object3D; p: THREE.Vector3; q: THREE.Quaternion; s: THREE.Vector3; v: boolean }> = [];
      n.mesh.traverse((o) => nodes.push({ o, p: o.position.clone(), q: o.quaternion.clone(), s: o.scale.clone(), v: o.visible }));
      return { n, scalars, nodes, keys: new Set(Object.keys(n)), pos: n.mesh.position.clone(), ry: n.mesh.rotation.y };
    });
    const known = new Set<unknown>(people);
    return () => {
      for (const p of [...this.pursuers]) this.removePursuer(p);
      for (const list of [this.tourists, this.performers, this.guards] as Array<Array<TouristNPC | PerformerNPC | GuardNPC>>) {
        for (let i = list.length - 1; i >= 0; i--) {
          if (known.has(list[i])) continue;
          this.scene.remove(list[i].mesh); // a bystander added since
          list.splice(i, 1);
        }
      }
      for (const h of homes) {
        const holder = h.n;
        if (holder.speechSprite) {
          holder.mesh.remove(holder.speechSprite);
          holder.speechSprite.material.map?.dispose();
          holder.speechSprite.material.dispose();
          holder.speechSprite = null;
        }
        const rec = h.n as unknown as Record<string, unknown>;
        for (const k of Object.keys(rec)) if (!h.keys.has(k)) delete rec[k];
        Object.assign(rec, h.scalars);
        h.n.mesh.position.copy(h.pos);
        h.n.mesh.rotation.set(0, h.ry, 0);
        for (const nd of h.nodes) {
          nd.o.position.copy(nd.p);
          nd.o.quaternion.copy(nd.q);
          nd.o.scale.copy(nd.s);
          nd.o.visible = nd.v;
        }
      }
      this.hold = false;
    };
  }

  public removePursuer(p: PursuerNPC): void {
    this.scene.remove(p.mesh);
    const i = this.pursuers.indexOf(p);
    if (i >= 0) this.pursuers.splice(i, 1);
  }

  /** What those who are after him run round, and how high the ground is there (main.ts); null while he is indoors: they know the back way in. */
  footing: { solid: (x: number, y: number, z: number) => boolean; ground: (x: number, z: number, y: number) => number } | null = null;
  private readonly step = { x: 0, z: 0 };
  /** Move pursuers toward the cat (or its last known spot). Returns the pursuer that caught it, if any. */
  public updatePursuers(dt: number, target: THREE.Vector3, chasing: boolean, canCatch: boolean): PursuerNPC | null {
    let caught: PursuerNPC | null = null;
    for (const p of this.pursuers) {
      this.tickSpeech(p, dt);
      if (this.tickKnock(p, dt)) continue;
      tmpV.copy(target).sub(p.mesh.position);
      tmpV.y = 0;
      const d = tmpV.length();
      if (this.hold && chasing && d < HOLD_DIST) {
        this.standOff(p, tmpV);
        continue;
      }
      if (canCatch && chasing && d < 0.95) caught = p;
      if (d < 0.6) continue;
      tmpV.normalize();
      const speed = chasing ? p.speed : 2.4;
      const at = p.mesh.position;
      const f = this.footing;
      if (f) {
        if (!wayRound(p.way, dt, at.x, at.y, at.z, tmpV.x, tmpV.z, f.solid, this.step)) [this.step.x, this.step.z] = [tmpV.x, tmpV.z]; // (shut in: over whatever it is)
        at.x += this.step.x * speed * dt;
        at.z += this.step.z * speed * dt;
        at.y += Math.max(-6 * dt, Math.min(6 * dt, f.ground(at.x, at.z, at.y) - at.y));
        p.mesh.rotation.y = Math.atan2(this.step.x, this.step.z);
      } else {
        at.addScaledVector(tmpV, speed * dt);
        at.y += Math.max(-6 * dt, Math.min(6 * dt, (d < 9 ? target.y : 0) - at.y));
        p.mesh.rotation.y = Math.atan2(tmpV.x, tmpV.z);
      }
      p.walkPhase += dt * (chasing ? 11 : 7);
      poseRig(p, p.walkPhase, chasing ? 1.9 : 1.05, p.kind !== 'ac');
      if (p.kind === 'ac') p.rightArm.rotation.x = -1.1;
      p.shoutTimer -= dt;
      if (chasing && p.shoutTimer <= 0 && d < 30) {
        p.shoutTimer = 5 + Math.random() * 4;
        const lines = PURSUER_LINES[p.kind];
        this.setSpeech(p, lines[Math.floor(Math.random() * lines.length)], 2.4, p.kind === 'ac' ? '#9fd46a' : '#5a8cff');
      }
    }
    return caught;
  }

  /** A chaser waiting at arm's length while Lou's on his phone: stands square to him, arms out, feet planted. */
  private standOff(npc: Rig & { mesh: THREE.Group }, toCat: THREE.Vector3): void {
    npc.mesh.rotation.y = Math.atan2(toCat.x, toCat.z);
    npc.leftLeg.rotation.x = 0;
    npc.rightLeg.rotation.x = 0;
    npc.leftArm.rotation.x = -0.5;
    npc.rightArm.rotation.x = -0.9;
  }

  /** Everyone on foot the cat can bowl over. */
  public allPeople(): Array<TouristNPC | PerformerNPC | GuardNPC | PursuerNPC> {
    return [...this.tourists, ...this.performers, ...this.guards, ...this.pursuers];
  }

  /** Knock someone over, pushed away along (dx, dz). */
  public knockdown(npc: Rig & { mesh: THREE.Group }, dx: number, dz: number, power: number): void {
    const len = Math.hypot(dx, dz) || 1;
    dx /= len;
    dz /= len;
    // four in ten go down forward onto hands and knees, the rest on their back (as the sidewalk crowd's shader does)
    const fwd = Math.random() < 0.4;
    npc.mesh.rotation.y = fwd ? Math.atan2(dx, dz) : Math.atan2(-dx, -dz);
    npc.knock = { t: 0, vx: dx * power, vz: dz * power, yaw: npc.mesh.rotation.y, y0: Math.max(0, npc.mesh.position.y), fwd };
  }

  public say(npc: { mesh: THREE.Group; speechSprite: THREE.Sprite | null; speechTimer: number }, text: string, duration = 2.6, accent?: string): void {
    this.setSpeech(npc, text, duration, accent);
  }

  /**
   * Returns true while the person is down (callers skip their normal behaviour). The fall bends at the hips and knees
   * (on their back with knees up, or onto hands and knees), they lie a moment, then sit up or push up and stand:
   * the same timeline as the crowd shader's pose 20 (humanKit.ts).
   */
  public tickKnock(npc: Rig & { mesh: THREE.Group }, dt: number): boolean {
    const k = npc.knock;
    if (!k) return false;
    k.t += dt;
    const m = npc.mesh;
    const t = k.t;
    if (t >= 4.0) {
      m.rotation.x = 0;
      m.position.y = k.y0 < 0.2 ? 0 : k.y0;
      npc.hips.rotation.set(0, 0, 0);
      npc.hips.position.set(0, HIPS_Y, 0);
      npc.spine.rotation.set(0, 0, 0);
      npc.head.rotation.set(0, 0, 0);
      npc.knock = null;
      return false;
    }
    const sm = (a: number, b: number, x: number) => {
      const u = Math.min(1, Math.max(0, (x - a) / (b - a)));
      return u * u * (3 - 2 * u);
    };
    const mix = (a: number, b: number, u: number) => a + (b - a) * u;
    const fall = sm(0, 0.4, t);
    const gu = sm(2.9, 4.0, t);
    const s1 = sm(0, 0.5, gu);
    const s2 = sm(0.45, 1, gu);
    const lie = fall * (1 - s2);
    const flail = Math.sin(t * 17) * (1 - sm(0.3, 0.9, t));
    const up = sm(0, 0.14, t) * (1 - sm(0.3, 0.55, t));
    let pitch: number;
    let pelvis: number;
    let legT: number;
    let legK: number;
    let armX: number;
    let armZ: number;
    if (!k.fwd) {
      pitch = mix(-1.5, -0.2, s1) * lie;
      pelvis = mix(mix(0.96, mix(0.14, 0.2, s1), fall), 0.96, s2);
      legT = mix(-1.0, -1.9, s1);
      legK = mix(1.65, 2.0, s1);
      armX = mix(-0.5, 0.5, s1);
      armZ = mix(1.0, 0.25, s1);
    } else {
      pitch = mix(1.25, 0.45, s1) * lie;
      pelvis = mix(mix(0.96, mix(0.47, 0.62, s1), fall), 0.96, s2);
      legT = -pitch;
      legK = 1.5;
      armX = -pitch;
      armZ = 0.14;
    }
    m.rotation.y = k.yaw;
    m.rotation.x = pitch;
    m.position.x += k.vx * dt;
    m.position.z += k.vz * dt;
    const damp = Math.max(0, 1 - dt * 3.5);
    k.vx *= damp;
    k.vz *= damp;
    // the hop as they go: up a little, then the pelvis down to the ground
    m.position.y = k.y0 + pelvis - 0.96 * Math.cos(pitch) + (t < 0.3 ? Math.sin((t / 0.3) * Math.PI) * 0.18 : 0);
    npc.hips.rotation.set(0, 0, 0);
    npc.hips.position.set(0, HIPS_Y, 0);
    npc.spine.rotation.set(0, 0, 0);
    npc.head.rotation.set(k.fwd ? -pitch * 0.85 * lie : -0.3 * lie, 0, 0);
    npc.leftLeg.rotation.set(mix(0, legT + 0.3 * flail * (1 - fall), lie), 0, 0);
    npc.rightLeg.rotation.set(mix(0, legT - 0.3 * flail * (1 - fall), lie), 0, 0);
    npc.leftShin.rotation.x = npc.rightShin.rotation.x = mix(0.2, legK, lie);
    npc.leftArm.rotation.set(mix(0, mix(armX, -2.0 + flail * 0.7, up), lie), 0, mix(0.07, armZ + 0.25 * up, lie));
    npc.rightArm.rotation.set(mix(0, mix(armX, -2.0 - flail * 0.7, up), lie), 0, -mix(0.07, armZ + 0.25 * up, lie));
    npc.leftFore.rotation.x = npc.rightFore.rotation.x = mix(-0.15, -0.35, lie);
    return true;
  }

  public showTouristSpeech(tourist: TouristNPC, text: string, duration = 3.0): void {
    this.setSpeech(tourist, text, duration);
  }

  /** Bills float into the act's bucket from the street side (the passers-by tipping; also how a tip shows when Lou works the crowd). */
  public tipPerformer(p: PerformerNPC, n = 1): void {
    if (!p.tipMesh || !p.tipMouth) return;
    for (let k = 0; k < n; k++) {
      let b = this.bills.find((x) => x.t >= 1 && !x.m.visible);
      if (!b) {
        if (this.bills.length >= 6) return;
        const m = new THREE.Mesh(billGeo, billMaterial());
        m.visible = false;
        this.scene.add(m);
        this.bills.push((b = { m, p: null, t: 1, from: new THREE.Vector3(), to: new THREE.Vector3(), spin: 0 }));
      }
      p.mesh.updateWorldMatrix(true, false);
      b.to.copy(p.tipMouth).applyMatrix4(p.mesh.matrixWorld);
      // from a passer-by's hand: out on the street side (the act faces its audience), a little to the side, about waist height
      const a = (Math.random() - 0.5) * 1.4;
      const r = 1.5 + Math.random() * 1.1;
      tmpV.set(Math.sin(a) * r, 0, Math.cos(a) * r).applyQuaternion(p.mesh.quaternion);
      b.from.copy(p.mesh.position).add(tmpV);
      b.from.y = p.mesh.position.y + 1.05;
      b.p = p;
      b.t = 0 - k * 0.22;
      b.spin = (Math.random() - 0.5) * 9;
      b.m.visible = false;
    }
  }

  public showPerformerSpeech(p: PerformerNPC, text: string, duration = 3.0): void {
    this.setSpeech(p, text, duration, '#ff7ac8');
  }

  public nearestPerformer(pos: THREE.Vector3, maxDist: number): PerformerNPC | null {
    let best: PerformerNPC | null = null;
    let bestD = maxDist;
    for (const p of this.performers) {
      const d = p.mesh.position.distanceTo(pos);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    return best;
  }

  /** Tourists near a big vape cloud react. Returns how many cheered and the tips they threw. */
  public reactToCloud(origin: THREE.Vector3, tipMult: number): { cheers: number; tips: number; coughs: number } {
    let cheers = 0;
    let tips = 0;
    let coughs = 0;
    for (const t of this.tourists) {
      if (t.reactCooldown > 0) continue;
      const d = t.mesh.position.distanceTo(origin);
      if (d > 7.5) continue;
      t.reactCooldown = 14;
      t.lookAtCat = 2.5;
      const roll = Math.random();
      if (roll < 0.42 + Math.min(0.25, tipMult * 0.05)) {
        const tip = Math.round((2 + Math.floor(Math.random() * 6)) * tipMult);
        tips += tip;
        cheers += 1;
        this.setSpeech(t, ['Sick clouds!! +$' + tip, 'Do an O-ring! +$' + tip, 'Cloud chaser kitty! +$' + tip][Math.floor(Math.random() * 3)], 2.8);
      } else if (roll < 0.8) {
        coughs += 1;
        this.setSpeech(t, ['*cough* Ugh, kitty!', 'Not in my face!', 'Is that… cotton candy?'][Math.floor(Math.random() * 3)], 2.4);
      } else {
        this.setSpeech(t, 'Filming this for my story', 2.4);
      }
    }
    return { cheers, tips, coughs };
  }

  /** Tourists near a dancing cat film it, cheer, and sometimes tip. Elvises take it personally. */
  public reactToDance(origin: THREE.Vector3, tipMult: number): { cheers: number; tips: number } {
    let cheers = 0;
    let tips = 0;
    for (const t of this.tourists) {
      if (t.reactCooldown > 0 || t.knock) continue;
      if (t.mesh.position.distanceTo(origin) > 9) continue;
      t.reactCooldown = 18;
      t.lookAtCat = 3.2;
      if (Math.random() < 0.38 + Math.min(0.2, tipMult * 0.04)) {
        const tip = Math.max(1, Math.round((1 + Math.floor(Math.random() * 5)) * tipMult));
        tips += tip;
        cheers += 1;
        this.setSpeech(t, [`IT'S DANCING +$${tip}`, `Get it, kitty! +$${tip}`, `Main character energy +$${tip}`, `Vegas has everything +$${tip}`][Math.floor(Math.random() * 4)], 2.8);
      } else {
        this.setSpeech(t, ['📱 recording', 'Is this a show?', 'Somebody call Cirque', 'He has better moves than my husband'][Math.floor(Math.random() * 4)], 2.4);
      }
    }
    for (const p of this.performers) {
      if (p.mesh.position.distanceTo(origin) < 10 && Math.random() < 0.6) this.say(p, 'Thank you. Thank you very much.', 2.6);
    }
    return { cheers, tips };
  }

  /** Guards in the casino the cat is standing in, who can see it, start chasing. */
  public alertGuards(catPos: THREE.Vector3, radius: number): GuardNPC[] {
    const alerted: GuardNPC[] = [];
    for (const g of this.guards) {
      const z = g.zone;
      if (catPos.x < z.minX || catPos.x > z.maxX || catPos.z < z.minZ || catPos.z > z.maxZ) continue;
      if (g.mesh.position.distanceTo(catPos) > radius) continue;
      if (g.mode !== 'chase') {
        g.mode = 'chase';
        g.lostTimer = 0;
        this.setSpeech(g, ['HEY! Stop that cat!', 'Security! Freeze, kitty!', 'You can’t swipe in here!'][g.id % 3], 2.6, '#ff4d4d');
      }
      alerted.push(g);
    }
    return alerted;
  }

  public anyChasing(): boolean {
    return this.guards.some((g) => g.mode === 'chase');
  }

  /** How close the nearest chasing guard is, 0 (far) → 1 (on you). */
  public heat(catPos: THREE.Vector3): number {
    let h = 0;
    for (const g of this.guards) {
      if (g.mode !== 'chase') continue;
      const d = g.mesh.position.distanceTo(catPos);
      h = Math.max(h, THREE.MathUtils.clamp(1 - (d - 1) / 16, 0.15, 1));
    }
    return h;
  }

  public update(
    dt: number,
    elapsed: number,
    catPos: THREE.Vector3,
    events: { onCaught: (g: GuardNPC) => void; onEscaped: (g: GuardNPC) => void }
  ): void {
    for (const t of this.tourists) {
      if (t.begCooldown > 0) t.begCooldown = Math.max(0, t.begCooldown - dt);
      if (t.reactCooldown > 0) t.reactCooldown = Math.max(0, t.reactCooldown - dt);
      this.tickSpeech(t, dt);
      if (this.tickKnock(t, dt)) continue;

      const far = t.mesh.position.distanceToSquared(catPos) > 110 * 110;
      t.mesh.visible = !far;

      if (t.lookAtCat > 0) {
        t.lookAtCat -= dt;
        tmpV.copy(catPos).sub(t.mesh.position);
        t.mesh.rotation.y = Math.atan2(tmpV.x, tmpV.z);
        if (!far) idleRig(t, elapsed, t.id, dt);
        continue;
      }

      if (t.pauseTimer > 0) {
        t.pauseTimer -= dt;
        if (!far) idleRig(t, elapsed, t.id, dt);
        t.head.rotation.y = Math.sin(elapsed * 2 + t.id) * 0.25;
        continue;
      }

      const target = t.waypoints[t.wpIndex];
      tmpV.copy(target).sub(t.mesh.position);
      tmpV.y = 0;
      const dist = tmpV.length();
      if (dist < 0.35) {
        t.mesh.position.y = target.y;
        t.wpIndex = (t.wpIndex + 1) % t.waypoints.length;
        if (t.id % 3 === 0) t.pauseTimer = 1.6 + (t.id % 4);
      } else {
        tmpV.normalize();
        t.mesh.position.addScaledVector(tmpV, t.speed * dt);
        t.mesh.rotation.y = Math.atan2(tmpV.x, tmpV.z);
        if (far) continue;
        t.walkPhase += dt * t.speed * 3.8;
        const holding = (t.hasCig && !t.cigStolen) || t.hasCamera || t.holdsDrink;
        poseRig(t, t.walkPhase, 0.6 + t.speed * 0.32, !holding);
        t.head.rotation.y *= 1 - Math.min(1, dt * 3);
        if (t.hasCig && !t.cigStolen) {
          // a drag every so often: the hand comes up to the mouth
          const drag = Math.max(0, Math.sin(elapsed * 1.1 + t.id));
          t.rightArm.rotation.set(-0.25 - drag * 0.35, 0, -0.1);
          t.rightFore.rotation.x = -0.9 - drag * 1.05;
        } else if (t.hasCamera) {
          t.rightArm.rotation.set(-0.3, 0, -0.05);
          t.rightFore.rotation.x = -1.2;
        } else if (t.holdsDrink) {
          t.rightArm.rotation.set(-0.3, 0, -0.07);
          t.rightFore.rotation.x = -1.05;
        }
        t.mesh.position.y = target.y;
      }
    }

    for (const p of this.performers) {
      if (p.begCooldown > 0) p.begCooldown = Math.max(0, p.begCooldown - dt);
      this.tickSpeech(p, dt);
      if (this.tickKnock(p, dt)) continue;
      const near = p.mesh.position.distanceToSquared(catPos) < 90 * 90;
      p.mesh.visible = near;
      if (!near) continue;
      setNpcClock(elapsed);
      if (p.kind !== 'statue' && p.kind !== 'robot' && p.kind !== 'drummer') idleRig(p, elapsed * 1.4, p.id + 5, dt);
      p.tipTimer -= dt;
      if (p.tipTimer <= 0) {
        p.tipTimer = 7 + Math.random() * 11;
        if (p.mesh.position.distanceToSquared(catPos) < 30 * 30) this.tipPerformer(p);
      }
      actRig(p.kind, p, elapsed, p.id);
      if (p.thanks > 0) {
        p.thanks = Math.max(0, p.thanks - dt * 1.4);
        const k = Math.sin((1 - p.thanks) * Math.PI);
        if (p.kind === 'elvis') p.leftArm.rotation.set(-0.5 * k, 0, 0.35 * k + 0.07); // a hand to the heart
        if (p.kind !== 'drummer') p.head.rotation.x += 0.38 * k; // a nod of thanks
        if (p.kind === 'statue') p.leftArm.rotation.z = 0.12 + 0.5 * k; // the one flicker of life
      }
      if (p.tipMesh && p.kind !== 'drummer') {
        const s = 1 + 0.07 * Math.max(0, Math.sin(Math.min(1, p.thanks * 1.6) * Math.PI));
        p.tipMesh.scale.set(s, 1 / s ** 0.5, s);
      }
      p.chatterTimer -= dt;
      if (p.chatterTimer <= 0 && p.mesh.position.distanceTo(catPos) < 26) {
        p.chatterTimer = 9 + Math.random() * 8;
        const lines = PERFORMER_LINES[p.kind];
        this.setSpeech(p, lines[Math.floor(Math.random() * lines.length)], 2.8, '#ff7ac8');
      }
    }

    for (const b of this.bills) {
      if (b.t >= 1 || !b.p) {
        b.m.visible = false;
        continue;
      }
      b.t += dt / 0.75;
      if (b.t < 0) continue;
      if (b.t >= 1) {
        b.m.visible = false;
        b.p.thanks = 1;
        continue;
      }
      const u = b.t;
      b.m.visible = b.p.mesh.visible;
      b.m.position.lerpVectors(b.from, b.to, u);
      b.m.position.y += Math.sin(u * Math.PI) * 0.45; // a little toss
      b.m.rotation.set(u * b.spin * 0.5, u * b.spin, u * b.spin * 0.7);
    }

    for (const g of this.guards) {
      this.tickSpeech(g, dt);
      if (this.tickKnock(g, dt)) continue;
      const z = g.zone;
      const catInZone = catPos.x > z.minX - 2 && catPos.x < z.maxX + 2 && catPos.z > z.minZ - 2 && catPos.z < z.maxZ + 2;
      let speed = 2.2;
      let target: THREE.Vector3;

      if (g.mode === 'chase') {
        speed = 5.9; // faster than a prowl (5.2), slower than a sprint (9)
        target = catPos;
        const d = g.mesh.position.distanceTo(catPos);
        if (this.hold && d < HOLD_DIST) {
          g.lostTimer = 0;
          this.standOff(g, tmpV.copy(catPos).sub(g.mesh.position));
          continue;
        }
        if (d < 0.95) {
          g.mode = 'return';
          events.onCaught(g);
        } else if (!catInZone || d > 20) {
          g.lostTimer += dt;
          if (g.lostTimer > (catInZone ? 2.5 : 0.8)) {
            g.mode = 'return';
            this.setSpeech(g, 'Lost the cat… back to my post.', 2.2);
            events.onEscaped(g);
          }
        } else {
          g.lostTimer = 0;
        }
      } else if (g.mode === 'return') {
        target = g.waypoints[g.wpIndex];
        if (g.mesh.position.distanceTo(target) < 0.6) g.mode = 'patrol';
      } else {
        target = g.waypoints[g.wpIndex];
      }

      if (g.flashMat) {
        g.flashMat.color.setHex(g.mode === 'chase' ? chaseBeamColor(elapsed) : 0xffe69c);
        g.flashMat.userData.bright = g.mode === 'chase' ? 0.34 : 0.2;
      }

      tmpV.copy(target).sub(g.mesh.position);
      tmpV.y = 0;
      if (g.mode === 'patrol' && tmpV.length() < 0.4) {
        g.wpIndex = (g.wpIndex + 1) % g.waypoints.length;
        continue;
      }
      if (tmpV.lengthSq() < 1e-4) continue;
      tmpV.normalize();
      g.mesh.position.addScaledVector(tmpV, speed * dt);
      g.mesh.rotation.y = Math.atan2(tmpV.x, tmpV.z);
      g.walkPhase += dt * (g.mode === 'chase' ? 11 : 6.2);
      poseRig(g, g.walkPhase, g.mode === 'chase' ? 1.85 : 0.95, false);
      // the torch hand: held out in front on patrol, pointed at the cat in a chase
      g.rightArm.rotation.set(g.mode === 'chase' ? -1.15 : -0.6, 0, -0.08);
      g.rightFore.rotation.x = g.mode === 'chase' ? -0.35 : -0.5;
    }
  }
}
