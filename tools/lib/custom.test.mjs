// Mutation tests of the customisation checks (tools/lib/custom.mjs, tools/lib/takes.mjs) for options no effect file
// can defeat, because the core applies them: the strength of full-screen flashes, particle size, a theme or reduced
// motion for one play, hue, the richer options of core/options.ts, takes by number and combos. Two of them hold what a
// layer's own each() writes (its blend and its floor); their fixtures write exactly that, so they pass only while the
// core holds it. Each test breaks one line in the core of a throwaway mirror (tools/lib/test-kit.mjs) and asks whether
// the gate notices, on fixtures that pass with the real core. A broken copy never touches the repository's core. What
// an effect file can defeat itself is tested with fixtures, in tools/gate.test.mjs.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { details, mirror } from './test-kit.mjs';

/** [what breaks, core file, text there, text put in its place, fixture, the check that must fail, its message]. */
const MUTATIONS = [
  ["a play's flash strength is ignored", 'core/layers.ts', 'const dim = spec.flash ? this.flash : 1;', 'const dim = 1;', 'screen.fx-red-flash', 'style-kept', /at flash 0 its full-screen flash is still drawn/],
  ["a play's particle size is ignored", 'core/layers.ts', 'return this.particleSize === 1 ? mods :', 'return this.particleSize !== 0 ? mods :', 'impact.fx-clean', 'style-kept', /at particleSize 2 its particles are 1\.00 times as wide, not twice/],
  ["a play's own theme is ignored", 'core/style.ts', 'const t = st.theme ?? game;', 'const t = game;', 'impact.fx-clean', 'play-equals-game', /played in toon in a neon game it draws other frames than in a toon game/],
  ["a play's own reduced motion is ignored", 'core/player.ts', 'const reduced = this.calm || st.reduced;', 'const reduced = this.calm;', 'impact.fx-clean', 'play-equals-game', /played reduced in a full-motion game/],
  ['hue is ignored', 'core/style.ts', 'rgb = toned(rgb, hue, saturation, brightness);', 'rgb = toned(rgb, 0, saturation, brightness);', 'impact.fx-clean', 'tone-kept', /at hue 120 only 0%/],
  // The richer options of core/options.ts.
  ['colour stops are ignored', 'core/style.ts', '  if (!Array.isArray(colors) || colors.length === 0) return null;', '  if (Array.isArray(colors)) return null;', 'impact.fx-clean', 'style-kept', /given colour stops .* only 0% of what it draws changes colour/],
  ['a restyle while it plays is not built', 'core/player.ts', 'if (resize || needsBuild(changes, st.floor !== null || this.st.floor !== null)) {', 'if (false) {', 'impact.fx-clean', 'restyle-live', /given a recolour at [\d.]+s, at [\d.]+s it draws other frames than a play started with it/],
  ["a play's blend is ignored", 'core/part.ts', "look.blend === 'add' ? 1 : 0);", 'own);', 'impact.fx-clean', 'blend-kept', /with blend 'add', \d+ mark\(s\)/],
  ["a part's offset is ignored", 'core/part.ts', 'return t ? pl.shift(t.dx, t.dy, t.rot, t.sx, t.sy) : pl;', 'return t ? pl.shift(0, 0, t.rot, t.sx, t.sy) : pl;', 'impact.fx-clean', 'parts-placed', /offset \[[\d.]+, -[\d.]+\] does not move \d+ of the \d+ places/],
  ["a part's delay is ignored", 'core/part.ts', 'delay: p.delay, rate: p.speed,', 'delay: 0, rate: p.speed,', 'impact.fx-clean', 'parts-placed', /with a delay of [\d.]+s it first shows at/],
  ["the game's pictures are ignored", 'core/part.ts', 'return pics && Object.hasOwn(pics, sprite) ?', 'return pics && false ?', 'impact.fx-clean', 'pictures-kept', /\d+ of \d+ marks of a themed kind are not drawn as the picture/],
  ['a clip area is not carried', 'core/player.ts', 'this.clip = clipArea(st);', 'this.clip = null;', 'impact.fx-clean', 'clip-kept', /\d+ of \d+ items \(.+\) do not carry the clip area/],
  ['a floor is ignored', 'core/layers.ts', 'const floor = clock.ground || spec.orbit !== undefined || spec.pull ? null : (look.floor ?? null);', 'const floor = null;', 'impact.fx-clean', 'floor-kept', /\d+ of \d+ marks of its free-flying particles are drawn under it/],
  ['a blend is not set back after each()', 'core/layers.ts', '        if (blent) p.glow = add;', '', 'impact.fx-glow-each', 'blend-kept', /with blend 'add', \d+ mark\(s\) .* \(part flares\)/],
  ['a floor is not held after each()', 'core/layers.ts', '        if (floor && y0 >= floor.y && p.y < floor.y) p.y = floor.y;', '', 'impact.fx-sinking-each', 'floor-kept', /\d+ of \d+ marks of its free-flying particles are drawn under it/],
  ['a take by number is ignored', 'core/resolve.ts', '  if (take) list.splice(at, 0,', '  if (take && take.amount < 0) list.splice(at, 0,', 'impact.fx-clean', 'vary-holds', /only 0 of 8 takes draw anything different from the plain play/],
  ["a combo's style does not reach its steps", 'core/compose.ts', 'for (const s of [combo.style, game, binding, ...over, own]) {', 'for (const s of [game, binding, ...over, own]) {', 'impact.fx-clean', 'combo-holds', /under the combo's shared style .* it draws other frames than a play given that style/],
  ['a combo that names itself is played again', 'core/compose.ts', '    if (over.some((s) => s[COMBO] === name)) {', '    if (false) {', 'impact.fx-clean', 'combo-holds', /a chain that names itself as its next step warns nothing, not that it plays itself/],
  ['a list of variants is read as one name', 'core/style.ts', "return Array.isArray(v) ? v.filter((name): name is string => typeof name === 'string' && name !== '') : [];", "return Array.isArray(v) ? [v.join('+')] : [];", 'impact.fx-clean', 'variants-stack', /\[toxic, mini\] warns/],
];
const FIXTURES = ['impact.fx-clean', 'screen.fx-red-flash', 'impact.fx-glow-each', 'impact.fx-sinking-each'];
/** What each fixture must pass with the real core: the clean control all of them, the others the one they back. */
const CONTROLS = {
  'impact.fx-clean': ['style-kept', 'tone-kept', 'play-equals-game', 'restyle-live', 'blend-kept', 'parts-placed', 'pictures-kept', 'clip-kept', 'floor-kept', 'variants-stack', 'vary-holds', 'combo-holds'],
  'screen.fx-red-flash': ['style-kept'],
  'impact.fx-glow-each': ['blend-kept'],
  'impact.fx-sinking-each': ['floor-kept'],
};

describe('the customisation checks notice a core that defeats an option', () => {
  let m;
  let checkEffects;

  before(async () => {
    m = mirror('mutate');
    m.addFixtures(FIXTURES);
    ({ checkEffects } = await m.gate());
  });

  after(() => m?.close());

  test('with the real core, the fixtures pass these checks', async () => {
    for (const r of await checkEffects(FIXTURES, { look: false })) {
      for (const id of CONTROLS[r.id] ?? []) assert.equal(r.checks.find((c) => c.id === id)?.level, 'pass', `${r.id}: ${details(r, [id])}`);
    }
  });

  // Each behaviour run imports the core afresh in its own worker thread (tools/check.mjs), so it sees the broken copy.
  for (const [what, file, from, to, id, check, message] of MUTATIONS) {
    test(`${what}: ${check} fails on ${id}`, async () => {
      const path = join(m.root, file);
      const original = readFileSync(path, 'utf8');
      assert.equal(original.split(from).length, 2, `the core changed: "${from}" is no longer in ${file} exactly once; update this mutation`);
      writeFileSync(path, original.replace(from, to));
      try {
        const [r] = await checkEffects([id], { look: false });
        const c = r.checks.find((x) => x.id === check);
        assert.equal(c?.level, 'fail', details(r, [check]));
        assert.match(c.detail, message);
      } finally {
        writeFileSync(path, original);
      }
    });
  }
});
