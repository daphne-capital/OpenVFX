// The gate's own tests, without a browser. Every check must reject a plausible broken effect, and only the checks
// that should. Each fixture in tools/fixtures/effects is a small effect with one mistake (see its header), run
// through the real gate inside a throwaway mirror of the repository (tools/lib/test-kit.mjs), so the gate's own
// scan, import and behaviour code decides, and nothing under effects/ or registry/ changes.
//
// The "former evasions" were broken effects the gate once passed; each comment says how it got through. Each one's
// misbehaviour is shown with the core directly in tools/lib/behave.test.mjs, so these are not empty claims.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { after, before, describe, test } from 'node:test';
import { FIXTURES, REPO, details, judged, mirror, readEffect, readFixture, verdict } from './lib/test-kit.mjs';

/** Every fixture effect id, from the folder, so a new fixture cannot be forgotten by the tests below. */
const ALL = readdirSync(join(FIXTURES, 'effects')).flatMap((category) =>
  readdirSync(join(FIXTURES, 'effects', category)).map((file) => `${category}.${file.replace(/\.ts$/, '')}`)).sort();

/**
 * Fixtures the offline gate must reject, and exactly how: [id, failing checks, warning checks].
 * A check listed beside the target is a co-firing check: the mistake really does break that too. `param-reach` does
 * not co-fire with an out-of-bounds default look: in-bounds reports that, and a parameter end counts only if it draws
 * further still.
 */
const BITES = [
  // Not a gate fixture: the migrate tests' lamp (tools/migrate.test.mjs). It lives with the fixtures, so the gate
  // runs on it too; its row records what the gate says of a half-finished effect.
  ['ambient.fx-migrate-lamp', ['events-known', 'has-sound', 'param-reach', 'params-enough', 'variants-enough'], ['parts-at-ends']],
  ['impact.fx-clean', [], []],
  ['impact.fx-bad-definition', ['definition'], []],
  ['impact.fx-math-random', ['deterministic', 'seek-equals-step', 'source-rules'], []],
  // Its branch on the theme id also draws thousands of far-flung motes outside neon, which the bounds now see.
  ['impact.fx-theme-branch', ['in-bounds', 'source-rules', 'within-budget'], []],
  ['impact.fx-counter', ['deterministic', 'seek-equals-step'], []],
  ['impact.fx-history', ['seek-equals-step'], []],
  ['impact.fx-nan-outline', ['builds-everywhere', 'in-bounds', 'params-live'], []],
  ['impact.fx-out-of-bounds', ['in-bounds'], []],
  ['impact.fx-tiny-extent', [], ['uses-extent']],
  ['impact.fx-pop-end', ['no-pop-at-end'], []],
  // One bright mote that vanishes: a tiny share of the total, so only the largest-single-mark rule sees it.
  ['impact.fx-lone-pop', ['no-pop-at-end'], []],
  ['impact.fx-no-sound', ['has-sound'], []],
  ['impact.fx-silent-reduced', ['reduced-keeps-sound'], []],
  ['impact.fx-unknown-event', ['events-known'], []],
  ['impact.fx-no-event', [], ['has-event']],
  ['impact.fx-state-oneshot', ['events-fit'], []],
  ['impact.fx-bad-source', ['source-known'], []],
  // Parameter reach against extentMax: declared right (passes), declared too small (fails), not declared at all
  // (generated: fails, and is told to declare it), and declared far too large (generated: warns).
  ['impact.fx-reach-declared', [], []],
  ['impact.fx-reach-short', ['param-reach'], []],
  // A take by number (Styling.vary) near the top of that range draws as far, so vary-holds co-fires.
  ['impact.fx-reach-undeclared', ['param-reach', 'vary-holds'], []],
  ['impact.fx-reach-loose', [], ['extent-max-used']],
  // Generated: fx-reach-declared whose ring grows with the flares' size as well as with the scale. Each parameter
  // alone stays inside extentMax; the two at their tops together do not, which fails since gate version 6
  // (tools/lib/wide.mjs TOGETHER_LEVEL).
  ['impact.fx-reach-together', ['param-reach'], []],
  // The control for catalogue sources: a source that names a real idea passes.
  ['impact.fx-good-source', [], []],
  ['aura.fx-moment-loop', [], ['events-fit']],
  ['impact.fx-dead-param', ['param-works'], []],
  ['impact.fx-no-params', ['params-enough'], []],
  ['impact.fx-swarm', ['within-budget'], []],
  ['impact.fx-slow-frame', ['within-budget'], ['uses-extent']],
  ['aura.fx-seam', ['loop-seamless'], []],
  ['aura.fx-loop-stutter', [], ['loop-steps']],
  ['aura.fx-sim-dense', ['reduced-motion'], []],
  ['screen.fx-strobe', ['flash-rate'], []],
  ['screen.fx-warp-bare', ['warp-fallback'], ['uses-extent']],
  ['pickup.fx-text-undeclared', [], ['needs-declared']],
  ['slash.fx-same-seed', ['seeds'], ['seed-varies']],
  // Its paint function returns a fixed near-white: a colour value with no hex text, which the source rules now read.
  ['impact.fx-white-paint', ['source-rules'], []],
  // The control for scene warps: correct, and its parameter only tunes the warp, so it passes only if the gate
  // looks with a scene image.
  ['screen.fx-warp-param', [], []],
  // Generated from fx-warp-param below: its warp starts at 5 s, after the effect has ended. Its parameter then
  // changes nothing either, so param-works co-fires.
  ['screen.fx-warp-late', ['param-works', 'warp-with-scene'], []],

  // The customisation requirement (docs/AUTHORING.md): named parts, enough parameters that each work, and Styling that is kept.
  // fx-clean is the control that passes all four. The unnamed ring also survives "every part off", so style-kept
  // co-fires, and it cannot be left out when the flares are drawn alone, so parts-placed co-fires, and so does
  // recolour-everywhere: the ring stays in its own colours while the flares alone are recoloured.
  ['impact.fx-unnamed-part', ['parts-named', 'parts-placed', 'recolour-everywhere', 'style-kept'], []],
  ['impact.fx-one-name', ['parts-named'], []],
  ['impact.fx-few-params', ['params-enough'], []],
  ['impact.fx-unread-param', ['param-works'], []],
  // Its toxic variant is a recolour, which cannot change it, so variant-works co-fires; and nothing it paints takes
  // a colour over light either, so recolour-everywhere co-fires.
  ['impact.fx-light-paint', ['recolour-everywhere', 'style-kept', 'variant-works'], []],
  // Hue, saturation and gravity, the second batch of options (core/types.ts Styling). The fixed tint also defeats the
  // recolour, so style-kept co-fires. A sim with no fall may ignore gravity, so that one only warns.
  // Its flares' own hue shift cannot reach them either, so parts-placed co-fires, and neither can their own colours,
  // so recolour-everywhere does.
  ['impact.fx-fixed-tint', ['parts-placed', 'recolour-everywhere', 'style-kept', 'tone-kept'], []],
  // Its each() also writes the flares' height, but the core holds them at a floor whatever each() wrote: no co-fire.
  ['impact.fx-pinned-fall', ['forces-kept'], []],
  // Nor does that sim read io.floor, and its embers fall through a floor: floor-kept warns too.
  ['impact.fx-sim-fall', [], ['floor-kept', 'forces-kept']],
  // Named variants: too few; naming what the effect does not have; repeating the plain look or each other; leaving
  // their own reach.
  ['impact.fx-two-variants', ['variants-enough'], []],
  ['impact.fx-variant-bad', ['variant-valid'], []],
  ['impact.fx-variant-same', ['variant-works'], []],
  ['impact.fx-variant-wind', ['variant-works'], []],
  // The richer options of core/options.ts that an effect file can defeat: two variants it cannot lay one over the
  // other; a count kept outside its layers, so a play restyled while it runs (which builds it again) draws other frames.
  // That count also makes a jump differ from stepping, so seek-equals-step co-fires, and variant-works for each variant,
  // and vary-holds and combo-holds, whose takes and combos are played more than once. A take by number can land the two
  // clashing sizes together too, so vary-holds co-fires on the clash.
  ['impact.fx-variant-clash', ['variants-stack', 'vary-holds'], []],
  // A glow written in each() and a height taken off in each() no longer defeat a blend or a floor: the core holds both
  // after each(). They pass here, and back the mutation tests of those two core lines (tools/lib/custom.test.mjs).
  ['impact.fx-glow-each', [], []],
  ['impact.fx-sinking-each', [], []],
  ['impact.fx-each-memory', ['combo-holds', 'restyle-live', 'seek-equals-step', 'variant-works', 'vary-holds'], []],
  // Generated: fx-clean whose flares draw nothing at an end of the flares parameter. At 3, the low end of its range,
  // that fails; at 0, where its range starts, it warns until the description says what 0 does, and then passes.
  ['impact.fx-flares-gone', ['parts-at-ends'], []],
  ['impact.fx-flares-zero', [], ['parts-at-ends']],
  ['impact.fx-flares-none', [], []],
  // Generated: fx-clean with a hook parameter whose each() exists only above 0 and scales the flares' places toward
  // the centre, and the game's push with them (as slash.arc's curl does). Its defaults keep the forces; the ends of its
  // range, and the takes that move hook, do not, which fails since gate version 6 (tools/lib/wide.mjs WIDE_LEVEL).
  ['impact.fx-hooked-each', ['forces-kept'], []],
  // Generated: fx-clean whose ring is painted `light` over a light background, a role no colour a game gives reaches:
  // recoloured, its ring keeps the theme's colour there (as weather.rain's water did). It fails since gate version 6
  // (tools/lib/light.mjs LIGHT_LEVEL).
  ['impact.fx-paper-ring', ['recolour-everywhere'], []],
  // Generated: fx-red-flash without its ring, and not a flash (reduced motion would drop it), so all it draws is a
  // whole-screen tint, which needs four parameters.
  ['screen.fx-tint-only', ['params-enough'], []],

  // Former evasions.
  // The seam check summed area x alpha, which stays level while every mote jumps to a new place at each repeat.
  ['aura.fx-teleport-loop', ['loop-seamless'], []],
  // Generated: aura.fx-seam with a 1 s period. Stepping by 1/120 put the boundary a step early for periods to 1.2 s.
  ['aura.fx-seam-short', ['loop-seamless'], []],
  // The bounds were read at 24 fixed moments; the flares leave the extent at every other moment.
  ['impact.fx-sample-dodge', ['in-bounds'], []],
  // Only seeds 1 to 4 were played; about one seed in seven throws sparks 12 times too far.
  ['impact.fx-seed-lottery', ['in-bounds'], []],
  // Bounds and budget were measured in neon only; toon and pixel add 6000 far-flung motes.
  ['impact.fx-theme-cheat', ['in-bounds', 'within-budget'], []],
  // The budget was measured at default parameters only; the count parameter goes to 50,000.
  ['impact.fx-param-bomb', ['within-budget'], []],
  // Nothing bounded reach above intensity 1; at intensity 3 the flares fly 27 times as far.
  ['impact.fx-intensity-bomb', ['in-bounds'], []],
  // The standard run stops a 1 s sustained effect at 2 s; a layer that starts at 5 s was never drawn.
  ['aura.fx-late-bloom', ['in-bounds', 'within-budget'], []],
  // State kept across plays changes the picture after the 400th play; the gate played it a few dozen times. By the
  // time the bounds run, the gate has played it over 400 times, so in-bounds co-fires.
  ['impact.fx-play-counter', ['deterministic', 'in-bounds'], []],
  // Flash layers were counted at intensity 1 only; at 1.5 and over the effect adds six flashes in a second.
  ['impact.fx-heavy-flash', ['flash-rate'], []],
  // A glow was measured by its centre; one of size 12 (24 units across) counted as reach 0.
  ['impact.fx-giant-shape', ['in-bounds'], []],
  // Generated: a definition that claims impact.hit-spark behind a decoy `id:`. The scan read the first `id:` it saw,
  // and nothing compared the imported definition's id with the path.
  ['impact.fx-decoy-id', ['definition', 'source-rules'], []],
  // Its loop sound starts after stop(). The check once asked only that some stop was sent; it now needs a stop after
  // the last start, and the player now sends one when the effect ends, so this passes for the right reason.
  ['aura.fx-late-loop-sound', [], []],
];

/** Fixtures whose mistake only the picture can show (tools/lib/look.test.mjs): offline they must pass. */
const PICTURE_ONLY = [
  ['impact.fx-dark-smoke', ['uses-extent']],
  ['impact.fx-hairline', ['uses-extent']],
  ['impact.fx-blowout', []],
  ['impact.fx-faint-reduced', []],
  ['impact.fx-broken-glsl', []],
  ['impact.fx-heavy-shader', []],
  ['impact.fx-clipped-glow', []],
  // Its frame data recolours (c0, c1, c2 change); its GLSL ignores them, which only the pixels show.
  ['impact.fx-glsl-colour', []],
  ['screen.fx-unmarked-flash', []],
  ['screen.fx-red-flash', []],
  ['screen.fx-smooth-strobe', []],
  // Its wavy variant leaves a wedge of cover in a corner at the first and last frames, which only the picture shows.
  ['transition.fx-corner-wedge', []],
];

/** Effects written into the mirror by the tests, from a fixture with one change. */
const GENERATED = [
  'aura.fx-seam-short', 'impact.fx-decoy-id', 'screen.fx-warp-late', 'impact.fx-reach-undeclared', 'impact.fx-reach-loose', 'impact.fx-reach-together', 'screen.fx-tint-only',
  'impact.fx-flares-gone', 'impact.fx-flares-zero', 'impact.fx-flares-none', 'impact.fx-hooked-each', 'impact.fx-paper-ring',
];

const results = new Map();
let m;

before(async () => {
  m = mirror('gate');
  m.addFixtures(ALL);
  // The one catalogue domain the source fixtures name.
  m.addDomain('weapon-impacts');
  // A loop seam with a 1 s period: the same sawtooth glow as aura.fx-seam, whose 2 s period the gate does catch.
  m.writeEffect('aura.fx-seam-short', readFixture('aura.fx-seam').replace("id: 'aura.fx-seam'", "id: 'aura.fx-seam-short'").replace('duration: 2,', 'duration: 1,'));
  // A file whose definition claims another effect's id, behind a decoy id: the scan reads the first `id:` it sees.
  m.writeEffect('impact.fx-decoy-id', readFixture('impact.fx-clean').replace(
    "export default defineEffect({\n  id: 'impact.fx-clean',",
    "const label = { id: 'impact.fx-decoy-id' };\n\nexport default defineEffect({\n  id: 'impact.hit-spark',",
  ));
  // fx-reach-declared with no extentMax, and with one twice what it draws.
  const declared = readFixture('impact.fx-reach-declared');
  m.writeEffect('impact.fx-reach-undeclared', declared.replace("id: 'impact.fx-reach-declared'", "id: 'impact.fx-reach-undeclared'").replace('  extentMax: 3,\n', ''));
  m.writeEffect('impact.fx-reach-loose', declared.replace("id: 'impact.fx-reach-declared'", "id: 'impact.fx-reach-loose'").replace('  extentMax: 3,', '  extentMax: 6,'));
  m.writeEffect('impact.fx-reach-together', declared.replace("id: 'impact.fx-reach-declared'", "id: 'impact.fx-reach-together'")
    .replace('size: fx.p.ringSize * k,', 'size: fx.p.ringSize * k * fx.p.flareSize,'));
  m.writeEffect('screen.fx-tint-only', readFixture('screen.fx-red-flash').replace("id: 'screen.fx-red-flash'", "id: 'screen.fx-tint-only'").replace(/ {4}fx\.shape\(ring, .*\n/, '').replace('dur: 0.35, flash: true, ', 'dur: 0.35, '));
  // fx-clean whose flares are switched off at an end of the flares parameter: at 3, the low end of its range; at 0,
  // where its range now starts, with a description that does not say so; and at 0 with one that does.
  const clean = readFixture('impact.fx-clean');
  const named = (id) => clean.replace("id: 'impact.fx-clean'", `id: '${id}'`);
  m.writeEffect('impact.fx-flares-gone', named('impact.fx-flares-gone').replace('count: fx.p.flares * fx.intensity', 'count: (fx.p.flares - 3) * fx.intensity'));
  m.writeEffect('impact.fx-flares-zero', named('impact.fx-flares-zero').replace('flares: { default: 9, min: 3,', 'flares: { default: 9, min: 0,'));
  m.writeEffect('impact.fx-flares-none', named('impact.fx-flares-none').replace('flares: { default: 9, min: 3,', 'flares: { default: 9, min: 0,').replace("about: 'How many star flares fly out.'", "about: 'How many star flares fly out; 0 for none.'"));
  m.writeEffect('impact.fx-hooked-each', named('impact.fx-hooked-each')
    .replace("    spin: { default: 4,", "    hook: { default: 0, min: 0, max: 0.6, about: 'How far the flares are drawn back toward the centre as they fly; 0 lets them fly free.' },\n    spin: { default: 4,")
    .replace("color: ['primary', 'secondary', 'accent'], glow: 0.9,", "color: ['primary', 'secondary', 'accent'], glow: 0.9,\n      each: fx.p.hook === 0 ? undefined : (p) => { p.x *= 1 - fx.p.hook * p.u; p.y *= 1 - fx.p.hook * p.u; },"));
  m.writeEffect('impact.fx-paper-ring', named('impact.fx-paper-ring')
    .replace('    const k = Math.sqrt(fx.intensity);', "    const k = Math.sqrt(fx.intensity);\n    const paper = fx.look.backdrop === 'light';")
    .replace("color: 'accent', color2: 'secondary', glow: 0.8", "color: paper ? 'light' : 'accent', color2: paper ? 'light' : 'secondary', glow: 0.8"));
  m.writeEffect('screen.fx-warp-late', readFixture('screen.fx-warp-param').replace("id: 'screen.fx-warp-param'", "id: 'screen.fx-warp-late'").replace('anchored: true, alpha', 'anchored: true, at: 5, alpha'));
  const { checkEffects } = await m.gate();
  for (const r of await checkEffects([...ALL, ...GENERATED], { look: false })) results.set(r.id, r);
});

after(() => m?.close());

describe('every fixture is accounted for', () => {
  test('each fixture under tools/fixtures/effects is listed in exactly one table', () => {
    const listed = [...BITES, ...PICTURE_ONLY].map(([id]) => id).filter((id) => !GENERATED.includes(id)).sort();
    assert.deepEqual(listed, ALL);
  });
});

describe('the offline gate rejects each broken fixture with exactly the expected checks', () => {
  for (const [id, fails, warns] of BITES) {
    test(`${id}: fails [${fails.join(', ')}], warns [${warns.join(', ')}]`, () => {
      const r = results.get(id);
      assert.ok(r, `${id} was not checked`);
      const v = judged(id, r, [...fails, ...warns]);
      assert.deepEqual(v.fails, [...fails].sort(), details(r, [...v.fails, ...fails]));
      assert.deepEqual(v.warns, [...warns].sort(), details(r, [...v.warns, ...warns]));
      assert.equal(r.pass, verdict(r).fails.length === 0);
    });
  }

  test('impact.fx-math-random is caught by the no-random rule, not only by its behaviour', () => {
    assert.match(details(results.get('impact.fx-math-random'), ['source-rules']), /Math\.random/);
  });

  test('impact.fx-theme-branch is caught by the theme-branch rule', () => {
    assert.match(details(results.get('impact.fx-theme-branch'), ['source-rules']), /theme or element id/);
  });
});

describe('mistakes only the picture can show pass offline (the picture checks are in tools/lib/look.test.mjs)', () => {
  for (const [id, warns] of PICTURE_ONLY) {
    test(`${id} passes every offline check`, () => {
      const v = judged(id, results.get(id), []);
      assert.deepEqual(v.fails, [], details(results.get(id), v.fails));
      assert.deepEqual(v.warns, warns);
    });
  }
});

describe('the customisation rule: named parts, enough parameters that work, Styling kept, and named variants', () => {
  test('an unnamed layer is named by its kind and place, in every look and in reduced motion', () => {
    const text = details(results.get('impact.fx-unnamed-part'), ['parts-named']);
    assert.match(text, /6 drawn layer\(s\) have no name: shape #1 in neon, shape #1 \(reduced\) in neon/);
    assert.match(details(results.get('impact.fx-unnamed-part'), ['style-kept']), /with every named part off it still draws/);
  });

  test('three layers under one name fail, quoting the name', () => {
    assert.match(details(results.get('impact.fx-one-name'), ['parts-named']), /3 drawn layers share the one name "pop"/);
  });

  test('too few parameters fail, saying how many there are and how many are needed', () => {
    assert.match(details(results.get('impact.fx-few-params'), ['params-enough']), /3 parameter\(s\) \(flares, ringSize, flareLife\); an effect declares at least 6/);
    // A whole-screen effect needs four; with one parameter, the tint alone falls short of that.
    assert.match(details(results.get('screen.fx-tint-only'), ['params-enough']), /1 parameter\(s\) \(power\); a whole-screen effect declares at least 4/);
  });

  test('a parameter nothing reads fails param-works by name, and no longer params-live', () => {
    assert.match(details(results.get('impact.fx-unread-param'), ['param-works']), /changes nothing between its min and max.*: trail\. Read it in build\(\)/);
    assert.match(details(results.get('impact.fx-dead-param'), ['param-works']), /changes nothing/);
  });

  test('an effect painted with light and ink fails the recolour, with the share it changed', () => {
    assert.match(details(results.get('impact.fx-light-paint'), ['style-kept']), /only 0% in neon, 0% in toon .* changes colour \(needs 50%\)/);
  });

  test('the richer options: each failure names what broke and where', () => {
    assert.match(details(results.get('impact.fx-variant-clash'), ['variants-stack']), /\[small, hot\] warns ".*failed to build: the ring and the flares must differ in size"/);
    assert.match(details(results.get('impact.fx-each-memory'), ['restyle-live']), /given a recolour at [\d.]+s, at [\d.]+s it draws other frames than a play started with it/);
    // A take by number names its seed and amount; a combo names how it was played and when its frames went wrong.
    assert.match(details(results.get('impact.fx-variant-clash'), ['vary-holds']), /take \d+ at [\d.]+ warns: .*failed to build: the ring and the flares must differ in size/);
    assert.match(details(results.get('impact.fx-each-memory'), ['combo-holds']), /together, under the combo's shared style .* it draws other frames than a play given that style, at [\d.]+s/);
    // A part a parameter switches off is named with the parameter and the end that does it.
    assert.match(details(results.get('impact.fx-flares-gone'), ['parts-at-ends']), /a whole named part draws nothing over the whole run: flares 3 silences flares/);
    assert.match(details(results.get('impact.fx-flares-zero'), ['parts-at-ends']), /does not say what 0 does: flares 0 silences flares/);
    assert.match(details(results.get('impact.fx-flares-none'), ['parts-at-ends']), /allowed, as the parameter's range starts at 0 and its description says what 0 does: flares 0 silences flares/);
    // A sim that never reads io.floor and draws under it is named, and warned about, not failed.
    assert.match(details(results.get('impact.fx-sim-fall'), ['floor-kept']), /its sim\(s\) embers never read io\.floor and draw \d+ mark\(s\) under it/);
    // The control passes every one of them, and so do the two whose each() writes a glow and a height.
    const clean = results.get('impact.fx-clean');
    for (const id of ['restyle-live', 'blend-kept', 'parts-placed', 'pictures-kept', 'clip-kept', 'floor-kept', 'variants-stack', 'vary-holds', 'combo-holds']) assert.equal(clean?.checks.find((c) => c.id === id)?.level, 'pass', `${id}: ${details(clean, [id])}`);
    assert.equal(results.get('impact.fx-glow-each')?.checks.find((c) => c.id === 'blend-kept')?.level, 'pass');
    assert.equal(results.get('impact.fx-sinking-each')?.checks.find((c) => c.id === 'floor-kept')?.level, 'pass');
  });

  test('a fixed tint fails tone-kept at hue 120, and a hand-written fall fails forces-kept', () => {
    assert.match(details(results.get('impact.fx-fixed-tint'), ['tone-kept']), /at hue 120 only \d+%.*of its coloured light changes colour \(needs 50%/);
    assert.match(details(results.get('impact.fx-pinned-fall'), ['forces-kept']), /1 sprite layer\(s\) declare gravity, but gravity 0 changes no frame/);
    assert.match(details(results.get('impact.fx-sim-fall'), ['forces-kept']), /gravity 0 changes no frame of its sim/);
  });

  test('a ring painted light over a light background fails recolour-everywhere there, and only there', () => {
    const text = details(results.get('impact.fx-paper-ring'), ['recolour-everywhere']);
    assert.match(text, /neon on light: under a one-colour recolour \d+% of its coloured light is still the theme's own colour/);
    assert.match(text, /part ring recoloured alone, neon on light: only \d+% of its coloured light changes colour/);
    assert.doesNotMatch(text, /on dark/);
    assert.match(details(results.get('impact.fx-clean'), ['recolour-everywhere']), /^recolour-everywhere \[pass\]: in 3 themes over dark and light, two one-colour recolours change most of what it draws and leave at most 0% of its coloured light in the theme's own colours \(limit 10%\); each of 2 part\(s\) recoloured alone does the same$/);
  });

  test('an each() behind a parameter that scales the flares\' places fails forces-kept, naming the part and the ways', () => {
    const text = details(results.get('impact.fx-hooked-each'), ['forces-kept']);
    assert.match(text, /^forces-kept \[fail\]: nothing falls at its defaults: no sprites declare gravity and there is no sim; but of \d+ ways to play it .*: each\(\) of flares keeps \d+% to \d+% of the push in \d+ of \d+ ways \(hook 0\.6, /);
    // Neither its defaults nor its variants, which leave hook at 0, are among the ways that lose the push.
    assert.doesNotMatch(text, /ways \([^)]*(its defaults|variant )/);
    assert.match(details(results.get('impact.fx-clean'), ['forces-kept']), /in all \d+ ways to play it \(its defaults, each parameter's ends, each variant, 8 takes\) every each\(\) keeps the game's wind, gravity, lift and jitter/);
  });

  test('variant-valid names each variant and what it names that the effect does not have', () => {
    const text = details(results.get('impact.fx-variant-bad'), ['variant-valid']);
    assert.match(text, /toxic: sounds\.explosion is not a sound it makes \(sparkle\)/);
    assert.match(text, /mini: params\.flares is 40, outside its range 3 to 24/);
    assert.match(text, /slow: parts\.halo is not one of its named parts \(ring, flares\)/);
  });

  test('variant-works names a variant like the plain effect, two alike, and one past its own reach with the sum', () => {
    const same = details(results.get('impact.fx-variant-same'), ['variant-works']);
    assert.match(same, /tiny draws the same as mini/);
    assert.match(same, /usual draws the same as the plain effect/);
    assert.match(details(results.get('impact.fx-variant-wind'), ['variant-works']), /gale: furthest point [\d.]+ is past its own reach, extent 1\.6 x scale 1 x stretch 1 x 1\.3 = 2\.08/);
  });

  test('the record numbers carry the named parts and what the Styling checks measured', () => {
    const n = results.get('impact.fx-clean')?.numbers;
    assert.deepEqual(n?.parts, ['flares', 'ring']);
    assert.deepEqual(n?.variants, ['toxic', 'mini', 'slow']);
    assert.ok(Math.abs(n.particleSizeRatio - 2) <= 0.1 && n.toneShare >= 0.5, JSON.stringify(n));
    assert.ok(n.recolourShare >= 0.5 && Math.abs(n.scaleRatio - 2) <= 0.1, JSON.stringify(n));
    assert.equal(results.get('impact.fx-glsl-colour')?.numbers.recolourShare >= 0.5, true, 'its frame data recolours');
  });
});

describe('the definition must claim the id its path gives', () => {
  test('a decoy `id:` cannot hide another effect\'s id', () => {
    assert.match(details(results.get('impact.fx-decoy-id'), ['definition']), /defines the id "impact\.hit-spark", but its path makes it "impact\.fx-decoy-id"/);
  });
});

describe('no-pop-at-end judges the largest single particle, not only the total', () => {
  test('impact.fx-lone-pop is caught by its one bright particle, while the total stays under the limit', () => {
    const text = details(results.get('impact.fx-lone-pop'), ['no-pop-at-end']);
    assert.match(text, /one particle still at alpha 1\.00/);
    assert.doesNotMatch(text, /particles still at/);
  });
});

describe('param-reach and extent-max-used: how large the parameters make it, against extentMax', () => {
  test('too small an extentMax fails, giving the measured reach to raise it to', () => {
    assert.match(details(results.get('impact.fx-reach-together'), ['param-reach']), /^param-reach \[fail\]: Together: at every parameter at its top it draws [\d.]+ units out(; at take \d+ at 1 it draws [\d.]+ units out)*, past extentMax 3 x 1\.3 = 3\.90, although each parameter alone stays inside\. Raise `extentMax` to [\d.]+, or keep the parameters from multiplying each other's reach$/);
    assert.match(details(results.get('impact.fx-reach-declared'), ['param-reach']), /every parameter at its top and at its bottom together, and 4 takes at the full amount it stays within extentMax 3/);
    assert.match(details(results.get('impact.fx-reach-short'), ['param-reach']), /at scale 2\.5 it draws 3\.00 units out, past extentMax 2 x 1\.3 = 2\.60\. Raise `extentMax` to 3 /);
    assert.equal(results.get('impact.fx-reach-short')?.numbers.extentMaxSuggested, 3);
  });

  test('no extentMax fails, telling the author the value to declare', () => {
    assert.match(details(results.get('impact.fx-reach-undeclared'), ['param-reach']), /past extent 1\.6 x 1\.3 = 2\.08\. Declare `extentMax: 3` in the definition/);
  });

  test('every result records the largest reach; one far under its extentMax warns with the value to lower it to', () => {
    for (const id of ['impact.fx-reach-declared', 'impact.fx-reach-loose', 'impact.fx-clean']) assert.equal(typeof results.get(id)?.numbers.reachMax, 'number', id);
    assert.match(details(results.get('impact.fx-reach-loose'), ['extent-max-used']), /only 50% of extentMax 6 \(needs 60%\).*Lower extentMax to 3/);
  });
});

describe('source-known: a catalogue source names a real idea', () => {
  test('a source that names a domain and no idea fails, quoting it', () => {
    assert.match(details(results.get('impact.fx-bad-source'), ['source-known']), /source "weapon-impacts" is not '<domain>\/<idea id>'/);
  });
});

describe('events-fit: an event\'s kind against how the effect ends', () => {
  test('a one-shot answering a state event fails, naming the event', () => {
    assert.match(details(results.get('impact.fx-state-oneshot'), ['events-fit']), /state event\(s\) shield\.on/);
  });

  test('a loop answering a moment event with no hold in its binding warns, naming the event', () => {
    assert.match(details(results.get('aura.fx-moment-loop'), ['events-fit']), /moment event\(s\) hit\.light.*must give a hold/);
  });
});

/**
 * The whole library through the offline gate takes about 2 s of CPU per effect (70 minutes for 1,875 effects), and
 * it grows with the library, so by default a fixed spread of SAMPLE effects is checked (every effect at an even step
 * through the sorted list, the same ones every run) and OPENVFX_ALL_EFFECTS=1 checks them all. The gate itself, on each
 * real effect, is `node tools/check.mjs --all --no-look`; each gate record proves a full pass of its own effect.
 */
const SAMPLE = 20;

describe('the real effects pass the offline gate', () => {
  const all = process.env.OPENVFX_ALL_EFFECTS === '1';
  test(`${all ? 'every effect' : `${SAMPLE} effects spread through`} effects/ ${all ? 'passes' : 'pass'} source rules and behaviour checks${all ? '' : ' (OPENVFX_ALL_EFFECTS=1: every effect)'}`, async () => {
    const { checkEffects } = await import('./check.mjs');
    const { effectFiles } = await import('./lib/effects.mjs');
    const every = effectFiles().map((f) => f.replace(/^effects\//, '').replace(/\.ts$/, '').replace('/', '.')).sort();
    assert.ok(every.length >= 12, `only ${every.length} effects found`);
    const step = all ? 1 : Math.max(1, Math.floor(every.length / SAMPLE));
    const ids = every.filter((_, i) => i % step === 0);
    const failing = [];
    for (const r of await checkEffects(ids, { look: false })) {
      const v = verdict(r);
      if (v.fails.length > 0) failing.push(`${r.id}: ${details(r, v.fails)}`);
    }
    assert.deepEqual(failing, []);
  });
});

describe('the command line', () => {
  // Run the mirror's copy of the gate, so its reports land in the mirror and nothing in the repository changes.
  const run = (...args) => spawnSync(process.execPath, [join(m.root, 'tools', 'check.mjs'), ...args], { cwd: m.root, encoding: 'utf8', timeout: 60_000 });

  test('exit code 0 when every effect passes', () => {
    const r = run('impact.fx-clean', '--no-look');
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(r.stdout, /PASS {2}impact\.fx-clean/);
  });

  test('exit code 1 when a check fails, naming the check', () => {
    const r = run('impact.fx-clean', 'impact.fx-no-sound', '--no-look');
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stdout, /FAIL {2}has-sound/);
  });

  test('exit code 2 with no effect named, and for an effect with no file', () => {
    assert.equal(run().status, 2);
    const r = run('impact.no-such-effect', '--no-look');
    assert.equal(r.status, 2);
    assert.match(r.stderr, /No file effects\/impact\/no-such-effect\.ts/);
  });

  test('--verify fails an effect that has no gate record, even when its checks pass', () => {
    const r = run('impact.fx-clean', '--no-look', '--verify');
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stdout, /gate-record/);
  });

  test('--closest needs an effect id, and one with a file', () => {
    assert.equal(run('--closest').status, 2);
    const r = run('--closest', 'impact.no-such-effect');
    assert.equal(r.status, 2);
    assert.match(r.stderr, /No file effects\/impact\/no-such-effect\.ts/);
  });

  // With a current gate record the answer comes from the records alone: no browser, and nothing is written.
  test('--closest names the three nearest effects with their similarity, from the effect\'s current record', async (t) => {
    m.writeEffect('impact.hit-spark', readEffect('impact.hit-spark'));
    const records = await import(pathToFileURL(join(m.root, 'tools', 'lib', 'records.mjs')).href);
    const problem = records.recordProblem('impact.hit-spark');
    if (problem) {
      t.skip(`impact.hit-spark has no usable gate record here (${problem})`);
      return;
    }
    const was = readdirSync(join(m.root, 'registry', 'gate')).map((n) => `${n}:${statSync(join(m.root, 'registry', 'gate', n)).mtimeMs}`);
    const r = run('--closest', 'impact.hit-spark', '--json');
    assert.equal(r.status, 0, r.stdout + r.stderr);
    const near = JSON.parse(r.stdout);
    assert.equal(near.from, 'its gate record');
    assert.equal(near.nearest.length, 3);
    assert.ok(near.nearest.every((n) => n.id !== 'impact.hit-spark' && n.similarity >= 0 && n.similarity <= 1));
    assert.ok(near.nearest[0].similarity >= near.nearest[2].similarity);
    const now = readdirSync(join(m.root, 'registry', 'gate')).map((n) => `${n}:${statSync(join(m.root, 'registry', 'gate', n)).mtimeMs}`);
    assert.deepEqual(now, was, 'no record was written');
  });

  test('--json prints the same verdict as checkEffects', () => {
    const r = run('impact.fx-dead-param', '--no-look', '--json');
    assert.equal(r.status, 1);
    const [printed] = JSON.parse(r.stdout);
    assert.deepEqual(verdict(printed), verdict(results.get('impact.fx-dead-param')));
  });
});

test('no fixture is inside the real effects folder', () => {
  const real = readdirSync(join(REPO, 'effects'), { recursive: true }).map(String);
  assert.deepEqual(real.filter((f) => /(^|[\\/])fx-/.test(f)), []);
});
