// A small throwaway library for the link tools' tests: a registry of fake effects, their files, three catalogue
// domains, two kinds, tags, and the real element, event and genre lists. makeRoot() returns its folder.
import { cpSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

const REAL = join(import.meta.dirname, '..', '..', '..');
const put = (root, path, value) => {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), typeof value === 'string' ? value : `${JSON.stringify(value, null, 1)}\n`);
};

const WORDS = {
  fire: ['flame burst', 'ember spray', 'fire ring', 'torch flicker', 'lava glow', 'spark fountain'],
  smoke: ['smoke puff', 'steam curl', 'dust cloud', 'fog bank', 'ash drift', 'vapour plume'],
  ice: ['frost shard', 'snow flurry', 'ice crack', 'cold mist', 'hail burst', 'glacier shine'],
  ui: ['button pulse', 'coin counter', 'level badge', 'menu sweep', 'health bar', 'star rating'],
  water: ['water splash', 'ripple ring', 'rain sheet', 'wave crest', 'drip run', 'bubble rise'],
  light: ['lamp glow', 'beam sweep', 'halo pulse', 'sun shaft', 'neon flicker', 'lens glint'],
  impact: ['hit spark', 'shock ring', 'crack burst', 'dust slam', 'flash pop', 'debris kick'],
  heal: ['heal aura', 'leaf swirl', 'green motes', 'mend pulse', 'life spark', 'soft bloom'],
};

export function effects() {
  const out = [];
  for (const [cat, list] of Object.entries(WORDS)) {
    list.forEach((title, n) => {
      const id = `${cat}.${title.replace(/ /g, '-')}`;
      out.push({
        id, title, category: cat, use: `A ${title} for games: ${title} that ${n % 2 ? 'loops' : 'bursts once'}.`,
        find: { en: [title, `${cat} ${title.split(' ')[1]}`] }, timing: n % 2 ? 'loop' : 'once', duration: 1.2, events: cat === 'impact' ? ['hit.light'] : [],
        elemental: cat === 'fire' || cat === 'ice', params: { size: { default: 1, min: 0.2, max: 3 }, count: { default: 8, min: 1, max: 40 } },
        parts: ['main', 'glow', 'prop'], variants: [{ name: 'soft', about: 'a soft gentle version' }, { name: 'wild', about: 'a wild fierce version with sparks' }],
        verified: true, quality: 0.58,
      });
    });
  }
  return out;
}

function domain(id, title, families) {
  return { id, title, summary: title, families: families.map(([fid, ftitle, ideas]) => ({ id: fid, title: ftitle, summary: ftitle,
    ideas: ideas.map(([iid, ititle, cue, timing]) => ({ id: iid, title: ititle, realm: 'observed', scale: 'object', timing, methods: ['particles'], controls: ['size'], cue })) })) };
}

export const DOMAINS = [
  domain('alpha', 'Forge work', [['hearth', 'Hearth', [
    ['ember-spray-burst', 'Ember Spray Burst', 'A burst of orange embers sprays from the anvil and fades.', 'once'],
    ['coal-glow', 'Coal Glow', 'The coals glow amber and breathe slowly in the dark.', 'loop'],
    ['flame-burst', 'Flame Burst', 'A flame burst leaps up from the hearth.', 'once']]]]),
  domain('beta', 'Winter lake', [['ice', 'Ice', [
    ['frost-shard-crack', 'Frost Shard Crack', 'Frost shards crack across the blue ice and glint.', 'once'],
    ['snow-flurry-drift', 'Snow Flurry Drift', 'A flurry of white snow drifts over the frozen lake.', 'loop']]],
  ['shore', 'Shore', [['cold-mist-roll', 'Cold Mist Roll', 'Cold grey mist rolls along the shore.', 'loop']]]]),
  domain('gamma', 'Market square', [['stalls', 'Stalls', [
    ['coin-counter-tick', 'Coin Counter Tick', 'Gold coins tick up on the counter with a sparkle.', 'once'],
    ['lamp-glow-dusk', 'Lamp Glow at Dusk', 'Lamps glow warm yellow as dusk falls over the stalls.', 'loop'],
    ['water-splash-fountain', 'Fountain Splash', 'Water splashes in the fountain and ripples spread.', 'loop']]]]),
];

export function makeRoot({ tags = true } = {}) {
  const root = mkdtempSync(join(tmpdir(), 'openvfx-links-'));
  const fx = effects();
  put(root, 'registry/index.json', { themes: ['neon', 'pixel', 'toon'], customise: { options: ['colors', 'variant', 'theme', 'params', 'parts', 'scale', 'speed', 'glow'], partOptions: ['off', 'colors', 'size'] }, effects: fx });
  for (const e of fx) {
    const [c, n] = e.id.split('.');
    // The soft variant leaves only the prop. A compiled candidate must keep that prop visible.
    put(root, `effects/${c}/${n}.ts`, `export default {
      id: '${e.id}', timing: '${e.timing}', duration: 1.2, params: {}, events: [], extent: 2,
      variants: { soft: { parts: { main: { off: true } } }, wild: {} },
      build(fx) {
        for (const name of ['main', 'prop']) fx.sprites({ name, count: 1, color: 'core', sprite: 'disc', size: 1, life: 1.2 });
      },
    };\n`);
  }
  for (const f of ['elements/index.ts', 'events/vocabulary.ts', 'events/bindings.ts', 'site/genres.ts']) cpSync(join(REAL, f), join(root, f));
  for (const d of DOMAINS) put(root, `catalog/domains/${d.id}.json`, d);
  const kind = (id, title, words) => put(root, `kinds/${id}.json`, { v: 1, id, title, about: title, draws: title, words, params: { size: 'how big' }, modes: ['once'], lead: null, not: [] });
  kind('glow', 'Soft glow pool or halo', ['glow', 'halo', 'lamp', 'breathe']);
  kind('spray', 'Flung particle spray', ['spray', 'spark', 'ember', 'burst']);
  kind('other', 'True one-offs', ['one-off']);
  if (tags) for (const e of fx) put(root, `registry/tags/${e.id}.json`, { v: 1, id: e.id, kind: /glow|lamp|halo/.test(e.title) ? 'glow' : /spray|spark|burst/.test(e.title) ? 'spray' : null, kind2: null, objects: ['prop'], bare: 'y', cats: { y: [e.category], c: [] }, themes: { neon: 'y', toon: 'y', pixel: 'c' } });
  put(root, 'keywords/required.json', { v: 1, threshold: 0.5, sets: { cat: { required: true, min: 1 }, theme: { required: false, min: 1 }, cell: { required: false, min: 1 }, head: { required: false, min: 1 }, kind: { required: false, min: 1 } } });
  put(root, 'keywords/head.json', { v: 1, note: 'test', terms: [{ k: 'explosion', also: ['blast'] }, { k: 'heal', also: [] }] });
  return root;
}
