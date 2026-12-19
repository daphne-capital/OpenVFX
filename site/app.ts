// The OpenVFX gallery: every effect playing live, switchable by style and element, with an inspector that can
// scrub any effect to any moment. Every preview is drawn through the Canvas 2D host, so the page is also a test.
import { CATEGORIES } from '../core/define.ts';
import { describeEffect } from '../core/describe.ts';
import { localWords } from '../core/find.ts';
import { createVfx } from '../core/player.ts';
import type { Vfx } from '../core/player.ts';
import { mergeStyles } from '../core/style.ts';
import type { EffectDef, Element, Handle, HostCallbacks, Styling } from '../core/types.ts';
import { EFFECTS, fullEffect } from './catalogue.ts';
import { ELEMENTS } from '../elements/index.ts';
import { BINDINGS } from '../events/bindings.ts';
import { EVENTS } from '../events/vocabulary.ts';
import { createCanvas2dBridge } from '../hosts/canvas2d.ts';
import type { Quality } from '../hosts/lib/quality.ts';
import type { Canvas2dBridge } from '../hosts/canvas2d.ts';
import { THEMES } from '../themes/index.ts';
import { buildPanel, changeCount, freshCustom, gameCode, lit, offerOf, playCode, toStyling } from './customise.ts';
import type { CodeContext, Custom, GameSetting, Offer } from './customise.ts';
import { GENRES, genreMatchesCategory } from './genres.ts';
import { openSound } from './sound.ts';
import type { PageSound } from './sound.ts';
import { HOSTS } from './status.ts';

type Backdrop = 'dark' | 'dusk' | 'light';
const REPO = 'https://github.com/open-era/OpenVFX/blob/main/';
const prefersReduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const firstTheme = THEMES[0];
if (!firstTheme) throw new Error('OpenVFX gallery: no themes');
const state = {
  theme: firstTheme, element: null as Element | null, backdrop: 'dark' as Backdrop, reduced: prefersReduced, sound: false,
  query: '', genre: null as string | null, category: null as string | null, timing: null as string | null,
};
const el = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
const maybe = <T extends HTMLElement>(id: string): T | null => document.getElementById(id) as T | null;
const make = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text) node.textContent = text;
  return node;
};

const scriptUrl = document.querySelector<HTMLScriptElement>('script[src*="gallery.js"]')?.src;
const pathDirectory = scriptUrl ? new URL('registry/files/paths', scriptUrl).href : undefined;
let quality: Quality = 'auto';
let bridge: Canvas2dBridge | null = null;
let bridgeFailed = false;
// Do not contend with initial layout and compositing for the GPU process. All visible players
// share this one yield; a browser without paint timing still gets a full paint opportunity.
let firstPaint: Promise<void> | undefined;
function beforeBridge(): Promise<void> {
  return firstPaint ??= new Promise<void>(resolve => {
    const idle = () => {
      if (typeof requestIdleCallback === 'function') requestIdleCallback(() => resolve(), { timeout: 120 });
      else setTimeout(resolve, 0);
    };
    if (performance.getEntriesByName('first-contentful-paint').length) idle();
    else requestAnimationFrame(() => requestAnimationFrame(idle));
  });
}
const getBridge = (): Canvas2dBridge | null => {
  if (!bridge && !bridgeFailed) {
    try {
      bridge = createCanvas2dBridge({ quality, pathDirectory });
    } catch {
      bridgeFailed = true;
    }
  }
  return bridge;
};
let sound: PageSound | null = null;

const FEET = new Set(['heal', 'buff', 'debuff', 'aura', 'status', 'spawn', 'summon']);
const BODY = new Set(['shield', 'signature', 'charge']);
const DIRECTED = new Set(['slash', 'projectile', 'impact', 'dash', 'beam', 'muzzle']);
const cyclic = (def: EffectDef): boolean => def.timing === 'loop' || def.timing === 'sustained' || def.timing === 'reactive';

function paintBackdrop(ctx: CanvasRenderingContext2D, w: number, h: number, kind: Backdrop | 'sceneA' | 'sceneB'): void {
  if (kind === 'sceneA' || kind === 'sceneB') {
    const night = kind === 'sceneB';
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, night ? '#141a3a' : '#5fb4e6');
    sky.addColorStop(1, night ? '#3a2d5c' : '#cfeaf5');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = night ? '#e9ecff' : '#fff3b8';
    ctx.beginPath();
    ctx.arc(w * (night ? 0.26 : 0.74), h * 0.26, h * 0.09, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = night ? '#232a4d' : '#6fbf73';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.72);
    ctx.quadraticCurveTo(w * 0.3, h * 0.5, w * 0.6, h * 0.7);
    ctx.quadraticCurveTo(w * 0.82, h * 0.82, w, h * 0.62);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.fill();
    ctx.fillStyle = night ? '#171c36' : '#4b9a57';
    ctx.fillRect(0, h * 0.84, w, h * 0.16);
    return;
  }
  if (kind === 'dusk') {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#3b3f63');
    g.addColorStop(0.62, '#7d6682');
    g.addColorStop(1, '#5f5a70');
    ctx.fillStyle = g;
  } else ctx.fillStyle = kind === 'light' ? '#e9ecef' : '#0f1118';
  ctx.fillRect(0, 0, w, h);
}

function paintDummy(ctx: CanvasRenderingContext2D, x: number, y: number, u: number, feet: boolean): void {
  const cy = feet ? y - 0.62 * u : y;
  ctx.fillStyle = state.backdrop === 'light' ? '#aab1bd' : state.backdrop === 'dusk' ? '#2c3048' : '#2b3040';
  ctx.beginPath();
  ctx.arc(x, cy - 0.36 * u, 0.2 * u, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(x - 0.23 * u, cy - 0.14 * u, 0.46 * u, 0.76 * u, 0.2 * u);
  ctx.fill();
}

/** Plays one effect in one canvas, over and over, or holds it at a chosen moment. */
class Runner {
  readonly canvas: HTMLCanvasElement;
  private context?: CanvasRenderingContext2D;
  get ctx(): CanvasRenderingContext2D {
    const ctx = this.context ?? this.canvas.getContext('2d');
    if (!ctx) throw new Error('no 2d context');
    return this.context = ctx;
  }
  readonly big: boolean;
  def: EffectDef;
  vfx: Vfx | null = null;
  handle: Handle | null = null;
  ready = false;
  visible = false;
  hovered = false;
  seed = 1;
  clock = 0;
  stopAt = Infinity;
  stopped = false;
  rest = 0;
  second = false;
  trauma = 0;
  freeze = 0;
  zoom = 0;
  rotation = 0;
  text = '+25';
  /** What the Customise panel changed: handed to vfx.play exactly as a game would hand it. */
  style: Styling = {};
  private w = 0;
  private h = 0;
  private ratio = 1;
  private unit = 48;

  constructor(canvas: HTMLCanvasElement, def: EffectDef, big: boolean) {
    this.canvas = canvas;
    this.def = def;
    this.big = big;
  }

  /**
   * The style's speed and delay as the player will apply them: merged by the core itself, with the named variant
   * under the style that names it, so a variant that plays slower or later is timed right too.
   */
  private timing(): { rate: number; delay: number } {
    const name = this.style.variant;
    const preset = typeof name === 'string' && this.def.variants && Object.hasOwn(this.def.variants, name) ? this.def.variants[name] : undefined;
    const st = mergeStyles([preset, this.style]);
    return { rate: st.speed, delay: st.delay };
  }

  /** Effect seconds per page second. */
  get rate(): number {
    return this.timing().rate;
  }

  /** How long one showing lasts on the page, in page seconds. */
  get length(): number {
    const { rate, delay } = this.timing();
    return delay + (cyclic(this.def) ? Math.max(this.def.duration * 2, 2.4) + (this.def.release ?? 0.3) : this.def.duration) / rate;
  }

  /** Match the canvas to its box and make a fresh player. Returns null when the canvas has no size yet. */
  rebuild(): Vfx | null {
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    if (w < 8 || h < 8) return null;
    this.w = w;
    this.h = h;
    this.ratio = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(w * this.ratio);
    this.canvas.height = Math.round(h * this.ratio);
    this.unit = Math.min(w, h) / 2 / (this.def.extent * 1.1);
    const on: HostCallbacks = {
      signal: (e) => {
        if (e.name === 'covered') this.second = !this.second;
      },
    };
    if (this.big) {
      on.feel = (e) => {
        this.trauma = Math.min(1, this.trauma + e.shake);
        this.freeze = Math.min(0.4, e.hitstop / 1000);
        this.zoom = Math.min(0.25, Math.max(this.zoom, e.zoom));
      };
      if (state.sound && sound) {
        on.sound = sound.callbacks.sound;
        on.soundStop = sound.callbacks.soundStop;
      }
    }
    this.vfx?.clear();
    this.vfx = createVfx({
      theme: state.theme, element: state.element, effects: [this.def], unit: this.unit, budget: {}, yDown: true, seed: 11,
      reducedMotion: state.reduced, backdrop: state.backdrop === 'light' ? 'light' : 'dark', groundSquash: 0.45, on,
    });
    this.restart();
    return this.vfx;
  }

  /** Restart at a point, or by default so the effect's own centre sits in the middle of the canvas. */
  restart(x = this.w / 2 - (this.def.center?.[0] ?? 0) * this.unit, y = this.h / 2 + (this.def.center?.[1] ?? 0) * this.unit): void {
    const vfx = this.vfx;
    if (!vfx) return;
    vfx.clear();
    vfx.setTime(0);
    this.clock = 0;
    this.rest = 0;
    this.stopped = false;
    const { rate, delay } = this.timing();
    this.stopAt = cyclic(this.def) ? delay + Math.max(this.def.duration * 2, 2.4) / rate : Infinity;
    this.handle = vfx.play(this.def, { ...this.style, x, y, seed: this.seed, rotation: this.rotation, text: this.text });
  }

  /** Add another play on top, where the viewer clicked. */
  poke(x: number, y: number): void {
    if (cyclic(this.def) || this.def.timing === 'transition') this.restart(x, y);
    else this.vfx?.play(this.def, { ...this.style, x, y, seed: Math.floor(this.clock * 1000) + 1, rotation: this.rotation, text: this.text });
  }

  step(dt: number): void {
    const vfx = this.vfx;
    if (!vfx) return;
    this.trauma = Math.max(0, this.trauma - dt * 1.7);
    this.zoom = Math.max(0, this.zoom - dt * (0.02 + this.zoom * 7));
    if (this.freeze > 0) {
      this.freeze -= dt;
      return;
    }
    this.clock += dt;
    vfx.update(dt);
    if (!this.stopped && this.clock >= this.stopAt) {
      this.handle?.stop();
      this.stopped = true;
    }
    if (vfx.active === 0) {
      this.rest += dt;
      if (this.rest > 0.35) {
        this.seed = (this.seed % 4) + 1;
        this.restart();
      }
    }
  }

  /** Jump to a moment without playing through it. */
  seek(t: number): void {
    const vfx = this.vfx;
    if (!vfx) return;
    if (this.stopped || vfx.active === 0 || t < this.clock) {
      this.second = false;
      this.restart();
    }
    if (t >= this.stopAt && !this.stopped) {
      vfx.setTime(this.stopAt);
      this.handle?.stop();
      this.stopped = true;
    }
    vfx.setTime(t);
    this.clock = t;
    if (this.def.timing === 'transition') {
      const { rate, delay } = this.timing();
      this.second = t >= delay + this.def.duration / 2 / rate;
    }
  }

  draw(): void {
    const { ctx, w, h, vfx } = this;
    if (!vfx) return;
    ctx.setTransform(this.ratio, 0, 0, this.ratio, 0, 0);
    const scene = this.def.timing === 'transition';
    paintBackdrop(ctx, w, h, scene ? (this.second ? 'sceneB' : 'sceneA') : state.backdrop);
    const category = this.def.category;
    if (FEET.has(category) || BODY.has(category)) paintDummy(ctx, w / 2, h / 2, this.unit, FEET.has(category));
    getBridge()?.draw(ctx, vfx, w, h, this.ratio);
    if (this.big) {
      // The camera feel the effect asks for, applied to this "camera": shake moves it, a zoom punch pushes in.
      const k = this.trauma * this.trauma * 14;
      const moves: string[] = [];
      if (k > 0.05) moves.push(`translate(${(Math.sin(this.clock * 83) * k).toFixed(1)}px, ${(Math.cos(this.clock * 97) * k).toFixed(1)}px)`);
      if (this.zoom > 0.001) moves.push(`scale(${(1 + this.zoom).toFixed(4)})`);
      this.canvas.style.transform = moves.join(' ');
    }
  }
}

// ---------------------------------------------------------------- the wall

const byId = new Map(EFFECTS.map(def => [def.id, def]));
const visible = new Set<Runner>();
const waiting = new Set<Runner>();
const prepared = new Set<Runner>();
const byCanvas = new WeakMap<EventTarget, Runner>();
const cards = new Map<string, HTMLElement>();
const watcher = typeof IntersectionObserver === 'function'
  ? new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const runner = byCanvas.get(entry.target);
        if (!runner) continue;
        runner.visible = entry.isIntersecting;
        if (runner.visible) {
          visible.add(runner);
          if (!runner.vfx) waiting.add(runner);
        } else {
          visible.delete(runner); waiting.delete(runner); prepared.delete(runner);
          runner.vfx?.clear(); runner.vfx = null; runner.ready = false;
        }
      }
    })
  : null;

// Never compile or draw a wall of cards in an intersection callback. Start one visible player
// per paint; its first draw waits for the shared bridge's nonblocking program warm-up.
async function prepare(runner: Runner) {
  try {
    runner.def = await fullEffect(runner.def);
    if (!runner.visible || runner.vfx) return;
    const player = runner.rebuild();
    if (!player) return;
    await beforeBridge();
    if (!runner.visible || runner.vfx !== player) return;
    await getBridge()?.warm(player);
    if (runner.visible && runner.vfx === player) prepared.add(runner);
  } catch { /* A missing chunk leaves the card's permanent details link available. */ }
}

/** Show a representative moment, for the first paint and for viewers who prefer no motion. */
function still(runner: Runner): void {
  if (!runner.vfx && !runner.rebuild()) return;
  runner.ready = true;
  runner.seek(cyclic(runner.def) ? runner.def.duration * 1.3 : runner.def.duration * 0.3);
  runner.draw();
}

const hash = (def: EffectDef): string => def.id.replace('.', '-');
const canPushUrl = (): boolean => location.protocol === 'http:' || location.protocol === 'https:';
let modalReturnUrl: string | null = null;
let pushedModalUrl = false;
let siteRootUrl = '';

function siteBasePrefix(): string {
  return document.querySelector<HTMLElement>('main')?.getAttribute('data-rel') ?? '';
}

function effectHref(def: EffectDef): string {
  const relPath = `effects/${def.id.replace('.', '/')}/`;
  return siteRootUrl ? new URL(relPath, siteRootUrl).href : `${siteBasePrefix()}${relPath}`;
}

function openCardModal(def: EffectDef): void {
  if (canPushUrl()) {
    const targetUrl = new URL(effectHref(def)).pathname;
    if (!pushedModalUrl) modalReturnUrl = location.pathname + location.search + location.hash;
    try {
      history.pushState({ modalEffect: def.id }, '', targetUrl);
      pushedModalUrl = true;
    } catch {
      location.hash = hash(def);
    }
    openInspector(def);
  } else {
    location.hash = hash(def);
  }
}

function hydrateCard(card: HTMLElement, def: EffectDef): void {
  const canvas = card.querySelector<HTMLCanvasElement>('canvas');
  if (!canvas) return;
  const runner = new Runner(canvas, def, false);
  card.addEventListener('pointerenter', () => { runner.hovered = true; });
  card.addEventListener('pointerleave', () => { runner.hovered = false; });
  card.addEventListener('focusin', () => { runner.hovered = true; });
  card.addEventListener('focusout', () => { runner.hovered = false; });
  runner.hovered = card.matches(':hover, :focus-within');
  byCanvas.set(canvas, runner);
  if (watcher) watcher.observe(canvas);
  else { runner.visible = true; visible.add(runner); waiting.add(runner); }
}

function buildWall(): void {
  const wall = maybe<HTMLDivElement>('wall');
  if (!wall) return;
  // Observe the card, not its contents: offscreen cards can skip layout until approached.
  // Once mounted, the canvas watcher still gates playback on actual visibility.
  const nearby = watcher ? new IntersectionObserver((entries, observer) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const card = entry.target as HTMLElement;
      observer.unobserve(card);
      const def = byId.get(card.dataset.effect ?? '');
      if (def) hydrateCard(card, def);
    }
  }, { rootMargin: '400px 0px' }) : null;
  const register = (card: HTMLElement, def: EffectDef): void => {
    cards.set(def.id, card);
    if (nearby) nearby.observe(card);
    else hydrateCard(card, def);
  };
  if (maybe('insp')) wall.addEventListener('click', e => {
    if (!(e.target instanceof globalThis.Element) || e.target.closest('a')) return;
    const card = e.target.closest<HTMLElement>('[data-inspect]');
    const def = card && byId.get(card.dataset.effect ?? '');
    if (def) void fullEffect(def).then(openCardModal).catch(() => { location.href = effectHref(def); });
  });
  const existing = wall.querySelectorAll<HTMLElement>('[data-effect]');
  if (existing.length > 0) {
    for (const card of existing) {
      const id = card.getAttribute('data-effect');
      const def = id && byId.get(id);
      if (def) register(card, def);
    }
    filter();
    return;
  }
  wall.textContent = '';
  const grid = make('div', 'cards');
  const ordered = [...EFFECTS].sort((x, y) => (CATEGORIES as readonly string[]).indexOf(x.category) - (CATEGORIES as readonly string[]).indexOf(y.category) || x.title.localeCompare(y.title));
  for (const def of ordered) {
    const card = make('button', 'card');
    card.type = 'button';
    card.setAttribute('data-inspect', '1');
    card.setAttribute('aria-label', `${def.title}: open the inspector`);
    const canvas = make('canvas');
    const body = make('div', 'card-body');
    body.append(make('h3', '', def.title), make('div', 'id', def.id), make('p', '', def.use));
    const meta = make('div', 'card-meta');
    meta.append(make('span', 'tag', def.timing));
    if (def.elemental) meta.append(make('span', 'tag', 'elemental'));
    body.append(meta);
    card.append(canvas, body);
    card.dataset.effect = def.id;
    register(card, def);
    grid.append(card);
  }
  wall.append(grid, make('p', 'empty', 'No effect matches those filters. Clear a filter or try a plainer word such as "hit", "pickup" or "rain".'));
  filter();
}

// The static gallery filters all words rather than ranking results. Tokenize the page's translations once.
const translatedText = new WeakMap<HTMLElement, string>();
function matchesTranslation(query: string): (row: HTMLElement) => boolean {
  const lang = document.documentElement.lang;
  const terms = localWords(query, lang);
  return (row) => {
    if (!terms.length || !row.dataset.phrases) return false;
    let text = translatedText.get(row);
    if (text === undefined) {
      text = localWords(row.dataset.phrases, lang).join(' ');
      translatedText.set(row, text);
    }
    return terms.every((word) => text.includes(word));
  };
}

function filter(): void {
  const translated = matchesTranslation(state.query);
  const words = state.query.toLowerCase().split(/\s+/).filter(Boolean);
  const activeGenre = state.genre ? GENRES.find((g) => g.id === state.genre) ?? null : null;
  let shown = 0;
  for (const [id, card] of cards) {
    const def = byId.get(id);
    if (!def) continue;
    const matchGenre = !activeGenre || genreMatchesCategory(activeGenre, def.category);
    const matchCat = !state.category || def.category === state.category;
    const matchTiming = !state.timing || def.timing === state.timing;
    const hay = words.length ? [def.id, def.title, def.use, def.category, def.timing, ...def.find.en, ...def.find.zh, ...def.events].join(' ').toLowerCase() : '';
    const matchQuery = words.every((word) => hay.includes(word)) || translated(card);
    const match = matchGenre && matchCat && matchTiming && matchQuery;
    if (card.hidden === match) card.hidden = !match;
    if (match) shown += 1;
  }
  const empty = document.querySelector<HTMLElement>('.empty');
  if (empty) empty.hidden = shown > 0;
  const bar = maybe('wall-status');
  if (bar) {
    const total = cards.size;
    const tpl = bar.getAttribute('data-showing-tpl') || 'Showing {n} of {total} effects';
    const base = tpl.replace('{n}', String(shown)).replace('{total}', String(total));
    const parts: string[] = [base];
    if (activeGenre) parts.push(`${activeGenre.short}`);
    if (state.category) parts.push(`${state.category}`);
    if (state.timing) parts.push(`${state.timing}`);
    bar.textContent = parts.join(' · ');
  }
  const clearBtn = maybe('b-clear-filters');
  if (clearBtn) clearBtn.hidden = !(state.genre || state.category || state.timing || state.query.trim());
  const genreLink = maybe<HTMLAnchorElement>('wall-genre-link');
  if (genreLink) {
    if (activeGenre) {
      genreLink.href = `${siteBasePrefix()}genres/${activeGenre.id}/`;
      genreLink.textContent = `Open ${activeGenre.title} pack →`;
      genreLink.hidden = false;
    } else if (state.category) {
      genreLink.href = `${siteBasePrefix()}categories/${state.category}/`;
      genreLink.textContent = `Open ${state.category} category page →`;
      genreLink.hidden = false;
    } else {
      genreLink.hidden = true;
    }
  }
}

function wireFilterChips(): void {
  const syncGroup = (attr: string, current: () => string | null): void => {
    for (const btn of document.querySelectorAll<HTMLButtonElement>(`[${attr}]`)) {
      const val = btn.getAttribute(attr) || null;
      btn.setAttribute('aria-pressed', String(val === current()));
    }
  };
  const syncAll = (): void => {
    syncGroup('data-filter-genre', () => state.genre);
    syncGroup('data-filter-cat', () => state.category);
    syncGroup('data-filter-timing', () => state.timing);
  };
  for (const btn of document.querySelectorAll<HTMLButtonElement>('[data-filter-genre]')) {
    btn.addEventListener('click', () => {
      const val = btn.getAttribute('data-filter-genre') || null;
      state.genre = state.genre === val ? null : val;
      syncAll();
      filter();
    });
  }
  for (const btn of document.querySelectorAll<HTMLButtonElement>('[data-filter-cat]')) {
    btn.addEventListener('click', () => {
      const val = btn.getAttribute('data-filter-cat') || null;
      state.category = state.category === val ? null : val;
      syncAll();
      filter();
    });
  }
  for (const btn of document.querySelectorAll<HTMLButtonElement>('[data-filter-timing]')) {
    btn.addEventListener('click', () => {
      const val = btn.getAttribute('data-filter-timing') || null;
      state.timing = state.timing === val ? null : val;
      syncAll();
      filter();
    });
  }
  maybe('b-clear-filters')?.addEventListener('click', () => {
    state.genre = null;
    state.category = null;
    state.timing = null;
    state.query = '';
    const q = maybe<HTMLInputElement>('q');
    if (q) q.value = '';
    syncAll();
    filter();
  });
  syncAll();
}

// ---------------------------------------------------------------- the switchboard

const segRefreshers: (() => void)[] = [];

function segment<T>(id: string, options: readonly { label: string; value: T }[], current: () => T, choose: (value: T) => void): void {
  const box = maybe<HTMLDivElement>(id);
  if (!box) return;
  box.textContent = '';
  const buttons: { button: HTMLButtonElement; value: T }[] = [];
  const sync = (): void => {
    for (const item of buttons) item.button.setAttribute('aria-pressed', String(item.value === current()));
  };
  for (const option of options) {
    const button = make('button', '', option.label);
    button.type = 'button';
    button.setAttribute('aria-pressed', String(option.value === current()));
    button.addEventListener('click', () => {
      choose(option.value);
      sync();
      applyState();
    });
    buttons.push({ button, value: option.value });
    box.append(button);
  }
  segRefreshers.push(sync);
}

function syncSegments(): void {
  for (const fn of segRefreshers) fn();
}

function applyState(): void {
  document.documentElement.style.setProperty('--effect-accent', state.theme.roles.primary);
  for (const runner of visible) {
    runner.vfx?.clear(); runner.vfx = null; runner.ready = false;
    prepared.delete(runner); waiting.add(runner);
  }
  if (inspected) {
    renderSamples(inspected.def);
    if (maybe('cust')) {
      showPanel(inspected.def);
      inspected.style = toStyling(customFor(inspected.def), inspected.def, offer ?? offerOf(inspected.def, state.theme, elementFor(inspected.def)), gameSetting());
      renderCode();
    }
    void prepareInspector(inspected);
  }
}

/** Populate the in-popup / inline Samples strip: every Art Style, every Element, every Variant and Backdrop. */
function renderSamples(def: EffectDef): void {
  const box = maybe('insp-samples');
  if (!box) return;
  box.textContent = '';
  const head = make('div', 'samples-head');
  head.append(make('h3', '', 'Samples & presets'));
  box.append(head);

  const addGroup = (label: string, items: { label: string; dot?: string; active: boolean; title?: string; onClick: () => void }[]): void => {
    const grp = make('div', 'sample-group');
    grp.append(make('div', 'sample-label', label));
    const row = make('div', 'sample-row');
    for (const item of items) {
      const btn = make('button', 'sample-pill');
      btn.type = 'button';
      btn.setAttribute('aria-pressed', String(item.active));
      if (item.title) btn.title = item.title;
      if (item.dot) {
        const dot = make('span', 'swatch-dot');
        dot.style.background = item.dot;
        btn.append(dot);
      }
      btn.append(document.createTextNode(item.label));
      btn.addEventListener('click', item.onClick);
      row.append(btn);
    }
    grp.append(row);
    box.append(grp);
  };

  addGroup('Art style', THEMES.map((t) => ({
    label: t.title,
    dot: t.roles.primary,
    active: state.theme.id === t.id,
    title: t.about,
    onClick: () => { state.theme = t; syncSegments(); applyState(); },
  })));

  if (def.elemental) {
    addGroup('Element', [
      { label: 'None', active: state.element === null, onClick: () => { state.element = null; syncSegments(); applyState(); } },
      ...ELEMENTS.map((e) => ({
        label: e.title,
        dot: e.roles.primary,
        active: state.element?.id === e.id,
        title: e.about,
        onClick: () => { state.element = e; syncSegments(); applyState(); },
      })),
    ]);
  }

  const variants = Object.entries(def.variants ?? {});
  if (variants.length > 0) {
    const c = customFor(def);
    addGroup('Variants', [
      {
        label: 'As shipped',
        active: c.variant === null,
        onClick: () => { c.variant = null; renderSamples(def); showPanel(def); styleChanged(); },
      },
      ...variants.map(([name, v]) => ({
        label: name,
        active: c.variant === name,
        title: typeof v.about === 'string' ? v.about : '',
        onClick: () => { c.variant = c.variant === name ? null : name; renderSamples(def); showPanel(def); styleChanged(); },
      })),
    ]);
  }

  addGroup('Backdrop & safety', [
    ...(['dark', 'dusk', 'light'] as const).map((b) => ({
      label: b[0]!.toUpperCase() + b.slice(1),
      active: state.backdrop === b,
      onClick: () => { state.backdrop = b; syncSegments(); applyState(); },
    })),
    {
      label: state.reduced ? 'Reduced: On' : 'Reduced motion',
      active: state.reduced,
      onClick: () => {
        state.reduced = !state.reduced;
        const sw = maybe<HTMLInputElement>('sw-reduced');
        if (sw) sw.checked = state.reduced;
        applyState();
      },
    },
    {
      label: state.sound ? 'Sound: On' : 'Sound',
      active: state.sound,
      onClick: () => { setSound(!state.sound); },
    },
  ]);
}

// ---------------------------------------------------------------- the inspector

let inspected: Runner | null = null;
let scrubbing = false;
const getDialog = (): HTMLDialogElement | null => maybe<HTMLDialogElement>('insp');
const getScrub = (): HTMLInputElement | null => maybe<HTMLInputElement>('scrub');
const getScrubOut = (): HTMLOutputElement | null => maybe<HTMLOutputElement>('scrub-out');

function knob(label: string, min: number, max: number, value: number, onInput: (v: number) => void, id: string): HTMLDivElement {
  const row = make('div', 'knob');
  const input = make('input');
  input.type = 'range';
  input.id = id;
  input.min = String(min);
  input.max = String(max);
  input.step = String((max - min) / 200);
  input.value = String(value);
  const name = make('label', '', label);
  name.htmlFor = id;
  const out = make('output', '', value.toFixed(2));
  input.addEventListener('input', () => {
    out.textContent = Number(input.value).toFixed(2);
    onInput(Number(input.value));
  });
  row.append(name, input, out);
  return row;
}

// ---------------------------------------------------------------- the Customise panel and its code

/** What the panel holds, per effect, for this visit: closing and reopening an effect keeps its changes. */
const customs = new Map<string, Custom>();
let offer: Offer | null = null;
let codeTab: 'play' | 'game' = 'play';
let replayTimer = 0;

const customFor = (def: EffectDef): Custom => {
  let c = customs.get(def.id);
  if (!c) customs.set(def.id, (c = freshCustom()));
  return c;
};

/** The element the preview gives an effect: the switched-on one, for effects that take elements. */
const elementFor = (def: EffectDef): Element | null => (def.elemental ? state.element : null);

function codeContext(runner: Runner): CodeContext {
  const def = runner.def;
  const element = elementFor(def);
  return {
    rotation: DIRECTED.has(def.category),
    text: def.needs?.includes('text') ? runner.text : null,
    event: Object.entries(BINDINGS).find(([, binding]) => binding.effect === def.id)?.[0],
    theme: state.theme.id,
    element: element ? element.id : null,
  };
}

/** Rewrite the code for the open effect from its style, and show how many options differ from the effect as shipped. */
function renderCode(): void {
  const runner = inspected;
  if (!runner) return;
  const ctx = codeContext(runner);
  const codeNode = maybe('insp-code');
  if (codeNode) codeNode.textContent = codeTab === 'play' ? playCode(runner.def, runner.style, ctx) : gameCode(runner.def, runner.style, ctx);
  const n = changeCount(runner.style);
  const countNode = maybe('c-count');
  if (countNode) countNode.textContent = n === 0 ? 'Nothing changed' : `${n} changed`;
}

/** A control moved: restyle the preview through vfx.play and rewrite the code. */
function styleChanged(): void {
  const runner = inspected;
  if (!runner || !offer) return;
  runner.style = toStyling(customFor(runner.def), runner.def, offer, gameSetting());
  renderCode();
  clearTimeout(replayTimer);
  const scrub = getScrub();
  const scrubOut = getScrubOut();
  if (scrubbing && scrub) {
    // Held at a moment by the scrub slider: show that same moment with the new style, at once.
    runner.second = false;
    runner.restart();
    runner.seek((Number(scrub.value) / 1000) * runner.length);
    runner.draw();
    if (scrubOut) scrubOut.textContent = `${runner.clock.toFixed(2)} s`;
    return;
  }
  // Playing: replay from the start once the control rests, so a slider being dragged does not restart it every frame.
  replayTimer = window.setTimeout(() => {
    if (inspected !== runner) return;
    runner.second = false;
    runner.restart();
  }, 140);
}

/** The page's game: its theme and backdrop, which a play's own `theme` and `backdrop` differ from. */
const gameSetting = (): GameSetting => ({ themes: THEMES, theme: state.theme, backdrop: state.backdrop === 'light' ? 'light' : 'dark' });

function showPanel(def: EffectDef): void {
  offer = offerOf(def, state.theme, elementFor(def));
  buildPanel(el('cust'), {
    def, custom: customFor(def), offer, game: gameSetting(), element: elementFor(def), reduced: state.reduced,
    sound: () => state.sound,
    setSound: (on) => setSound(on),
    changed: styleChanged,
    redraw: (focusId) => {
      showPanel(def);
      document.getElementById(focusId)?.focus({ preventScroll: true });
    },
    resetAll: () => {
      customs.set(def.id, freshCustom());
      showPanel(def);
      styleChanged();
      document.getElementById('c-reset')?.focus();
    },
  });
}

/** Copy the code shown, from inside the click. Where the clipboard is refused, select the code so Ctrl+C copies it. */
function copyCode(button: HTMLButtonElement): void {
  const code = el('insp-code');
  const text = code.textContent ?? '';
  const note = el('copy-note');
  const label = button.textContent;
  const done = (ok: boolean): void => {
    note.textContent = ok ? `Copied the ${codeTab === 'play' ? 'play call' : 'game-wide style'}.` : 'The browser blocked the clipboard: the code is selected, press Ctrl+C (Cmd+C) to copy it.';
    if (ok) {
      button.textContent = 'Copied';
      window.setTimeout(() => { button.textContent = label; }, 1400);
    }
  };
  const select = (): boolean => {
    const range = document.createRange();
    range.selectNodeContents(code);
    const sel = window.getSelection();
    sel?.removeAllRanges();
    sel?.addRange(range);
    try {
      return document.execCommand('copy');
    } catch {
      return false;
    }
  };
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(text).then(() => done(true), () => done(select()));
      return;
    }
  } catch {
    // fall through to selecting the text
  }
  done(select());
}

function openInspector(def: EffectDef, inline = false): void {
  const stage = maybe<HTMLCanvasElement>('stage');
  if (!stage) return;
  const dialog = getDialog();
  if (!inline && dialog && !dialog.open) dialog.showModal();
  const runner = new Runner(stage, def, true);
  inspected = runner;
  const titleNode = maybe('insp-title');
  if (titleNode) titleNode.textContent = def.title;
  const idNode = maybe('insp-id');
  if (idNode) idNode.textContent = def.id;
  const useNode = maybe('insp-use');
  if (useNode) useNode.textContent = def.use;
  const tags = maybe('insp-tags');
  if (tags) {
    tags.textContent = '';
    tags.append(make('span', '', def.timing), make('span', '', `${def.duration} s${cyclic(def) ? ' period' : ''}`));
    if (def.elemental) tags.append(make('span', '', 'takes elements'));
    for (const need of def.needs ?? []) tags.append(make('span', '', `uses ${need}`));
  }
  const events = maybe('insp-events');
  if (events) {
    events.textContent = '';
    const bound = Object.entries(BINDINGS).filter(([, binding]) => binding.effect === def.id).map(([name]) => name);
    for (const name of bound) events.append(make('span', '', name));
    if (bound.length === 0) events.append(make('span', '', 'none yet'));
  }
  // Where it plays: the play options that are not style (its direction, its text).
  const refresh = (): void => {
    renderCode();
    runner.restart();
  };
  const knobs = maybe('knobs');
  if (knobs) {
    knobs.textContent = '';
    if (DIRECTED.has(def.category)) knobs.append(knob('Direction (turns)', 0, 1, 0, (v) => { runner.rotation = v * Math.PI * 2; refresh(); }, 'k-direction'));
    if (def.needs?.includes('text')) {
      const row = make('div', 'knob');
      const input = make('input');
      input.type = 'text';
      input.id = 'k-text';
      input.value = runner.text;
      input.maxLength = 12;
      const name = make('label', '', 'Text');
      name.htmlFor = 'k-text';
      input.addEventListener('input', () => { runner.text = input.value; refresh(); });
      row.append(name, input);
      knobs.append(row);
    }
    const playHead = maybe('play-head');
    if (playHead) playHead.hidden = knobs.childElementCount === 0;
    knobs.hidden = knobs.childElementCount === 0;
  }
  if (inline) {
    offer = offerOf(def, state.theme, elementFor(def));
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (inspected === runner && maybe('cust')) showPanel(def);
    }));
  } else if (maybe('cust')) showPanel(def);
  runner.style = toStyling(customFor(def), def, offer ?? offerOf(def, state.theme, elementFor(def)), gameSetting());
  renderCode();
  const copyNote = maybe('copy-note');
  if (copyNote) copyNote.textContent = '';
  const pageLink = maybe<HTMLAnchorElement>('insp-page-link');
  if (pageLink) pageLink.href = effectHref(def);
  const srcLink = maybe<HTMLAnchorElement>('insp-src');
  if (srcLink) srcLink.href = `${REPO}effects/${def.category}/${def.id.split('.')[1] ?? ''}.ts`;
  renderSamples(def);
  const stopBtn = maybe('b-stop');
  if (stopBtn) stopBtn.hidden = !cyclic(def);
  scrubbing = false;
  const side = maybe('insp-side');
  if (!inline && side) side.scrollTop = 0;
  const body = maybe('insp-body');
  if (!inline && body) body.scrollTop = 0;
  requestAnimationFrame(() => { void prepareInspector(runner); });
}

async function prepareInspector(runner: Runner): Promise<void> {
  if (runner !== inspected) return;
  runner.ready = false;
  const player = runner.rebuild();
  if (!player) return;
  await beforeBridge();
  if (runner !== inspected || runner.vfx !== player) return;
  try { await getBridge()?.warm(player); } catch { /* draw can still use the CPU fallback */ }
  if (runner === inspected && runner.vfx === player) runner.ready = true;
}

function closeInspector(fromPopState = false): void {
  const dialog = getDialog();
  if (!dialog) return;
  clearTimeout(replayTimer);
  inspected?.vfx?.clear();
  inspected = null;
  if (dialog.open) dialog.close();
  if (pushedModalUrl) {
    pushedModalUrl = false;
    const backTo = modalReturnUrl ?? '/';
    modalReturnUrl = null;
    if (!fromPopState) {
      try {
        history.replaceState(null, '', backTo);
      } catch {
        // ignore
      }
    }
  } else if (location.hash.length > 1) {
    history.replaceState(null, '', location.pathname + location.search);
  }
}

function route(): void {
  const dialog = getDialog();
  if (!dialog) return;
  const name = location.hash.slice(1);
  const def = EFFECTS.find((d) => hash(d) === name);
  if (def) void fullEffect(def).then(loaded => {
    if (location.hash.slice(1) === name) openInspector(loaded);
  }).catch(() => { location.href = effectHref(def); });
  else if (dialog.open) closeInspector(true);
}

// ---------------------------------------------------------------- start

function fillStatic(): void {
  const bound = Object.entries(BINDINGS).filter(([, binding]) => EFFECTS.some((d) => d.id === binding.effect)).length;
  const categories = new Set(EFFECTS.map((d) => d.category)).size;
  const counts = maybe('counts');
  if (counts && counts.childElementCount === 0) {
    const count = (n: number | string, label: string): HTMLLIElement => {
      const li = make('li');
      li.append(make('b', '', String(n)), label);
      return li;
    };
    counts.append(count(EFFECTS.length, 'effects'), count(THEMES.length, 'styles'), count(ELEMENTS.length, 'elements'), count(`${bound}/${EVENTS.length}`, 'game events answered'));
  }
  const body = document.querySelector<HTMLTableSectionElement>('#coverage tbody');
  if (body && body.childElementCount === 0) {
    const row = (measure: string, now: string, detail: string | Node): void => {
      const tr = make('tr');
      const last = make('td');
      last.append(detail);
      tr.append(make('td', '', measure), make('td', 'num', now), last);
      body.append(tr);
    };
    row('Effects', String(EFFECTS.length), `in ${categories} of ${CATEGORIES.length} categories`);
    row('Game events answered', `${bound} of ${EVENTS.length}`, 'a game calls an event; the binding picks the effect');
    row('Styles', String(THEMES.length), THEMES.map((t) => t.title).join(', '));
    row('Elements', String(ELEMENTS.length), ELEMENTS.map((e) => e.title).join(', '));
    for (const host of HOSTS) {
      const cell = make('span', `state ${host.state}`, host.state === 'yes' ? 'working' : 'in progress');
      const detail = document.createDocumentFragment();
      detail.append(cell, ` · ${host.note}`);
      row(`Runs in: ${host.name}`, '', detail);
    }
  }
  const setIfEmpty = (id: string, text: string): void => {
    const node = maybe(id);
    if (node && !node.textContent?.trim()) node.textContent = text;
  };
  setIfEmpty('code-setup', [
    "import { mountCanvas } from './vfx/hosts/canvas.ts';",
    "import { neon } from './vfx/themes/neon.ts';",
    "import { BINDINGS } from './vfx/events/bindings.ts';",
    "import { EFFECTS } from './vfx/effects/index.ts';",
    '',
    'const host = mountCanvas(canvas, {',
    '  theme: neon, effects: EFFECTS, events: BINDINGS,',
    '});',
    'host.start();',
    'const fx = host.vfx;',
  ].join('\n'));
  setIfEmpty('code-cue', [
    "fx.cue('hit.heavy', { x, y, rotation });",
    "fx.cue('pickup.coin', { x, y, text: '+25' });",
    '',
    '// states run until you stop them',
    "const rain = fx.cue('weather.rain', { x, y });",
    'rain.stop();',
  ].join('\n'));
  setIfEmpty('code-play', [
    "fx.play('impact.hit-spark', {",
    '  x, y, intensity: 1.5,',
    '  params: { sparks: 20 },',
    '});',
    '',
    '// an unknown name never throws:',
    '// it does nothing and warns once',
  ].join('\n'));
  // The part named in the sample is read from the effects, so the sample never names a part that is not there.
  if (!maybe('code-style') || maybe('code-style')?.textContent?.trim()) return;
  const preferred = [...EFFECTS].sort((a, b) => Number(b.id === 'explosion.blast') - Number(a.id === 'explosion.blast'));
  let sample = { id: 'explosion.blast', part: '' };
  for (const def of preferred) {
    if (!def.build) continue;
    const part = describeEffect(def, state.theme).layers.find((l) => l.name !== undefined)?.name;
    if (part) {
      sample = { id: def.id, part };
      break;
    }
  }
  setIfEmpty('code-style', [
    '// one play, restyled',
    `fx.play(${lit(sample.id)}, {`,
    "  x, y, colors: ['#ff2d95', '#7a00ff'],",
    '  scale: 1.5, speed: 0.8,',
    ...(sample.part ? [`  parts: ${lit({ [sample.part]: { off: true } })},`] : []),
    '});',
    '',
    '// or every play of it, game-wide',
    'mountCanvas(canvas, { ...,',
    '  styles: {',
    `    ${lit(sample.id)}: { colors: '#39ff88' },`,
    "    '*': { glow: 0.6 },",
    '  },',
    '});',
  ].join('\n'));
}

/** Switch the page's sound on or off, from the board or from the panel. Returns whether it is on afterwards. */
function setSound(on: boolean): boolean {
  const box = maybe<HTMLInputElement>('sw-sound');
  state.sound = on;
  if (state.sound && !sound) sound = openSound();
  if (state.sound && !sound) {
    if (box) box.disabled = true;
    state.sound = false;
  }
  if (box) box.checked = state.sound;
  void sound?.resume();
  applyState();
  return state.sound;
}

/** Wire up engine code tabs, inline copy buttons, matrix quick-pickers and table search filters on SEO subpages. */
function wireExtras(): void {
  // Engine code tabs
  for (const group of document.querySelectorAll<HTMLElement>('[data-engine-tabs]')) {
    const buttons = [...group.querySelectorAll<HTMLButtonElement>('[data-engine-tab]')];
    const panels = [...group.querySelectorAll<HTMLElement>('[data-engine-panel]')];
    const pick = (name: string): void => {
      for (const b of buttons) b.setAttribute('aria-selected', String(b.getAttribute('data-engine-tab') === name));
      for (const p of panels) p.hidden = p.getAttribute('data-engine-panel') !== name;
    };
    for (const b of buttons) b.addEventListener('click', () => pick(b.getAttribute('data-engine-tab') ?? ''));
  }
  // Inline copy buttons
  for (const btn of document.querySelectorAll<HTMLButtonElement>('[data-copy-target]')) {
    btn.addEventListener('click', () => {
      const target = maybe(btn.getAttribute('data-copy-target') ?? '');
      const text = target?.textContent ?? '';
      if (!text) return;
      const orig = btn.textContent;
      const flash = (): void => {
        btn.textContent = 'Copied';
        window.setTimeout(() => { btn.textContent = orig; }, 1400);
      };
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard.writeText(text).then(flash, () => {});
      }
    });
  }
  // Table live filters (Events / Matrix pages)
  for (const input of document.querySelectorAll<HTMLInputElement>('[data-filter-input]')) {
    const scope = input.closest('section') ?? document;
    const rows = [...scope.querySelectorAll<HTMLElement>('[data-filter-row]')];
    const out = scope.querySelector<HTMLElement>('[data-filter-count]');
    const update = (): void => {
      const translated = matchesTranslation(input.value);
      const words = input.value.toLowerCase().split(/\s+/).filter(Boolean);
      let shown = 0;
      for (const row of rows) {
        const hay = (row.getAttribute('data-filter-hay') ?? row.textContent ?? '').toLowerCase();
        const ok = words.every((w) => hay.includes(w)) || translated(row);
        row.hidden = !ok;
        if (ok) shown += 1;
      }
      for (const batch of scope.querySelectorAll<HTMLElement>('.cap-batch')) {
        batch.hidden = !batch.querySelector('[data-filter-row]:not([hidden])');
      }
      if (out) out.textContent = `${shown} of ${rows.length}`;
    };
    input.addEventListener('input', update);
    if (input.value) update();
  }
  // Interactive Style x Element quick-pickers on individual effect pages
  for (const btn of document.querySelectorAll<HTMLElement>('[data-pick-theme], [data-pick-element]')) {
    btn.addEventListener('click', (e) => {
      if (btn.tagName === 'A') e.preventDefault();
      const tId = btn.getAttribute('data-pick-theme');
      const eId = btn.getAttribute('data-pick-element');
      if (tId) {
        const t = THEMES.find((x) => x.id === tId);
        if (t) state.theme = t;
      }
      if (eId !== null) {
        state.element = eId ? (ELEMENTS.find((x) => x.id === eId) ?? null) : null;
      }
      syncSegments();
      applyState();
      maybe('stage')?.scrollIntoView({ block: 'nearest', behavior: state.reduced ? 'auto' : 'smooth' });
    });
  }
  // Variant quick-pickers on individual effect pages
  for (const btn of document.querySelectorAll<HTMLButtonElement>('[data-pick-variant]')) {
    btn.addEventListener('click', () => {
      const vName = btn.getAttribute('data-pick-variant');
      if (!inspected || !vName) return;
      const c = customFor(inspected.def);
      c.variant = c.variant === vName ? null : vName;
      showPanel(inspected.def);
      styleChanged();
      maybe('stage')?.scrollIntoView({ block: 'nearest', behavior: state.reduced ? 'auto' : 'smooth' });
    });
  }
}

function start(): void {
  const picker = maybe<HTMLSelectElement>('quality'), level = maybe<HTMLOutputElement>('quality-level');
  if (picker) {
    try {
      const saved = localStorage.getItem('vfx-quality');
      if (saved && Array.from(picker.options).some(o => o.value === saved)) quality = saved as Quality;
    } catch { /* Storage is optional. */ }
    picker.value = quality;
    picker.onchange = () => {
      quality = picker.value as Quality;
      if (bridge) bridge.quality = quality;
      try { localStorage.setItem('vfx-quality', quality); } catch { /* Private browsing. */ }
    };
  }
  if (canPushUrl()) {
    siteRootUrl = new URL(siteBasePrefix() || './', location.href).href;
    const icon = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (icon) icon.href = icon.href;
  }
  const main = document.querySelector<HTMLElement>('main');
  const defaultTheme = main?.getAttribute('data-default-theme') ?? document.body.getAttribute('data-default-theme');
  const defaultElement = main?.getAttribute('data-default-element') ?? document.body.getAttribute('data-default-element');
  if (defaultTheme) {
    const found = THEMES.find((t) => t.id === defaultTheme);
    if (found) state.theme = found;
  }
  if (defaultElement) {
    state.element = ELEMENTS.find((e) => e.id === defaultElement) ?? null;
  }

  fillStatic();
  segment('seg-theme', THEMES.map((t) => ({ label: t.title, value: t })), () => state.theme, (t) => { state.theme = t; });
  segment<Element | null>('seg-element', [{ label: 'None', value: null }, ...ELEMENTS.map((e) => ({ label: e.title, value: e as Element | null }))], () => state.element, (e) => { state.element = e; });
  segment<Backdrop>('seg-backdrop', [{ label: 'Dark', value: 'dark' }, { label: 'Dusk', value: 'dusk' }, { label: 'Light', value: 'light' }], () => state.backdrop, (b) => { state.backdrop = b; });
  const reduced = maybe<HTMLInputElement>('sw-reduced');
  if (reduced) {
    reduced.checked = state.reduced;
    reduced.addEventListener('change', () => { state.reduced = reduced.checked; applyState(); });
  }
  const soundSwitch = maybe<HTMLInputElement>('sw-sound');
  if (soundSwitch) soundSwitch.addEventListener('change', () => { setSound(soundSwitch.checked); });
  const q = maybe<HTMLInputElement>('q');
  if (q) {
    const initialQ = new URLSearchParams(location.search).get('q');
    if (initialQ) {
      q.value = initialQ;
      state.query = initialQ;
    }
    q.addEventListener('input', () => { state.query = q.value; filter(); });
  }
  document.documentElement.style.setProperty('--effect-accent', state.theme.roles.primary);
  buildWall();
  wireFilterChips();
  wireExtras();

  const dialog = getDialog();
  maybe('b-close')?.addEventListener('click', () => closeInspector(false));
  dialog?.addEventListener('close', () => closeInspector(false));
  dialog?.addEventListener('click', (e) => { if (e.target === dialog) closeInspector(false); });
  window.addEventListener('popstate', () => {
    if (dialog?.open) closeInspector(true);
  });
  maybe('b-play')?.addEventListener('click', () => { scrubbing = false; if (inspected) inspected.second = false; inspected?.restart(); });
  const tabPlay = maybe<HTMLButtonElement>('t-play');
  const tabGame = maybe<HTMLButtonElement>('t-game');
  if (tabPlay && tabGame) {
    const tabs = [tabPlay, tabGame];
    const pickTab = (tab: HTMLButtonElement): void => {
      codeTab = tab.id === 't-game' ? 'game' : 'play';
      for (const t of tabs) {
        t.setAttribute('aria-selected', String(t === tab));
        t.tabIndex = t === tab ? 0 : -1;
      }
      const note = maybe('copy-note');
      if (note) note.textContent = '';
      renderCode();
    };
    for (const tab of tabs) {
      tab.addEventListener('click', () => pickTab(tab));
      tab.addEventListener('keydown', (e) => {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        const next = tabs[(tabs.indexOf(tab) + 1) % tabs.length];
        if (!next) return;
        e.preventDefault();
        pickTab(next);
        next.focus();
      });
    }
  }
  for (const id of ['b-copy', 'b-copy2']) {
    const button = maybe<HTMLButtonElement>(id);
    button?.addEventListener('click', () => copyCode(button));
  }
  maybe('b-reset2')?.addEventListener('click', () => { document.getElementById('c-reset')?.click(); });
  maybe('b-showcode')?.addEventListener('click', () => {
    maybe('code-head')?.scrollIntoView({ block: 'start', behavior: state.reduced ? 'auto' : 'smooth' });
    maybe<HTMLButtonElement>(codeTab === 'play' ? 't-play' : 't-game')?.focus({ preventScroll: true });
  });
  maybe('b-stop')?.addEventListener('click', () => { scrubbing = false; inspected?.handle?.stop(); if (inspected) inspected.stopped = true; });
  const scrub = getScrub();
  const scrubOut = getScrubOut();
  scrub?.addEventListener('input', () => {
    if (!inspected) return;
    scrubbing = true;
    inspected.seek((Number(scrub.value) / 1000) * inspected.length);
    inspected.draw();
    if (scrubOut) scrubOut.textContent = `${inspected.clock.toFixed(2)} s`;
  });
  maybe<HTMLCanvasElement>('stage')?.addEventListener('pointerdown', (e) => {
    if (!inspected) return;
    const box = inspected.canvas.getBoundingClientRect();
    scrubbing = false;
    inspected.poke(e.clientX - box.left, e.clientY - box.top);
  });

  // Inline effect detail page: open the workbench immediately without a modal.
  const pageEffect = main?.getAttribute('data-effect-page');
  if (pageEffect) {
    const entry = byId.get(pageEffect);
    if (entry) void Promise.all([fullEffect(entry), beforeBridge()]).then(([def]) => {
      const variant = def.aliasVariants && new URLSearchParams(location.search).get('variant');
      if (variant && def.variants && Object.hasOwn(def.variants, variant)) customFor(def).variant = variant;
      openInspector(def, true);
    }).catch(() => { maybe('stage')?.setAttribute('aria-label', 'Preview unavailable'); });
  } else {
    window.addEventListener('hashchange', route);
    route();
  }

  let resizeTimer = 0;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(applyState, 150);
  });

  if (cards.size === 0 && !pageEffect && !dialog) return;

  let last = performance.now();
  const tick = (now: number): void => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (inspected) {
      if (!scrubbing && inspected.ready && inspected.vfx) {
        inspected.step(dt);
        inspected.draw();
        if (scrub) scrub.value = String(Math.round((Math.min(inspected.clock, inspected.length) / inspected.length) * 1000));
        if (scrubOut) scrubOut.textContent = `${Math.min(inspected.clock, inspected.length).toFixed(2)} s`;
      }
    } else {
      const next = waiting.values().next().value;
      if (next) { waiting.delete(next); void prepare(next); }
      const first = prepared.values().next().value;
      if (first) { prepared.delete(first); still(first); }
      for (const runner of visible) {
        if (runner === first || !runner.ready || !runner.vfx || runner.canvas.clientWidth === 0) continue;
        if (!prefersReduced || runner.hovered) {
          runner.step(dt);
          runner.draw();
        }
      }
    }
    const label = quality === 'auto' && bridge?.qualityLevel !== undefined ? String(bridge.qualityLevel) : '';
    if (level && level.value !== label) level.value = label;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

start();
