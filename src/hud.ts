/**
 * The on-screen HUD around the 3D view: no wall of buttons any more.
 *
 * Desktop: a small key-hint strip (clickable, hide with × or [K]), the context prompt with key chips, and a menu
 * (Esc or the Menu button) holding controls, goals, graphics, sound and Start Over. The game pauses while it's open.
 * Touch: the stick + Jump (main.ts), ONE context button that does whatever fits where Lou is (Ride near a ride,
 * Gamble / Shop / VIP near those, Beg near people, otherwise Smoke), and a menu button for everything else.
 *
 * Every action stays on its key exactly as before: the context button and the clickable hints just press that key.
 */
import { USE_LABELS, type UseKind } from './useKind.ts';
import { PadControls } from './gamepad';
import { getPadLayout, onPadMapChange, padChip, padGlyph, padLabel, setPadLayout } from './padMap';
import { reduceMotion } from './access';
import { guardTouchOpen } from './dialogGuard';
import { kbdHtml, sourceText } from './keymap';
import type { GraphicsQuality, QualityChoice } from './quality';

export interface HudContext {
  /** The context prompt main.ts shows ('' when none), e.g. "Press [F] — Cosmo Neon Slots". */
  prompt: string;
  /** What [F] does here (null: nothing). */
  use: UseKind | null;
  riding: boolean;
  /** At the controls of a helicopter or a plane. */
  flying?: boolean;
  /** Sitting on a bench, lounger or pool edge (a casual seat): the [G] button says "Get up", not "Hop off". */
  seated?: boolean;
  /** On a ride [C] can cut short. */
  skip?: boolean;
  driving: boolean;
  eating: boolean;
  vape: boolean;
  /** Lou owns the Neon Vape Mod (so cig <-> vape is on offer). */
  mod: boolean;
  /** The vape trick the Trick button does next ('' when not in vape mode). */
  trick: string;
}

export interface HudHooks {
  started(): boolean;
  context(): HudContext;
  /** Turn the camera (radians): the title screen slowly circles Lou. */
  orbit(dYaw: number, dPitch: number): void;
  graphics: GraphicsQuality;
  ambience: { readonly enabled: boolean; toggle(): boolean; setPaused(paused: boolean): void };
  sfx: { setPaused(paused: boolean): void };
}

const HINTS_KEY = 'smoking-cat-sim.keyhints';
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const menuEl = () => document.getElementById('controls-popover');
let clickInMenu = false;

/**
 * True while the menu is open, so main.ts holds Lou still and freezes the clock (anyDialogOpen / step).
 * Not during a click inside the menu itself, so its buttons (Time of day, Mode, actions) still go through.
 */
export function menuOpen(): boolean {
  return !clickInMenu && !!menuEl()?.matches(':popover-open');
}

function store(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* blocked storage: just don't remember */
  }
}
function load(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** Press a game key the way the keyboard does, so every button runs exactly the keyboard's code path. */
function pressKey(code: string, phase: 'down' | 'up' | 'tap' = 'tap'): void {
  const key = code.startsWith('Key') ? code.slice(3).toLowerCase() : code.startsWith('Digit') ? code.slice(5) : code;
  const init: KeyboardEventInit = { code, key, bubbles: true, cancelable: true };
  if (phase !== 'up') window.dispatchEvent(new KeyboardEvent('keydown', init));
  if (phase !== 'down') window.dispatchEvent(new KeyboardEvent('keyup', init));
}

interface Action {
  key: string;
  label: string;
  icon: string;
}

function fAction(c: HudContext): Action {
  const [label, icon] = USE_LABELS[c.use ?? 'gamble'];
  return { key: 'KeyF', label, icon };
}

function gAction(c: HudContext): Action {
  if (c.driving) return { key: 'KeyG', label: 'Bail', icon: '🚪' };
  if (c.eating) return { key: 'KeyG', label: 'Get up', icon: '🪑' };
  if (c.riding) return c.seated ? { key: 'KeyG', label: 'Get up', icon: '🪑' } : { key: 'KeyG', label: 'Hop off', icon: '👋' };
  if (/\b(sit|seat|stretch out|flop)\b/i.test(c.prompt)) return { key: 'KeyG', label: 'Sit', icon: '🪑' };
  return { key: 'KeyG', label: 'Ride', icon: '🎢' };
}

const smoke = (c: HudContext): Action => (c.vape ? { key: 'KeyE', label: 'Vape', icon: '💨' } : { key: 'KeyE', label: 'Smoke', icon: '🚬' });

function actionForKey(k: string, c: HudContext): Action {
  switch (k) {
    case 'F':
      return fAction(c);
    case 'G':
      return gAction(c);
    case 'B':
      return /photo|pose/i.test(c.prompt) ? { key: 'KeyB', label: 'Pose', icon: '📸' } : { key: 'KeyB', label: 'Beg', icon: '🙏' };
    case 'Q':
      return { key: 'KeyQ', label: 'Steal', icon: '🫳' };
    case 'X':
      return { key: 'KeyX', label: 'Dance', icon: '💃' };
    case 'H':
      return { key: 'KeyH', label: 'Honk', icon: '📯' };
    case 'V':
      return { key: 'KeyV', label: 'Switch', icon: '🔁' };
    default:
      return /[1-4]/.test(k) ? { key: `Digit${k}`, label: 'Trick', icon: '✨' } : smoke(c);
  }
}

/** The one most useful action where Lou is: the first key the prompt asks for, else get off what he's on, else smoke. */
function contextAction(c: HudContext): Action {
  if (c.driving || c.eating || c.riding) return gAction(c);
  const m = /\[([A-Z0-9])\]/.exec(c.prompt);
  return m ? actionForKey(m[1], c) : smoke(c);
}

const esc = (s: string) => s.replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]!);

export class Hud {
  private readonly root = $('game-root');
  private readonly touch = window.matchMedia('(pointer: coarse)').matches;
  private readonly menu = $('controls-popover');
  private readonly prompt = $('prompt-pill');
  private readonly promptView = $('prompt-view');
  private readonly hints = $('key-hints');
  private readonly padHints = $('pad-hints');
  private readonly ctxBtn = $<HTMLButtonElement>('hud-context');
  private readonly quick = $('touch-quick');
  private readonly title = $('title-screen');
  private hintsOn = load(HINTS_KEY) !== 'off';
  private padActive = false;
  /** The elements whose "[B]" hints are drawn as chips (decorateKeys). */
  private readonly decorated: HTMLElement[] = [];
  private ctx: HudContext = { prompt: '', use: null, riding: false, driving: false, eating: false, vape: false, mod: false, trick: '' };
  private ctxAction: Action | null = null;
  private heldKey: string | null = null;

  constructor(private readonly hooks: HudHooks) {
    this.root.classList.add(this.touch ? 'hud--touch' : 'hud--fine');
    this.adoptFloaters();
    this.trackTopHeight();
    this.setupTitle();
    this.setupMenu();
    this.setupHints();
    this.setupContextButton();
    this.setupQuickButtons();
    this.setupKeys();
    this.setupFocusAndVisibility();
    new PadControls({
      started: () => this.hooks.started(),
      driving: () => this.hooks.context().driving,
      flying: () => !!this.hooks.context().flying,
      orbit: (y, p) => this.hooks.orbit(y, p),
      openMenu: () => this.openMenu(),
      onActive: (on, layout) => {
        this.padActive = on;
        // the hint strip names the buttons by this controller's own labels (setPadLayout tells onPadMapChange below)
        if (layout && layout !== getPadLayout()) setPadLayout(layout);
        this.root.classList.toggle('input-pad', on);
        this.setHints(this.hintsOn);
        this.promptView.innerHTML = '';
        this.renderPrompt();
        this.redecorateKeys();
      },
    });
    // A button moved in Settings > Keys & display, or a different kind of pad: the strip and the prompts follow.
    onPadMapChange(() => {
      this.refreshPadHints();
      this.promptView.innerHTML = '';
      this.renderPrompt();
      this.redecorateKeys();
    });
    this.refreshPadHints();
    new MutationObserver(() => this.renderPrompt()).observe(this.prompt, { attributes: true, attributeFilter: ['hidden'], childList: true, characterData: true, subtree: true });
    this.decorateKeys($('toast-banner'));
    this.decorateKeys($('goal-tracker'));
    window.setInterval(() => this.refreshContext(), 200);
    this.refreshContext();
  }

  /** The controller strip: each chip shows the button that does its action now (the player can move them) in this pad's labels. */
  private refreshPadHints(): void {
    for (const b of this.padHints.querySelectorAll<HTMLElement>('b.pad')) {
      const code = b.closest<HTMLElement>('[data-pad]')?.dataset.pad;
      const chip = code ? padChip(code) : null;
      if (chip) {
        b.textContent = chip[0];
        b.className = `pad pad--${chip[1]}`;
        continue;
      }
      b.dataset.xb ??= b.textContent ?? '';
      b.textContent = padLabel(b.dataset.xb);
    }
  }

  // ---------------------------------------------------------------- layout
  /** The Degen score and wanted stars are made by chaos.ts; seat them in the HUD columns so nothing overlaps. */
  private adoptFloaters(): void {
    const left = this.root.querySelector('.hud-left');
    const mission = this.root.querySelector('.mission-hud');
    if (mission) left?.append(mission);
    const degen = this.root.querySelector('.degen-hud');
    if (degen) left?.append(degen);
    const wanted = this.root.querySelector('.wanted-hud');
    if (wanted) this.root.querySelector('.hud-right')?.append(wanted);
  }

  /** Toasts and the mission banner sit under the top HUD, however tall it wraps. */
  private trackTopHeight(): void {
    const top = this.root.querySelector<HTMLElement>('.hud-top');
    if (!top) return;
    const set = () => this.root.style.setProperty('--hud-top-h', `${Math.round(top.getBoundingClientRect().bottom)}px`);
    new ResizeObserver(set).observe(top);
    set();
  }

  // ---------------------------------------------------------------- title screen
  private setupTitle(): void {
    const newGame = $<HTMLButtonElement>('btn-new-game');
    const cont = $<HTMLButtonElement>('btn-continue');
    const primary = () => (!cont.hidden && !cont.disabled ? cont : !newGame.disabled ? newGame : null);
    let drift = 0;
    let last = 0;
    const spin = (t: number) => {
      if (!this.root.classList.contains('is-title')) return;
      requestAnimationFrame(spin);
      const dt = last ? Math.min(0.05, (t - last) / 1000) : 0;
      last = t;
      // A slow turn around Lou and the Welcome sign behind the title card (still when motion is reduced).
      const d = reduceMotion() ? 0 : dt * 0.07;
      drift += d;
      this.hooks.orbit(d, 0);
    };
    const sync = () => {
      const showing = !this.title.hidden;
      if (showing === this.root.classList.contains('is-title')) return;
      this.root.classList.toggle('is-title', showing);
      if (showing) {
        last = 0;
        requestAnimationFrame(spin);
      } else if (drift) {
        // Put the camera back where the game expects it (behind Lou on Continue).
        this.hooks.orbit(-drift, 0);
        drift = 0;
      }
    };
    new MutationObserver(sync).observe(this.title, { attributes: true, attributeFilter: ['hidden'] });
    this.root.classList.remove('is-title');
    sync();
    // Ready: focus the main button so Enter / Space start the game.
    new MutationObserver(() => {
      const p = primary();
      if (p && !this.title.hidden && document.activeElement === document.body) p.focus({ preventScroll: true });
      this.title.classList.toggle('is-ready', !!p);
    }).observe(newGame, { attributes: true, attributeFilter: ['disabled'] });
    window.addEventListener(
      'keydown',
      (e) => {
        if (this.title.hidden || !e.isTrusted || (e.code !== 'Enter' && e.code !== 'NumpadEnter') || document.querySelector('dialog[open]')) return;
        const p = primary();
        if (!p) return;
        // Tabbed to another button or link: Enter is for that one.
        const on = document.activeElement;
        if (on && on !== p && this.title.contains(on) && on.matches('a[href], button:not(:disabled)')) return;
        e.preventDefault();
        p.click();
      },
      true
    );
  }

  // ---------------------------------------------------------------- menu
  private setupMenu(): void {
    const seg = $('quality-seg');
    const ambBtn = $<HTMLButtonElement>('btn-ambience');
    const hintsBtn = $<HTMLButtonElement>('btn-hints');
    const fsBtn = $<HTMLButtonElement>('btn-fullscreen');
    const g = this.hooks.graphics;

    const renderQuality = () => {
      for (const b of seg.querySelectorAll<HTMLButtonElement>('button[data-quality]')) {
        const q = b.dataset.quality as QualityChoice;
        const on = g.choice === q;
        b.setAttribute('aria-pressed', String(on));
        if (q === 'auto') b.textContent = g.choice === 'auto' ? g.label : 'Auto';
      }
      seg.title = `Graphics: ${g.label}`;
    };
    seg.addEventListener('click', (e) => {
      const b = (e.target as Element).closest<HTMLButtonElement>('button[data-quality]');
      if (!b) return;
      g.choose(b.dataset.quality as QualityChoice);
    });
    g.onChange(renderQuality);

    const renderSettings = () => {
      renderQuality();
      ambBtn.innerHTML = `Background: ${this.hooks.ambience.enabled ? 'On' : 'Off'} <kbd>N</kbd>`;
      hintsBtn.innerHTML = `${this.hintsOn ? 'Shown' : 'Hidden'} <kbd>K</kbd>`;
      fsBtn.textContent = document.fullscreenElement ? 'Leave full screen' : 'Full screen';
    };
    ambBtn.addEventListener('click', () => {
      this.hooks.ambience.toggle();
      renderSettings();
    });
    hintsBtn.addEventListener('click', () => {
      this.setHints(!this.hintsOn);
      renderSettings();
    });
    if (!document.fullscreenEnabled) fsBtn.closest('.setting-row')?.setAttribute('hidden', '');
    fsBtn.addEventListener('click', () => {
      if (document.fullscreenElement) void document.exitFullscreen();
      else void document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => undefined);
    });
    document.addEventListener('fullscreenchange', renderSettings);

    // Clicks inside the menu go through to the game (menuOpen() is false during them); actions close it.
    this.menu.addEventListener('click', () => (clickInMenu = true), true);
    this.menu.addEventListener('click', (e) => {
      const b = (e.target as Element).closest<HTMLButtonElement>('button');
      if (b?.dataset.key) pressKey(b.dataset.key);
      clickInMenu = false;
      if (b?.hasAttribute('data-close')) this.menu.hidePopover();
    });
    window.addEventListener('click', () => (clickInMenu = false));

    this.menu.addEventListener('toggle', (e) => {
      const open = (e as ToggleEvent).newState === 'open';
      this.root.classList.toggle('is-menu', open);
      if (open) {
        renderSettings();
        this.releaseHeld();
        // Honk does nothing on foot, and Map size does nothing where the map has moved into Lou's phone (CSS): not offered.
        const honk = this.menu.querySelector<HTMLElement>('[data-key="KeyH"]');
        if (honk) honk.hidden = !this.hooks.context().driving;
      } else if (document.activeElement instanceof HTMLElement && document.activeElement !== document.body && !document.activeElement.closest('dialog[open]')) {
        // Closing hands focus back to the Menu button; Space (jump) would then click it open again.
        document.activeElement.blur();
      }
    });
    renderSettings();
  }

  openMenu(): void {
    if (!this.menu.matches(':popover-open')) this.menu.showPopover();
  }

  // ---------------------------------------------------------------- key hints (desktop)
  private setupHints(): void {
    this.setHints(this.hintsOn);
    this.hints.addEventListener('pointerdown', (e) => e.preventDefault()); // don't take focus from the game
    this.hints.addEventListener('click', (e) => {
      const b = (e.target as Element).closest<HTMLButtonElement>('button');
      if (!b) return;
      if (b.classList.contains('kh-close')) return this.setHints(false);
      if (b.hasAttribute('data-open-menu')) return this.openMenu();
      if (b.dataset.key) pressKey(b.dataset.key);
    });
  }

  private setHints(on: boolean): void {
    if (on !== this.hintsOn) store(HINTS_KEY, on ? 'on' : 'off');
    this.hintsOn = on;
    // With a controller in hand the strip shows its buttons instead of keys.
    this.hints.hidden = this.touch || !on || this.padActive;
    this.padHints.hidden = !on || !this.padActive;
  }

  // ---------------------------------------------------------------- context (touch button, prompt, hint highlight)
  private setupContextButton(): void {
    if (!this.touch) return;
    this.ctxBtn.hidden = false;
    // Hold works like holding the key: E held charges a vape rip.
    this.ctxBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      const a = this.ctxAction;
      if (!a || !this.hooks.started()) return;
      this.ctxBtn.setPointerCapture(e.pointerId);
      this.ctxBtn.classList.add('is-down');
      if (a.key === 'KeyE') {
        this.heldKey = a.key;
        pressKey(a.key, 'down');
      } else pressKey(a.key);
    });
    const up = () => {
      this.ctxBtn.classList.remove('is-down');
      this.releaseHeld();
    };
    this.ctxBtn.addEventListener('pointerup', up);
    this.ctxBtn.addEventListener('pointercancel', up);
    this.ctxBtn.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  /**
   * Touch: the few things the big button is not showing right now (it does Ride beside a car, Shop beside a shop...), so the
   * goal line's icons always have a button: Beg, Smoke / Vape, Switch (cig <-> vape), the vape Trick, and Honk in a car.
   */
  private setupQuickButtons(): void {
    if (!this.touch) return;
    guardTouchOpen(); // a dialog a button press opens must not close at the finger lift (src/dialogGuard.ts)
    this.quick.hidden = false;
    const KEYS: Record<string, string> = { beg: 'KeyB', smoke: 'KeyE', trick: 'VapeTrick', switch: 'KeyV', honk: 'KeyH', use: 'KeyF', skip: 'KeyC' };
    for (const b of this.quick.querySelectorAll<HTMLButtonElement>('button[data-quick]')) {
      const key = KEYS[b.dataset.quick!];
      const hold = key === 'KeyE'; // like holding E: a vape rip charges while the finger is down
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        if (!this.hooks.started()) return;
        b.setPointerCapture(e.pointerId);
        b.classList.add('is-down');
        if (hold) {
          this.releaseHeld();
          this.heldKey = key;
          pressKey(key, 'down');
        } else pressKey(key);
      });
      const up = () => {
        b.classList.remove('is-down');
        if (hold) this.releaseHeld();
      };
      b.addEventListener('pointerup', up);
      b.addEventListener('pointercancel', up);
      b.addEventListener('contextmenu', (e) => e.preventDefault());
    }
  }

  private refreshQuick(c: HudContext, a: Action): void {
    const onFoot = !c.driving && !c.eating && !c.riding;
    const show = (id: string, on: boolean, icon?: string, label?: string) => {
      const b = this.quick.querySelector<HTMLButtonElement>(`[data-quick="${id}"]`);
      if (!b) return;
      b.hidden = !on;
      if (icon) b.querySelector('.tc-icon')!.textContent = icon;
      if (label) b.querySelector('.tc-label')!.textContent = label;
      if (label) b.setAttribute('aria-label', label);
    };
    show('beg', onFoot && a.key !== 'KeyB');
    show('smoke', onFoot && a.key !== 'KeyE', c.vape ? '💨' : '🚬', c.vape ? 'Vape' : 'Smoke');
    show('trick', onFoot && c.vape && c.mod, '✨', c.trick || 'Trick');
    show('switch', onFoot && c.mod, '🔁', c.vape ? 'To cigs' : 'To vape');
    show('honk', c.driving);
    show('skip', !!c.skip);
    // Sitting at a slot, a bar or a table, the big button is Get up: [F] (play, order) gets its own chip while the seat reaches something
    const f = c.seated && /[F]/.test(c.prompt) ? fAction(c) : null;
    show('use', !!f, f?.icon, f?.label);
  }

  private releaseHeld(): void {
    if (this.heldKey) pressKey(this.heldKey, 'up');
    this.heldKey = null;
  }

  private refreshContext(): void {
    if (!this.hooks.started()) return;
    const c = this.hooks.context();
    // The slim phone-screen stat row shows icons instead of labels: an ember for a cig, a cloud for the vape.
    const dev = document.getElementById('device-label')?.parentElement;
    if (dev) dev.dataset.icon = c.vape ? '💨' : '🔥';
    const same =
      c.prompt === this.ctx.prompt &&
      c.use === this.ctx.use &&
      c.riding === this.ctx.riding &&
      c.seated === this.ctx.seated &&
      c.skip === this.ctx.skip &&
      c.driving === this.ctx.driving &&
      c.eating === this.ctx.eating &&
      c.vape === this.ctx.vape &&
      c.mod === this.ctx.mod &&
      c.trick === this.ctx.trick;
    this.ctx = c;
    if (same && this.ctxAction) return;
    const a = contextAction(c);
    this.ctxAction = a;
    if (this.touch) {
      this.ctxBtn.querySelector('.hud-context-icon')!.textContent = a.icon;
      this.ctxBtn.querySelector('.hud-context-label')!.textContent = a.label;
      this.ctxBtn.dataset.kind = a.label.toLowerCase().replace(/\s+/g, '-');
      this.ctxBtn.setAttribute('aria-label', a.label);
      this.refreshQuick(c, a);
    } else {
      const hot = c.prompt ? /\[([A-Z0-9])\]/.exec(c.prompt)?.[1] : undefined;
      for (const b of this.hints.querySelectorAll<HTMLButtonElement>('button[data-key]')) {
        const k = b.dataset.key!.slice(3);
        const label = b.querySelector('[data-label]');
        if (label && (k === 'E' || k === 'G' || k === 'F')) label.textContent = k === 'F' ? (hot === 'F' ? fAction(c).label : 'Use') : actionForKey(k, c).label;
        if (label && k === 'Q') label.textContent = c.driving ? 'Radio' : 'Steal'; // (radio.ts)
        b.classList.toggle('is-hot', (hot === k && !c.riding) || (k === 'G' && (c.riding || c.driving || c.eating)));
      }
    }
    this.renderPrompt();
  }

  /**
   * "[F]" in game text: a key chip with a keyboard, the controller button while a controller is in use, and the
   * context button's icon on touch (there are no keys).
   */
  private keysToHtml(text: string): string {
    if (!this.touch && this.padActive) {
      return esc(text).replace(/\[([A-Z0-9])\]/g, (m, k: string) => {
        const p = padGlyph(k);
        return p ? `<b class="pad pad--${p[1]}">${p[0]}</b>` : kbdHtml(k);
      });
    }
    if (!this.touch) return esc(text).replace(/\[([A-Z0-9])\]/g, (_, k: string) => kbdHtml(k));
    const icon = (k: string) => `<span class="pp-icon">${actionForKey(k, { ...this.ctx, prompt: text }).icon}</span>`;
    const html = esc(text)
      .replace(/^Press \[([A-Z0-9])\] — /, (_, k: string) => `${icon(k)} `)
      .replace(/[Pp]ress \[([A-Z0-9])\]/g, (_, k: string) => `tap ${icon(k)}`)
      .replace(/\[([A-Z0-9])\]/g, (_, k: string) => icon(k));
    return html.charAt(0).toUpperCase() + html.slice(1);
  }

  /** Mirror main.ts's prompt through keysToHtml (main.ts compares its own text, so it keeps its plain copy). */
  private renderPrompt(): void {
    const text = this.prompt.hidden ? '' : sourceText(this.prompt);
    this.promptView.hidden = !text;
    if (!text) return;
    const html = this.touch && this.ctx.driving ? `${text.startsWith('Driving ') ? text.split(' — ')[0] : 'Driving a stolen car'} — the stick is gas and steering, Brake is the handbrake` : this.keysToHtml(text);
    if (this.promptView.innerHTML !== html) this.promptView.innerHTML = html;
  }

  /** Toasts and the goal line mention keys too ("Beg [B], steal [Q]…"): same treatment, in place. */
  private decorateKeys(el: HTMLElement | null): void {
    if (!el) return;
    this.decorated.push(el);
    const run = () => {
      const t = sourceText(el);
      if (/\[[A-Z0-9]\]/.test(t) && !el.querySelector('kbd, .pp-icon')) {
        el.dataset.keys = t; // as the game wrote it, so a controller picked up (or put down) later can redraw the chips
        el.innerHTML = this.keysToHtml(t);
      } else if (!el.querySelector('kbd, .pp-icon, b.pad')) delete el.dataset.keys;
    };
    new MutationObserver(run).observe(el, { childList: true, characterData: true, subtree: true });
    run();
  }

  /** The goal line and a toast on screen now: draw their key chips again (a controller was picked up or put down, or its buttons were moved). */
  private redecorateKeys(): void {
    for (const el of this.decorated) if (el.dataset.keys) el.innerHTML = this.keysToHtml(el.dataset.keys);
  }

  // ---------------------------------------------------------------- keys
  private setupKeys(): void {
    // Capture phase: runs before main.ts's handler, so it can keep a key away from the game when it belongs to the menu.
    window.addEventListener(
      'keydown',
      (e) => {
        if (!e.isTrusted || !this.hooks.started()) return;
        if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement || e.target instanceof HTMLTextAreaElement) return;
        const open = this.menu.matches(':popover-open');
        if (open) {
          if (e.code === 'Slash') {
            e.preventDefault();
            e.stopPropagation();
            this.menu.hidePopover();
          }
          return; // Esc: the browser closes the top popover itself
        }
        if (document.querySelector('dialog[open]') || document.querySelector(':popover-open')) return;
        // A HUD button clicked earlier keeps focus; Space / Enter would click it again on top of the game's own action.
        const f = document.activeElement;
        if (f instanceof HTMLButtonElement && !f.closest('dialog, [popover]') && !(f.closest('#title-screen') && !this.title.hidden)) {
          f.blur();
          if (e.code === 'Space' || e.code === 'Enter') e.preventDefault();
        }
        if (e.code === 'Escape' && !e.repeat) {
          e.preventDefault();
          // Next task: opening it during this very keydown would let the same Esc close it again.
          window.setTimeout(() => this.openMenu(), 0);
        } else if (e.code === 'KeyK' && !e.repeat) {
          this.setHints(!this.hintsOn);
        }
      },
      true
    );
  }

  // ---------------------------------------------------------------- focus / visibility
  private setupFocusAndVisibility(): void {
    // Like a PC game: switching away (alt-tab, another tab, the phone's home button) pauses into the menu, so a
    // chase doesn't end in a bust while nobody's looking. Not under automation (the PR check drives a background page).
    const automated = navigator.webdriver === true;
    const pause = () => {
      this.releaseHeld();
      if (automated || !this.hooks.started() || document.querySelector('dialog[open]') || document.querySelector(':popover-open')) return;
      this.openMenu();
    };
    // The render loop already stops when the tab is hidden; this silences the sound too (the car engine, the casino).
    document.addEventListener('visibilitychange', () => {
      this.hooks.sfx.setPaused(document.hidden);
      this.hooks.ambience.setPaused(document.hidden);
      if (document.hidden) pause();
    });
    window.addEventListener('blur', pause);
  }
}
