import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { ELEMENTS, fire, ice } from '../elements/index.ts';
import { THEMES, neon, pixel, toon } from '../themes/index.ts';
import { styleFromWords } from './find.ts';
import { createVfx, defineEffect, elementFrom, mixThemes, parseColor, preset, Rng, themeFrom } from './index.ts';
import type { Look, PresetLibrary } from './index.ts';

const library = { themes: THEMES, elements: ELEMENTS };
function roundTrip(input: string, lib: PresetLibrary = library) {
  const a = preset(input, lib);
  const b = preset(a.text, lib);
  assert.deepEqual(b.options, a.options, input);
  assert.deepEqual(b.play, a.play, input);
  assert.equal(b.text, a.text, input);
  assert.deepEqual([b.unknown, b.clamped, b.ignored], [[], [], []], input);
  return a;
}

describe('preset', () => {
  test('uses search words, aliases and palette order', () => {
    const words = 'tiny big slow fast faint soft intense dense wide clockwise upward'.split(' ');
    const { rotation, ...expected } = styleFromWords(words, { elemental: true, variants: [] });
    const look = roundTrip(`PiXeLaTeD, fiery, gold #Aa00Ff red, AQUA cyan blue ${words.join(' ')}`);
    assert.equal(look.options.theme, pixel);
    assert.equal(look.options.element, fire);
    assert.deepEqual(look.options.styles['*'], { ...expected, colors: ['#ffd700', '#aa00ff', '#ff3030', '#00ffff'] });
    assert.deepEqual(look.play, { rotation });
    assert.deepEqual(look.unknown, []);
    assert.deepEqual(look.ignored, ['cyan', 'blue', 'tiny', 'slow']);
  });

  test('reads renderer mixes and seeded looks', () => {
    const mixed = roundTrip('--mix neon~cartoon@.25 --element-seed -7.5');
    assert.deepEqual(mixed.options.theme, mixThemes(neon, toon, 0.25));
    assert.deepEqual(mixed.options.element, elementFrom(-7.5));
    assert.equal(mixed.text, 'neon~toon@0.25 element-seed=-7.5');
    const generated = roundTrip('--theme-seed 7 frost');
    assert.deepEqual(generated.options.theme, themeFrom(7, THEMES));
    assert.equal(generated.options.element, ice);
    assert.equal(generated.text, 'theme-seed=7 ice');
    const end = roundTrip('mix=toon~pixel@2');
    assert.deepEqual(end.options.theme, mixThemes(toon, pixel, 1));
    assert.deepEqual(end.clamped, [{ key: 'mix', from: 2, to: 1 }]);
  });

  test('keeps the last setting and reports limits in input order', () => {
    const look = roundTrip('fast speed=0 speed=2 loud quiet glow=9 pitch=-1 particleSIZE=.01 level=2 scale=0 hue=-400 spin=80');
    assert.deepEqual(look.ignored, ['fast', 'speed=0', 'loud']);
    assert.deepEqual(look.options.styles['*'], {
      speed: 2, volume: 0.5, glow: 4, pitch: 0.25, particleSize: 0.1, level: 1, scale: 1, hue: -400, spin: 60,
    });
    assert.deepEqual(look.clamped, [
      { key: 'speed', from: 0, to: 0.1 }, { key: 'glow', from: 9, to: 4 }, { key: 'pitch', from: -1, to: 0.25 },
      { key: 'particleSize', from: 0.01, to: 0.1 }, { key: 'level', from: 2, to: 1 }, { key: 'scale', from: 0, to: 1 },
      { key: 'spin', from: 80, to: 60 },
    ]);
    assert.equal(roundTrip('silent').options.styles['*'].volume, 0);
    assert.equal(roundTrip('loud').options.styles['*'].volume, 2);
  });

  test('reports malformed and non-string inputs without coercion', () => {
    const bad = ['What', '#bad', 'glow=NaN', '__proto__', 'constructor', 'toString', 'speed=1x', 'pitch=', 'lost~pixel@0', 'What'];
    const look = roundTrip(`toon, fire, ${bad.join(' ')} pixel ice`);
    assert.deepEqual(look.unknown, bad);
    assert.deepEqual(look.ignored, ['pixel', 'ice']);
    assert.equal(look.text, 'toon fire');
    for (const value of [null, undefined, NaN, Symbol(), { toString() { throw Error('not text'); } }]) {
      const fallback = preset(value, library);
      assert.deepEqual(fallback.options, preset('', library).options);
      assert.equal(fallback.text, 'neon');
      assert.deepEqual(fallback.unknown, [value]);
    }
    const bare = roundTrip('gold slow element-seed=13', {});
    assert.deepEqual(bare.options.theme, themeFrom(0, []));
    assert.deepEqual(preset('gold slow element-seed=13'), bare);
  });

  test('canonicalises equivalent spellings and disambiguates custom ids', () => {
    const a = roundTrip('GOLDEN, quiet fast cartoon electric');
    const b = roundTrip('volume=.50 speed=16e-1 lightning #FFD700 TOON');
    assert.equal(a.text, 'toon lightning #ffd700 speed=1.6 volume=0.5');
    assert.equal(a.text, b.text);
    const custom = { themes: [{ ...neon, id: 'Gold' }, pixel], elements: [{ ...ice, id: 'fast' }] };
    const look = roundTrip('element=fast', custom);
    assert.equal(look.text, 'theme=gold element=fast');
    assert.deepEqual(look.options.styles['*'], {});
  });

  test('round trips 300 seeded looks', () => {
    const rng = new Rng(73);
    const pieces = ['red', 'blue', '#ffeedd', 'fast', 'faint', 'quick', 'small', 'dense', 'wide', 'upward', 'narrow',
      'icy', 'fire', 'toon', 'neon~pixel@0.75', 'quiet', 'unknown', 'leftward', 'sparse', 'soft', 'violent', 'counterclockwise'];
    const keys = 'speed volume shake hitstop zoom opacity glow density particleSize level hue wind gravity lift jitter flash light spin scale vary brightness saturation edge outline pixel fps chunk solid delay order pitch intensity'.split(' ');
    for (let i = 0; i < 300; i++) {
      const tokens = Array.from({ length: 12 }, () => rng.int(3) ? pieces[rng.int(pieces.length)]! : `${keys[rng.int(keys.length)]}=${rng.range(-1, 5)}`);
      if (i % 3 === 0) tokens.unshift(`theme-seed=${i}`);
      if (i % 5 === 0) tokens.unshift(`element-seed=${i}`);
      roundTrip(tokens.join(i % 2 ? ' ' : ', '));
    }
  });

  test('play colours, variants and themes win without warnings', () => {
    const seen: Look[] = []; const warnings: string[] = [];
    const effect = defineEffect({
      id: 'impact.probe', title: 'Probe', category: 'impact', use: 'Read the resolved theme and colours of each play.',
      find: { en: ['probe', 'observe', 'inspect'], zh: ['测试', '观察'] },
      events: [], timing: 'once', duration: 1, extent: 1, elemental: true, params: {},
      variants: { green: { about: 'A green version of the probe.', colors: '#00ff00' } },
      build(fx) { seen.push(fx.look); },
    });
    const look = preset('pixel ice gold edge=.15 volume=.5 shake=.4', library);
    const fx = createVfx({ ...look.options, effects: [effect], on: { warn: (m) => warnings.push(m) } });
    fx.play(effect.id);
    assert.deepEqual(seen.at(-1)?.rgb.primary, parseColor('#ffd700'));
    fx.play(effect.id, { theme: toon, variant: 'green' });
    assert.equal(seen.at(-1)?.theme.id, 'toon');
    assert.equal(seen.at(-1)?.edge, 0.15);
    assert.equal(seen.at(-1)?.element, ice);
    assert.deepEqual(seen.at(-1)?.rgb.primary, parseColor('#00ff00'));
    fx.play(effect.id, { element: null, variant: 'green', colors: '#ff0000' });
    assert.equal(seen.at(-1)?.element, null);
    assert.deepEqual(seen.at(-1)?.rgb.primary, parseColor('#ff0000'));
    assert.deepEqual(warnings, []);
  });
});
