// Tests for the pure parts of the sprite-sheet baker (tools/lib/sheet.mjs): PNG round trip, the frame plan, when the
// player is sampled, the transparency exports, page layout, merging held frames, the schema validator and event
// pairing; and, from tools/bake.mjs, what a style a sheet can hold, stacked variants, the framing of moved parts,
// takes by number, combos, pictures by file, and loops that repeat inside themselves.
// The browser parts are proved by tools/bake-check.mjs.
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, test } from 'node:test';
import { createVfx, defineEffect, view2d } from '../core/index.ts';
import { resolveStyle, varied } from '../core/resolve.ts';
import { THEMES } from '../themes/index.ts';
import { ROOT, effectFiles } from './lib/effects.mjs';
import {
  BACKGROUNDS, MAX_PAGE, composite, decodePng, dedupeFrames, encodePng, frameAt, layout, matchEvents, planFrames, sampleTimes,
  toSplit, toStraight, validate,
} from './lib/sheet.mjs';
import { checkCombo, checkStyle, idOfFile, loadCombo, loadDef, optionsFrom, planCombo, planSheet, repeatNote, repeatWithin } from './bake.mjs';

/** A repeatable pseudo-random premultiplied buffer: colour may exceed alpha (glow), as the renderer makes it. */
function pixels(n, seed = 1) {
  let s = seed;
  const next = () => {
    s = (s * 1103515245 + 12345) >>> 0;
    return s >>> 24;
  };
  const px = new Uint8Array(n * 4);
  for (let i = 0; i < n; i += 1) {
    const a = next();
    for (let c = 0; c < 3; c += 1) px[i * 4 + c] = next() % 2 ? Math.min(255, next()) : Math.min(a, next());
    px[i * 4 + 3] = a;
  }
  return px;
}

describe('PNG', () => {
  test('encode then decode gives the same RGBA bytes, at odd sizes too', () => {
    for (const [w, h] of [[1, 1], [7, 3], [64, 33]]) {
      const px = pixels(w * h, w + h);
      const back = decodePng(encodePng(w, h, px));
      assert.equal(back.width, w);
      assert.equal(back.height, h);
      assert.deepEqual(Buffer.from(back.data), Buffer.from(px));
    }
  });
});

describe('planFrames', () => {
  test('a one-shot covers its duration once, the last frame cut at the end', () => {
    const p = planFrames({ timing: 'once', duration: 0.42, fps: 15, stepped: true });
    assert.equal(p.frames.length, 7);
    assert.ok(Math.abs(p.frames.reduce((s, f) => s + f.duration, 0) - 0.42) < 1e-9);
    assert.ok(Math.abs(p.frames.at(-1).duration - 0.02) < 1e-9);
    assert.equal(p.stopAt, null);
  });

  test('a loop is one period, starts on the frame grid after the intro, and the outro starts at stop', () => {
    const p = planFrames({ timing: 'loop', duration: 2, release: 0.5, loopStart: 0.95, fps: 30, stepped: false });
    assert.deepEqual(Object.keys(p.sections).sort(), ['intro', 'loop', 'outro']);
    assert.equal(p.sections.intro.count, 29);
    assert.equal(p.sections.loop.count, 60);
    assert.ok(Math.abs(p.sections.loop.start - 29 / 30) < 1e-9);
    assert.ok(Math.abs(p.stopAt - (29 / 30 + 2)) < 1e-9);
    assert.equal(p.sections.outro.count, 15);
    assert.equal(p.resampled, false);
  });

  test('a period that is not a whole number of frames is resampled, and says so', () => {
    // 1.3 s at 12 fps is 15.6 frames: 16 frames of 1.3 / 16 s each, off the theme's step grid.
    const p = planFrames({ timing: 'loop', duration: 1.3, fps: 12, stepped: true });
    assert.equal(p.resampled, true);
    const loop = p.frames.filter((f) => f.section === 'loop');
    assert.equal(loop.length, 16);
    assert.ok(loop.every((f) => !f.grid && Math.abs(f.duration - 1.3 / 16) < 1e-9));
  });
});

describe('sampleTimes', () => {
  test('stepped frames are sampled mid-step, and the cut last step stays inside itself', () => {
    const p = planFrames({ timing: 'once', duration: 0.42, fps: 15, stepped: true });
    const s = sampleTimes(p.frames, true);
    assert.ok(s.every((x) => x.smooth === false));
    assert.ok(Math.abs(s[0].raw - 0.5 / 15) < 1e-12);
    // The last step is 0.40 to 0.42; its middle (0.4333) is past the effect's end, so the sample stays inside.
    assert.ok(s.at(-1).raw < 0.42 && s.at(-1).raw > 0.4199);
  });

  test('off-grid frames of a stepped theme use the smooth session at their own time', () => {
    const p = planFrames({ timing: 'loop', duration: 1.3, fps: 12, stepped: true });
    const s = sampleTimes(p.frames, true);
    assert.ok(p.frames.some((f) => !f.grid));
    p.frames.forEach((f, i) => assert.equal(s[i].smooth, !f.grid));
  });
});

describe('transparency exports', () => {
  const px = pixels(4096, 7);

  test('split (normal + add) over any background equals the premultiplied render, within one level', () => {
    const { normal, add } = toSplit(px);
    for (const bg of Object.values(BACKGROUNDS)) {
      const want = composite(px, bg, 'premultiplied');
      const got = composite(normal, bg, 'straight', add);
      let worst = 0;
      for (let i = 0; i < want.length; i += 1) worst = Math.max(worst, Math.abs(want[i] - got[i]));
      assert.ok(worst <= 1, `largest difference ${worst}`);
    }
  });

  test('straight is exact where colour fits under alpha, and raises alpha where it does not (glow)', () => {
    const plain = new Uint8Array([60, 30, 10, 120]);
    const s = toStraight(plain);
    assert.equal(s[3], 120);
    assert.deepEqual([...composite(s, [0, 0, 0], 'straight')], [60, 30, 10]);
    const glow = toStraight(new Uint8Array([200, 100, 50, 40]));
    assert.equal(glow[3], 200);
    // Over black the glow keeps its colour; over a light background it now hides more of what is behind.
    assert.deepEqual([...composite(glow, [0, 0, 0], 'straight')], [200, 100, 50]);
    assert.ok(composite(glow, [233, 236, 239], 'straight')[0] < composite(new Uint8Array([200, 100, 50, 40]), [233, 236, 239])[0]);
  });

  test('straight never leaves colour under zero alpha', () => {
    const s = toStraight(px);
    for (let i = 0; i < s.length; i += 4) if (s[i + 3] === 0) assert.deepEqual([s[i], s[i + 1], s[i + 2]], [0, 0, 0]);
  });
});

describe('layout', () => {
  test('cells fit one page when they can, with padding around every cell', () => {
    const lay = layout(21, 128, 2);
    assert.equal(lay.split, false);
    assert.equal(lay.cols, 5);
    assert.equal(lay.pages[0].width, 2 + 5 * 130);
    assert.deepEqual(lay.place[6], { page: 0, x: 132, y: 132 });
  });

  test('too many cells split into pages no larger than the limit', () => {
    const lay = layout(1200, 128, 2);
    assert.equal(lay.split, true);
    for (const p of lay.pages) assert.ok(p.width <= MAX_PAGE && p.height <= MAX_PAGE);
    assert.equal(lay.pages.reduce((n, p) => n + p.count, 0), 1200);
    const seen = new Set(lay.place.map((q) => `${q.page}:${q.x}:${q.y}`));
    assert.equal(seen.size, 1200);
  });

  test('a cell too big for a page is refused with a clear message', () => {
    assert.throws(() => layout(1, 5000, 2), /does not fit/);
  });
});

describe('held frames', () => {
  test('identical neighbours merge within a section only, and timing is kept', () => {
    const a = new Uint8Array([1, 2, 3, 4]);
    const b = new Uint8Array([9, 9, 9, 9]);
    const frames = [
      { section: 'intro', start: 0, duration: 0.1 }, { section: 'intro', start: 0.1, duration: 0.1 },
      { section: 'loop', start: 0.2, duration: 0.1 }, { section: 'loop', start: 0.3, duration: 0.1 },
    ];
    const m = dedupeFrames(frames, [a, a, a, b]);
    assert.equal(m.frames.length, 3);
    assert.equal(m.merged, 1);
    assert.ok(Math.abs(m.frames[0].duration - 0.2) < 1e-12);
    assert.equal(m.frames[0].held, 2);
    assert.equal(frameAt(m.frames, 0.15), 0);
    assert.equal(frameAt(m.frames, 0.2), 1);
    assert.equal(frameAt(m.frames, 99), 2);
  });
});

describe('schema validator', () => {
  const schema = JSON.parse(readFileSync(join(ROOT, 'schema', 'sheet.schema.json'), 'utf8'));

  test('the sheet schema rejects an object that is not a sheet', () => {
    const errors = validate(schema, { format: 'something-else', version: 2 });
    assert.ok(errors.length > 0);
  });

  test('the subset it supports: types, required, enum, pattern, anyOf and $ref', () => {
    const s = {
      $defs: { name: { type: 'string', pattern: '^[a-z]+$' } },
      type: 'object', required: ['kind'], additionalProperties: false,
      properties: { kind: { enum: ['a', 'b'] }, name: { $ref: '#/$defs/name' }, n: { anyOf: [{ type: 'integer' }, { type: 'null' }] } },
    };
    assert.deepEqual(validate(s, { kind: 'a', name: 'ok', n: null }), []);
    assert.equal(validate(s, { kind: 'c' }).length, 1);
    assert.equal(validate(s, { kind: 'a', name: 'No' }).length, 1);
    assert.equal(validate(s, { kind: 'a', n: 1.5 }).length, 1);
    assert.equal(validate(s, { kind: 'a', extra: 1 }).length, 1);
    assert.equal(validate(s, {}).length, 1);
  });
});

describe('events', () => {
  test('declared and fired events pair up within one update step, and leftovers are named', () => {
    const declared = [{ type: 'sound', name: 'zap', time: 0 }, { type: 'feel', time: 0.06 }];
    assert.equal(matchEvents(declared, [{ type: 'sound', name: 'zap', time: 0 }, { type: 'feel', time: 0.0625 }], 1 / 240).ok, true);
    const late = matchEvents(declared, [{ type: 'sound', name: 'zap', time: 0 }, { type: 'feel', time: 0.08 }], 1 / 240);
    assert.equal(late.ok, false);
    assert.match(late.detail, /declared but not fired: feel@0\.060s/);
    assert.match(late.detail, /fired but not declared: feel@0\.080s/);
  });
});

describe('restyled sheets: what a style may hold (tools/bake.mjs)', () => {
  test('play options, a clip, a part\'s multiply or screen, pictures without a file, sound callbacks and audio data are refused with the reason', () => {
    const refused = (style, why) => assert.throws(() => checkStyle(style, 'style'), why);
    refused({ follow: () => [0, 0] }, /"follow" is a play option.*a function, which a JSON file cannot hold/);
    refused({ onEnd: () => {} }, /"onEnd" is a play option/);
    refused({ x: 3 }, /"x" is a play option.*place, turn and scale the sprite there yourself/);
    refused({ clip: { box: [0, 0, 10, 10] } }, /"clip" cannot be baked.*game's coordinates/);
    refused({ parts: { ring: { blend: 'screen' } } }, /parts\.ring\.blend "screen" cannot be baked into one sheet.*sheet of its own.*"multiply" or "screen" for the whole effect/);
    refused({ shapes: { spark: { url: 'star.png' } } }, /shapes\.spark is a picture the baker cannot read.*\{"file": "coin\.png"\} \(or --picture\)/);
    refused({ parts: { ring: { sprite: { image: {} } } } }, /parts\.ring\.sprite is a picture the baker cannot read/);
    refused({ sounds: { explosion: () => {} } }, /sounds\.explosion is a callback/);
    refused({ sounds: { explosion: { buffer: new ArrayBuffer(8) } } }, /sounds\.explosion\.buffer: audio data cannot be written/);
    refused({ colors: [{ at: 0, color: '#fff' }, { at: 1.5, color: '#f00' }] }, /colors/);
    refused({ parts: { ring: { sprite: 'blob' } } }, /parts\.ring\.sprite: "blob" is not a mark/);
    refused({ mirror: 'y' }, /mirror/);
  });

  test('what a sheet can show passes as given; a clip of null and a delay of 0 are dropped', () => {
    assert.deepEqual(checkStyle({ clip: null, delay: 0, blend: 'add' }), { blend: 'add' });
    assert.equal(checkStyle({ clip: null }), null);
    // A whole-effect multiply or screen bakes its own image; a take by number is a style like any other.
    assert.deepEqual(checkStyle({ blend: 'multiply' }), { blend: 'multiply' });
    assert.deepEqual(checkStyle({ blend: 'screen', vary: { seed: 7, amount: 1 } }), { blend: 'screen', vary: { seed: 7, amount: 1 } });
    const shows = {
      variant: ['plasma', 'small'], mirror: 'x', blend: 'normal', floor: { y: -40, bounce: 0.5, friction: 0.2 },
      colors: [{ at: 0, color: '#ffffff' }, { at: 0.4, color: 16723200 }, { at: 1, color: 'rgb(255, 32, 0)' }],
      sounds: { explosion: { url: 'boom.ogg', volume: 0.5 }, hit: false, zap: 'coin' },
      parts: {
        ring: {
          offset: [1.5, -0.5], rotation: 0.5, stretch: [2, 1], delay: 0.1, speed: 2, hue: 90, saturation: 0.5, brightness: 1.2,
          sprite: 'star', blend: 'add', colors: [{ at: 0, color: '#fff' }, { at: 1, color: '#08f' }],
        },
      },
    };
    assert.deepEqual(checkStyle(shows), shows);
  });

  test('--variant takes a list, laid in order; a floor needs --unit', () => {
    assert.equal(optionsFrom({ variant: 'toxic' }).style.variant, 'toxic');
    assert.deepEqual(optionsFrom({ variant: 'toxic, mini' }).style.variant, ['toxic', 'mini']);
    assert.deepEqual(optionsFrom({ style: '{"variant":["toxic","mini"]}', variant: 'toxic,mini' }).style.variant, ['toxic', 'mini']);
    assert.throws(() => optionsFrom({ style: '{"variant":["toxic","mini"]}', variant: 'mini,toxic' }), /disagree/);
    assert.throws(() => optionsFrom({ variant: ',' }), /--variant needs/);
    assert.throws(() => optionsFrom({ style: '{"floor":{"y":-40}}' }), /--style: "floor" is measured in your game's units.*--unit/);
    assert.equal(optionsFrom({ style: '{"floor":{"y":-40}}', unit: '48' }).unit, 48);
    assert.throws(() => optionsFrom({ unit: '0' }), /--unit needs/);
  });

  test('stacked variants: laid in order, named in the file name, with the intensity and params the player resolves', async () => {
    const def = await loadDef('explosion.blast');
    const plan = planSheet(def, optionsFrom({ variant: 'plasma,small', intensity: '1.2' }));
    assert.match(plan.name, /^explosion\.blast\.neon\.variant-plasma\+small$/);
    assert.equal(plan.st.scale, def.variants.small.scale);
    assert.equal(plan.st.parts.smoke.off, true);
    assert.deepEqual(plan.style, { variant: ['plasma', 'small'] });
    // The player multiplies the intensities and lays the parameters: small's over plasma's.
    const intensity = Math.min(3, Math.max(0.25, 1.2 * (def.variants.plasma.intensity ?? 1) * (def.variants.small.intensity ?? 1)));
    assert.ok(Math.abs(plan.play.intensity - intensity) < 1e-9);
    for (const [name, value] of Object.entries({ ...def.variants.plasma.params, ...def.variants.small.params })) {
      const spec = def.params[name];
      assert.equal(plan.play.params[name], Math.min(spec.max, Math.max(spec.min, value)), name);
    }
    assert.throws(() => planSheet(def, optionsFrom({ variant: 'plasma,nope' })), /has no variant "nope"/);
  });

  test('a variant that brings what a sheet cannot hold is refused; a floor bakes with --unit, a multiply as its own image', async () => {
    const def = await loadDef('impact.hit-spark');
    const more = {
      ...def,
      variants: { ...def.variants, ink: { about: 'Ink.', blend: 'multiply' }, low: { about: 'Low.', floor: { y: -48 } }, veil: { about: 'Veil.', parts: { ring: { blend: 'screen' } } } },
    };
    assert.throws(() => planSheet(more, optionsFrom({ variant: 'veil' })), /variant veil: parts\.ring\.blend "screen" cannot be baked into one sheet/);
    assert.throws(() => planSheet(more, optionsFrom({ variant: 'heavy,low' })), /variant heavy, low: "floor" is measured in your game's units/);
    const ink = planSheet(more, optionsFrom({ variant: 'ink' }));
    assert.equal(ink.blend, 'multiply');
    assert.ok(ink.notes.some((n) => /multiply/.test(n)), ink.notes.join(' | '));
    const floored = planSheet(more, optionsFrom({ variant: 'low', unit: '48' }));
    assert.equal(floored.play.unit, 48);
    assert.ok(floored.notes.some((n) => /floor at y -48 in your game's units, at --unit 48 of them to an effect unit: 1 effect units below the effect/.test(n)));
    assert.equal(planSheet(def, optionsFrom({})).play.unit, undefined);
  });

  test('a moved part, and a mirror left to right, move the cell with what is drawn', async () => {
    const def = await loadDef('impact.hit-spark');
    const plain = planSheet(def, optionsFrom({}));
    const moved = planSheet(def, optionsFrom({ style: '{"parts":{"ring":{"offset":[1.5,0]}}}' }));
    assert.ok(moved.cell > plain.cell, `cell ${moved.cell} > ${plain.cell}`);
    assert.ok(Math.abs(moved.unit - plain.unit) / plain.unit < 0.02, 'pixels per unit kept');
    assert.ok(moved.framed.center[0] > 0.5 && Math.abs(moved.framed.center[1]) < 1e-9);
    assert.ok(moved.pivot.x < moved.cell * 0.45, 'the pivot is left of the middle');
    const flipped = planSheet(def, optionsFrom({ style: '{"mirror":"x","parts":{"ring":{"offset":[1.5,0]}}}' }));
    assert.ok(Math.abs(flipped.framed.center[0] + moved.framed.center[0]) < 1e-9);
    assert.ok(flipped.pivot.x > flipped.cell * 0.55, 'the pivot is right of the middle');
    const turned = planSheet(def, optionsFrom({ style: '{"parts":{"ring":{"offset":[1.5,0],"rotation":1,"stretch":[2,1]}}}' }));
    assert.ok(turned.cell >= moved.cell);
    // A spin sweeps a disc about the origin: the pivot is in the middle of the cell.
    const spun = planSheet(def, optionsFrom({ style: '{"spin":3,"parts":{"ring":{"offset":[1.5,0]}}}' }));
    assert.deepEqual(spun.framed.center, [0, 0]);
    assert.ok(Math.abs(spun.pivot.x - spun.cell / 2) <= 1);
  });

  test('a take by number: the parameters the player resolves, recorded in play and named in the file', async () => {
    const def = await loadDef('explosion.blast');
    const take = planSheet(def, optionsFrom({ style: '{"vary":7}' }));
    assert.equal(take.name, 'explosion.blast.neon.take-7');
    assert.deepEqual(take.play.params, varied(def, 7, 0.5));
    // Over two variants: from what they give, a quarter of the way.
    const stacked = planSheet(def, optionsFrom({ style: '{"variant":["plasma","small"],"vary":{"seed":7,"amount":0.25}}' }));
    assert.equal(stacked.name, 'explosion.blast.neon.variant-plasma+small.take-7-0.25');
    assert.deepEqual(stacked.play.params, varied(def, 7, 0.25, { ...def.variants.plasma.params, ...def.variants.small.params }));
    assert.match(planSheet(def, optionsFrom({ style: '{"colors":"#00ff00","vary":3}' })).name, /^explosion\.blast\.neon\.style-[0-9a-f]{8}\.take-3$/);
    // The same number is the same take; another number another.
    assert.deepEqual(planSheet(def, optionsFrom({ style: '{"vary":7}' })).play, take.play);
    assert.notDeepEqual(planSheet(def, optionsFrom({ style: '{"vary":8}' })).play.params, take.play.params);
  });

  test('a combo: checked as given, refused with the reason where one sheet cannot hold it', () => {
    const given = { steps: [{ effect: 'lightning.strike' }, { effect: 'explosion.blast', after: 0.1, scale: 0.8 }], chain: true, style: { hue: 40 } };
    assert.deepEqual(checkCombo(given), given);
    const refused = (combo, why) => assert.throws(() => checkCombo(combo, 'combo'), why);
    refused([], /needs a JSON object/);
    refused({ steps: [] }, /"steps" needs a list of 1 to 16 steps/);
    refused({ steps: [{ effect: 'impact.hit-spark' }], wait: 1 }, /"wait" is not part of a combo/);
    refused({ steps: [{ event: 'hit' }] }, /"event" plays what the game bound to that event/);
    refused({ steps: [{ effect: 'impact.hit-spark' }, { effect: 'slash.arc', after: 'end' }] }, /"after" is for a chain/);
    refused({ steps: [{ effect: 'impact.hit-spark', delay: -1 }] }, /"delay" needs seconds/);
    refused({ steps: [{ effect: 'impact.hit-spark', x: 3 }] }, /combo\.steps\[0\]: "x" is a play option/);
    refused({ steps: [{ effect: 'impact.hit-spark', parts: { ring: { blend: 'screen' } } }] }, /parts\.ring\.blend "screen" cannot be baked into one sheet/);
    const one = '{"steps":[{"effect":"impact.hit-spark"}]}';
    assert.throws(() => optionsFrom({ combo: one, variant: 'heavy' }), /A combo takes no --variant or --params/);
    assert.throws(() => optionsFrom({ combo: one, name: 'a b' }), /--name: "a b" may hold only/);
    assert.equal(optionsFrom({ combo: one, name: 'one' }).combo.name, 'one');
  });

  test('a combo is planned as the player plays it: a chain on a signal moves on at the next 240 Hz step', async () => {
    const plan = async (combo) => {
      const o = optionsFrom({ combo: JSON.stringify(combo), name: 'test' });
      return planCombo(await loadCombo(o.combo), o);
    };
    const signal = await plan({ steps: [{ effect: 'projectile.bolt' }, { effect: 'impact.hit-spark', after: 'hit' }], chain: true });
    assert.deepEqual(signal.members.map((m) => m.def.id), ['projectile.bolt', 'impact.hit-spark']);
    assert.equal(signal.members[0].start, 0);
    // The bolt sends "hit" at 0.42 s: the chain moves on in the update that crosses it, step 101.
    assert.ok(Math.abs(signal.members[1].start - 101 / 240) < 1e-9, `${signal.members[1].start}`);
    assert.equal(signal.def.duration, 1);
    assert.equal(signal.def.category, 'combo');
    const together = await plan({ steps: [{ effect: 'impact.hit-spark' }, { effect: 'impact.hit-spark', delay: 0.2 }] });
    assert.deepEqual(together.members.map((m) => m.start), [0, 0.2]);
    assert.ok(Math.abs(together.def.duration - 0.7) < 1e-9);
    await assert.rejects(plan({ steps: [{ effect: 'shield.bubble' }] }), /plays until the game stops it/);
    await assert.rejects(plan({ steps: [{ effect: 'impact.hit-spark', blend: 'multiply' }, { effect: 'impact.hit-spark' }] }), /laid over the game in different ways/);
  });

  test('--picture takes the game\'s own PNG by file; what cannot be read is refused', () => {
    const dir = mkdtempSync(join(tmpdir(), 'openvfx-bake-'));
    try {
      const png = join(dir, 'star.png');
      writeFileSync(png, encodePng(4, 4, new Uint8Array(64).fill(200)));
      const o = optionsFrom({ picture: `spark=${png},parts.ring=${png}` });
      assert.deepEqual(o.style.shapes, { spark: { file: png } });
      assert.deepEqual(o.style.parts.ring.sprite, { file: png });
      assert.deepEqual(checkStyle({ shapes: { spark: { file: png, upright: true } } }).shapes.spark, { file: png, upright: true });
      assert.throws(() => optionsFrom({ picture: 'spark' }), /needs kind=file\.png/);
      assert.throws(() => checkStyle({ shapes: { spark: { file: join(dir, 'none.png') } } }), /no file/);
      const bad = join(dir, 'bad.png');
      writeFileSync(bad, 'not a png');
      assert.throws(() => checkStyle({ shapes: { spark: { file: bad } } }), /save it as an 8-bit RGB or RGBA PNG/);
      const big = join(dir, 'big.png');
      writeFileSync(big, encodePng(1025, 1, new Uint8Array(1025 * 4)));
      assert.throws(() => checkStyle({ shapes: { spark: { file: big } } }), /up to 1024x1024 px/);
      assert.throws(() => checkStyle({ shapes: { spark: { file: png, url: 'x' } } }), /a picture by file takes file, region, aspect, tint, upright/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe('looping sheets: a loop that repeats inside itself', () => {
  test('repeatWithin finds the shortest run a loop repeats in, or none', () => {
    const a = new Uint8Array([1, 2, 3, 4]);
    const b = new Uint8Array([1, 2, 3, 5]);
    const c = new Uint8Array([9, 9, 9, 9]);
    assert.equal(repeatWithin([a, b, a, b]), 2);
    assert.equal(repeatWithin([a, b, c, a, b, c]), 3);
    assert.equal(repeatWithin([a, b, a, b, a, b]), 2);
    assert.equal(repeatWithin([a, a, a]), 1);
    assert.equal(repeatWithin([a, b, a, c]), null);
    // A run must be a whole part of the loop.
    assert.equal(repeatWithin([a, b, a, b, a]), null);
    assert.equal(repeatWithin([a]), null);
    assert.match(repeatNote({ count: 12, runs: 2, frames: 6, seconds: 0.5 }), /the loop's 12 frames are 2 identical runs of 6 \(0\.5 s each, loop\.repeats\)/);
  });

  // A sheet of a loop is drawn in the player's seamless mode (core/player.ts frame(view, true)), where each loop
  // period repeats exactly. Inside one period it must not repeat sooner: weather.rain in the pixel theme draws only its
  // near drops (life 0.5 s), and the seamless mode drew every generation of a particle stream alike, so its 1 s loop
  // baked as two identical halves while the live rain never repeats. Whether the core varies a stream's generations
  // over the period yet, on a probe: one stream whose life is half the period.
  const probe = defineEffect({
    id: 'aura.probe', title: 'Probe', category: 'aura', use: 'A probe effect that exists only for this test.',
    find: { en: ['probe', 'test', 'check'], zh: ['探针', '测试'] }, events: [], timing: 'loop', duration: 1, release: 0.5, extent: 4,
    params: {}, build: (fx) => fx.sprites({ sprite: 'mote', rate: 20, life: 0.5, speed: [0.5, 1], size: 0.1, color: 'accent' }),
  });
  /** The particles a play draws in seamless mode at `t` seconds, as numbers; null when it draws none. */
  const marksAt = (def, theme, style, t) => {
    const vfx = createVfx({ theme, effects: [def], unit: 1 });
    vfx.play(def, { seed: 1, ...style });
    vfx.setTime(t);
    const f = vfx.frame(view2d(false), true);
    return f.markCount > 0 ? Array.from(f.marks.subarray(0, f.markCount * 20)).join(',') : null;
  };
  const varies = marksAt(probe, THEMES[0], {}, 2.3) !== marksAt(probe, THEMES[0], {}, 2.8);
  const todo = varies ? false : 'core/layers.ts spritesLayer keys every generation of a particle stream alike in seamless mode (RNG.reset(hash(run.seed, index, i, run.seamless || !finite ? 0 : k))), so a stream repeats with its longest life: until each generation takes its turn over the effect\'s period, this fails for weather.rain (whole frames, every theme with pixel art, and its sleet variant in every theme) and for the particles of portal.swirl and shield.bubble. It is enforced from then on.';
  test('the particles of every looping effect, in every theme and variant, do not repeat at a half or a third of its period', { todo }, async () => {
    const found = [];
    for (const file of effectFiles()) {
      const def = await loadDef(idOfFile(file));
      if (!['loop', 'sustained', 'reactive'].includes(def.timing)) continue;
      for (const theme of THEMES) {
        for (const variant of [null, ...Object.keys(def.variants ?? {})]) {
          const style = variant ? { variant } : {};
          // setTime takes game seconds. A faster or slower variant changes the period on that clock.
          const d = def.duration / resolveStyle(def, [style], () => {}).speed;
          // A play whose particles stand still (a field of stars at rest) has nothing that repeats: it is the same at
          // every moment, and is left out. One that moves at all is the same at none of these three steps.
          const still = [0.31, 0.77].every((u) => {
            const a = marksAt(def, theme, style, (3 + u) * d);
            return [0.137, 0.291, 0.419].every((step) => a === marksAt(def, theme, style, (3 + u + step) * d));
          });
          if (still) continue;
          for (const m of [2, 3]) {
            const same = [0.31, 0.77].every((u) => {
              const a = marksAt(def, theme, style, (3 + u) * d);
              return a !== null && a === marksAt(def, theme, style, (3 + u) * d + d / m);
            });
            if (same) found.push(`${def.id} ${theme.id}${variant ? ` ${variant}` : ''} every ${d / m} s`);
          }
        }
      }
    }
    assert.deepEqual(found, [], `${found.length} plays repeat inside their period: ${found.slice(0, 6).join('; ')}${found.length > 6 ? '; ...' : ''}`);
  });
});
