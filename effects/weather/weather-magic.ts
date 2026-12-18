import { bump, defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { bowlShell, bowlWater } from '../../shapes/weather-bowl.ts';

// Seconds the whole rite lasts: the bowl tips, mist climbs, drops fill it, the first rain rings the surface, it drains.
const DURATION = 2;
const UP = Math.PI / 2;

export default defineEffect({
  id: 'weather.weather-magic',
  title: 'Weather Magic and Storm Calling',
  category: 'weather',
  kind: 'drops',
  objects: ['bowl'],
  use: 'A caller conjures rain from a bowl: mist swirls up from its rim, drops tumble in and fill it, and the surface rings under the first rain. Play it at the bowl, as the spell begins.',
  find: {
    en: ['rain bowl', 'storm calling', 'weather magic', 'summon rain', 'rain spell', 'rain ritual', 'bowl of water', 'conjure rain', 'rain dance'],
    zh: ['召唤降雨', '求雨', '天气魔法', '雨之碗', '唤雨仪式', '降雨法术'],
  },
  events: ['charge.release'],
  timing: 'once',
  duration: DURATION,
  extent: 2.2,
  center: [0, 0.8],
  // With the widest bowl, the highest rise and the widest rings the rite stays inside 2.5 units.
  extentMax: 2.5,
  params: {
    depth: { default: 0.7, min: 0.4, max: 1.2, about: 'Depth of the bowl in units: a shallow dish to a deep basin.' },
    width: { default: 1.2, min: 0.8, max: 2, about: 'Half the bowl\'s width across its rim, in units.' },
    mist: { default: 14, min: 0, max: 40, about: 'Wisps of mist that swirl up from the rim; 0 for none.' },
    drops: { default: 22, min: 6, max: 60, about: 'Tiny drops that tumble in and fill the bowl.' },
    rain: { default: 26, min: 0, max: 70, about: 'Streaks of the first full-size rain after the bowl is full; 0 for none.' },
    spread: { default: 1, min: 0.6, max: 1.5, about: 'How far the rings on the water spread, as a share of the bowl\'s width.' },
    rise: { default: 1, min: 0.6, max: 1.6, about: 'How high the mist climbs and the rain begins, as a share of the usual height.' },
    ripple: { default: 0.05, min: 0.015, max: 0.12, about: 'How tall the waves on the water surface stand, in units.' },
    fill: { default: 0.85, min: 0.5, max: 1, about: 'How full the bowl gets: 0.5 half full, 1 to the brim.' },
  },
  variants: {
    storm: {
      about: 'A summoned storm: a deep indigo bowl hammered by dense rain, throwing wide rings.',
      colors: ['#6d9bff', '#2d3fa8', '#b8d8ff', '#e8f2ff'], params: { rain: 64, drops: 44, spread: 1.4, ripple: 0.11, fill: 1 },
    },
    mist: {
      about: 'A pale morning mist: the bowl breathes out thick fog and takes only a few slow drops, with no rain.',
      colors: ['#e8f4ff', '#a8cfe8', '#ffffff'], params: { mist: 40, drops: 8, rain: 0, fill: 0.55, ripple: 0.02, rise: 1.4 },
    },
    shelfMist: {
      about: 'Pale wisps rise slowly along the edge of a shelf or ledge and thin into the air.',
      colors: ['#c4d9e3', '#a4bbc9', '#dfebef', '#f3f7f7'], speed: 0.7, glow: 0, particleSize: 2.5, density: 3.5,
      params: { width: 1.9, mist: 40, rain: 0, rise: 1.5 },
      parts: {
        bowl: { off: true }, water: { off: true }, rings: { off: true }, drops: { off: true }, light: { off: true },
        mist: { opacity: 0.36 },
      },
      sounds: { pop: false, rain: false, whoosh: false },
    },
    harbourMist: {
      about: 'A low bank of blue-grey mist lifts slowly from widening ripples on harbour water.',
      colors: ['#789da9', '#648897', '#669eae', '#dce9ea'], speed: 0.5, glow: 0, particleSize: 2.65, density: 3.5,
      params: { width: 2, mist: 40, rain: 0, rise: 1.25, fill: 1, spread: 1.15 },
      parts: {
        bowl: { off: true }, water: { off: true }, drops: { off: true }, light: { off: true },
        mist: { opacity: 0.36 }, rings: { opacity: 0.55 },
      },
      sounds: { pop: false, rain: false, whoosh: false },
    },
    rainbowFalls: {
      about: 'Rainbow mist rises from the rippling pool beneath a narrow waterfall.',
      colors: ['#58bce7', '#287ba8', '#81e5ff', '#efffff'], glow: 0.35, particleSize: 2.6, density: 4,
      params: { width: 1.55, mist: 40, drops: 60, rain: 70, rise: 1.45, fill: 1, spread: 1.1 },
      parts: {
        bowl: { off: true }, water: { off: true }, light: { off: true },
        drops: { stretch: [0.47, 1.75], offset: [0, -1.35], opacity: 0.65 },
        rain: { stretch: [0.34, 1.14], offset: [0, -0.66], opacity: 0.49 },
        rings: { opacity: 0.7 },
        mist: {
          delay: 0.33, speed: 1.28, opacity: 0.78, stretch: [1, 1.4],
          colors: [
            { at: 0, color: '#9645ff' }, { at: 0.22, color: '#397bff' }, { at: 0.35, color: '#00dcdc' },
            { at: 0.47, color: '#5ae877' }, { at: 0.59, color: '#ffe239' }, { at: 0.71, color: '#ff8334' },
            { at: 0.85, color: '#ff4d81' }, { at: 1, color: '#ffc5dc' },
          ],
        },
      },
      sounds: { pop: false, whoosh: false },
    },
    blessing: {
      about: 'A golden blessing: warm light drops fill a brimming bowl and a soft, wide shimmer rings the water.',
      colors: ['#ffd23f', '#ff9f1c', '#fff3b0'], particleSize: 1.3, params: { drops: 50, rain: 12, fill: 1, spread: 1.3 }, parts: { mist: { opacity: 0.6 } },
    },
    acid: {
      about: 'A toxic brew: green fumes boil off the rim and acid rain pocks a shallow, choppy bowl.',
      colors: ['#a6f23a', '#3a8f1f', '#eaff9a'], params: { mist: 32, rain: 18, ripple: 0.11, depth: 0.5 }, sounds: { rain: 'pop' },
    },
    tiny: {
      about: 'A small offering cup: a narrow bowl with a handful of drops and a gentle patter.',
      scale: 0.75, params: { width: 0.9, depth: 0.5, mist: 8, drops: 12, rain: 14 },
    },
  },
  source: 'weather-magic/thin-bowl-of-rain',
  build(fx) {
    const n = fx.intensity;
    const R = fx.p.width;
    const D = fx.p.depth;
    const fill = fx.p.fill;
    const rise = fx.p.rise;
    const flat = fx.look.solid > 0;
    const pix = fx.look.theme.pixel > 0;
    const chunk = fx.look.chunk;
    // Seconds into the rite, from a layer's 0..1 time.
    const sec = (u: number): number => u * DURATION;
    const rim = Math.max(0.09 * Math.sqrt(chunk) * (fx.look.edge > 0.2 ? 1.6 : 1), pix ? 0.12 : 0);
    // The bowl dips as it is tipped, then settles back where it stood.
    const dip = (u: number): number => 0.12 * Math.sin(Math.PI * Math.min(1, sec(u) / 0.3));
    const bowlPos = (u: number): [number, number] => [0, -D / 2 - dip(u)];
    const room = 0.3;
    const quad: [number, number] = [R + room, D / 2 + room];
    // The surface of the water at rest, in the effect's own units (the rim is at height 0).
    const surface = -(1 - fill) * (D - 0.05);

    // Water rises while the drops fall in, holds, then drains away before the bowl goes.
    const level = (u: number): number => {
      const t = sec(u);
      if (t < 0.4) return 0;
      if (t < 1) return fill * ease.outCubic((t - 0.4) / 0.6);
      if (t < 1.65) return fill;
      return fill * Math.max(0, 1 - (t - 1.65) / 0.25);
    };

    fx.shape(bowlWater, {
      name: 'water', pos: bowlPos, size: quad, color: 'primary', color2: fx.recoloured() ? 'accent' : 'core', glow: 0.4,
      alpha: keys([0, 1], [0.95, 1], [0.96, 0]),
      p: {
        halfw: R, depth: D, top: D / 2, level,
        amp: keys([0, 0], [0.9 / DURATION, 0], [1.08 / DURATION, fx.p.ripple], [1.6 / DURATION, fx.p.ripple * 0.7], [1.85 / DURATION, 0]),
        phase: (u) => -sec(u) * 14,
      },
    });
    fx.shape(bowlShell, {
      name: 'bowl', pos: bowlPos, size: quad, color: 'secondary', color2: 'core', glow: 0.9,
      alpha: keys([0, 0], [0.03, 1], [0.9, 1], [0.975, 0]),
      p: { halfw: R, depth: D, top: D / 2, width: rim },
    });

    // Rings spread on the water under the first rain.
    for (let i = 0; i < 3; i++) {
      const rx = R * fx.p.spread * 1.05;
      const ry = 0.16 + 0.06 * rx;
      const at = 0.98 + 0.17 * i;
      if (flat) {
        fx.shape(solidRing, {
          name: 'rings', at, dur: 0.5, pos: [0, surface - 0.02], size: [rx, ry], color: 'accent', color2: 'core', glow: 0,
          p: { radius: ramp(0.2, 0.92, ease.outCubic), width: keys([0, 0.14 * chunk], [0.8, 0.08 * chunk], [1, 0]) },
        });
      } else {
        fx.shape(ring, {
          name: 'rings', at, dur: 0.5, pos: [0, surface - 0.02], size: [rx, ry], color: 'accent', color2: 'core', glow: 0.8,
          alpha: fall(0.2, ease.out), p: { radius: ramp(0.2, 0.92, ease.outCubic), width: ramp(0.2, 0.05, ease.out), bloom: 0.6 },
        });
      }
    }

    // A pinch of mist swirls up from the rim.
    fx.sprites({
      name: 'mist', sprite: 'puff', count: fx.p.mist * n, emit: 0.9, life: [0.8, 1.2],
      from: { shape: 'box', w: 1.6 * R, h: 0.1, at: [0, 0.05] }, dir: UP, spread: 0.7, speed: [0.5 * rise, 1.1 * rise], gravity: -0.5 * rise, drag: 0.6,
      orbit: [-1.4, 1.4], wobble: { amp: 0.18, freq: 1.3 }, size: flat ? [0.1, 0.18] : [0.16, 0.3],
      sizeOver: flat ? keys([0, 0.4], [0.3, 1], [0.7, 0.85], [0.88, 0]) : ramp(0.5, 1.3, ease.out),
      alpha: 0.6, alphaOver: flat ? undefined : fade(0.25, 0.5), color: ['core', 'primary'], glow: 0.7,
    });

    // Tiny drops tumble in from above and fill the basin.
    fx.sprites({
      name: 'drops', sprite: 'mote', at: 0.3, count: fx.p.drops * n, emit: 0.65, life: [0.42, 0.55],
      from: { shape: 'box', w: 1.4 * R, h: 0.2, at: [0, 1.3 * rise] }, dir: -UP, spread: 0.15, speed: [0.2, 0.8], gravity: 7,
      size: [0.06, 0.1], sizeOver: keys([0, 0.7], [0.12, 1], [0.8, 1], [1, 0]), color: ['primary', 'accent'], glow: 1,
    });

    // The first full-size rain: long streaks from above, striking the surface.
    if (fx.p.rain > 0) {
      fx.sprites({
        name: 'rain', sprite: 'spark', at: 0.95, count: fx.p.rain * n, emit: 0.7, life: [0.3, 0.38],
        from: { shape: 'box', w: 2.2 * R, h: 0.2, at: [0, 1.8 * rise] }, dir: -UP, spread: 0.05, speed: [3, 5], gravity: 9,
        size: [0.04, 0.07], aspect: [4, 7], sizeOver: fall(0.7), color: ['core', 'primary'], glow: 1,
      });
    }

    fx.light({ name: 'light', at: 0.9, dur: 0.8, pos: [0, 0.2], color: 'primary', intensity: bump(0.3), radius: 3 + R });
    fx.sound('whoosh', { pitch: 1.4, volume: 0.4 });
    fx.sound('pop', { at: 0.5, pitch: 1.6, volume: 0.35 });
    fx.sound('rain', { at: 0.95, volume: 0.45 });
  },
});
