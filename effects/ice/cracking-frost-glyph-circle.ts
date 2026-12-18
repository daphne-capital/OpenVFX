import { defineEffect, ease, keys } from '../../core/index.ts';
import { frostGlyphPlate } from '../../shapes/cracking-frost-glyph-circle.ts';

export default defineEffect({
  id: 'ice.cracking-frost-glyph-circle',
  title: 'Cracking frost glyph circle',
  category: 'ice',
  use: 'Place at the feet of a freed target as a frozen rune seal cracks from the middle and breaks apart.',
  find: {
    en: ['cracking frost glyph circle', 'shattering ice rune', 'snowflake seal breaking', 'frozen magic circle fractures', 'ice ward dispel'],
    zh: ['冰霜符文法阵碎裂', '雪花封印破裂', '冰冻解除', '冰环裂纹'],
  },
  events: ['break.glass', 'spell.cast'],
  timing: 'once',
  duration: 1.4,
  extent: 2.55,
  extentMax: 3.45,
  kind: 'rings',
  elemental: true,
  objects: [],
  params: {
    radius: { default: 1.85, min: 1.2, max: 2.5, about: 'Radius of the unbroken rune band.' },
    pairs: { default: 6, min: 3, max: 9, about: 'Pairs of fork and diamond inscriptions around the rim.' },
    weight: { default: 1, min: 0.72, max: 1.35, about: 'Thickness of the frost carving and its shining edges.' },
    faults: { default: 5, min: 3, max: 7, about: 'Main fractures that divide the seal into plates.' },
    delay: { default: 0.36, min: 0.22, max: 0.51, about: 'Seconds before the first crack strikes the snowflake.' },
    split: { default: 0.105, min: 0.045, max: 0.135, about: 'How far the pieces slide apart relative to the seal.' },
    chips: { default: 22, min: 8, max: 40, about: 'Number of loose ice chips released from the perimeter.' },
  },
  variants: {
    permafrost: { about: 'A broad, thick glacier seal breaks slowly into three heavy pieces.', params: { radius: 2.4, weight: 1.32, faults: 3, pairs: 3, delay: 0.5 }, speed: 0.8 },
    snap: { about: 'A small brittle trap snaps open with a shower of splinters.', params: { radius: 1.25, faults: 7, delay: 0.23, chips: 38 }, speed: 1.45 },
    moonlit: { about: 'A fine violet lunar inscription comes apart quietly without loose ice.', colors: ['#b69bff', '#576bee', '#78faff'], params: { weight: 0.8, pairs: 9, split: 0.05 }, parts: { chips: { off: true } } },
  },
  build(fx) {
    const p = fx.p;
    const radius = p.radius * Math.sqrt(fx.intensity);
    const rot = fx.rand.range(-0.23, 0.23);
    const strike = p.delay;
    const breakAt = strike + 0.27;
    const dur = 1.23;
    const phase = (t: number) => t / dur;
    const plate = {
      space: 'ground' as const, dur, size: radius / 0.795, rot,
      alpha: fx.look.solid > 0 ? 1 : keys([0, 0], [0.13, 1], [0.65, 1], [0.94, 0], [1, 0]),
    };
    const cuts = {
      runes: 2 * Math.round(p.pairs), weight: p.weight, faults: Math.round(p.faults),
      grow: keys([0, 0.04], [0.09, 0.54], [0.18, 0.92], [1, 0.92]),
      reach: keys([0, -0.1], [phase(strike), -0.02], [phase(breakAt), 1.08], [1, 1.08]),
      open: keys([0, 0], [phase(strike), 0], [phase(breakAt + 0.11), 1], [1, 1]),
      drift: (u: number) => p.split * ease.outCubic(Math.max(0, (u * dur - breakAt) / (dur - breakAt))),
      thaw: keys([0, 0], [phase(breakAt + 0.03), 0], [0.95, 1], [1, 1]),
    };
    fx.shape(frostGlyphPlate, {
      ...plate, name: 'inscription', color: 'secondary', color2: 'accent', color3: 'primary',
      glow: 0.28, p: { ...cuts, layer: 0 },
    });
    fx.shape(frostGlyphPlate, {
      ...plate, name: 'snowflake', color: 'primary', color2: 'accent', color3: 'core',
      glow: 0.48, p: { ...cuts, layer: 1 },
    });
    fx.shape(frostGlyphPlate, {
      ...plate, name: 'cracks', color: 'core', color2: 'primary', color3: 'secondary',
      glow: 0.65, p: { ...cuts, layer: 2 },
    });
    fx.sprites({
      name: 'chips', space: 'ground', at: breakAt - 0.04, emit: 0.1, count: p.chips * fx.intensity,
      from: { shape: 'ring', r: radius * 0.96 }, sprite: 'shard', life: [0.25, 0.53],
      speed: [0.78 * radius, 1.68 * radius], drag: 4.8, spread: 0.45, spin: [-6, 6],
      size: [0.032 * radius, 0.058 * radius], aspect: [1.3, 2.4], sizeOver: keys([0, 0.35], [0.17, 1], [0.52, 0.76], [1, 0]),
      color: ['core', 'primary', 'accent'], glow: 0.45,
    });
    fx.signal('crack', strike);
    fx.sound('sparkle', { volume: 0.32, pitch: 1.15 });
    fx.sound('hit', { at: strike, volume: 0.45, pitch: 1.55 });
    fx.sound('sparkle', { at: breakAt, volume: 0.55, pitch: 1.45 });
    fx.feel({ at: breakAt, shake: 0.09 });
  },
});
