// Finding effects by words: the one resolver every OpenVFX search uses. Given search rows (the registry's effects and,
// when a library ships them, presets) and a query, it ranks what matches and turns the words that name a colour, an
// art style (theme), an element or one of the effect's variants into play options. Pure: no DOM, no fetch, no files.
//
//   rank(rows, 'red explosion')                    -> matches, best first, each with the options its words ask for
//   buildIndex(rows, presets)                      -> the postings a split keyword index is written from
//   findIndexed('red explosion', store)            -> the same ranking read from a split index through store.get()
//   playOptions(match, { x, y }, THEMES, ELEMENTS) -> the object to hand to vfx.play(match.effect, ...)
//
// Ranking: the matches with the most query words first, then the highest score, then the effect whose id says the
// least else (so "coin" gives pickup.coin before death.coin-burst), and an effect before a preset on a tie. A word
// scores by where it appears: id and title 10, find phrases 8, events and category 6, part, parameter and variant
// names 4, the description and variant notes 2; a preset's own keywords 10 and its context words (family, domain) 4.
// A synonym scores 0.7 of what its target scores. The whole query equal to an id, a title, a find phrase or a preset
// keyword counts as matching every word at 10, and adds 100 for an id, 20 for the others. Chinese runs match find.zh phrases: the same phrase 10, one inside the other 8, a shared
// pair of characters 3. Colour and art-style words are styling, not subject: "red explosion" searches "explosion".
//
// tools/vfx.mjs carries a copy of this ranking (it is downloaded alone and imports nothing); tools/find.test.mjs
// checks that both rank a fixture identically. Change both together.

/** Version of the search keys and the split index layout. A change that alters ranking or file shapes bumps it. */
export const FIND_FORMAT = 1;

/** Words players and agents use that the effects' own phrases may not. */
export const SYNONYMS: Readonly<Record<string, readonly string[]>> = {
  boom: ['explosion'], explode: ['explosion'], bomb: ['explosion'], grenade: ['explosion'], kaboom: ['explosion'],
  coin: ['coin', 'pickup'], money: ['coin'], gold: ['coin'], loot: ['pickup'], gem: ['coin'], score: ['coin'],
  hit: ['impact'], damage: ['impact'], punch: ['impact'], sword: ['slash'], blade: ['slash'], attack: ['slash'],
  bullet: ['projectile'], gun: ['projectile'], missile: ['projectile'], arrow: ['projectile'], spell: ['projectile', 'lightning'],
  health: ['heal'], hp: ['heal'], potion: ['heal'], electric: ['lightning'], electricity: ['lightning'], shock: ['lightning'],
  teleport: ['portal'], gate: ['portal'], barrier: ['shield'], protect: ['shield'], armor: ['shield'], armour: ['shield'],
  wipe: ['transition'], fade: ['transition'], scene: ['transition'], storm: ['rain', 'lightning'], water: ['rain'],
  爆炸: ['explosion'], 爆: ['explosion'], 金币: ['coin'], 硬币: ['coin'], 钱: ['coin'], 拾取: ['pickup'], 打击: ['impact'],
  命中: ['impact'], 受伤: ['impact'], 刀: ['slash'], 剑: ['slash'], 斩: ['slash'], 子弹: ['projectile'], 射击: ['projectile'],
  治疗: ['heal'], 加血: ['heal'], 闪电: ['lightning'], 雷: ['lightning'], 护盾: ['shield'], 传送: ['portal'], 雨: ['rain'],
  转场: ['transition'], 过场: ['transition'],
};

/** Colour words and the colour each asks for. */
export const COLOR_WORDS: Readonly<Record<string, string>> = {
  red: '#ff3030', orange: '#ff8800', yellow: '#ffff00', gold: '#ffd700', green: '#22dd55',
  cyan: '#00ffff', blue: '#0080ff', violet: '#8800ff', purple: '#9800ff', pink: '#ff66c4',
  white: '#ffffff', black: '#000000', silver: '#c0c0c0', teal: '#00b3b3', magenta: '#ff00ff',
  golden: '#ffd700', lime: '#bfff00', amber: '#ffbf00', turquoise: '#40e0d0', aqua: '#00ffff',
};
/** Words that ask for an art style by another name. */
export const THEME_ALIASES: Readonly<Record<string, string>> = { cartoon: 'toon', pixelated: 'pixel' };
/** Words that ask for an element by another name. */
export const ELEMENT_ALIASES: Readonly<Record<string, string>> = {
  electric: 'lightning', electrical: 'lightning', electricity: 'lightning', fiery: 'fire', flaming: 'fire',
  icy: 'ice', frost: 'ice', frozen: 'ice', toxic: 'poison', magical: 'arcane',
};
/** Words that never name what is searched for. */
export const STOP_WORDS: ReadonlySet<string> = new Set(['a', 'an', 'the', 'and', 'of', 'for', 'with', 'on', 'vfx', 'effects', 'effect']);

// Written as escapes in strings, so this file and the prebuilt files made from it stay ASCII in these ranges.
const CJK = '[\\u3400-\\u9fff\\uf900-\\ufaff]';
const CJK_RUN = new RegExp(`${CJK}+`, 'g');
const HAS_CJK = new RegExp(CJK);
/** Longest find.zh phrase whose every substring is a key; longer phrases still match whole. */
const ZH_SUB_MAX = 12;

/** Lower-case latin words and digits, accents dropped: "Café-Boom 2" -> ['cafe', 'boom', '2']. */
const MARKS = new RegExp('[\\u0300-\\u036f]', 'g');
export const words = (text: unknown): string[] => String(text ?? '').normalize('NFD').replace(MARKS, '').toLowerCase().match(/[a-z0-9]+/g) ?? [];

/** A light English stem: plurals only. */
export function stem(w: string): string {
  if (w.length > 4 && w.endsWith('ies')) return `${w.slice(0, -3)}y`;
  if (w.length > 4 && /(ches|shes|xes|sses)$/.test(w)) return w.slice(0, -2);
  if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) return w.slice(0, -1);
  return w;
}

/** A part, parameter or variant name as words: the whole name ('sparkspeed') and its camelCase words ('spark', 'speed'). */
export const nameWords = (name: string): string[] => [...new Set([...words(name), ...words(String(name).replace(/([a-z0-9])([A-Z])/g, '$1 $2'))])];

/** A phrase as one key: lower case, single spaces. */
const phraseOf = (text: unknown): string => String(text ?? '').toLowerCase().trim().replace(/\s+/g, ' ');

// ---------------------------------------------------------------- rows

/** What search reads of an effect: the registry's index.json entry has every field. */
export interface FindRow {
  id: string;
  title: string;
  category?: string;
  use?: string;
  find?: { en?: readonly string[]; zh?: readonly string[] };
  events?: readonly string[];
  parts?: readonly string[];
  /** Parameter names, or the registry's { name: spec } table. */
  params?: readonly string[] | Readonly<Record<string, unknown>>;
  /** Variant names, or { name, about }. */
  variants?: readonly (string | { name: string; about?: string })[];
  timing?: string;
  duration?: number;
  needs?: readonly string[];
  elemental?: boolean;
  /** Whether the effect flies to a target (a projectile, a beam). */
  target?: boolean;
}

/** Play options as plain JSON: Styling with the theme and element named by id. */
export type PlainStyle = Record<string, unknown>;

/** A preset: an effect with ready options, found by its own keywords. */
export interface PresetRow {
  id: string;
  /** The effect it plays. */
  e: string;
  /** Plain-JSON play options (theme and element by id). */
  o?: PlainStyle;
  /** Its keywords: whole phrases, scored as a title is. The first one is its title. */
  k: readonly string[];
  /** Context words (a catalogue family or domain), scored as part names are. */
  more?: readonly string[];
}

const variantsOf = (row: FindRow): { name: string; about: string }[] =>
  (Array.isArray(row.variants) ? row.variants : []).map((v) => (typeof v === 'string' ? { name: v, about: '' } : { name: String(v?.name ?? ''), about: String(v?.about ?? '') }));
const paramNames = (row: FindRow): string[] => (Array.isArray(row.params) ? [...(row.params as readonly string[])] : Object.keys(row.params ?? {}));

function put(keys: Map<string, number>, key: string, weight: number): void {
  if (key && (keys.get(key) ?? 0) < weight) keys.set(key, weight);
}
function putZh(keys: Map<string, number>, phrase: string): void {
  put(keys, `Z:${phrase}`, 10);
  if (phrase.length > ZH_SUB_MAX) return;
  for (let i = 0; i < phrase.length; i += 1) for (let j = i + 1; j <= phrase.length; j += 1) put(keys, `z:${phrase.slice(i, j)}`, 8);
}

/** Every search key of an effect with its weight. Latin keys are stems; '=' keys whole phrases; 'z:'/'Z:' Chinese. */
export function effectKeys(row: FindRow): Map<string, number> {
  const keys = new Map<string, number>();
  const latin = (list: string[], weight: number): void => { for (const w of list) if (!STOP_WORDS.has(w)) put(keys, stem(w), weight); };
  latin([...words(row.id.replace(/[.-]/g, ' ')), ...words(row.title)], 10);
  latin((row.find?.en ?? []).flatMap(words), 8);
  latin([...(row.events ?? []).flatMap(words), ...words(row.category)], 6);
  latin([...(Array.isArray(row.parts) ? row.parts : []), ...paramNames(row), ...variantsOf(row).map((v) => v.name)].flatMap(nameWords), 4);
  latin([...words(row.use), ...variantsOf(row).flatMap((v) => words(v.about))], 2);
  put(keys, `=${phraseOf(row.id)}`, 100);
  for (const p of [row.title, ...(row.find?.en ?? []), ...(row.find?.zh ?? [])]) put(keys, `=${phraseOf(p)}`, 20);
  for (const p of row.find?.zh ?? []) putZh(keys, phraseOf(p));
  return keys;
}

/** Every search key of a preset with its weight. */
export function presetKeys(p: PresetRow): Map<string, number> {
  const keys = new Map<string, number>();
  for (const phrase of p.k) {
    for (const w of words(phrase)) if (!STOP_WORDS.has(w)) put(keys, stem(w), 10);
    put(keys, `=${phraseOf(phrase)}`, 20);
    for (const run of phraseOf(phrase).match(CJK_RUN) ?? []) putZh(keys, run);
  }
  for (const w of (p.more ?? []).flatMap(words)) if (!STOP_WORDS.has(w)) put(keys, stem(w), 4);
  return keys;
}

/** The order effects are numbered in: fewest id words first, then by id. The number is the last tie-break of a rank. */
export const effectOrder = (a: FindRow, b: FindRow): number => words(a.id.replace(/[.-]/g, ' ')).length - words(b.id.replace(/[.-]/g, ' ')).length || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
/** The order presets are numbered in: shortest title first, then by id. */
export const presetOrder = (a: PresetRow, b: PresetRow): number => words(a.k[0]).length - words(b.k[0]).length || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

// ---------------------------------------------------------------- the index

/** What a ranked match needs of an effect: one row of an effect page. */
export interface EffectEntry {
  id: string; title: string; timing: string; duration: number; needs: string[]; elemental: boolean; variants: string[]; target: boolean;
}
/** What a ranked match needs of a preset: one row of a preset page. `e` is its effect's number. */
export interface PresetEntry { id: string; e: number; o: PlainStyle; title: string }

/** At most this many presets are kept under one key: the shortest-titled. A common word still finds the effects. */
export const PRESET_CAP = 256;
/**
 * At most this many effects are kept under one key: the highest weight, then the lowest number. Only a word in very
 * many effects reaches it (with 20,000 effects, a word of their descriptions), and those it drops scored least.
 */
export const EFFECT_CAP = 2048;

/**
 * Postings: for each key, a flat list [number, weight, number, weight, ...]. Effects are numbered 0..effects-1 in
 * `effectOrder`, presets effects.. in `presetOrder`. Presets naming an effect that is not in `rows` are left out.
 */
export interface FindIndex {
  effects: EffectEntry[];
  presets: PresetEntry[];
  postings: Map<string, number[]>;
  /** Presets left out because their effect is unknown, with that effect's id. */
  dropped: { id: string; e: string }[];
}

const findEntryOf = (row: FindRow): EffectEntry => ({
  id: row.id, title: row.title, timing: String(row.timing ?? 'once'), duration: Number(row.duration ?? 1),
  needs: [...(row.needs ?? [])], elemental: row.elemental === true, variants: variantsOf(row).map((v) => v.name), target: row.target === true,
});

export function buildIndex(rows: readonly FindRow[], presets: readonly PresetRow[] = [], cap = PRESET_CAP): FindIndex {
  const sorted = [...rows].sort(effectOrder);
  const number = new Map(sorted.map((r, i) => [r.id, i]));
  const postings = new Map<string, number[]>();
  const byKey = new Map<string, number[][]>();
  sorted.forEach((row, ord) => {
    for (const [key, w] of effectKeys(row)) {
      let byWeight = byKey.get(key);
      if (!byWeight) byKey.set(key, (byWeight = []));
      (byWeight[w] ??= []).push(ord);
    }
  });
  for (const [key, byWeight] of byKey) postings.set(key, capped(byWeight, EFFECT_CAP));
  const dropped: { id: string; e: string }[] = [];
  const kept = presets.filter((p) => {
    if (number.has(p.e)) return true;
    dropped.push({ id: p.id, e: p.e });
    return false;
  }).sort(presetOrder);
  // Per key, presets by weight then number; at most `cap` of them.
  const extra = new Map<string, number[][]>();
  kept.forEach((p, i) => {
    const ord = sorted.length + i;
    for (const [key, w] of presetKeys(p)) {
      let byWeight = extra.get(key);
      if (!byWeight) extra.set(key, (byWeight = []));
      (byWeight[w] ??= []).push(ord);
    }
  });
  for (const [key, byWeight] of extra) postings.set(key, [...(postings.get(key) ?? []), ...capped(byWeight, cap)]);
  return {
    effects: sorted.map(findEntryOf),
    presets: kept.map((p) => ({ id: p.id, e: number.get(p.e) ?? 0, o: p.o ?? {}, title: String(p.k[0] ?? '') })),
    postings, dropped,
  };
}

/** Numbers by weight as a flat [number, weight, ...] list: highest weight first, then lowest number, at most `cap`. */
function capped(byWeight: number[][], cap: number): number[] {
  const out: number[] = [];
  for (let w = byWeight.length - 1; w >= 0 && out.length < cap * 2; w -= 1) {
    for (const ord of byWeight[w] ?? []) {
      if (out.length >= cap * 2) break;
      out.push(ord, w);
    }
  }
  return out;
}

/** FNV-1a over UTF-16 code units: the bucket a key lives in. */
export function fnv1a(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}
/** The bucket of a key. Chinese keys go by their first character, so the substrings of one query run share buckets. */
export const bucketOf = (key: string, buckets: number): number => fnv1a(key.startsWith('z:') || key.startsWith('Z:') ? `z:${key.slice(2, 3)}` : key) % buckets;

// ---------------------------------------------------------------- queries

/** One way a query word can score: through `key`, at `factor` of the key's weight or at a fixed `value`. */
interface Alt { key: string; factor: number; value?: number; group: 'a' | 'b' | 's'; prefix?: boolean }
/** A query read once: its subject words, how each can score, and the words that ask for a style. */
export interface Plan {
  phrase: string;
  /** All the query's latin words, for the style. */
  all: string[];
  tokens: { token: string; alts: Alt[] }[];
}

/** Read a query. `themes` are the art-style ids: words naming them style the play and are not searched for. */
export function plan(query: string, themes: readonly string[] = []): Plan {
  const phrase = phraseOf(query);
  const all = words(phrase);
  const themeSet = new Set(themes);
  const isStyle = (w: string): boolean => STOP_WORDS.has(w) || Object.hasOwn(COLOR_WORDS, w) || themeSet.has(THEME_ALIASES[w] ?? w);
  const latin = [...new Set(all)];
  const subject = latin.filter((w) => !isStyle(w));
  const cjk = [...new Set(phrase.match(CJK_RUN) ?? [])];
  const terms = subject.length > 0 || cjk.length > 0 ? [...subject, ...cjk] : latin;
  const tokens = terms.map((token) => ({ token, alts: altsOf(token) }));
  return { phrase, all, tokens };
}

function latinAlts(word: string, factor: number, group: 'a' | 's'): Alt[] {
  const s = stem(word);
  return [{ key: s, factor, group }, ...(s.length >= 3 ? [{ key: s, factor: factor / 3, group, prefix: true }] : [])];
}

function altsOf(token: string): Alt[] {
  if (!HAS_CJK.test(token)) {
    const syns = SYNONYMS[token] ?? SYNONYMS[stem(token)] ?? [];
    return [...latinAlts(token, 1, 'a'), ...syns.flatMap((syn) => latinAlts(syn, 0.7, 's'))];
  }
  const alts: Alt[] = [{ key: `Z:${token}`, factor: 1, group: 'a' }, { key: `z:${token}`, factor: 1, group: 'a' }];
  if (token.length <= ZH_SUB_MAX + 8) {
    for (let i = 0; i < token.length; i += 1) for (let j = i + 1; j <= token.length; j += 1) {
      if (j - i < token.length) alts.push({ key: `Z:${token.slice(i, j)}`, factor: 0, value: 8, group: 'a' });
    }
  }
  for (let i = 0; i + 2 <= token.length; i += 1) alts.push({ key: `z:${token.slice(i, i + 2)}`, factor: 0, value: 3, group: 'b' });
  for (const [key, syns] of Object.entries(SYNONYMS)) {
    if (/^[a-z]/.test(key) || !token.includes(key)) continue;
    for (const syn of syns) alts.push(...latinAlts(syn, 0.7, 's'));
  }
  return alts;
}

/** Every key a plan reads (prefix scans aside): what a split index must fetch the buckets of. */
export function keysOf(p: Plan): string[] {
  const keys = new Set<string>([`=${p.phrase}`]);
  for (const t of p.tokens) for (const a of t.alts) if (!a.prefix) keys.add(a.key);
  return [...keys];
}

/** Postings by key. `prefixes`, when given, lists the latin keys that start with a stem (an in-memory index only). */
export interface Lookup {
  get(key: string): readonly number[] | undefined;
  prefixes?(stem: string): Iterable<string>;
}

/** One ranked candidate: its number, how many query words it matched and its score. */
export interface Scored { ord: number; matched: number; score: number }

/** Score every candidate of a plan, best first. */
export function score(p: Plan, lookup: Lookup): Scored[] {
  const matched = new Map<number, number>();
  const total = new Map<number, number>();
  for (const { alts } of p.tokens) {
    const a = new Map<number, number>();
    const b = new Map<number, number>();
    const s = new Map<number, number>();
    const into = (m: Map<number, number>, ord: number, v: number): void => { if (v > (m.get(ord) ?? 0)) m.set(ord, v); };
    for (const alt of alts) {
      const target = alt.group === 'a' ? a : alt.group === 'b' ? b : s;
      const keys = alt.prefix ? [...(lookup.prefixes?.(alt.key) ?? [])].filter((k) => k !== alt.key) : [alt.key];
      for (const key of keys) {
        const list = lookup.get(key);
        if (!list) continue;
        for (let i = 0; i + 1 < list.length; i += 2) into(target, list[i] as number, alt.value ?? (list[i + 1] as number) * alt.factor);
      }
    }
    for (const [ord, v] of b) if (!a.has(ord)) a.set(ord, v);
    for (const [ord, v] of s) into(a, ord, v);
    for (const [ord, v] of a) {
      if (v <= 0) continue;
      matched.set(ord, (matched.get(ord) ?? 0) + 1);
      total.set(ord, (total.get(ord) ?? 0) + v);
    }
  }
  // The whole query is this one's id, title, find phrase or preset keyword: it matches every word as a title word
  // would, even where a common word's list was capped, and gains the phrase's weight.
  const exact = lookup.get(`=${p.phrase}`) ?? [];
  for (let i = 0; i + 1 < exact.length; i += 2) {
    const ord = exact[i] as number;
    matched.set(ord, p.tokens.length);
    total.set(ord, Math.max(total.get(ord) ?? 0, 10 * p.tokens.length) + (exact[i + 1] as number));
  }
  const out: Scored[] = [];
  for (const [ord, m] of matched) out.push({ ord, matched: m, score: total.get(ord) ?? 0 });
  return out.sort((x, y) => y.matched - x.matched || y.score - x.score || x.ord - y.ord);
}

// ---------------------------------------------------------------- styles from words

/**
 * The play options a query's words ask for on one effect: colours ('red', 'gold'), an art style ('pixel', 'cartoon'),
 * an element when the effect takes one ('icy', 'poison') and one of its variants named in full ('emerald plasma').
 */
export function styleFromWords(all: readonly string[], effect: Pick<EffectEntry, 'elemental' | 'variants'>, themes: readonly string[] = [], elements: readonly string[] = []): PlainStyle {
  const style: PlainStyle = {};
  const palette = [...new Set(all.map((w) => COLOR_WORDS[w]).filter((c): c is string => typeof c === 'string'))].slice(0, 4);
  if (palette.length > 0) style.colors = palette;
  const theme = all.map((w) => THEME_ALIASES[w] ?? w).find((w) => themes.includes(w));
  if (theme) style.theme = theme;
  const element = all.map((w) => ELEMENT_ALIASES[w] ?? w).find((w) => elements.includes(w));
  if (effect.elemental && element) style.element = element;
  const said = ` ${all.join(' ')} `;
  const variant = effect.variants.find((name) => said.includes(` ${words(String(name).replace(/([a-z0-9])([A-Z])/g, '$1 $2')).join(' ')} `));
  if (variant) style.variant = variant;
  return style;
}

/** A ranked result: an effect, or a preset of one, with the options to play it with. */
export interface Match {
  kind: 'effect' | 'preset';
  /** The effect's id, or the preset's. */
  id: string;
  /** The effect to play. */
  effect: string;
  title: string;
  matched: number;
  score: number;
  /** Plain-JSON play options: the preset's, with the query's colour, style, element and variant words laid over. */
  options: PlainStyle;
  timing: string;
  duration: number;
  needs: string[];
  target: boolean;
}

function matchOf(s: Scored, p: Plan, effect: EffectEntry, preset: PresetEntry | undefined, themes: readonly string[], elements: readonly string[]): Match {
  const words = styleFromWords(p.all, effect, themes, elements);
  return {
    kind: preset ? 'preset' : 'effect', id: preset ? preset.id : effect.id, effect: effect.id, title: preset ? preset.title : effect.title,
    matched: s.matched, score: s.score, options: { ...(preset?.o ?? {}), ...words },
    timing: effect.timing, duration: effect.duration, needs: effect.needs, target: effect.target,
  };
}

export interface RankOptions {
  limit?: number;
  /** Art-style ids, so their names style the play. */
  themes?: readonly string[];
  /** Element ids. */
  elements?: readonly string[];
  /** Also score a word against longer words it begins ("expl" finds explosion) at a third. Default true. */
  prefix?: boolean;
  presets?: readonly PresetRow[];
}

const built = new WeakMap<readonly FindRow[], WeakMap<readonly PresetRow[], { index: FindIndex; lookup: Lookup }>>();
const NO_PRESETS: readonly PresetRow[] = [];

/** An in-memory index of rows, built once per rows array (and presets array). */
export function memoryIndex(rows: readonly FindRow[], presets: readonly PresetRow[] = NO_PRESETS): { index: FindIndex; lookup: Lookup } {
  let byPresets = built.get(rows);
  if (!byPresets) built.set(rows, (byPresets = new WeakMap()));
  let made = byPresets.get(presets);
  if (!made) {
    const index = buildIndex(rows, presets);
    const latin = [...index.postings.keys()].filter((k) => /^[a-z0-9]+$/.test(k)).sort();
    const prefixes = (s: string): string[] => {
      let lo = 0;
      let hi = latin.length;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if ((latin[mid] as string) < s) lo = mid + 1;
        else hi = mid;
      }
      const out: string[] = [];
      for (let i = lo; i < latin.length && (latin[i] as string).startsWith(s); i += 1) out.push(latin[i] as string);
      return out;
    };
    made = { index, lookup: { get: (k) => index.postings.get(k), prefixes } };
    byPresets.set(presets, made);
  }
  return made;
}

/** Rank effects (and presets) for a query, best first. */
export function rank(rows: readonly FindRow[], query: string, o: RankOptions = {}): Match[] {
  const p = plan(query, o.themes);
  if (p.tokens.length === 0) return [];
  const { index, lookup } = memoryIndex(rows, o.presets ?? NO_PRESETS);
  const use: Lookup = o.prefix === false ? { get: lookup.get } : lookup;
  const n = index.effects.length;
  return score(p, use).slice(0, o.limit ?? 10).map((s) => {
    const preset = s.ord >= n ? index.presets[s.ord - n] : undefined;
    return matchOf(s, p, index.effects[preset ? preset.e : s.ord] as EffectEntry, preset, o.themes ?? [], o.elements ?? []);
  });
}

// ---------------------------------------------------------------- the split index

/** manifest.json of a split keyword index (registry/k/v1/). */
export interface FindManifest {
  format: number;
  revision: string;
  effects: number;
  presets: number;
  /** Bucket files t/0.json .. t/<buckets-1>.json. */
  buckets: number;
  /** Rows per page file: e/<n>.json (effects), p/<n>.json (presets). */
  page: number;
  themes: string[];
  elements: string[];
  cap: number;
}

/** Where a split index's files are read from. `get` returns the parsed JSON of a path inside the index folder. */
export interface FindStore {
  manifest: FindManifest;
  get(path: string): Promise<unknown>;
}

/** The path of a bucket file and of the page a number is on. */
export const bucketPath = (b: number): string => `t/${b}.json`;
export const effectPagePath = (ord: number, page: number): string => `e/${Math.floor(ord / page)}.json`;
export const presetPagePath = (n: number, page: number): string => `p/${Math.floor(n / page)}.json`;
/** An effect page row: [id, title, timing, duration, needs, elemental 0|1, variants, target 0|1]. */
export type EffectPageRow = [string, string, string, number, string[], 0 | 1, string[], 0 | 1];
/** A preset page row: [id, effect number, options, title]. */
export type PresetPageRow = [string, number, PlainStyle, string];

export const effectRow = (e: EffectEntry): EffectPageRow => [e.id, e.title, e.timing, e.duration, e.needs, e.elemental ? 1 : 0, e.variants, e.target ? 1 : 0];
export const presetRow = (p: PresetEntry): PresetPageRow => [p.id, p.e, p.o, p.title];
const fromEffectRow = (r: EffectPageRow): EffectEntry => ({ id: r[0], title: r[1], timing: r[2], duration: r[3], needs: r[4], elemental: r[5] === 1, variants: r[6], target: r[7] === 1 });

/** Bucket count for an index: a power of two giving buckets of about `target` posting numbers each, at least 16. */
export function bucketsFor(index: FindIndex, target = 2048): number {
  let numbers = 0;
  for (const list of index.postings.values()) numbers += list.length;
  let n = 16;
  while (numbers / n > target && n < 65536) n *= 2;
  return n;
}

/**
 * Every file of a split index, by path inside its folder, as the JSON value to write: manifest.json, t/<bucket>.json
 * ({ key: [number, weight, ...] }), e/<page>.json (effect rows) and p/<page>.json (preset rows). Empty buckets are
 * written as {} so a reader never meets a missing file.
 */
export function splitIndex(index: FindIndex, o: { revision: string; themes: readonly string[]; elements: readonly string[]; buckets?: number; page?: number }): Map<string, unknown> {
  const buckets = o.buckets ?? bucketsFor(index);
  const page = o.page ?? 64;
  const files = new Map<string, unknown>();
  const manifest: FindManifest = {
    format: FIND_FORMAT, revision: o.revision, effects: index.effects.length, presets: index.presets.length,
    buckets, page, themes: [...o.themes], elements: [...o.elements], cap: PRESET_CAP,
  };
  files.set('manifest.json', manifest);
  const byBucket: Record<string, number[]>[] = Array.from({ length: buckets }, () => ({}));
  for (const key of [...index.postings.keys()].sort()) (byBucket[bucketOf(key, buckets)] as Record<string, number[]>)[key] = index.postings.get(key) as number[];
  byBucket.forEach((b, i) => files.set(bucketPath(i), b));
  for (let i = 0; i < index.effects.length; i += page) files.set(effectPagePath(i, page), index.effects.slice(i, i + page).map(effectRow));
  for (let i = 0; i < index.presets.length; i += page) files.set(presetPagePath(i, page), index.presets.slice(i, i + page).map(presetRow));
  return files;
}

/**
 * Rank a query against a split index: the bucket of every key the query reads, then the pages of the top matches.
 * Gives exactly what rank() gives over the same rows with prefix: false. A failed fetch rejects.
 */
export async function findIndexed(query: string, store: FindStore, o: { limit?: number } = {}): Promise<Match[]> {
  const m = store.manifest;
  if (m.format !== FIND_FORMAT) throw new Error(`OpenVFX: this keyword index is format ${m.format}; this runtime reads format ${FIND_FORMAT}.`);
  const p = plan(query, m.themes);
  if (p.tokens.length === 0) return [];
  const keys = keysOf(p);
  const wanted = [...new Set(keys.map((k) => bucketOf(k, m.buckets)))];
  const buckets = await Promise.all(wanted.map((b) => store.get(bucketPath(b)) as Promise<Record<string, number[]>>));
  const merged = new Map<string, number[]>();
  for (const bucket of buckets) for (const key of keys) if (bucket && Object.hasOwn(bucket, key)) merged.set(key, bucket[key] as number[]);
  const top = score(p, { get: (k) => merged.get(k) }).slice(0, o.limit ?? 10);
  const pages = new Map<string, Promise<unknown[]>>();
  const page = (path: string): Promise<unknown[]> => {
    let got = pages.get(path);
    if (!got) pages.set(path, (got = store.get(path) as Promise<unknown[]>));
    return got;
  };
  const effectAt = async (ord: number): Promise<EffectEntry> => fromEffectRow((await page(effectPagePath(ord, m.page)))[ord % m.page] as EffectPageRow);
  return Promise.all(top.map(async (s) => {
    if (s.ord < m.effects) return matchOf(s, p, await effectAt(s.ord), undefined, m.themes, m.elements);
    const n = s.ord - m.effects;
    const r = (await page(presetPagePath(n, m.page)))[n % m.page] as PresetPageRow;
    const preset: PresetEntry = { id: r[0], e: r[1], o: r[2], title: r[3] };
    return matchOf(s, p, await effectAt(preset.e), preset, m.themes, m.elements);
  }));
}

// ---------------------------------------------------------------- playing a match

/**
 * The options to play a match with at a place: its plain options with the theme and element ids turned into the
 * library's objects, a target to fly at when the effect needs one and a text when it shows one. `extra` wins.
 */
export function playOptions<T extends { id: string }, E extends { id: string }>(
  match: Pick<Match, 'options' | 'needs' | 'target'>, extra: Record<string, unknown> = {}, themes: readonly T[] = [], elements: readonly E[] = [],
): Record<string, unknown> {
  const o: Record<string, unknown> = { ...match.options };
  if (typeof o.theme === 'string') {
    const theme = themes.find((t) => t.id === o.theme);
    if (theme) o.theme = theme;
    else delete o.theme;
  }
  if (typeof o.element === 'string') {
    const element = elements.find((e) => e.id === o.element);
    if (element) o.element = element;
    else delete o.element;
  }
  const x = typeof extra.x === 'number' ? extra.x : 0;
  const y = typeof extra.y === 'number' ? extra.y : 0;
  if (match.target && extra.target === undefined) o.target = [x + 120, y];
  if (match.needs.includes('text') && extra.text === undefined) o.text = '+10';
  return { ...o, ...extra };
}

/** The line of code that plays a match: what `vfx.mjs find --code` and the docs print. */
export function playCode(match: Pick<Match, 'effect' | 'options' | 'needs' | 'target'>, fx = 'fx'): string {
  const parts = ['x', 'y'];
  if (match.target) parts.push('target: [x + 120, y]');
  if (match.needs.includes('text')) parts.push("text: '+10'");
  for (const [k, v] of Object.entries(match.options)) {
    if ((k === 'theme' || k === 'element') && typeof v === 'string') parts.push(`${k}: OpenVFX.${k === 'theme' ? 'THEMES' : 'ELEMENTS'}.find((t) => t.id === '${v}')`);
    else parts.push(`${/^[A-Za-z_$][\w$]*$/.test(k) ? k : JSON.stringify(k)}: ${JSON.stringify(v)}`);
  }
  return `${fx}.play('${match.effect}', { ${parts.join(', ')} });`;
}
