import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { answerOf, playCode, rank, splitQuery } from './find.ts';
import type { FindRow, IndexInput } from './find.ts';

// Request, then the expected clauses. Retain the caller's words, articles, case and colour names.
const compound: string[][] = [
  ["blood-ice orbital laser that splits into homing daggers on impact and leaves a healing smoke ring", "blood-ice orbital laser", "homing daggers", "a healing smoke ring"],
  ["charge then blast", "charge", "blast"],
  ["fireball then lightning", "fireball", "lightning"],
  ["sparks then coins", "sparks", "coins"],
  ["lightning then healing ring", "lightning", "healing ring"],
  ["pixel red explosion then blue coin pickup", "pixel red explosion", "blue coin pickup"],
  ["energy beam then shock wave", "energy beam", "shock wave"],
  ["whip crack and then a blood spray", "whip crack", "a blood spray"],
  ["ember vortex, then sparks", "ember vortex", "sparks"],
  ["cast circle, and then holy nova", "cast circle", "holy nova"],
  ["cartoon fireball after that an ice shield", "cartoon fireball", "an ice shield"],
  ["bow string snap, after that, arrow trail", "bow string snap", "arrow trail"],
  ["mount puff followed by hoof dust", "mount puff", "hoof dust"],
  ["cartoon lightning strike followed by healing aura", "cartoon lightning strike", "healing aura"],
  ["blue star, followed by red sparks", "blue star", "red sparks"],
  ["rocket on impact explosion", "rocket", "explosion"],
  ["thrown hammer on impact, stone shards", "thrown hammer", "stone shards"],
  ["glowing arrow on hit a crit star", "glowing arrow", "a crit star"],
  ["missile on hit: fire ring", "missile", "fire ring"],
  ["meteor when it lands a shockwave", "meteor", "a shockwave"],
  ["grenade when it lands, leaves a black crater", "grenade", "a black crater"],
  ["dart when it hits, poison cloud", "dart", "poison cloud"],
  ["cyclone leaving behind dust", "cyclone", "dust"],
  ["teleport, leaving behind an afterimage", "teleport", "an afterimage"],
  ["shock bolt that splits into sparks", "shock bolt", "sparks"],
  ["ice lance which bursts into snowflakes", "ice lance", "snowflakes"],
  ["toxic bubble that bursts into poison fog", "toxic bubble", "poison fog"],
  ["comet which splits into two fireballs", "comet", "two fireballs"],
  ["orb that explodes into golden shards", "orb", "golden shards"],
  ["grenade on impact explodes into blue shrapnel", "grenade", "blue shrapnel"],
  ["dash that leaves a fire trail", "dash", "a fire trail"],
  ["burning arrow which leaves behind a smoke cloud", "burning arrow", "a smoke cloud"],
  ["shield breaks and leaves an ash pile", "shield breaks", "an ash pile"],
  ["portal -> lightning strike", "portal", "lightning strike"],
  ["spark=>fireball", "spark", "fireball"],
  ["rune → poison nova → dust trail", "rune", "poison nova", "dust trail"],
  ["coin pickup; gold text", "coin pickup", "gold text"],
  ["slow bloom;screen wipe;new stage banner", "slow bloom", "screen wipe", "new stage banner"],
  ["   Red Flame THEN   a Blue Splash  ", "Red Flame", "a Blue Splash"],
  ["blink THEN blink THEN blink", "blink", "blink", "blink"],
  ["charge, then bolt, then impact, then smoke", "charge", "bolt", "impact", "smoke"],
  ["curse mark followed by a flash and then skulls", "curse mark", "a flash", "skulls"],
  ["dust cloud; then rain", "dust cloud", "rain"],
  ["grenade on impact, then flash", "grenade", "flash"],
  ["cast -> ice orb which bursts into glitter on hit", "cast", "ice orb", "glitter"],
  ["lightning.strike -> pickup.coin", "lightning.strike", "pickup.coin"],
  ["green, gold explosion and then smoke", "green, gold explosion", "smoke"],
  ["shield crack on hit then sparks", "shield crack", "sparks"],
  ["ice arrow that makes snowflakes when it hits", "ice arrow", "snowflakes"],
  ["gust which kicks up sand", "gust", "sand"],
  ["throw a bomb and leave a burn mark", "throw a bomb", "a burn mark"],
  ["glow before an ice blast", "glow", "an ice blast"],
  ["wind up before releasing a fireball", "wind up", "a fireball"],
  ["mist lifts to reveal a rune", "mist lifts", "a rune"],
  ["spark trail ending in a starburst", "spark trail", "a starburst"],
  ["fireball and on hitting stone a smoke puff", "fireball", "a smoke puff"],
  ["ghost vanishes on death leaving a blue orb", "ghost vanishes", "a blue orb"],
  ["teleport leaving a Violet Ring behind", "teleport", "a Violet Ring"],
  ["flare and a shockwave afterwards", "flare", "a shockwave"],
  ["flare then sparks and finally a smoke puff", "flare", "sparks", "a smoke puff"],
  ["jump flash at takeoff and a shockwave when it lands", "jump flash at takeoff", "a shockwave"],
  ["comet with a flash when it lands and a crater afterward", "comet", "a flash", "a crater"],
  ["leap then feathers scatter leaving a gold trail", "leap", "feathers scatter", "a gold trail"],
  ["jump followed by a streak and landing sparks", "jump", "a streak", "landing sparks"]
];
const single: string[] = [
  "white puffs falling into cocoa", "hexagonal stones dropping into sea", "strokes pulling back into pen",
  "stripes breaking into square tiles", "red specks turn brine pink", "ice petals growing inside sphere",
  "tiny dust puff on impact", "hairline cracks glowing on hit", "projectile sparks when it lands",
  "on hit a blue shield flash", "on impact, a dust burst", "when it lands show a decal",
  "splash on impact with water", "sparks on hit from the side", "arrows on impact against steel",
  "snail leaving a slime trail", "moths circling and landing sparks", "comet with a tail on impact",
  "rain on impact resistant glass", "drops on impact-proof panels", "flash on hit testing surfaces",
  "cloud edges flash then darken", "loose pebbles shift then stop", "ripples spread then recede",
  "a red then blue glow", "small then huge sparks", "pulse turns blue then red",
  "countdown before a second passes", "cards turning to reveal stamps", "flare before an effect",
  "a sword slash and sparks", "dash with a trailing streak", "fire and ice", "red, blue, gold sparks",
  "portal, warm, soft, pixel", "black smoke, embers and flames", "swirling dirt and leaves vortex",
  "golden leaves blowing away", "leaves behind a stone wall", "trail behind a dart", "arrow through a ring",
  "snowflakes bursting into light", "ash dissolving into wind", "cracks split into branches",
  "glow after damage", "fade after a second", "landing flash", "shine on the shield", "orange hit marker",
  "wet fabric darkening then drying", "coals flicker then dim", "hanging lights twisting then unwinding",
  "fine hairs stand then flatten", "metal seam gleams then cools", "light dims then fades",
  "then a flash", "splash then", "coin pickup;", "an arrow ->", "   flame trail  ", "",
  "火球 → 爆炸", "氷の矢 then smoke", "вспышка; взрыв", "مطر → برق", "éclair → étincelles", "폭발 -> 연기"
];

const rows: FindRow[] = [
  { id: 'light.flare', title: 'Flare', elemental: true, quality: 0.9, duration: 0.4 },
  { id: 'light.ring', title: 'Ring', elemental: true, quality: 0.8, duration: 0.6 },
  { id: 'light.ray', title: 'Ray', timing: 'loop', duration: 2, target: true },
];
const opts = { themes: ['toon', 'pixel'], elements: ['ice', 'fire'], prefix: false };

describe('compound search', () => {
  test('explicit stages keep clause text and order', () => {
    for (const [query, ...parts] of compound) assert.deepEqual(splitQuery(query!), parts, query);
  });

  test('single motions, lists, trailing triggers and non-English scripts stay whole', () => {
    for (const query of single) assert.deepEqual(splitQuery(query), [query.trim()], query);
  });

  test('explicit and detected languages do not sequence a translated request', () => {
    const data = [{ id: 'light.flare', title: 'Flare', find: { es: ['bruma espesa'] } }];
    for (const lang of ['es', undefined]) {
      const found = rank(data, 'bruma; espesa', { lang });
      assert.equal(found[0]?.lang, 'es');
      assert.ok(!found.some((m) => m.chain));
    }
    assert.ok(!rank(rows, 'flare then ring', { lang: 'de' }).some((m) => m.chain));
    const input = { dictionaries: { es: { brillo: ['flare'] } } };
    assert.deepEqual(rank(rows, 'brillo plomo', { lang: 'es', input })[0]?.missed, ['plomo']);
  });

  test('stages reuse clause winners and their weakest p, multiply q and share only the theme', () => {
    const query = 'red icy flare then cartoon blue fire ring';
    const chain = rank(rows, query, opts).find((m) => m.chain)!;
    const parts = splitQuery(query).map((q) => rank(rows, q, opts)[0]!);
    assert.equal(chain.effect, parts[0]!.effect);
    assert.equal(chain.options, chain.steps[0]!.options);
    assert.equal(chain.q, 0.9 * 0.8);
    assert.equal(chain.p, Math.min(...parts.map((m) => m.p)));
    assert.equal(chain.duration, 1);
    assert.ok(!('missed' in chain));
    // Read before deepEqual: its assertion signature narrows chain.steps to the literal it is compared with.
    const { steps } = chain;
    assert.deepEqual(chain.steps, parts.map((m, i) => ({ effect: m.effect, options: { ...m.options, theme: 'toon' },
      q: splitQuery(query)[i], p: m.p, after: 'end' })));
    assert.deepEqual(steps.map((s) => s.options.element), ['ice', 'fire']);
    assert.deepEqual(steps.map((s) => s.options.colors), [['#ff3030'], ['#0080ff']]);
  });

  test('an exact whole phrase stays ahead and limit counts the chain once', () => {
    const data = [...rows, { id: 'light.duet', title: 'Flare then ring' }];
    const all = rank(data, 'flare then ring', opts);
    assert.equal(all[0]?.effect, 'light.duet');
    assert.ok(all[1]?.chain);
    assert.deepEqual(rank(data, 'flare then ring', { ...opts, limit: 1 }), all.slice(0, 1));
    assert.ok(rank(rows, 'flare then ring', { ...opts, limit: 1 })[0]?.chain);
  });

  test('missed follows token scores, not style, synonyms, prefixes or exact phrases', () => {
    const data = [{ id: 'magic.explosion', title: 'Explosion' }];
    assert.deepEqual(rank(data, 'pixel fast red icy boom with jade rune jade', opts)[0]?.missed, ['jade', 'rune']);
    assert.deepEqual(rank(data, 'expl jade')[0]?.missed, ['jade']);
    assert.ok(!('missed' in rank(data, 'red explosion', opts)[0]!));
    const input: IndexInput = { links: [{ id: 'head:burst', e: data[0]!.id, o: { scale: 2 }, k: ['solar burst'], p: 0.8, level: 'judged' }] };
    assert.deepEqual(rank(data, 'solar rune', { input }).find((m) => m.kind === 'link')?.missed, ['rune']);
    assert.equal(rank(data, 'solar burst', { input })[0]?.missed, undefined);
  });

  test('kind fallback and chain report each missed subject once in clause order', () => {
    const input = { kinds: [{ id: 'halo', words: ['aureole'], lead: 'light.ring' }] };
    const query = 'aureole quartz then flare mist quartz';
    const answers = rank(rows, query, { ...opts, input });
    const chain = answers.find((m) => m.chain)!;
    assert.equal(chain.steps[0]?.effect, 'light.ring');
    assert.equal(chain.steps[0]?.p, rank(rows, 'aureole quartz', { ...opts, input })[0]?.p);
    assert.deepEqual(chain.missed, ['quartz', 'mist']);
    assert.ok(answers.every((m) => !m.missed?.includes('then')));
  });

  test('sequence code omits end, keeps zero and signals, and moves on from loops', () => {
    const chain = rank(rows, 'flare then ring', opts)[0]!;
    assert.equal(playCode(chain), "fx.sequence([{ effect: 'light.flare' }, { effect: 'light.ring' }], { x, y });");
    const pair = { ...chain, chain: undefined };
    assert.notEqual(answerOf(pair), answerOf(chain));
    assert.match(playCode(pair), /^fx\.compose\(/);
    for (const after of [0, 'covered']) {
      const steps = [chain.steps[0]!, { ...chain.steps[1]!, after }];
      assert.ok(playCode({ ...chain, steps }).includes(`after: ${JSON.stringify(after)}`));
    }
    const loop = rank(rows, 'ray then ring', opts).find((m) => m.chain)!;
    assert.equal(loop.steps[1]?.after, 2);
    assert.match(playCode(loop), /after: 2.*target: \[x \+ 120, y\]/);
  });

  test('a single fixture answer keeps all original fields and omits empty diagnostics', () => {
    const options = { scale: 0.65, colors: ['#ff3030'] };
    const effect = 'light.flare';
    assert.deepEqual(rank([{ id: effect, title: 'Flare' }], 'small red flare', opts), [{
      kind: 'effect', id: effect, effect, title: 'Flare', matched: 1, score: 30, p: 0.8, q: 1, level: 'own',
      why: 'own keyword', options, steps: [{ effect, options }], timing: 'once', duration: 1, needs: [], target: false,
    }]);
  });
});
