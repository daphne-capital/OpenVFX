import { defineEffect, ease, fade, keys, ramp } from '../../core/index.ts';
import { glitterFigure } from '../../shapes/ambient-teleportation.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';

/** When the column lands, in seconds. The ring, the fan and the figure follow from it. */
const LAND = 0.7;

export default defineEffect({
  id: 'ambient.teleportation',
  title: 'Glitter column arrival',
  category: 'ambient',
  use: 'A character or traveler arrives by beam: play it on the floor spot where they will stand, at their feet.',
  find: {
    en: ['glitter column', 'beam in', 'teleport arrival', 'arrive', 'materialise', 'sparkle column', 'glitter drop', 'transporter', 'beam down'],
    zh: ['闪光柱', '传送到达', '光柱降临', '闪粉', '传送', '降临'],
  },
  events: ['teleport.in', 'spawn'],
  source: 'teleportation/glitter-column',
  timing: 'once',
  duration: 2.6,
  extent: 3.4,
  center: [0, 2],
  extentMax: 6,
  params: {
    density: { default: 1, min: 0.3, max: 2.5, about: 'How much glitter is in the column and the ring: 0.3 a few flecks, 2.5 a thick shower.' },
    height: { default: 4, min: 2, max: 6, about: 'Height the column drops from, in units.' },
    fall: { default: 1, min: 0.5, max: 2, about: 'How fast the glitter falls: 0.5 a lazy drift, 2 a hard drop.' },
    width: { default: 0.6, min: 0.3, max: 1.4, about: 'Width of the column, in units.' },
    radius: { default: 1.4, min: 0.7, max: 2.4, about: 'How far the ring fans out across the floor, in units.' },
    cling: { default: 1, min: 0.5, max: 1.6, about: 'How long the specks cling round the centre before the figure forms.' },
    figure: { default: 1.2, min: 0.7, max: 1.8, about: 'Size of the figure that forms in the sparkle.' },
    grain: { default: 1, min: 0.6, max: 2, about: 'Size of each speck of glitter.' },
  },
  variants: {
    gold: {
      about: 'A golden arrival: slow, thick glitter and a broad ring.',
      colors: ['#ffc93c', '#ff9a2a', '#fff0a0'], params: { density: 1.6, fall: 0.7, radius: 1.9 },
    },
    cold: {
      about: 'A cold blue arrival: a thin, fast column of frost-coloured flecks with no ring of sparks.',
      colors: ['#7fd6ff', '#3a7bff', '#e6fbff'], params: { density: 0.8, fall: 1.7, width: 0.4 }, parts: { fan: { off: true } },
    },
    ghost: {
      about: 'A quiet haunting: a few slow flecks, a faint ring and a big figure that lingers.',
      colors: ['#8a5cff', '#4b2bd6', '#c9a6ff'], params: { density: 0.7, fall: 0.6, figure: 1.6, cling: 1.5 }, parts: { ring: { opacity: 0.7 } },
    },
    burst: {
      about: 'A hard landing: a short, dense, fast column and a wide ring, with no beam.',
      params: { density: 2, fall: 1.8, height: 3, radius: 2.2, cling: 0.6 }, parts: { beam: { off: true } },
    },
  },
  build(fx) {
    const n = fx.intensity;
    const H = fx.p.height;
    const soft = fx.look.edge > 0.2;
    const solid = fx.look.solid > 0;
    const pix = fx.look.theme.pixel > 0;
    const chunk = fx.look.chunk;
    const g = fx.p.grain;
    const bright = 1 + 0.4 * fx.look.edge;
    // Speed the glitter falls at: a gravity of g makes the drop take sqrt(2 H / g) seconds. The pace follows the
    // `fall` parameter and the game's gravity (0 leaves it hanging in the air).
    const grav = 7 * fx.p.fall * fx.p.fall;
    const dropTime = LAND;
    const start = 0;
    const shrink = pix || solid ? keys([0, 0.6], [0.1, 1], [0.8, 0.9], [1, 0]) : keys([0, 0.6], [0.1, 1], [1, 0.5]);
    const fadeOut = pix || solid ? undefined : fade(0.1, 0.4);
    const fig = fx.p.figure;
    const cx = 0;
    const cy = 0.95 * fig;
    const hold = 0.35 * fx.p.cling;

    // A faint beam of light down the column: soft themes only (a see-through column is a grey slab in a flat style).
    if (soft) {
      fx.shape(glow, {
        name: 'beam', at: start, dur: dropTime + 0.5, pos: [0, H / 2], size: [fx.p.width * 0.8, H / 2], color: 'secondary', color2: 'primary', glow: 1,
        alpha: keys([0, 0], [0.3, 0.35], [0.8, 0.25], [1, 0]), p: { power: 1.5 },
      });
    }

    // The column: a shower of glitter born all down its height, falling on the game's gravity (a push downward and a
    // pull that grows), so the whole tall column is drawn at once, thicker as it lands. Particles born low land early.
    const rain = {
      name: 'column', at: 0, dur: LAND + 0.1, loop: false, life: [0.28, 0.45] as const,
      from: { shape: 'box' as const, w: fx.p.width, h: H, at: [0, H / 2] as const }, dir: -Math.PI / 2, spread: 0.06, speed: [2 * fx.p.fall, 4 * fx.p.fall] as const, gravity: grav * 0.6, drag: 0,
      sizeOver: shrink, alphaOver: fadeOut,
    };
    fx.sprites({
      ...rain, sprite: 'mote', rate: 130 * fx.p.density * n * (H / 4) ** 0.5, size: [0.045 * bright * g, 0.09 * bright * g],
      wobble: { amp: 0.04, freq: 3 }, color: ['core', 'primary', 'secondary', 'accent', 'accent'], glow: 1,
    });
    fx.sprites({
      ...rain, sprite: 'spark', rate: 36 * fx.p.density * n, size: [0.04, 0.07], aspect: [2, 4], rot: 'velocity', color: ['core', 'accent'], glow: 1,
    });

    // The ring on the floor where the column lands.
    if (soft) {
      fx.shape(ring, {
        name: 'ring', at: LAND, dur: 0.5, space: 'ground', size: fx.p.radius * 1.3, color: 'secondary', color2: 'primary', color3: 'accent', glow: 0.9,
        alpha: keys([0, 0.9], [0.5, 0.6], [1, 0]), p: { radius: ramp(0.1, 0.8, ease.outCubic), width: ramp(0.12, 0.02, ease.out) },
      });
    } else {
      fx.shape(solidRing, {
        name: 'ring', at: LAND, dur: 0.5, space: 'ground', size: fx.p.radius * 1.3, color: 'secondary', color2: 'primary', color3: 'accent', glow: 0,
        p: { radius: ramp(0.1, 0.8, ease.outCubic), width: ramp(0.1 * chunk, 0) },
      });
    }

    // The fan: specks thrown out flat along the floor from the landing, then they slow and fall.
    fx.sprites({
      name: 'fan', sprite: 'spark', count: 36 * fx.p.density * n, emit: 0.08, at: LAND, life: [0.45, 0.7],
      from: { shape: 'ring', r: 0.2 }, speed: [fx.p.radius * 2.2, fx.p.radius * 3.4], drag: 3, gravity: 2,
      size: [0.05 * g, 0.09 * g], aspect: [1.4, 2.4], sizeOver: shrink, alphaOver: fadeOut, color: ['accent', 'secondary', 'primary', 'core'], glow: 1,
    });

    // The specks that cling: they gather out of the ring toward the middle, where the figure will stand, and hang there.
    fx.sprites({
      name: 'specks', sprite: 'mote', count: 40 * fx.p.density * n, emit: 0.25, at: LAND + 0.1, life: [0.7 + hold, 0.9 + hold],
      from: { shape: 'ring', r: fx.p.radius * 0.7, at: [0, 0.1] }, speed: [0, 0.3], drag: 1,
      pull: { to: [cx, cy], over: (u) => ease.smooth(Math.min(1, u * 1.4)) },
      size: [0.04 * bright * g, 0.085 * bright * g], sizeOver: pix || solid ? keys([0, 0.8], [0.8, 1], [1, 0]) : keys([0, 0.8], [0.8, 1], [1, 0.4]),
      alphaOver: fadeOut, wobble: { amp: 0.15, freq: 2 }, color: ['core', 'secondary', 'primary', 'accent'], glow: 1,
    });
    // Glints inside the figure as it forms.
    fx.sprites({
      name: 'specks', sprite: 'spark', rate: 14 * fx.p.density * n, at: LAND + 0.5 + hold, dur: 0.7, life: [0.25, 0.45],
      from: { shape: 'box', w: 0.5 * fig, h: 1.6 * fig, at: [0, cy] }, speed: [0, 0.2], size: [0.035, 0.06], aspect: [1.3, 2],
      sizeOver: keys([0, 0.3], [0.4, 1], [1, 0]), alphaOver: fadeOut, color: ['core', 'accent'], glow: 1,
    });

    // The figure that forms inside the sparkle, feet first, holds a moment, then dissolves.
    const formAt = LAND + 0.45 + hold;
    const formFor = 1.05;
    fx.shape(glitterFigure, {
      name: 'figure', at: formAt, dur: Math.min(formFor, fx.duration - formAt), size: [1.0 * fig, 1.2 * fig], pos: [0, 1.15 * fig], color: 'accent', color2: 'primary', color3: 'core',
      glow: 0.8, alpha: keys([0, 0], [0.2, 0.85], [0.7, 0.85], [1, 0]),
      p: { reveal: keys([0, 0], [0.5, 1], [1, 1]), solid: keys([0, 0.55], [0.5, 0.85], [0.75, 0.8], [1, 0.1]), grain: 14 / Math.max(0.8, fig * 0.9) },
    });

    // The light of the landing.
    fx.light({ name: 'beam', at: start, dur: dropTime + 0.9, pos: [0, 1], color: 'primary', intensity: keys([0, 0], [0.4, 0.9], [0.5, 1.2], [1, 0]), radius: 3 + H * 0.3 });
    fx.feel({ at: LAND, shake: 0.04 });
    fx.sound('sparkle', { at: start, volume: 0.6 });
    fx.sound('rise', { at: LAND, volume: 0.5 });
  },
  reduced(fx) {
    // Calm: no fall, only the ring and the figure forming in a hush of specks.
    const fig = fx.p.figure;
    const soft = fx.look.edge > 0.2;
    fx.shape(soft ? ring : solidRing, {
      name: 'ring', at: 0.1, dur: 0.6, space: 'ground', size: fx.p.radius * 1.3, color: 'primary', color2: 'core', color3: 'accent', glow: soft ? 0.9 : 0,
      alpha: soft ? keys([0, 0.8], [1, 0]) : undefined, p: { radius: ramp(0.1, 0.8, ease.outCubic), width: soft ? ramp(0.1, 0.02) : ramp(0.1 * fx.look.chunk, 0) },
    });
    fx.shape(glitterFigure, {
      name: 'figure', at: 0.3, dur: 1.6, size: [1.0 * fig, 1.2 * fig], pos: [0, 1.15 * fig], color: 'accent', color2: 'primary', color3: 'core', glow: 0.8,
      alpha: keys([0, 0], [0.25, 0.55], [0.75, 0.55], [1, 0]), p: { reveal: keys([0, 0.3], [0.4, 1], [1, 1]), solid: keys([0, 0.6], [0.5, 0.85], [0.8, 0.8], [1, 0.1]) },
    });
    fx.sprites({
      name: 'specks', sprite: 'mote', count: 20 * fx.p.density * fx.intensity, emit: 0.4, at: 0.2, life: [0.8, 1.2], from: { shape: 'disc', r: 0.7 * fig, at: [0, 1 * fig] },
      speed: [0, 0.2], size: [0.05 * fx.p.grain, 0.09 * fx.p.grain], sizeOver: keys([0, 0.8], [0.8, 1], [1, 0]), color: ['core', 'secondary', 'primary', 'accent'], glow: 1,
    });
    fx.sound('sparkle', { at: 0.1, volume: 0.5 });
    fx.sound('rise', { at: 0.3, volume: 0.4 });
  },
});
