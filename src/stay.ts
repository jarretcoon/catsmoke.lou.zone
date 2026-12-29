import type * as THREE from 'three';
import { addNights, holds, inRoom, roomHolding, roomOf, roomsAt, type HotelRoom, type RoomKey } from './hotelRooms.ts';
import { homeOf, homesAt, type Home } from './homes.ts';
import { pay } from './bank.ts';
import type { GameState } from './state';

/** Lou's stay in a hotel, or in a home of his own (gameplay/homes.ts): the key he pays for, the way up to the room and down again, and a night's sleep in it. Where the rooms are: gameplay/hotelRooms.ts. */
export interface StayGame {
  state(): GameState;
  cat(): THREE.Vector3;
  /** Puts him down here, standing. */
  place(x: number, y: number, z: number, yaw: number): void;
  /** Loads a room, and answers when it stands. */
  load(id: string): Promise<unknown>;
  loaded(id: string): boolean;
  /** On to the bed beside him, stretched out; he stays there till he moves. */
  lie(): void;
  /** Dark, `then` while it is, light again. */
  fade(then: () => void | Promise<unknown>): Promise<void>;
  /** He slept: what time it is after that. */
  slept(): string;
  toast(msg: string, ms?: number): void;
  sound(kind: 'cash' | 'no' | 'tap'): void;
  hud(): void;
  save(): void;
}

export class Stay {
  /** The room he is in, or on the way to. */
  private at: HotelRoom | null = null;
  private moving = false;
  private look = 0;
  private readonly g: StayGame;
  constructor(g: StayGame) {
    this.g = g;
  }

  offers = (catalog: string): HotelRoom[] => roomsAt(catalog);
  keys = (): readonly RoomKey[] => this.g.state().rooms;
  homes = (label: string, catalog?: string): Home[] => homesAt(label, catalog);
  has = (id: string): boolean => this.g.state().homes.includes(id) || holds(this.keys(), id, Date.now());

  /** Pays for nights. Null when he can, or why not. */
  rent(id: string, nights: number): string | null {
    const S = this.g.state(), r = roomOf(id);
    if (!r) return 'There is no such room.';
    const left = pay(S.bank, S.cash, r.price * nights, r.hotel);
    if (left === null) return 'Not enough for that.';
    S.cash = left;
    S.rooms = addNights(S.rooms, id, nights, Date.now());
    this.g.hud();
    this.g.save();
    return null;
  }

  /** The elevator, up. */
  async up(id: string): Promise<void> {
    const r = roomOf(id);
    if (!r || this.moving || !this.has(id)) return;
    this.moving = true;
    try {
      await this.g.fade(async () => {
        await this.g.load(id);
        this.at = r;
        const [x, z] = inRoom(r, -(r.w / 2 - 0.97), r.d - 1.5);
        // (the way he looks is out of the window)
        this.g.place(x, r.floor + 0.1, z, (r.looks * Math.PI) / 2);
      });
      this.g.toast(`${r.hotel}, ${r.name}. ${r.say}`, 5200);
    } catch {
      this.g.toast('The elevator is stuck. Try again in a moment.');
    } finally {
      this.moving = false;
    }
  }

  /** And down, out before the door. */
  async down(why = ''): Promise<void> {
    const r = this.at ?? this.here();
    if (!r || this.moving) return;
    this.moving = true;
    try {
      await this.g.fade(() => {
        this.at = null;
        this.g.place(r.out[0], 0.3, r.out[1], r.out[2]);
      });
      if (why) this.g.toast(why, 4200);
      this.g.save();
    } finally {
      this.moving = false;
    }
  }

  async sleep(): Promise<void> {
    if (this.moving) return;
    this.moving = true;
    try {
      let when = '';
      this.g.lie();
      await new Promise((o) => setTimeout(o, 1100)); // (he turns in, then the lights go out)
      await this.g.fade(() => {
        when = this.g.slept();
      });
      this.g.toast(when, 4200);
      this.g.save();
    } finally {
      this.moving = false;
    }
  }

  /** The room he is in, by its key. */
  room(): HotelRoom | null {
    return this.moving ? null : this.at;
  }

  private here(): HotelRoom | undefined {
    const p = this.g.cat();
    return roomHolding(p.x, p.y + 0.3, p.z);
  }
  /** A game saved up there goes on before the hotel's door. */
  outside(): readonly [number, number, number] | null {
    return (this.at ?? this.here())?.out ?? null;
  }

  /** Every frame he plays: a key that has run out ends the stay, and he who left it another way (a taxi home, the cell) is not up there any more. */
  tick(dt: number): void {
    if (!this.at || this.moving) return;
    this.look -= dt;
    if (this.look > 0) return;
    this.look = 1;
    if (!this.here()) {
      this.at = null;
      return;
    }
    if (!this.has(this.at.id)) void this.down(homeOf(this.at.id) ? 'It is somebody else’s now. The locks are new.' : 'Checkout time. Housekeeping has the room now.');
  }
}
