// The gallery's Customise panel: every option a game can give an effect (Styling in core/types.ts) as a control. What
// each effect offers is read from its definition when it is opened (its variants, parts, parameters, sounds, camera
// feel, flashes, text and the particle kinds it draws), never listed here. The preview plays with exactly the style
// these controls make, through vfx.play, and the code tabs print that same style, so what is copied is what was seen.
import { describeEffect } from '../core/describe.ts';
import { MARK_FLOATS } from '../core/glsl.ts';
import { createVfx, resolveLook } from '../core/player.ts';
import { MARK_SHAPES, ROLES, SOUND_NAMES } from '../core/types.ts';
import type { EffectDef, Element, MarkShape, PartStyle, Rgb, Role, SoundName, Styling, Theme, ThemedSprite } from '../core/types.ts';

export type ColorMode = 'theme' | 'one' | 'combo' | 'roles';
/** Options that multiply or add: the value that changes nothing. */
const NUM_BASE = {
  hue: 0, saturation: 1, brightness: 1,
  scale: 1, intensity: 1, speed: 1, opacity: 1, glow: 1, density: 1,
  particleSize: 1, gravity: 1, wind: 0, spin: 0,
  volume: 1, pitch: 1,
  shake: 1, zoom: 1, hitstop: 1, flash: 1,
} as const;
type NumKey = keyof typeof NUM_BASE;
/** Options that stand in place of the theme's or the element's value; null keeps theirs. */
type OverKey = 'lift' | 'jitter' | 'edge' | 'outline' | 'pixel' | 'fps' | 'chunk' | 'solid';
type PartNum = 'size' | 'opacity' | 'glow' | 'density';

export interface PartCustom { off: boolean; recolour: boolean; color: string; size: number; opacity: number; glow: number; density: number }

/** Everything the panel holds for one effect. Kept per effect for the visit, so closing and reopening keeps it. */
export interface Custom {
  variant: string | null;
  mode: ColorMode;
  one: string;
  combo: [string, string, string, string];
  comboCore: boolean;
  roleOn: Partial<Record<Role, boolean>>;
  roleColor: Partial<Record<Role, string>>;
  backdrop: 'dark' | 'light' | null;
  /** Id of a theme to play this effect in, other than the game's. */
  theme: string | null;
  nums: Record<NumKey, number>;
  over: Record<OverKey, number | null>;
  font: { family: string | null; weight: number | null; outline: number | null };
  stretch: [number, number];
  mirror: boolean;
  reduced: boolean;
  shapes: Partial<Record<ThemedSprite, MarkShape>>;
  sounds: Partial<Record<SoundName, SoundName | false>>;
  parts: Record<string, PartCustom>;
  params: Record<string, number>;
}

export function freshCustom(): Custom {
  return {
    variant: null, mode: 'theme', one: '#ff2d95', combo: ['#ff2d95', '#7a00ff', '#fff36b', '#ffffff'], comboCore: false, roleOn: {}, roleColor: {},
    backdrop: null, theme: null, nums: { ...NUM_BASE },
    over: { lift: null, jitter: null, edge: null, outline: null, pixel: null, fps: null, chunk: null, solid: null },
    font: { family: null, weight: null, outline: null },
    stretch: [1, 1], mirror: false, reduced: false, shapes: {}, sounds: {}, parts: {}, params: {},
  };
}

const freshPart = (): PartCustom => ({ off: false, recolour: false, color: '#ffffff', size: 1, opacity: 1, glow: 1, density: 1 });

// ---------------------------------------------------------------- what an effect offers

/** What the open effect has that can be changed, read from its definition. */
export interface Offer {
  /** Its named variants, with what each looks like. */
  variants: { name: string; about: string }[];
  /** Named parts, in the order the effect first draws them. */
  parts: string[];
  /** Drawn layers with no name yet: they change only with the whole effect. */
  unnamed: number;
  sounds: SoundName[];
  /** Which camera feel it asks for. */
  shake: boolean;
  zoom: boolean;
  hitstop: boolean;
  /** Has full-screen flashes. */
  flash: boolean;
  lights: boolean;
  text: boolean;
  /** The theme's particle kinds it draws. */
  kinds: ThemedSprite[];
}

const KINDS: readonly ThemedSprite[] = ['spark', 'mote', 'puff', 'shard', 'flare'];

export function offerOf(def: EffectDef, theme: Theme, element: Element | null): Offer {
  const info = describeEffect(def, theme, { element });
  const parts: string[] = [];
  let unnamed = 0;
  for (const layer of info.layers) {
    if (layer.name === undefined) unnamed += 1;
    else if (!parts.includes(layer.name)) parts.push(layer.name);
  }
  const sounds: SoundName[] = [];
  for (const s of info.sounds) if (!sounds.includes(s.name)) sounds.push(s.name);
  return {
    variants: Object.entries(def.variants ?? {}).map(([name, v]) => ({ name, about: typeof v.about === 'string' ? v.about : '' })),
    parts, unnamed, sounds,
    shake: info.feel.some((f) => f.shake > 0),
    zoom: info.feel.some((f) => f.zoom > 0),
    hitstop: info.feel.some((f) => f.hitstop > 0),
    flash: info.flashes > 0,
    lights: info.layers.some((l) => l.kind === 'light'),
    text: info.layers.some((l) => l.kind === 'text'),
    kinds: kindsUsed(def, theme, element),
  };
}

/**
 * Which of the theme's particle kinds an effect draws, found by playing it: twice, each time with every kind swapped
 * (through Styling.shapes) for a different mark, counting the marks of each shape in its frames. A kind is drawn when
 * its first mark appears more often in the first play than in the second. Marks the effect names directly stay the same
 * in both plays, so they cancel out; particles drawn by a sim are counted too.
 */
function kindsUsed(def: EffectDef, theme: Theme, element: Element | null): ThemedSprite[] {
  const cyclic = def.timing === 'loop' || def.timing === 'sustained' || def.timing === 'reactive';
  const span = cyclic ? Math.max(def.duration * 2, 2.4) : def.duration;
  const tally = (offset: number): number[] => {
    const counts = new Array<number>(MARK_SHAPES.length).fill(0);
    const shapes: Partial<Record<ThemedSprite, MarkShape>> = {};
    KINDS.forEach((kind, i) => { shapes[kind] = MARK_SHAPES[offset + i]; });
    const vfx = createVfx({ theme, element, effects: [def], unit: 1, seed: 5 });
    const handle = vfx.play(def, { seed: 1, shapes });
    const look = (t: number): void => {
      vfx.setTime(t);
      const f = vfx.frame();
      for (let i = 0; i < f.markCount; i += 1) {
        const shape = f.marks[i * MARK_FLOATS + 3] ?? -1;
        if (shape >= 0 && shape < counts.length) counts[shape] = (counts[shape] ?? 0) + 1;
      }
    };
    for (let i = 1; i <= 12; i += 1) look((span * i) / 12.5);
    if (cyclic) {
      vfx.setTime(span);
      handle.stop();
      const release = def.release ?? 0.3;
      for (let i = 1; i <= 3; i += 1) look(span + (release * i) / 3.5);
    }
    vfx.clear();
    return counts;
  };
  const first = tally(0);
  const second = tally(KINDS.length);
  return KINDS.filter((_, i) => (first[i] ?? 0) > (second[i] ?? 0));
}

// ---------------------------------------------------------------- the style and its code

/** What the page's game is set to, which a play's own option has to differ from to count as a change. */
export interface GameSetting {
  themes: readonly Theme[];
  theme: Theme;
  backdrop: 'dark' | 'light';
}

const r3 = (v: number): number => Math.round(v * 1000) / 1000;
const differs = (v: number, base: number): boolean => Math.abs(v - base) > 1e-9;
const PART_NUMS: readonly PartNum[] = ['size', 'opacity', 'glow', 'density'];

/** The style the controls describe, with only what was changed, in the order the code prints it. */
export function toStyling(c: Custom, def: EffectDef, offer: Offer, game: GameSetting): Styling {
  const s: Styling = {};
  const n = c.nums;
  const num = (key: NumKey): void => { if (differs(n[key], NUM_BASE[key])) s[key] = r3(n[key]); };
  const over = (key: OverKey): void => { const v = c.over[key]; if (v !== null) s[key] = r3(v); };
  if (c.variant !== null && offer.variants.some((v) => v.name === c.variant)) s.variant = c.variant;
  if (c.mode === 'one') s.colors = c.one;
  else if (c.mode === 'combo') s.colors = c.combo.slice(0, c.comboCore ? 4 : 3);
  else if (c.mode === 'roles') {
    const named: Partial<Record<Role, string>> = {};
    for (const role of ROLES) {
      const v = c.roleColor[role];
      if (c.roleOn[role] && v) named[role] = v;
    }
    if (Object.keys(named).length > 0) s.colors = named;
  }
  num('hue'); num('saturation'); num('brightness');
  if (c.backdrop !== null && c.backdrop !== game.backdrop) s.backdrop = c.backdrop;
  const theme = game.themes.find((t) => t.id === c.theme);
  if (theme && theme !== game.theme) s.theme = theme;
  over('edge'); over('outline'); over('pixel'); over('fps'); over('chunk'); over('solid');
  if (offer.text) {
    const font: { family?: string; weight?: number; outline?: number } = {};
    if (c.font.family !== null) font.family = c.font.family;
    if (c.font.weight !== null) font.weight = Math.round(c.font.weight);
    if (c.font.outline !== null) font.outline = r3(c.font.outline);
    if (Object.keys(font).length > 0) s.font = font;
  }
  num('scale');
  if (differs(c.stretch[0], 1) || differs(c.stretch[1], 1)) s.stretch = [r3(c.stretch[0]), r3(c.stretch[1])];
  num('intensity'); num('speed'); num('opacity'); num('glow'); num('density');
  num('particleSize'); num('gravity'); num('wind'); num('spin');
  if (offer.sounds.length > 0) {
    num('volume'); num('pitch');
    const sounds: Partial<Record<SoundName, SoundName | false>> = {};
    for (const name of offer.sounds) {
      const to = c.sounds[name];
      if (to !== undefined && to !== name) sounds[name] = to;
    }
    if (Object.keys(sounds).length > 0) s.sounds = sounds;
  }
  if (offer.shake) num('shake');
  if (offer.zoom) num('zoom');
  if (offer.hitstop) num('hitstop');
  if (offer.flash) num('flash');
  if (c.reduced) s.reduced = true;
  if (c.mirror) s.mirror = true;
  const shapes: Partial<Record<ThemedSprite, MarkShape>> = {};
  for (const kind of offer.kinds) {
    const to = c.shapes[kind];
    if (to) shapes[kind] = to;
  }
  if (Object.keys(shapes).length > 0) s.shapes = shapes;
  over('lift'); over('jitter');
  const parts: Record<string, PartStyle> = {};
  for (const name of offer.parts) {
    const p = c.parts[name];
    if (!p) continue;
    if (p.off) {
      parts[name] = { off: true };
      continue;
    }
    const o: PartStyle = {};
    if (p.recolour) o.colors = p.color;
    for (const key of PART_NUMS) if (differs(p[key], 1)) o[key] = r3(p[key]);
    if (Object.keys(o).length > 0) parts[name] = o;
  }
  if (Object.keys(parts).length > 0) s.parts = parts;
  const params: Record<string, number> = {};
  for (const name of Object.keys(def.params)) {
    const v = c.params[name];
    const spec = def.params[name];
    if (v !== undefined && spec && differs(v, spec.default)) params[name] = r3(v);
  }
  if (Object.keys(params).length > 0) s.params = params;
  return s;
}

/** How many things a style changes: each option, and each sound, shape, part and parameter inside one. */
export function changeCount(s: Styling): number {
  let n = 0;
  for (const [key, value] of Object.entries(s)) {
    n += (key === 'sounds' || key === 'shapes' || key === 'parts' || key === 'params') && value && typeof value === 'object' ? Object.keys(value).length : 1;
  }
  return n;
}

const IDENT = /^[A-Za-z_$][\w$]*$/;

/** A value as JavaScript source, on one line. */
export function lit(value: unknown): string {
  if (typeof value === 'string') return `'${value.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
  if (typeof value === 'number') return String(r3(value));
  if (typeof value === 'boolean') return String(value);
  if (Array.isArray(value)) return `[${value.map(lit).join(', ')}]`;
  if (value && typeof value === 'object') {
    const entries = Object.entries(value);
    if (entries.length === 0) return '{}';
    return `{ ${entries.map(([k, v]) => `${IDENT.test(k) ? k : lit(k)}: ${lit(v)}`).join(', ')} }`;
  }
  return 'undefined';
}

/** A style's options as source, one `key: value` each. A theme is written as the name it is imported by. */
function entriesOf(st: Styling): string[] {
  return Object.entries(st).map(([k, v]) => (k === 'theme' && v && typeof v === 'object' && 'id' in v ? `theme: ${String(v.id)}` : `${k}: ${lit(v)}`));
}

/** The import a style's own theme needs, in the same form as the page's setup sample. */
const themeImport = (st: Styling): string[] => (st.theme ? [`import { ${st.theme.id} } from './vfx/themes/${st.theme.id}.ts';`, ''] : []);

export interface CodeContext {
  /** Directed effects take `rotation` from the game. */
  rotation: boolean;
  /** The `text` option, for effects that show text. */
  text: string | null;
  /** A game event bound to this effect, for the cue line. */
  event: string | undefined;
  /** The theme's and element's exported names, for createVfx. */
  theme: string;
  element: string | null;
}

const cyclicDef = (def: EffectDef): boolean => def.timing === 'loop' || def.timing === 'sustained' || def.timing === 'reactive';

function where(o: CodeContext): string[] {
  const head = ['x', 'y'];
  if (o.rotation) head.push('rotation');
  if (o.text !== null) head.push(`text: ${lit(o.text)}`);
  return head;
}

/** The one call that plays the preview's effect as it looks now. */
export function playCode(def: EffectDef, st: Styling, o: CodeContext): string {
  const head = where(o);
  const entries = entriesOf(st);
  const cyclic = cyclicDef(def);
  const call = `${cyclic ? 'const handle = ' : ''}fx.play(${lit(def.id)}, `;
  const one = `${call}{ ${[...head, ...entries].join(', ')} });`;
  const lines = [...themeImport(st), ...(one.length <= 76 ? [one] : [`${call}{`, `  ${head.join(', ')},`, ...entries.map((e) => `  ${e},`), '});'])];
  if (cyclic) lines.push('handle.stop();   // when it should end');
  if (def.timing === 'transition') lines.push("// swap scenes when on.signal reports 'covered'");
  if (o.event) {
    lines.push('', '// or let the game event choose the effect');
    if (entries.length > 0) lines.push('// (to style those plays too, see Whole game)');
    lines.push(`fx.cue(${lit(o.event)}, { ${head.join(', ')} });`);
  }
  return lines.join('\n');
}

/** The same style for every play of the effect in a game: createVfx's `styles`. */
export function gameCode(def: EffectDef, st: Styling, o: CodeContext): string {
  const entries = entriesOf(st);
  const key = lit(def.id);
  let style: string[];
  if (entries.length === 0) style = [`    ${key}: {},   // change something above`];
  else {
    const one = `    ${key}: { ${entries.join(', ')} },`;
    style = one.length <= 76 ? [one] : [`    ${key}: {`, ...entries.map((e) => `      ${e},`), '    },'];
  }
  const setup = [`theme: ${o.theme}`];
  if (o.element) setup.push(`element: ${o.element}`);
  setup.push('effects: EFFECTS', 'events: BINDINGS');
  const head = where(o).join(', ');
  const themes = [o.theme, ...(st.theme && st.theme.id !== o.theme ? [st.theme.id] : [])];
  const lines = [
    "import { createVfx } from './vfx/core/index.ts';",
    ...themes.map((t) => `import { ${t} } from './vfx/themes/${t}.ts';`),
    ...(o.element ? [`import { ${o.element} } from './vfx/elements/index.ts';`] : []),
    "import { EFFECTS } from './vfx/effects/index.ts';",
    "import { BINDINGS } from './vfx/events/bindings.ts';",
    '',
    'const fx = createVfx({',
    `  ${setup.join(', ')},`,
    '  styles: {',
    ...style,
    '  },',
    '});',
    '',
    '// every play of it now looks like the preview',
    `${cyclicDef(def) ? 'const handle = ' : ''}fx.play(${key}, { ${head} });`,
  ];
  if (o.event) lines.push(`fx.cue(${lit(o.event)}, { ${head} });   // styled as well`);
  return lines.join('\n');
}

// ---------------------------------------------------------------- the panel

export interface PanelContext {
  def: EffectDef;
  custom: Custom;
  offer: Offer;
  game: GameSetting;
  /** The element the preview gives this effect: null when none is chosen or the effect takes none. */
  element: Element | null;
  /** The page shows everything in reduced motion. */
  reduced: boolean;
  sound(): boolean;
  /** Switch the page's sound; returns whether it is on afterwards (it can be unavailable). */
  setSound(on: boolean): boolean;
  /** A control changed the custom state. */
  changed(): void;
  /** Draw the panel again (after a change that alters what other controls show), keeping focus on `focusId`. */
  redraw(focusId: string): void;
  resetAll(): void;
}

const ONE_PRESETS: readonly string[] = ['#ff2d95', '#ff5a1f', '#ffd400', '#39ff88', '#00e5ff', '#3d7bff', '#9b5cff', '#ffffff'];
const COMBO_PRESETS: readonly { name: string; colors: readonly [string, string, string] }[] = [
  { name: 'Magenta, violet and lemon', colors: ['#ff2d95', '#7a00ff', '#fff36b'] },
  { name: 'Ember: orange, crimson and amber', colors: ['#ff5a1f', '#b3001b', '#ffd36b'] },
  { name: 'Frost: ice blue, deep blue and white', colors: ['#7fdcff', '#2a6cff', '#ffffff'] },
  { name: 'Toxic: lime, green and pale yellow', colors: ['#7dff3a', '#0b8f3a', '#e8ff6b'] },
  { name: 'Gold: gold, orange and cream', colors: ['#ffd400', '#ff8a00', '#fff6c2'] },
  { name: 'Void: lilac, deep purple and pink', colors: ['#b57bff', '#2b0a5c', '#ff6bd5'] },
];
const MODES: readonly { mode: ColorMode; label: string }[] = [
  { mode: 'theme', label: 'Theme' }, { mode: 'one', label: 'One colour' }, { mode: 'combo', label: 'Combination' }, { mode: 'roles', label: 'By role' },
];
const COMBO_LABELS = ['Main', 'Second', 'Highlight', 'Core'] as const;
const FONTS: readonly { label: string; value: string }[] = [
  { label: 'Sans serif', value: 'system-ui, sans-serif' },
  { label: 'Serif', value: 'Georgia, "Times New Roman", serif' },
  { label: 'Monospace', value: '"Courier New", monospace' },
  { label: 'Rounded', value: '"Arial Rounded MT Bold", "Trebuchet MS", sans-serif' },
  { label: 'Heavy', value: 'Impact, "Arial Black", sans-serif' },
];

const h = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text) node.textContent = text;
  return node;
};
const safeId = (name: string): string => name.replace(/[^A-Za-z0-9_-]/g, '_');
/** A paragraph whose `quoted` words are shown as code. */
const rich = (cls: string, text: string): HTMLParagraphElement => {
  const p = h('p', cls);
  text.split('`').forEach((bit, i) => p.append(i % 2 === 1 ? h('code', '', bit) : bit));
  return p;
};
const toHex = (c: Rgb): string => `#${c.map((v) => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, '0')).join('')}`;

/** '#abc', 'abc', '#aabbcc' or 'aabbcc' as '#aabbcc', or null. */
export function normHex(value: string): string | null {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(value.trim());
  if (!m || !m[1]) return null;
  const x = m[1].length === 3 ? m[1].replace(/./g, (ch) => ch + ch) : m[1];
  return `#${x.toLowerCase()}`;
}

function resetButton(label: string): HTMLButtonElement {
  const b = h('button', 'rs', '↺');
  b.type = 'button';
  b.title = label;
  b.setAttribute('aria-label', label);
  return b;
}

/** A step that lands on round numbers; whole numbers for a whole-number range. */
function stepFor(min: number, max: number, base: number): number {
  if (Number.isInteger(min) && Number.isInteger(max) && Number.isInteger(base) && max - min >= 4) return 1;
  const raw = (max - min) / 200;
  const p = 10 ** Math.floor(Math.log10(raw));
  const k = raw / p;
  return p * (k >= 5 ? 5 : k >= 2 ? 2 : 1);
}

interface SliderSpec {
  id: string;
  label: string;
  /** The option's name in code, shown as the row's tooltip. */
  key?: string;
  min: number;
  max: number;
  step: number;
  /** The unchanged value; null for "as the theme has it". */
  base: number | null;
  get(): number | null;
  set(v: number | null): void;
  /** Where the slider rests while the value is null. */
  rest?: number;
  digits?: number;
  cls?: string;
}

/** One labelled slider with its value and a reset (the button, or a double-click on the slider or its label). */
function slider(o: SliderSpec, after: () => void): HTMLDivElement {
  const row = h('div', o.cls ?? 'ctl');
  const input = h('input');
  input.type = 'range';
  input.id = o.id;
  input.min = String(o.min);
  input.max = String(o.max);
  input.step = String(o.step);
  const label = h('label', '', o.label);
  label.htmlFor = o.id;
  if (o.key) row.title = `${o.key} in the code`;
  const out = h('output');
  out.setAttribute('for', o.id);
  const digits = o.digits ?? (o.step >= 1 ? 0 : 2);
  const reset = o.cls ? null : resetButton(`Reset ${o.label}`);
  const sync = (): void => {
    const v = o.get();
    input.value = String(v ?? o.rest ?? o.base ?? o.min);
    out.textContent = v === null ? 'theme' : v.toFixed(digits);
    const changed = v !== null && (o.base === null || differs(v, o.base));
    row.classList.toggle('changed', changed);
    if (reset) reset.disabled = !changed;
  };
  const back = (): void => {
    o.set(o.base);
    sync();
    after();
  };
  input.addEventListener('input', () => {
    o.set(Number(input.value));
    sync();
    after();
  });
  input.addEventListener('dblclick', back);
  label.addEventListener('dblclick', back);
  reset?.addEventListener('click', back);
  sync();
  row.append(label, input, out);
  if (reset) row.append(reset);
  return row;
}

/** A labelled select with a reset to its first option. `value` '' is "as it is". */
function choice(id: string, label: string, options: readonly { value: string; text: string }[], get: () => string, set: (v: string) => void, after: () => void): HTMLDivElement {
  const row = h('div', 'ctl sel');
  const name = h('label', '', label);
  name.htmlFor = id;
  const select = h('select');
  select.id = id;
  for (const o of options) {
    const option = h('option', '', o.text);
    option.value = o.value;
    select.append(option);
  }
  select.value = get();
  const reset = resetButton(`Reset ${label}`);
  const sync = (): void => { reset.disabled = select.value === ''; row.classList.toggle('changed', select.value !== ''); };
  select.addEventListener('change', () => { set(select.value); sync(); after(); });
  reset.addEventListener('click', () => { select.value = ''; set(''); sync(); after(); });
  sync();
  row.append(name, select, reset);
  return row;
}

/** A colour picker and its hex text, kept in step. */
function colourField(id: string, label: string, get: () => string, set: (v: string) => void, after: () => void): HTMLDivElement {
  const row = h('div', 'crow');
  const name = h('label', '', label);
  name.htmlFor = id;
  const pick = h('input');
  pick.type = 'color';
  pick.id = id;
  pick.value = get();
  const text = h('input', 'hex');
  text.type = 'text';
  text.id = `${id}-hex`;
  text.value = get();
  text.maxLength = 7;
  text.spellcheck = false;
  text.autocomplete = 'off';
  text.setAttribute('aria-label', `${label}, as a hex colour`);
  pick.addEventListener('input', () => {
    set(pick.value);
    text.value = pick.value;
    text.removeAttribute('aria-invalid');
    after();
  });
  text.addEventListener('input', () => {
    const v = normHex(text.value);
    if (!v) {
      text.setAttribute('aria-invalid', 'true');
      return;
    }
    text.removeAttribute('aria-invalid');
    set(v);
    pick.value = v;
    after();
  });
  text.addEventListener('blur', () => {
    text.value = get();
    text.removeAttribute('aria-invalid');
  });
  row.append(name, pick, text);
  return row;
}

function switchRow(id: string, label: string, checked: boolean, onChange: (on: boolean) => void): HTMLLabelElement {
  const row = h('label', 'switch');
  row.htmlFor = id;
  const box = h('input');
  box.type = 'checkbox';
  box.id = id;
  box.checked = checked;
  box.addEventListener('change', () => onChange(box.checked));
  row.append(box, label);
  return row;
}

type GroupKey = 'colours' | 'size' | 'motion' | 'camera' | 'sound' | 'art' | 'shapes' | 'parts' | 'params';
interface Group { el: HTMLDetailsElement; body: HTMLDivElement; count: HTMLSpanElement }

/** Groups remember being opened or closed for the visit, across effects. */
const opened: Partial<Record<GroupKey, boolean>> = {};

function group(key: GroupKey, title: string, open: boolean): Group {
  const el = h('details', 'grp');
  el.id = `g-${key}`;
  el.open = opened[key] ?? open;
  el.addEventListener('toggle', () => { opened[key] = el.open; });
  const summary = h('summary', '', title);
  const count = h('span', 'n');
  summary.append(count);
  const body = h('div', 'grp-body');
  el.append(summary, body);
  return { el, body, count };
}

/** Which group each option is changed in, for the counts on the group headings. */
const GROUP_OF: Partial<Record<keyof Styling, GroupKey>> = {
  colors: 'colours', hue: 'colours', saturation: 'colours', brightness: 'colours', backdrop: 'colours',
  scale: 'size', stretch: 'size', intensity: 'size', speed: 'size', opacity: 'size', glow: 'size', density: 'size', mirror: 'size',
  particleSize: 'motion', gravity: 'motion', wind: 'motion', spin: 'motion', lift: 'motion', jitter: 'motion',
  shake: 'camera', zoom: 'camera', hitstop: 'camera', flash: 'camera', reduced: 'camera',
  volume: 'sound', pitch: 'sound', sounds: 'sound',
  theme: 'art', edge: 'art', outline: 'art', pixel: 'art', fps: 'art', chunk: 'art', solid: 'art', font: 'art',
  shapes: 'shapes', parts: 'parts', params: 'params',
};

/** Fill `root` with the panel for the effect in `ctx`. Every control writes into ctx.custom and calls ctx.changed(). */
export function buildPanel(root: HTMLElement, ctx: PanelContext): void {
  const { def, custom: c, offer, game } = ctx;
  const playTheme = game.themes.find((t) => t.id === c.theme) ?? game.theme;
  const look = resolveLook(playTheme, ctx.element, c.backdrop ?? game.backdrop);
  root.textContent = '';
  const groups: Partial<Record<GroupKey, Group>> = {};
  const total = h('span', 'total');
  const counts = (): void => {
    const s = toStyling(c, def, offer, game);
    const n: Partial<Record<GroupKey, number>> = {};
    for (const [key, value] of Object.entries(s)) {
      const g = GROUP_OF[key as keyof Styling];
      if (g) n[g] = (n[g] ?? 0) + (value && typeof value === 'object' && (key === 'sounds' || key === 'shapes' || key === 'parts' || key === 'params') ? Object.keys(value).length : 1);
    }
    for (const key of Object.keys(groups) as GroupKey[]) {
      const g = groups[key];
      if (g) g.count.textContent = (n[key] ?? 0) > 0 ? `${n[key]} changed` : '';
    }
    const sum = changeCount(s);
    total.textContent = sum > 0 ? `${sum} changed` : 'as the effect ships';
  };
  const after = (): void => {
    counts();
    ctx.changed();
  };
  const num = (key: NumKey, label: string, min: number, max: number, step: number, digits?: number): HTMLDivElement =>
    slider({ id: `c-${key}`, label, key, min, max, step, base: NUM_BASE[key], digits, get: () => c.nums[key], set: (v) => { c.nums[key] = v ?? NUM_BASE[key]; } }, after);
  const over = (key: OverKey, label: string, min: number, max: number, step: number, rest: number, digits?: number): HTMLDivElement =>
    slider({ id: `c-${key}`, label, key, min, max, step, base: null, rest, digits, get: () => c.over[key], set: (v) => { c.over[key] = v; } }, after);

  const head = h('div', 'cust-head');
  const title = h('h3', '', 'Customise');
  title.id = 'cust-title';
  const resetAll = h('button', 'btn small', 'Reset all');
  resetAll.type = 'button';
  resetAll.id = 'c-reset';
  resetAll.addEventListener('click', () => ctx.resetAll());
  head.append(title, total, resetAll);
  root.append(head, h('p', 'hint', 'Every change replays the preview and rewrites the code below. Double-click a slider, or press ↺, to put it back.'));

  // ---- variants: the effect's own ready-made restyles; everything below is laid over the one picked
  if (offer.variants.length > 0) {
    const box = h('div', 'vars');
    const label = h('span', 'vars-label', 'Variant');
    label.id = 'c-var-label';
    const row = h('div', 'vars-row');
    row.setAttribute('role', 'group');
    row.setAttribute('aria-labelledby', 'c-var-label');
    const about = h('p', 'hint');
    const pick = (name: string | null): void => {
      c.variant = name;
      for (const b of row.querySelectorAll('button')) b.setAttribute('aria-pressed', String((b.dataset.name || null) === name));
      const chosen = offer.variants.find((v) => v.name === name);
      about.textContent = chosen ? `${chosen.about} The controls below are laid over it.` : 'As the effect ships. Pick a variant to start from one of its ready-made looks.';
    };
    for (const v of [{ name: '', about: 'As the effect ships' }, ...offer.variants]) {
      const b = h('button', '', v.name || 'As shipped');
      b.type = 'button';
      b.id = v.name ? `c-var-${safeId(v.name)}` : 'c-var-none';
      b.dataset.name = v.name;
      b.title = v.about;
      b.addEventListener('click', () => { pick(v.name || null); after(); });
      row.append(b);
    }
    pick(c.variant);
    box.append(label, row, about);
    root.append(box);
  }

  // ---- colours
  const colours = (groups.colours = group('colours', 'Colours', true));
  const modes = h('div', 'seg modes');
  modes.setAttribute('role', 'group');
  modes.setAttribute('aria-label', 'How to colour it');
  const area = h('div', 'cmode');
  const showMode = (): void => {
    for (const b of modes.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.mode === c.mode));
    area.textContent = '';
    if (c.mode === 'theme') {
      const chips = h('div', 'palette');
      for (const role of ['primary', 'secondary', 'accent', 'core'] as const) {
        const chip = h('span', 'pal');
        const dot = h('i');
        dot.style.background = toHex(look.rgb[role]);
        chip.append(dot, role);
        chips.append(chip);
      }
      const whose = `${playTheme.title} style${ctx.element ? ` with ${ctx.element.title}` : ''}`;
      area.append(chips, h('p', 'hint', `The colours the ${whose} gives it${c.variant ? ', or the variant\'s own' : ''}. Pick another mode to recolour it.`));
    } else if (c.mode === 'one') {
      area.append(colourField('c-one', 'Colour', () => c.one, (v) => { c.one = v; }, after));
      const row = h('div', 'swatches');
      for (const hex of ONE_PRESETS) {
        const b = h('button', 'sw');
        b.type = 'button';
        b.style.background = hex;
        b.setAttribute('aria-label', `Use ${hex}`);
        b.title = hex;
        b.addEventListener('click', () => { c.one = hex; showMode(); after(); });
        row.append(b);
      }
      area.append(row, h('p', 'hint', 'The whole effect in this colour; its lighter and darker companions are worked out.'));
    } else if (c.mode === 'combo') {
      const coreBox = h('input');
      const coreHint = h('p', 'hint');
      const coreText = (): void => {
        coreHint.textContent = c.comboCore ? 'Main, second, highlight and the hot core.' : 'Main, second and highlight; the hot core is worked out from the main colour. Tick Core to set it.';
      };
      COMBO_LABELS.forEach((label, i) => {
        // Picking a core colour ticks Core in place: re-drawing the fields would close the picker being dragged.
        const field = colourField(`c-combo-${i}`, label, () => c.combo[i] ?? '#ffffff', (v) => {
          c.combo[i] = v;
          if (i === 3 && !c.comboCore) {
            c.comboCore = true;
            coreBox.checked = true;
            field.classList.remove('off');
            coreText();
          }
        }, after);
        if (i === 3) {
          coreBox.type = 'checkbox';
          coreBox.id = 'c-combo-core';
          coreBox.checked = c.comboCore;
          coreBox.setAttribute('aria-label', 'Set the core colour');
          coreBox.addEventListener('change', () => {
            c.comboCore = coreBox.checked;
            field.classList.toggle('off', !c.comboCore);
            coreText();
            after();
          });
          field.prepend(coreBox);
          field.classList.toggle('off', !c.comboCore);
        }
        area.append(field);
      });
      coreText();
      const row = h('div', 'swatches');
      for (const preset of COMBO_PRESETS) {
        const b = h('button', 'sw combo');
        b.type = 'button';
        const [a, m, z] = preset.colors;
        b.style.background = `linear-gradient(90deg, ${a} 0 34%, ${m} 34% 67%, ${z} 67%)`;
        b.setAttribute('aria-label', preset.name);
        b.title = preset.name;
        b.addEventListener('click', () => { c.combo = [a, m, z, c.combo[3]]; showMode(); after(); });
        row.append(b);
      }
      area.append(row, coreHint);
    } else {
      const grid = h('div', 'roles');
      for (const role of ROLES) {
        const cell = h('div', 'role');
        const id = `c-role-${role}`;
        const box = h('input');
        box.type = 'checkbox';
        box.id = `${id}-on`;
        box.checked = c.roleOn[role] === true;
        const name = h('label', '', role);
        name.htmlFor = box.id;
        const current = (): string => c.roleColor[role] ?? toHex(look.rgb[role]);
        const field = colourField(id, role, current, (v) => { c.roleColor[role] = v; c.roleOn[role] = true; box.checked = true; cell.classList.remove('off'); }, after);
        field.querySelector('label')?.remove();
        field.querySelector('input[type="color"]')?.setAttribute('aria-label', `${role} colour`);
        box.addEventListener('change', () => {
          c.roleOn[role] = box.checked;
          if (box.checked) c.roleColor[role] = current();
          cell.classList.toggle('off', !box.checked);
          after();
        });
        cell.classList.toggle('off', !box.checked);
        cell.append(box, name, field);
        grid.append(cell);
      }
      area.append(grid, h('p', 'hint', 'Exact colours for the roles you tick; the rest stay as the theme has them. dark, light and ink are smoke, paper and outline.'));
    }
  };
  for (const { mode, label } of MODES) {
    const b = h('button', '', label);
    b.type = 'button';
    b.id = `c-mode-${mode}`;
    b.dataset.mode = mode;
    b.addEventListener('click', () => { c.mode = mode; showMode(); after(); });
    modes.append(b);
  }
  showMode();
  const other = game.backdrop === 'dark' ? 'light' : 'dark';
  colours.body.append(
    modes, area,
    num('hue', 'Hue shift', -180, 180, 1, 0),
    num('saturation', 'Saturation', 0, 2, 0.02),
    num('brightness', 'Brightness', 0, 2, 0.02),
    choice('c-backdrop', 'Drawn over', [
      { value: '', text: `the game's ${game.backdrop} backdrop` },
      { value: other, text: `a ${other} background` },
    ], () => (c.backdrop === null || c.backdrop === game.backdrop ? '' : c.backdrop), (v) => { c.backdrop = v === '' ? null : (v as 'dark' | 'light'); }, () => { after(); ctx.redraw('c-backdrop'); }),
  );
  root.append(colours.el);

  // ---- size and timing
  const size = (groups.size = group('size', 'Size and timing', true));
  size.body.append(
    num('scale', 'Size', 0.25, 3, 0.05),
    slider({ id: 'c-length', label: 'Length', key: 'stretch[0]', min: 0.25, max: 3, step: 0.05, base: 1, get: () => c.stretch[0], set: (v) => { c.stretch[0] = v ?? 1; } }, after),
    slider({ id: 'c-width', label: 'Width', key: 'stretch[1]', min: 0.25, max: 3, step: 0.05, base: 1, get: () => c.stretch[1], set: (v) => { c.stretch[1] = v ?? 1; } }, after),
    num('intensity', 'Intensity', 0.25, 3, 0.05),
    num('speed', 'Speed', 0.1, 3, 0.05),
    num('opacity', 'Opacity', 0, 1, 0.01),
    num('glow', 'Glow', 0, 4, 0.05),
    num('density', 'Particles', 0, 2, 0.05),
    switchRow('c-mirror', 'Mirror it across its forward axis', c.mirror, (on) => { c.mirror = on; after(); }),
  );
  root.append(size.el);

  // ---- motion
  const motion = (groups.motion = group('motion', 'Motion', false));
  motion.body.append(
    num('particleSize', 'Particle size', 0.25, 4, 0.05),
    num('gravity', 'Gravity', -2, 2, 0.05),
    num('wind', 'Wind', -10, 10, 0.1, 1),
    num('spin', 'Spin', -6, 6, 0.05),
    over('lift', 'Drift up', -4, 4, 0.1, look.lift, 1),
    over('jitter', 'Jitter', 0, 1, 0.01, look.jitter),
  );
  root.append(motion.el);

  // ---- camera: only what the effect asks the camera for
  const camera = (groups.camera = group('camera', 'Camera and safety', false));
  if (offer.shake) camera.body.append(num('shake', 'Shake', 0, 4, 0.05));
  if (offer.zoom) camera.body.append(num('zoom', 'Zoom punch', 0, 4, 0.05));
  if (offer.hitstop) camera.body.append(num('hitstop', 'Hit-stop', 0, 4, 0.05));
  if (offer.flash) camera.body.append(num('flash', 'Flash', 0, 1, 0.01));
  camera.body.append(switchRow('c-reduced', 'Play the calm reduced-motion version', c.reduced, (on) => { c.reduced = on; after(); }));
  const none = [offer.shake ? '' : 'shake', offer.zoom ? '' : 'zoom punch', offer.hitstop ? '' : 'hit-stop', offer.flash ? '' : 'full-screen flash'].filter(Boolean);
  if (none.length > 0) camera.body.append(h('p', 'hint', `It asks for no ${none.join(', no ')}, so ${none.length === 1 ? 'that control is' : 'those controls are'} left out.`));
  if (ctx.reduced && (offer.shake || offer.zoom)) camera.body.append(h('p', 'hint', 'Reduced motion is on for the whole page, so the preview shows no shake or zoom; the values still go in the code.'));
  root.append(camera.el);

  // ---- sound
  if (offer.sounds.length > 0) {
    const sound = (groups.sound = group('sound', 'Sound', false));
    const rows = h('div', 'grp-body inner');
    rows.append(num('volume', 'Volume', 0, 2, 0.05), num('pitch', 'Pitch', 0.25, 3, 0.05));
    for (const name of offer.sounds) {
      const options = [{ value: '', text: `${name}, as it is` }, { value: '-', text: 'none (mute it)' }, ...SOUND_NAMES.filter((o) => o !== name).map((o) => ({ value: o, text: o }))];
      rows.append(choice(`c-sound-${name}`, `Instead of ${name}`, options, () => { const now = c.sounds[name]; return now === false ? '-' : now ?? ''; }, (v) => {
        if (v === '') delete c.sounds[name];
        else c.sounds[name] = v === '-' ? false : (v as SoundName);
      }, after));
    }
    const off = h('p', 'hint', 'Switch sound on to hear it and to change its volume, pitch and sounds.');
    const show = (): void => { const on = ctx.sound(); rows.hidden = !on; off.hidden = on; };
    sound.body.append(switchRow('c-sound', 'Play sound in the preview', ctx.sound(), (on) => {
      const now = ctx.setSound(on);
      const box = document.getElementById('c-sound') as HTMLInputElement | null;
      if (box && box.checked !== now) box.checked = now;
      if (on && !now && box) box.disabled = true;
      show();
    }), off, rows);
    show();
    root.append(sound.el);
  } else root.append(rich('hint', 'It makes no sound, so there are no sound controls.'));

  // ---- art style
  const art = (groups.art = group('art', 'Art style', false));
  art.body.append(
    choice('c-theme', 'Style', [
      { value: '', text: `the game's (${game.theme.title})` },
      ...game.themes.filter((t) => t !== game.theme).map((t) => ({ value: t.id, text: t.title })),
    ], () => (c.theme === null || c.theme === game.theme.id ? '' : c.theme), (v) => { c.theme = v === '' ? null : v; }, () => { after(); ctx.redraw('c-theme'); }),
    over('edge', 'Edge softness', 0, 1, 0.01, playTheme.edge),
    over('outline', 'Outline', 0, 0.5, 0.01, playTheme.outline),
    over('pixel', 'Pixel size', 0, 16, 1, playTheme.pixel, 0),
    over('fps', 'Frame rate', 0, 60, 1, playTheme.fps, 0),
    over('chunk', 'Chunk', 0.25, 4, 0.05, playTheme.chunk),
    over('solid', 'Solid fades', 0, 1, 0.01, playTheme.solid ?? 0),
  );
  if (offer.text) {
    art.body.append(
      choice('c-font', 'Font', [{ value: '', text: 'the style\'s' }, ...FONTS.map((f) => ({ value: f.value, text: f.label }))], () => c.font.family ?? '', (v) => { c.font.family = v === '' ? null : v; }, after),
      slider({ id: 'c-font-weight', label: 'Font weight', key: 'font.weight', min: 100, max: 900, step: 100, base: null, rest: playTheme.font.weight, digits: 0, get: () => c.font.weight, set: (v) => { c.font.weight = v; } }, after),
      slider({ id: 'c-font-outline', label: 'Text outline', key: 'font.outline', min: 0, max: 0.5, step: 0.01, base: null, rest: playTheme.font.outline, get: () => c.font.outline, set: (v) => { c.font.outline = v; } }, after),
    );
  }
  art.body.append(h('p', 'hint', 'A frame rate of 0 is smooth; a pixel size of 0 is off. "theme" means the style\'s own value.'));
  root.append(art.el);

  // ---- particle shapes
  const shapes = (groups.shapes = group('shapes', 'Particle shapes', false));
  if (offer.kinds.length === 0) shapes.body.append(h('p', 'hint', 'This effect draws none of the theme\'s particle kinds (spark, mote, puff, shard, flare), so there is nothing to swap.'));
  for (const kind of offer.kinds) {
    const options = [{ value: '', text: `${look.sprites[kind]}, as the style has it` }, ...MARK_SHAPES.map((s) => ({ value: s, text: s }))];
    shapes.body.append(choice(`c-shape-${kind}`, kind, options, () => c.shapes[kind] ?? '', (v) => {
      if (v === '') delete c.shapes[kind];
      else c.shapes[kind] = v as MarkShape;
    }, after));
  }
  root.append(shapes.el);

  // ---- parts
  const partsGroup = (groups.parts = group('parts', 'Parts', offer.parts.length > 0));
  if (offer.parts.length === 0) partsGroup.body.append(h('p', 'hint', 'This effect has no named parts yet, so its pieces cannot be changed one by one.'));
  for (const name of offer.parts) {
    const p = (c.parts[name] ??= freshPart());
    const id = `c-part-${safeId(name)}`;
    const box = h('div', 'part');
    box.dataset.part = name;
    const top = h('div', 'part-head');
    const minis = h('fieldset', 'minis');
    minis.append(h('legend', 'sr', `${name}: size, opacity, glow and particles`));
    const tint = h('input');
    const pick = h('input');
    const reset = resetButton(`Reset the part ${name}`);
    const sync = (): void => {
      minis.disabled = p.off;
      pick.disabled = p.off;
      tint.disabled = p.off;
      box.classList.toggle('off', p.off);
      const changed = p.off || p.recolour || PART_NUMS.some((k) => differs(p[k], 1));
      box.classList.toggle('changed', changed);
      reset.disabled = !changed;
    };
    const on = switchRow(`${id}-on`, '', !p.off, (v) => { p.off = !v; sync(); after(); });
    on.append(h('span', 'sr', 'Show the part '), h('code', 'pname', name));
    tint.type = 'checkbox';
    tint.id = `${id}-tint`;
    tint.checked = p.recolour;
    const tintLabel = h('label', 'switch small');
    tintLabel.htmlFor = tint.id;
    tintLabel.append(tint, 'Colour');
    pick.type = 'color';
    pick.id = `${id}-color`;
    pick.value = p.color;
    pick.setAttribute('aria-label', `${name} colour`);
    tint.addEventListener('change', () => { p.recolour = tint.checked; sync(); after(); });
    pick.addEventListener('input', () => { p.color = pick.value; p.recolour = true; tint.checked = true; sync(); after(); });
    const mini = (key: PartNum, label: string, max: number): HTMLDivElement =>
      slider({ id: `${id}-${key}`, label, min: 0, max, step: 0.05, base: 1, cls: 'mini', get: () => p[key], set: (v) => { p[key] = v ?? 1; sync(); } }, after);
    minis.append(mini('size', 'Size', 3), mini('opacity', 'Opacity', 1), mini('glow', 'Glow', 4), mini('density', 'Particles', 2));
    reset.addEventListener('click', () => {
      Object.assign(p, freshPart());
      ctx.changed();
      ctx.redraw(`${id}-on`);
    });
    top.append(on, tintLabel, pick, reset);
    box.append(top, minis);
    sync();
    partsGroup.body.append(box);
  }
  if (offer.parts.length > 0 && offer.unnamed > 0) {
    partsGroup.body.append(h('p', 'hint', `${offer.unnamed} more layer${offer.unnamed === 1 ? ' has' : 's have'} no part name yet and change only with the whole effect.`));
  }
  root.append(partsGroup.el);

  // ---- parameters
  const names = Object.keys(def.params);
  const paramsGroup = (groups.params = group('params', `Parameters (${names.length})`, true));
  if (names.length === 0) paramsGroup.body.append(h('p', 'hint', 'This effect declares no parameters of its own.'));
  const list = h('div', 'params');
  const rows: { text: string; el: HTMLElement }[] = [];
  for (const name of names) {
    const spec = def.params[name];
    if (!spec) continue;
    const step = stepFor(spec.min, spec.max, spec.default);
    const wrap = h('div', 'param');
    const digits = step >= 1 ? 0 : step >= 0.1 ? 1 : step >= 0.01 ? 2 : 3;
    wrap.append(
      slider({ id: `c-p-${safeId(name)}`, label: name, min: spec.min, max: spec.max, step, base: spec.default, digits, get: () => c.params[name] ?? spec.default, set: (v) => { if (v === null || !differs(v, spec.default)) delete c.params[name]; else c.params[name] = v; } }, after),
      h('p', 'param-about', `${spec.about}${/[.!?]$/.test(spec.about.trim()) ? '' : '.'} ${spec.min} to ${spec.max}, default ${spec.default}.`),
    );
    rows.push({ text: `${name} ${spec.about}`.toLowerCase(), el: wrap });
    list.append(wrap);
  }
  if (names.length > 8) {
    const find = h('input', 'pfind');
    find.type = 'search';
    find.id = 'c-pfind';
    find.placeholder = `Filter ${names.length} parameters`;
    find.setAttribute('aria-label', 'Filter the parameters');
    find.addEventListener('input', () => {
      const words = find.value.toLowerCase().split(/\s+/).filter(Boolean);
      for (const row of rows) row.el.hidden = !words.every((w) => row.text.includes(w));
    });
    paramsGroup.body.append(find);
  }
  paramsGroup.body.append(list);
  root.append(paramsGroup.el);

  const left: string[] = ['`delay` (seconds before it starts) would only pause this replaying preview', '`order` only matters among several effects drawn at once'];
  if (offer.lights) left.unshift('it lights the scene, which this preview does not draw: `light` (0 to 4) scales that light in three.js and OpenGames 3D');
  root.append(rich('hint', `Also in the code, not shown here: ${left.join('; ')}.`));
  counts();
}
