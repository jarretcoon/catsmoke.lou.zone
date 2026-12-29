import * as THREE from 'three';
import { SoundFX } from './audio';
import type { CosmeticId } from './state';
import { aviators, bandana, bowTie, coneOfShame, cowboyHat, diamondCollar, fedora, goldChain, lei, louCollar, topHat, truckerHat } from './cosmeticKit';
import { mat } from './world/props';

type Slot = 'eyes' | 'head' | 'neck' | 'chest' | 'collar';

export interface CosmeticDef {
  id: CosmeticId;
  name: string;
  blurb: string;
  price: number;
  swag: number;
  slot: Slot;
  bone: 'Head' | 'Neck';
  shop?: 'boutique' | 'abc';
}

export const COSMETICS: CosmeticDef[] = [
  { id: 'bowtie', name: 'Velvet Bow Tie', blurb: 'Lounge-singer chic', price: 45, swag: 1, slot: 'neck', bone: 'Neck' },
  { id: 'aviators', name: 'Gold Aviators', blurb: 'Pool-party shades', price: 60, swag: 1, slot: 'eyes', bone: 'Head' },
  { id: 'fedora', name: 'Rat Pack Fedora', blurb: 'Very Sands, 1960', price: 120, swag: 2, slot: 'head', bone: 'Head' },
  { id: 'gold-chain', name: 'Dice Gold Chain', blurb: 'Snake eyes pendant', price: 250, swag: 2, slot: 'chest', bone: 'Neck' },
  { id: 'top-hat', name: 'Showman Top Hat', blurb: 'Headliner energy', price: 400, swag: 3, slot: 'head', bone: 'Head' },
  { id: 'diamond-collar', name: 'Diamond Collar', blurb: 'High-roller bling', price: 750, swag: 4, slot: 'collar', bone: 'Neck' },
  { id: 'trucker-hat', name: 'VEGAS Trucker Hat', blurb: 'ABC Stores special', price: 15, swag: 1, slot: 'head', bone: 'Head', shop: 'abc' },
  { id: 'lei', name: 'Shell Lei', blurb: 'Aloha from the Strip', price: 9, swag: 1, slot: 'neck', bone: 'Neck', shop: 'abc' },
  { id: 'cheap-shades', name: 'Neon Plastic Shades', blurb: '$10 of pure confidence', price: 10, swag: 1, slot: 'eyes', bone: 'Head', shop: 'abc' },
  { id: 'bandana', name: 'I ♥ VEGAS Bandana', blurb: 'Tourist chic', price: 12, swag: 1, slot: 'chest', bone: 'Neck', shop: 'abc' },
  { id: 'cowboy-hat', name: 'Rhinestone Cowboy Hat', blurb: 'LINQ Promenade: the Hat Loft or Category 10', price: 45, swag: 2, slot: 'head', bone: 'Head', shop: 'abc' },
];

export const cosmeticById = (id: CosmeticId) => COSMETICS.find((c) => c.id === id)!;

export function swagFor(equipped: CosmeticId[]): number {
  return equipped.reduce((sum, id) => sum + (cosmeticById(id)?.swag ?? 0), 0);
}

const gold = new THREE.MeshStandardMaterial({ color: 0xf2c14e, metalness: 0.95, roughness: 0.22 });
const black = new THREE.MeshStandardMaterial({ color: 0x111218, roughness: 0.55 });
const felt = new THREE.MeshStandardMaterial({ color: 0x2a2320, roughness: 0.85 });
const band = new THREE.MeshStandardMaterial({ color: 0x8a1c26, roughness: 0.6 });
const lens = new THREE.MeshStandardMaterial({ color: 0x3a1f08, roughness: 0.05, metalness: 0.9, transparent: true, opacity: 0.88 });
const velvet = new THREE.MeshStandardMaterial({ color: 0xb0122f, roughness: 0.7 });
const diamond = new THREE.MeshStandardMaterial({ color: 0xe8f6ff, roughness: 0.02, metalness: 0.3, emissive: 0x9fd8ff, emissiveIntensity: 0.6 });
const white = new THREE.MeshStandardMaterial({ color: 0xf6f3ec, roughness: 0.4 });

// All coordinates are in the cat GLB's model space (glTF: +Y up, cat faces +Z).
// Head center ≈ (0, 0.542, 0.262), the crown of the head y ≈ 0.645; eyes ≈ (±0.054, 0.553, 0.342); collar ring ≈ y 0.415 around z 0.218.
// The hats, neckerchief, bow tie, aviators, lei and diamond collar are shaped in cosmeticKit.ts (one or two meshes each).
function buildCosmetic(id: CosmeticId): THREE.Group {
  const g = new THREE.Group();
  g.name = `Cosmetic_${id}`;
  if (id === 'aviators') {
    g.add(aviators(gold, lens));
  } else if (id === 'fedora') {
    g.add(fedora());
  } else if (id === 'top-hat') {
    g.add(topHat(0xb0122f));
  } else if (id === 'bowtie') {
    g.add(bowTie(velvet));
  } else if (id === 'gold-chain') {
    g.add(goldChain(gold, white, band));
  } else if (id === 'cowboy-hat') {
    g.add(cowboyHat(mat(0xffffff, 1), diamond));
  } else if (id === 'trucker-hat') {
    g.add(truckerHat());
  } else if (id === 'cheap-shades') {
    const pink = mat(0xff3ea5, 0.3, 0, { emissive: 0xff3ea5, emissiveIntensity: 0.3 });
    const dark = mat(0x111111, 0.1, 0.4);
    const at = (m: THREE.Mesh, x: number, y: number, z: number) => {
      m.position.set(x, y, z);
      g.add(m);
    };
    for (const s of [-1, 1]) {
      at(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.012), dark), s * 0.054, 0.555, 0.378);
      at(new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.05, 0.008), pink), s * 0.054, 0.555, 0.372);
    }
    at(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.012, 0.01), pink), 0, 0.578, 0.375);
  } else if (id === 'lei') {
    g.add(lei());
  } else if (id === 'bandana') {
    g.add(bandana());
  } else if (id === 'diamond-collar') {
    g.add(diamondCollar(gold, diamond));
  }
  g.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true;
  });
  return g;
}

/** Owns the accessory meshes on the cat rig and keeps them in sync with the equipped list. */
export class CatWardrobe {
  private readonly items = new Map<CosmeticId, THREE.Group>();
  /** Lou's own collar, rebuilt to go all the way round (the model's band sank into the fur at the nape), and its tag (the model's own): put away while he wears anything at the neck, so the two never overlap. */
  private readonly ownCollar: THREE.Object3D[] = [];
  /** The vet's plastic cone: over everything he wears, and what is on his chest stays off as long. */
  private readonly shame = coneOfShame();
  private worn: CosmeticId[] = [];

  constructor(model: THREE.Object3D) {
    model.updateMatrixWorld(true);
    const oldBand = model.getObjectByName('Collar');
    const tag = model.getObjectByName('CollarTag') as THREE.Mesh | undefined;
    const neckBone = model.getObjectByName('Neck');
    if (oldBand && neckBone) {
      const bandMat = ((oldBand.children[0] as THREE.Mesh | undefined)?.material as THREE.MeshStandardMaterial | undefined)?.color;
      const collar = louCollar((tag?.material as THREE.Material | undefined) ?? new THREE.MeshStandardMaterial({ color: 0xedbd4d, metalness: 0.95, roughness: 0.22 }), bandMat ? bandMat.getHex() : undefined);
      oldBand.visible = false;
      model.add(collar);
      model.updateMatrixWorld(true);
      neckBone.attach(collar);
      this.ownCollar.push(collar);
    }
    for (const n of ['CollarTag', 'CollarTagText']) {
      const o = model.getObjectByName(n);
      if (o) this.ownCollar.push(o);
    }
    const head = model.getObjectByName('Head');
    const neck = model.getObjectByName('Neck');
    for (const def of COSMETICS) {
      const obj = buildCosmetic(def.id);
      obj.visible = false;
      model.add(obj);
      model.updateMatrixWorld(true);
      const bone = def.bone === 'Head' ? head : neck;
      // attach() keeps the bind-pose world transform, so the item follows the bone afterwards.
      if (bone) bone.attach(obj);
      this.items.set(def.id, obj);
    }
    this.shame.visible = false;
    model.add(this.shame);
    model.updateMatrixWorld(true);
    (head ?? neck)?.attach(this.shame);
  }

  /** The cone goes on, or comes off. */
  cone(on: boolean): void {
    this.shame.visible = on;
    this.apply(this.worn);
  }

  apply(equipped: CosmeticId[]): void {
    this.worn = equipped;
    const cone = this.shame.visible;
    const inWay = (id: CosmeticId): boolean => cone && ['neck', 'chest', 'collar'].includes(cosmeticById(id)?.slot);
    for (const [id, obj] of this.items) obj.visible = equipped.includes(id) && !inWay(id);
    const atNeck = equipped.some((id) => {
      const slot = cosmeticById(id)?.slot;
      return slot === 'neck' || slot === 'chest' || slot === 'collar';
    });
    for (const o of this.ownCollar) o.visible = !atNeck || cone;
  }
}

export interface BoutiqueCallbacks {
  getCash: () => number;
  setCash: (n: number) => void;
  getOwned: () => CosmeticId[];
  getEquipped: () => CosmeticId[];
  setOwnedEquipped: (owned: CosmeticId[], equipped: CosmeticId[]) => void;
  onOutcome: (msg: string) => void;
}

export class BoutiqueController {
  private readonly dialog = document.getElementById('boutique-dialog') as HTMLDialogElement;
  private readonly grid = document.getElementById('boutique-grid') as HTMLElement;
  private readonly bank = document.getElementById('boutique-bank') as HTMLElement;
  private readonly result = document.getElementById('boutique-result') as HTMLElement;

  constructor(private readonly sfx: SoundFX, private readonly cb: BoutiqueCallbacks) {}

  isOpen(): boolean {
    return this.dialog.open;
  }

  open(): void {
    this.result.textContent = 'More swag = bigger tips from tourists. Hats and shades also impress the VIP host.';
    this.render();
    if (!this.dialog.open) this.dialog.showModal();
  }

  private render(): void {
    this.bank.textContent = `$${this.cb.getCash()}`;
    const owned = this.cb.getOwned();
    const equipped = this.cb.getEquipped();
    this.grid.replaceChildren(
      ...COSMETICS.filter((def) => def.shop !== 'abc' || this.cb.getOwned().includes(def.id)).map((def) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'abc-card';
        const isOwned = owned.includes(def.id);
        const isOn = equipped.includes(def.id);
        if (isOn) btn.classList.add('abc-card--highlight');
        const title = document.createElement('strong');
        title.textContent = def.name;
        const blurb = document.createElement('span');
        blurb.textContent = `${def.blurb} • +${def.swag} Swag`;
        const price = document.createElement('em');
        price.textContent = isOwned ? (isOn ? 'Wearing — tap to remove' : 'Owned — tap to wear') : `$${def.price}`;
        btn.append(title, blurb, price);
        btn.addEventListener('click', () => this.choose(def));
        return btn;
      })
    );
  }

  private choose(def: CosmeticDef): void {
    const owned = [...this.cb.getOwned()];
    let equipped = [...this.cb.getEquipped()];
    if (!owned.includes(def.id)) {
      const cash = this.cb.getCash();
      if (cash < def.price) {
        this.sfx.playBusted();
        this.result.textContent = `The ${def.name} is $${def.price}. Come back with more cash, kitty.`;
        return;
      }
      this.cb.setCash(cash - def.price);
      owned.push(def.id);
      this.sfx.playCash();
      this.cb.onOutcome(`Bought the ${def.name}!`);
    }
    if (equipped.includes(def.id)) {
      equipped = equipped.filter((id) => id !== def.id);
      this.result.textContent = `Took off the ${def.name}.`;
    } else {
      // One item per slot (fedora OR top hat).
      equipped = equipped.filter((id) => cosmeticById(id).slot !== def.slot);
      equipped.push(def.id);
      this.result.textContent = `Looking sharp in the ${def.name}. Swag ${swagFor(equipped)}.`;
    }
    this.cb.setOwnedEquipped(owned, equipped);
    this.render();
  }
}
