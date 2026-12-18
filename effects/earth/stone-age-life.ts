import { bump, defineEffect, ease, fall, keys, ramp } from '../../core/index.ts';
import { burst } from '../../shapes/basic.ts';
import { fractureRipples } from '../../shapes/earth-fracture.ts';

// The leading arc stops at this share of its quad's half-size, so its glow is never cut off by the quad's edge.
const REACH = 0.78;

export default defineEffect({
  id: 'earth.stone-age-life',
  title: 'Flint strike',
  category: 'earth',
  kind: 'spray',
  objects: [],
  use: 'A hammerstone strikes a flint or glassy stone and a flake splits off: knapping, crafting a stone tool, or any hard stone-on-stone blow. Play it at the point of impact; the fracture spreads along +x.',
  find: {
    en: ['flint strike', 'knapping', 'stone age', 'stone tool', 'flake', 'conchoidal fracture', 'hammerstone', 'rock chip', 'obsidian', 'crafting'],
    zh: ['燧石敲击', '打制石器', '石器时代', '石片', '贝壳状断口', '黑曜石', '敲石'],
  },
  events: ['hit.light'],
  timing: 'once',
  duration: 1,
  // At the default strike the leading arc reaches 1.6 units; its quad is 2.1 half-wide.
  extent: 2.1,
  // At strikeForce 2 the arcs' quad is 4.1 units half-wide.
  extentMax: 4.2,
  params: {
    strikeForce: { default: 1, min: 0.6, max: 2, about: 'How hard the blow lands: how far the fracture spreads and how fast the flake and chips fly; 2 is twice as far.' },
    rippleSpacing: { default: 0.17, min: 0.1, max: 0.3, about: 'Space between the ripples, as a share of how far the fracture reaches.' },
    ripples: { default: 4, min: 2, max: 6, about: 'How many curved ripples cross the stone. Rounded to a whole number.' },
    cone: { default: 1.1, min: 0.5, max: 3.14, about: 'How wide the fracture fans out around the blow, in radians either side of +x; 3.14 is a full circle.' },
    flakeSize: { default: 1, min: 0.5, max: 2, about: 'Size of the thin flake that lifts and falls away; 2 is twice as big.' },
    chips: { default: 12, min: 0, max: 28, about: 'How many small chips fly off at the blow; 0 for none.' },
    dust: { default: 5, min: 0, max: 14, about: 'How many puffs of stone dust drift up from the blow; 0 for none.' },
    hammer: { default: 1, min: 0.5, max: 1.8, about: 'Size of the flash where the hammerstone lands; 2 is twice as big.' },
  },
  variants: {
    obsidian: {
      about: 'A dark glassy obsidian: violet-black ripples, sharp pale chips and a bright thin flake.',
      colors: ['#8a6cff', '#2d1b5e', '#e6dcff'], params: { ripples: 5, chips: 16, flakeSize: 1.2 },
    },
    heavy: {
      about: 'A heavy blow with a big hammerstone: a far-reaching fracture, a large flake and a thick spray of chips and dust.',
      params: { strikeForce: 1.7, chips: 24, dust: 11, flakeSize: 1.6, hammer: 1.5 }, shake: 2,
    },
    fine: {
      about: 'Careful pressure flaking: a tight, narrow fracture with many fine ripples and only a tiny flake.',
      params: { strikeForce: 0.85, rippleSpacing: 0.1, ripples: 6, cone: 0.7, flakeSize: 0.8, chips: 8, dust: 2, hammer: 0.8 },
    },
    shatter: {
      about: 'The stone bursts outward in every direction: full-circle ripples and a spray of chips, with no single flake.',
      params: { cone: 3.14, ripples: 5, chips: 26, dust: 9 }, parts: { flake: { off: true } },
    },
    ember: {
      about: 'A hot spark struck from pyrite and flint: orange light, a short fan and plenty of glowing chips.',
      colors: ['#ff8a2a', '#c0360f', '#fff0b0'], params: { cone: 0.8, chips: 22, dust: 2 },
    },
    dustPulse: {
      about: 'A pulse of pale stone dust rises from a sharp slate flake as a few chips scatter.',
      colors: ['#867563', '#dac6a6', '#90a1b2'], glow: 0.1, scale: 1.45, intensity: 1.35,
      params: { strikeForce: 0.65, flakeSize: 1.5, chips: 5, dust: 14, cone: 1.6 },
      parts: { strike: { off: true }, ripples: { off: true }, light: { off: true }, dust: { size: 2.1 } },
    },
  },
  build(fx) {
    const n = fx.intensity;
    const force = fx.p.strikeForce;
    const flat = fx.look.solid > 0;
    const pix = fx.look.theme.pixel > 0;
    const chunk = Math.sqrt(fx.look.chunk);
    // How far the leading arc reaches, in units, and the quad that holds it.
    const reach = 1.6 * force;
    const Q = reach / REACH;
    const rings = Math.round(fx.p.ripples);

    // The blow: a small hard star where the hammerstone lands, gone in a few frames.
    fx.shape(burst, {
      name: 'strike', dur: 0.14, size: ramp(0.35 * fx.p.hammer * n ** 0.5, 0.75 * fx.p.hammer * n ** 0.5, ease.outExpo),
      rot: fx.rand.angle(), color: 'core', color2: 'accent', alpha: flat ? undefined : fall(0.45), glow: 0.9,
      p: { spikes: 6, sharp: 2.4, inner: ramp(0.3, 0.1), jitter: 0.5 },
    });

    // The fracture: curved ripples cross the stone, the leading one racing out and slowing, each behind it a little
    // thinner. Soft themes fade them; flat themes have no see-through paint, so the arcs thin away instead.
    fx.shape(fractureRipples, {
      name: 'ripples', at: 0.03, dur: 0.8, size: Q, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.8,
      alpha: flat ? undefined : keys([0, 1], [0.55, 0.9], [1, 0]),
      p: {
        radius: ramp(0.2, REACH, ease.outCubic), spacing: fx.p.rippleSpacing * REACH, count: rings, cone: fx.p.cone,
        width: flat ? keys([0, 0.075 * chunk], [0.5, 0.06 * chunk], [0.8, 0.035 * chunk], [0.801, 0]) : ramp(0.11, 0.045, ease.out),
        bloom: 1,
      },
    });

    // The flake: one thin sliver lifts off along the blow, turns over and falls away.
    fx.sprites({
      name: 'flake', sprite: 'shard', at: 0.02, count: 1, life: [0.75, 0.9], dir: 0.9, spread: 0.1,
      speed: [3.2 * force, 4.2 * force], gravity: 9, drag: 0.4, size: 0.15 * fx.p.flakeSize * chunk, aspect: 3, rot: [0, 6.28], spin: [-9, 9],
      sizeOver: flat ? keys([0, 0.8], [0.15, 1], [0.8, 0.8], [1, 0]) : keys([0, 0.8], [0.15, 1], [1, 0.6]),
      alphaOver: flat || pix ? undefined : keys([0, 1], [0.8, 1], [1, 0]), color: ['accent', 'accent', 'core'], glow: 0.8,
    });

    // Chips thrown out in a fan along the blow.
    fx.sprites({
      name: 'chips', sprite: 'shard', count: fx.p.chips * n, life: [0.25, 0.55], dir: 0, spread: Math.max(0.6, fx.p.cone * 1.1),
      speed: [2.5 * force, 8 * force], drag: 5, gravity: 10, size: [0.06, 0.12], aspect: [1.2, 2.2],
      sizeOver: flat ? keys([0, 1], [0.7, 0.8], [1, 0]) : fall(0.2), color: ['core', 'primary', 'accent', 'secondary'], glow: 0.9,
    });

    // Pale stone dust that puffs up and drifts off.
    fx.sprites({
      name: 'dust', sprite: 'puff', at: 0.04, count: fx.p.dust * n, emit: 0.1, life: [0.5, 0.85],
      from: { shape: 'disc', r: 0.15 }, dir: Math.PI / 2, spread: 1.6, speed: [0.4, 1.4], drag: 2, gravity: -0.6,
      size: [0.1, 0.18], sizeOver: bump(0.3), alphaOver: flat || pix ? undefined : bump(0.3), alpha: flat ? 1 : 0.35, color: 'secondary', glow: 0.2,
    });

    fx.light({ name: 'light', dur: 0.2, color: 'primary', intensity: fall(0), radius: 2.2 * force });
    fx.feel({ shake: 0.1, hitstop: 30 });
    fx.sound('hit');
    fx.sound('sparkle', { at: 0.08, volume: 0.4 });
  },
});
