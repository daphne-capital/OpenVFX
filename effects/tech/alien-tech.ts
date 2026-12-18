import { defineEffect, ease, fade, keys, ramp, TAU } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { techObelisk } from '../../shapes/tech-obelisk.ts';

/** One full hum cycle. 3 s is a whole number of frames at 12 fps (pixel) and 15 fps (toon), and three notches fit it. */
const PERIOD = 3;
// Half-height of the stone's quad per unit of `height`, and its half-width.
const HALF_H = 1.8;
const HALF_W = 0.9;

export default defineEffect({
  id: 'tech.alien-tech',
  title: 'Humming obelisk',
  category: 'tech',
  kind: 'sweep',
  objects: ['obelisk'],
  use: 'A strange standing stone or alien monolith that hums: pale bands of light climb its faces in notches and a ring near its top flickers. Place it at the foot of the stone and stop it when the artifact goes quiet.',
  find: {
    en: ['obelisk', 'monolith', 'alien artifact', 'alien tech', 'standing stone', 'humming relic', 'ancient pylon', 'power pillar', 'beacon', 'idle artifact'],
    zh: ['方尖碑', '石碑', '外星遗物', '外星科技', '能量柱', '信标', '嗡鸣'],
  },
  events: ['ambient.fireflies', 'objective'],
  timing: 'loop',
  duration: PERIOD,
  release: 0.6,
  attack: 0.3,
  extent: 3.9,
  // The stone's centre sits 1.8 units up; at the largest height and spread the top is 5.4 units above it.
  extentMax: 6,
  center: [0, 1.8],
  source: 'alien-tech/standing-hum',
  params: {
    height: { default: 1, min: 0.6, max: 2, about: 'Height of the stone: 1 stands about three and a half units tall.' },
    girth: { default: 1, min: 0.6, max: 1.5, about: 'Width of the stone as a share of the usual width.' },
    bands: { default: 7, min: 3, max: 14, about: 'Bands of light up the stone. Rounded to a whole number.' },
    lift: { default: 1, min: 1, max: 3, about: 'Band spacings the bands climb every 3 s. Rounded to a whole number.' },
    notches: { default: 3, min: 1, max: 4, about: 'Notches each climb is taken in, one per new pitch. Rounded to a whole number.' },
    flicker: { default: 1, min: 0, max: 1, about: 'How wildly the ring near the top flickers; 0 holds it steady.' },
    spread: { default: 1, min: 0.4, max: 2.2, about: 'How far the glow spreads round the stone and across the floor.' },
    motes: { default: 8, min: 0, max: 30, about: 'Pale specks drifting up off the stone each second; 0 for none.' },
    lineWidth: { default: 1, min: 0.5, max: 2.5, about: 'Thickness of the edges and the bands of light.' },
  },
  variants: {
    ancient: {
      about: 'A weathered gold relic with many fine bands, slow and steady.',
      colors: ['#e2b04a', '#8a5a1c', '#fff0b8'], params: { bands: 12, notches: 1, flicker: 0.3, lineWidth: 0.7, motes: 4 },
    },
    awake: {
      about: 'The stone fully alive: bands racing up in many notches, a wild crown and a wide glow.',
      colors: ['#42ffd5', '#0e6e8a', '#d8fff6'], params: { lift: 3, notches: 4, flicker: 1, spread: 1.8, motes: 22, bands: 9 },
    },
    shard: {
      about: 'A small crystal shard, short and thin with just a few bands and a faint glow.',
      colors: ['#1fb7ff', '#0a4d8c', '#e0f6ff'], params: { height: 0.75, girth: 0.9, bands: 4, spread: 0.6, motes: 2 },
    },
    pylon: {
      about: 'A tall red-lit pylon, broad and heavy with bands climbing slowly in one lift.',
      colors: ['#ff4a3a', '#5a0f14', '#ffd0a8'], params: { height: 1.7, girth: 1.3, bands: 5, lift: 1, notches: 2, motes: 14 },
    },
    giantStandingStone: {
      about: 'A giant grey standing stone has a broad foot, a pointed crown and faint seams across its faces.',
      colors: ['#aaa8a1', '#d4cfc2', '#494842'], glow: 0, volume: 0, speed: 0.35,
      params: { height: 1.62, girth: 1.5, bands: 3, notches: 1, flicker: 0, lineWidth: 0.5, motes: 0 },
      parts: { halo: { off: true }, pulse: { off: true }, motes: { off: true } },
    },
    dormant: {
      about: 'A silent stone, nothing but its faint edge: no glow, no ground rings, no specks.',
      parts: { halo: { off: true }, pulse: { off: true }, motes: { off: true } }, params: { flicker: 0.2 }, volume: 0.5,
    },
  },
  build(fx) {
    const k = fx.intensity;
    const chunk = fx.look.chunk;
    // Flat themes have no see-through paint: the stone is drawn with a solid body, the glow is left out and
    // everything leaves by shrinking.
    const flat = fx.look.solid > 0;
    const pix = fx.look.theme.pixel > 0;
    const h = fx.p.height;
    const spread = fx.p.spread;
    const notches = Math.max(1, Math.round(fx.p.notches));
    const wide = Math.min(0.95, 0.62 * fx.p.girth);
    const base = HALF_H * h;

    // A faint light round the stone and a pool on the floor.
    if (!flat) {
      fx.shape(glow, {
        name: 'halo', pos: [0, base], size: [HALF_W * h * (0.9 + 0.5 * spread), HALF_H * h * (0.85 + 0.1 * spread)], color: 'secondary', color2: 'primary',
        glow: 1, alpha: (u) => 0.2 + 0.07 * Math.sin(u * TAU * notches), p: { power: 1.8 },
      });
    }
    if (!flat) {
      fx.shape(glow, {
        name: 'halo', space: 'ground', pos: [0, 0], size: [0.9 * spread * h + 0.4, 0.4 * spread * h + 0.15], color: 'primary', color2: 'core', glow: 1,
        alpha: 0.35, p: { power: 1.4 },
      });
    }

    // The stone itself: edges, body and the climbing bands. Its look repeats every period.
    fx.shape(techObelisk, {
      name: 'obelisk', pos: [0, base], size: [HALF_W * h, base], color: 'primary', color2: 'accent', color3: 'secondary', glow: 0.7,
      p: {
        wide, taper: 0.66, bands: pix ? Math.max(3, Math.round(fx.p.bands * 0.6)) : fx.p.bands, lift: fx.p.lift, notches, line: 0.012 * (pix ? 1 : Math.sqrt(chunk)) * fx.p.lineWidth,
        tilt: 0.07, flicker: fx.p.flicker, body: 1, solid: flat ? 1 : 0,
      },
      close: flat ? { size: keys([0, 1], [0.55, 1], [0.85, 0]) } : undefined,
    });

    // A ring runs out over the floor at each notch, the hum leaving the stone.
    const pulsePeriod = PERIOD / notches;
    const room = 1.3;
    const reachR = 0.75 * spread * h + 0.4;
    if (flat) {
      fx.shape(solidRing, {
        name: 'pulse', space: 'ground', dur: pulsePeriod, size: reachR, color: 'accent', color2: 'core', glow: 0,
        p: { radius: ramp(0.15, 0.95, ease.outCubic), width: keys([0, 0], [0.12, 0.07 * chunk], [0.9, 0]) },
        close: { size: keys([0, 1], [0.5, 0]) },
      });
    } else {
      fx.shape(ring, {
        name: 'pulse', space: 'ground', dur: pulsePeriod, size: reachR * room, color: 'accent', color2: 'core', glow: 0.8,
        alpha: keys([0, 0], [0.12, 0.6], [1, 0]),
        p: { radius: (u) => (0.15 + 0.8 * ease.outCubic(u)) / room, width: (u) => (0.08 - 0.06 * u) / room },
      });
    }

    // Pale specks drift up along the stone. They live half a period at most, so the loop closes.
    fx.sprites({
      name: 'motes', sprite: 'mote', rate: fx.p.motes * k, life: [0.8, 1.5],
      from: { shape: 'box', w: 1.1 * wide * HALF_W * h, h: 0.5 * h, at: [0, 0.6 * h] }, dir: Math.PI / 2, spread: 0.3, speed: [0.3, 0.8], gravity: -0.3, drag: 0.4,
      size: [0.04, 0.08], sizeOver: keys([0, 0.2], [0.3, 1], [1, 0]), alphaOver: pix || flat ? undefined : fade(0.2, 0.4),
      wobble: { amp: 0.08, freq: 1.2 }, color: ['accent', 'core'], glow: 1, close: { size: keys([0, 1], [0.4, 0]) },
    });
    fx.light({ name: 'halo', color: 'primary', pos: [0, base], intensity: (u) => 0.5 + 0.15 * Math.sin(u * TAU * notches), radius: 3.5 * h * spread + 1 });
    fx.sound('charge', { volume: 0.4, loop: true });
  },
});
