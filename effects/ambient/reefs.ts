import { bump, defineEffect, ease, fade, keys } from '../../core/index.ts';
import type { Particle } from '../../core/index.ts';
import { polypRow } from '../../shapes/ambient-reefs.ts';
import { glow } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';

const UP = Math.PI / 2;
/** The whole night, in seconds: the swell, the release and the last bundles drifting out of sight. */
const DURATION = 6.5;
/** Seconds the polyps take to open once they have swelled. */
const OPENING = 0.5;
/** Seconds the release lasts: bundles leave the polyps over this window. */
const RELEASE = 1.4;
/** Longest a bundle lives; the last one starts at swell + a beat + RELEASE, so it ends inside DURATION. */
const LIFE = 2.9;

export default defineEffect({
  id: 'ambient.reefs',
  title: 'Coral spawning',
  category: 'ambient',
  use: 'A reef flat at night when the corals spawn: play it on the reef floor and the polyps swell, open together and send pink bundles drifting up in slow columns through milky water.',
  find: {
    en: ['coral spawning', 'coral reef', 'reef', 'spawn night', 'bundle release', 'underwater', 'sea floor', 'coral polyps', 'shallow sea'],
    zh: ['珊瑚产卵', '珊瑚礁', '海底', '浅海', '珊瑚虫', '海洋氛围'],
  },
  // The vocabulary has no coral event; spawning is the nearest moment.
  events: ['spawn'],
  source: 'reefs/bundle-release',
  timing: 'once',
  duration: DURATION,
  extent: 4.4,
  center: [0, 2],
  // Widest reef (12 units) under the tallest, fastest columns, with the most sway and the milky water at its widest.
  extentMax: 9,
  params: {
    bundles: { default: 55, min: 8, max: 120, about: 'How many pink bundles the polyps release in all.' },
    columns: { default: 4, min: 1, max: 8, about: 'How many slow columns the bundles rise in. Rounded to a whole number.' },
    rise: { default: 1, min: 0.5, max: 1.8, about: 'How fast and how high the bundles drift up, as a share of the usual rise.' },
    spread: { default: 6, min: 2, max: 12, about: 'Width of the reef flat in units, from the first polyp to the last.' },
    polyps: { default: 7, min: 3, max: 14, about: 'How many polyps sit along the reef flat. Rounded to a whole number.' },
    bundleSize: { default: 1, min: 0.6, max: 2, about: 'Size of each bundle: 0.6 pinprick beads, 2 plump pearls.' },
    swell: { default: 1, min: 0.4, max: 1.6, about: 'Seconds the polyps swell before they open together and the release begins.' },
    sway: { default: 1, min: 0, max: 2, about: 'How far the bundles wander sideways as they rise; 0 for straight columns.' },
    milk: { default: 1, min: 0, max: 2, about: 'How milky the water turns round the reef; 0 leaves it clear.' },
    glints: { default: 1, min: 0, max: 2.5, about: 'How many points of moonlight twinkle on the bundles; 0 for none.' },
  },
  variants: {
    blush: {
      about: 'The classic pink release: blush-pink bundles over rose coral in pale milk.',
      colors: ['#ff7fb0', '#d94f86', '#ffd0e4', '#fff1f6'],
    },
    gold: {
      about: 'A golden night: amber bundles and a warm glow, as under a harvest moon.',
      colors: ['#ffb830', '#e0701d', '#ffe49a', '#fff6d6'], params: { glints: 1.8 },
    },
    mini: {
      about: 'A small tide-pool release: a handful of small polyps and a few fine beads close together.',
      params: { bundles: 14, columns: 2, spread: 2.5, polyps: 3, bundleSize: 0.7 }, scale: 0.8,
    },
    blizzard: {
      about: 'A heavy mass spawning: a very wide reef, many plump bundles and thick milky water.',
      params: { bundles: 110, columns: 8, spread: 11, polyps: 13, milk: 1.8, rise: 1.3 },
    },
    still: {
      about: 'A windless, patient release: slow, straight columns of small beads rising through clear water.',
      params: { rise: 0.55, sway: 0, milk: 0.3, swell: 1.5 }, speed: 0.9,
    },
    ghost: {
      about: 'A pale moonlit spawn: silver bundles and no polyps in view, only the columns and the moon glints.',
      colors: ['#cfe8ff', '#7ea6d8', '#ffffff', '#f4faff'], params: { glints: 2, milk: 1.4 }, parts: { polyps: { off: true } },
    },
  },
  build(fx) {
    const D = DURATION;
    const n = fx.intensity;
    const spread = fx.p.spread;
    const swell = fx.p.swell;
    const rise = fx.p.rise;
    const columns = Math.max(1, Math.round(fx.p.columns));
    const polyps = Math.max(2, Math.round(fx.p.polyps));
    // Soft themes get pools and shafts of light; flat ones keep to solid shapes that grow and shrink.
    const soft = fx.look.edge > 0.2;
    const flat = fx.look.solid > 0;
    const pix = fx.look.theme.pixel > 0;
    const chunk = fx.look.chunk;
    // The beat between the polyps being fully open and the first bundle leaving them.
    const open = swell + OPENING;
    const start = open + 0.1;
    const end = start + RELEASE;
    // The first bundles leave after the polyps are open; the polyps close once the last has gone.
    const shut = Math.min(D - 0.1, end + 1.2);

    // ---- the polyps: swell on the floor, open together, close again as the release ends. They change size only,
    // solid, so flat themes show no ghost.
    const gap = Math.max(0.5, (spread - 0.4) / polyps);
    fx.shape(polypRow, {
      name: 'polyps', space: 'ground', size: [spread / 2 + 0.9, 1.7], color: 'secondary', color2: 'primary', color3: 'core', glow: 0.5,
      alpha: keys([0, 1], [(shut + 0.4) / D, 1], [(shut + 0.5) / D, 0], [1, 0]),
      p: {
        gap,
        radius: Math.min(0.34, gap * 0.38) * Math.min(1.2, Math.sqrt(chunk)),
        grow: keys([0, 0.2], [swell / D, 1.18], [open / D, 1], [shut / D, 1], [(shut + 0.5) / D, 0], [1, 0]),
        open: keys([0, 0], [(swell * 0.75) / D, 0.05], [open / D, 1], [shut / D, 1], [(shut + 0.5) / D, 0.2], [1, 0]),
      },
    });

    // ---- the milk: the water clouds over the reef as the bundles leave. A soft pool in soft themes; flat themes
    // have no see-through paint, so there two solid rings spread out across the floor and thin away.
    const milky = fx.p.milk;
    if (milky > 0) {
      const reach = spread / 2 + 1.2;
      if (soft) {
        fx.shape(glow, {
          name: 'milk', at: start - 0.2, space: 'ground', size: [reach, reach * 0.7], color: 'accent', color2: 'core', glow: 0.6,
          alpha: keys([0, 0], [0.3, 0.3 * Math.min(milky, 1.4)], [0.6, 0.34 * Math.min(milky, 1.4)], [0.9, 0]), p: { power: 1.4 },
        });
        // A second, lighter swell above it, so the milk reads as water and not a spot on the floor.
        fx.shape(glow, {
          name: 'milk', at: start, pos: [0, 0.9], size: [reach * 0.9, 1.3 + 0.5 * rise], color: 'core', color2: 'accent', glow: 0.6,
          alpha: keys([0, 0], [0.35, 0.16 * milky], [0.65, 0.14 * milky], [0.9, 0]), p: { power: 1.8 },
        });
      } else {
        for (let i = 0; i < 2; i++) {
          fx.shape(solidRing, {
            name: 'milk', at: start - 0.1 + i * 0.7, dur: 2.4, space: 'ground', size: [reach * (0.85 + 0.1 * Math.min(milky, 2)), reach * 0.5 * (0.85 + 0.1 * Math.min(milky, 2))], color: 'accent', color2: 'core', glow: 0,
            p: {
              radius: (u) => 0.25 + 0.7 * ease.outCubic(u),
              width: (u) => Math.min(0.03 + 0.015 * milky, 0.06) * chunk * Math.max(0, 1 - ease.in(Math.max(0, (u - 0.2) / 0.8))),
            },
          });
        }
      }
    }

    // ---- the bundles: pink beads leave the open polyps and rise in slow columns, swaying a little, shrinking away
    // at the top. The rise is real buoyancy (a negative gravity the game's `gravity` scales), on a gentle launch.
    const size = fx.p.bundleSize;
    const sway = fx.p.sway;
    const perColumn = (fx.p.bundles * n) / columns;
    const columnW = Math.min(1.2, Math.max(0.3, (spread / columns) * 0.45));
    // Flat themes already draw marks larger: slightly smaller beads keep the columns from clumping.
    const thin = flat ? 0.8 : 1;
    const shrink = keys([0, 0.4], [0.15, 1], [0.85, 0.9], [1, 0]);
    for (let i = 0; i < columns; i++) {
      const x = columns === 1 ? 0 : -spread / 2 + (spread * (i + 0.5)) / columns;
      // The columns do not all start together: a short stagger between neighbours.
      const late = 0.12 * ((i * 7) % columns) / Math.max(1, columns);
      fx.sprites({
        name: 'bundles', sprite: 'mote', at: start + late, count: perColumn, emit: RELEASE, life: [LIFE * 0.8, LIFE],
        from: { shape: 'box', w: columnW, h: 0.25, at: [x, 0.05] }, dir: UP, spread: 0.18, speed: [1.0 * rise, 1.7 * rise],
        gravity: -0.55 * rise, drag: 0.35, size: [0.09 * size * thin, 0.16 * size * thin], sizeOver: shrink, aspect: [1, 1.5], rot: 'velocity',
        wobble: { amp: 0.16 * sway, freq: 0.7 }, color: ['primary', 'primary', 'accent'], alpha: 1,
        alphaOver: pix ? undefined : fade(0.1, 0.3), glow: 0.9,
      });
    }

    // ---- the moon glints: points of light that catch on the rising bundles and twinkle.
    const sparkle = fx.p.glints;
    if (sparkle > 0) {
      fx.sprites({
        name: 'glints', sprite: 'flare', at: start + 0.3, count: 22 * sparkle * n, emit: RELEASE + 0.6, life: [0.5, 1.1],
        from: { shape: 'box', w: spread * 0.9, h: 0.5 + 1.4 * rise, at: [0, 0.4 + 0.7 * rise] }, dir: UP, spread: 0.3,
        speed: [0.4 * rise, 0.8 * rise], gravity: -0.2 * rise, drag: 0.5, size: [0.05, 0.1], sizeOver: bump(0.5), rot: [-0.4, 0.4],
        color: ['core', 'core', 'accent'], alpha: 1, glow: 1,
        each: (p: Particle): void => {
          p.alpha *= 0.55 + 0.45 * Math.sin(p.age * (14 + 10 * p.r[0]) + p.r[1] * 6.28);
        },
      });
    }

    // ---- the moon: a pale shaft down onto the reef, soft themes only, with a light for hosts that have lighting.
    if (soft) {
      fx.shape(glow, {
        name: 'moonlight', at: swell * 0.5, pos: [spread * 0.1, 2.4], size: [0.9 + spread * 0.12, 2.6 + 0.8 * rise],
        color: 'core', color2: 'accent', glow: 1, alpha: keys([0, 0], [0.18, 0.2], [0.75, 0.16], [0.92, 0]), p: { power: 1.7 },
      });
    }
    fx.light({
      name: 'moonlight', at: swell * 0.4, dur: shut - swell * 0.4 + 0.4, pos: [0, 1.5], color: 'core',
      intensity: keys([0, 0], [0.2, 0.6], [0.8, 0.5], [1, 0]), radius: spread * 0.7 + 2,
    });

    fx.sound('rise', { at: swell * 0.5, volume: 0.35 });
    fx.sound('sparkle', { at: start, volume: 0.4 });
  },
});
