import { clamp01, defineEffect, ease, fade, keys, pulse, ramp } from '../../core/index.ts';
import type { Role, Vec2 } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { emberDome, emberFlame } from '../../shapes/ambient-soulslike.ts';

const UP = Math.PI / 2;
/** One slow pulse of the dome. Two seconds is a whole number of drawings at 12 and 15 a second, so stepped themes loop exactly. */
const PERIOD = 2;
/** Seconds the ending takes after stop(). */
const RELEASE = 0.6;
/** The thread of light climbs the brazier for this long; the flame catches at its top. */
const THREAD = 0.5;
/** When the flame has caught and grown (the standing flame takes over), and when the dome has swelled and settled. */
const FLAME_AT = 0.9;
const DOME_AT = 1.1;
/** The dome's shape radius inside its quad, leaving room for the rim. */
const SPHERE = 0.85;

export default defineEffect({
  id: 'ambient.soulslike',
  title: 'Kindled brazier',
  category: 'ambient',
  use: 'A checkpoint brazier or bonfire is lit. Place it at the base of the brazier; a thread of light climbs it, the flame catches and a warm dome settles round it for as long as it burns. Stop it when the fire is put out.',
  find: {
    en: ['brazier', 'bonfire', 'checkpoint', 'campfire', 'rest point', 'save point', 'kindle', 'torch', 'flame', 'shrine fire', 'soulslike'],
    zh: ['火盆', '篝火', '存档点', '休息点', '点燃', '火焰', '营火'],
  },
  events: ['fire.burn'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  extent: 2.6,
  // The dome grows with its radius, on a brazier up to 1.2 units tall: 2.6 x 1.0 + 1.2 + the ember column.
  center: [0, 1],
  extentMax: 5,
  params: {
    glowRadius: { default: 1.4, min: 0.7, max: 2.6, about: 'Radius of the warm dome and the light it throws on the ground, in units.' },
    flickerRate: { default: 5, min: 2, max: 12, about: 'How many times the flame flickers in each 2 s pulse. Rounded to a whole number.' },
    emberCount: { default: 10, min: 2, max: 30, about: 'Embers lifting off the flame each second.' },
    flameHeight: { default: 1, min: 0.6, max: 1.8, about: 'Height and breadth of the flame, as a share of the usual size.' },
    bowlHeight: { default: 0.6, min: 0.2, max: 1.2, about: 'Height of the brazier\'s rim above the ground, in units: how far the thread climbs and where the flame sits.' },
    pulse: { default: 0.7, min: 0, max: 1.5, about: 'How deeply the dome and its light breathe; 0 holds them steady.' },
    emberRise: { default: 1, min: 0.5, max: 2, about: 'How high and how fast the embers climb, as a share of the usual.' },
    sway: { default: 0.25, min: 0, max: 0.6, about: 'How far the flame leans from side to side as it flickers; 0 stands it straight.' },
  },
  variants: {
    spirit: {
      about: 'A cold blue soul-fire: a tall, still flame under a wide pale dome with few embers.',
      colors: ['#58b8ff', '#3a5bff', '#d6f0ff', '#ffffff'], params: { flameHeight: 1.4, sway: 0.1, glowRadius: 1.9, emberCount: 5 },
    },
    bonfire: {
      about: 'A roaring camp fire: a broad restless flame, a flurry of embers and a deeply breathing dome.',
      params: { flameHeight: 1.6, flickerRate: 9, emberCount: 26, pulse: 1.2, sway: 0.45, emberRise: 1.5 },
    },
    candle: {
      about: 'A small candle flame: a tiny steady light with a few slow embers.',
      scale: 0.8, params: { flameHeight: 1.1, flickerRate: 3, emberCount: 3, sway: 0.1, pulse: 0.3 },
    },
    toxic: {
      about: 'A sickly green fire in a heavy dome that breathes slowly, with no embers.',
      colors: ['#a6e22e', '#3f8f2a', '#e6ff7a'], params: { pulse: 1.4, flickerRate: 3, glowRadius: 2 }, parts: { embers: { off: true } },
    },
    hearth: {
      about: 'A quiet hearth: a low flame under a small dome, with no ground glow and slow embers.',
      params: { flameHeight: 0.8, glowRadius: 1.1, emberRise: 0.6, pulse: 0.4 }, parts: { glow: { off: true } },
    },
  },
  source: 'soulslike/kindled-brazier',
  build(fx) {
    const R = fx.p.glowRadius;
    const H = fx.p.flameHeight;
    const bowl = fx.p.bowlHeight;
    const n = fx.intensity;
    const cycles = Math.round(fx.p.flickerRate);
    const soft = fx.look.edge > 0.2;
    const flat = fx.look.solid > 0;
    const pix = fx.look.theme.pixel > 0;
    const chunk = fx.look.chunk;
    const breathe = pulse(1);
    // The flame, its dome and the ground glow are painted in a fire's own colours (red, gold, the hot core) unless the
    // game gave the effect, or the part, colours of its own: then the main colour, the second and the contrast colour
    // and the hot core take those places in turn, so every colour of a list shows.
    const own = (part: string, fire: Role, role: Role): Role => (fx.recoloured(part) ? role : fire);
    const flameOut = own('flame', 'bad', 'primary');
    const flameMid = own('flame', 'gold', 'secondary');
    const rimPaint = own('dome', 'gold', 'primary');
    const poolPaint = own('dome', 'bad', 'accent');
    const runePaint = own('dome', 'gold', flat ? 'accent' : 'secondary');
    const glowPaint = own('glow', 'gold', 'secondary');
    const emberPaint: readonly Role[] = fx.recoloured('embers') ? ['core', 'primary', 'accent'] : ['core', 'gold', 'bad'];
    const wide = 0.8 * H;
    const high = 1.14 * H;
    const flameY = bowl + high * 0.9;
    const dip = 0.12 * fx.p.pulse;

    // ---- the opening: a thin thread of light climbs the brazier, then the flame catches and swells.
    // The thread draws itself up from the base, then lets go of the base and dissolves into the flame.
    const thread = (s: number, u: number): Vec2 => [0.05 * Math.sin(s * 9 + u * 4) * (1 - s * 0.5), s * bowl];
    fx.ribbon({
      name: 'thread', loop: false, dur: THREAD + 0.15, path: thread,
      head: (u) => ease.outCubic(clamp01(u / 0.76)), tail: (u) => ease.in(clamp01((u - 0.7) / 0.3)),
      width: Math.max(0.07, 0.07 * chunk), alpha: 1, color: ['core', 'primary'], glow: 1, segments: 14,
    });

    // The flame catches at the top of the thread and grows from a point, overshooting a little.
    fx.shape(emberFlame, {
      name: 'flame', loop: false, at: THREAD * 0.85, dur: FLAME_AT - THREAD * 0.85, pos: (u) => [0, bowl + high * 0.9 * (0.15 + 0.85 * ease.outBack(u))],
      size: [(u) => wide * (0.15 + 0.85 * ease.outBack(u)), (u) => high * (0.15 + 0.85 * ease.outBack(u))],
      color: flameOut, color2: flameMid, color3: 'core', glow: 0.7, p: { n: cycles, sway: fx.p.sway, lick: 0.5, fat: 1 },
    });
    fx.sprites({
      name: 'embers', loop: false, at: THREAD * 0.9, sprite: 'spark', count: 12 * n, emit: 0.1, life: [0.3, 0.6],
      from: { shape: 'disc', r: 0.12 * H, at: [0, bowl + 0.2] }, dir: UP, spread: 1.4, speed: [1.5, 3.2], drag: 2.2, size: [0.04, 0.08], aspect: [1.5, 3],
      sizeOver: ramp(1, 0), color: emberPaint, glow: 1,
    });

    // The dome swells out from the flame, overshoots, and settles at its breathing size where the standing one starts.
    // On flat themes it is its rim and dashes alone, since see-through paint is a grey ghost there.
    const poolAmount = flat ? 0 : 1;
    const rim = 0.05 * Math.max(1, 0.7 * chunk);
    const domeP = { rim, fill: poolAmount, dashes: 12, dash: 1 };
    fx.shape(emberDome, {
      name: 'dome', loop: false, at: THREAD, dur: DOME_AT - THREAD, pos: [0, bowl],
      size: R / SPHERE, color: rimPaint, color2: poolPaint, color3: runePaint, glow: 0.6,
      alpha: keys([0, 0.4], [0.2, 1], [1, 1]),
      p: { ...domeP, radius: (u) => SPHERE * (0.12 + 0.88 * ease.outBack(u)) * (1 - dip * 0.5), turn: 0 },
    });

    // ---- standing: the flame flickers, the dome breathes and a ring of dashes turns slowly round inside it.
    fx.shape(emberFlame, {
      name: 'flame', at: FLAME_AT, pos: [0, flameY], size: [wide, high],
      color: flameOut, color2: flameMid, color3: 'core', glow: 0.7, p: { n: cycles, sway: fx.p.sway, lick: 0.5, fat: 1 },
      close: { size: keys([0, 1], [0.5, 0.45], [1, 0]) },
    });
    fx.shape(emberDome, {
      name: 'dome', at: DOME_AT, pos: [0, bowl], size: R / SPHERE, color: rimPaint, color2: poolPaint, color3: runePaint, glow: 0.6,
      alpha: (u) => 1 - dip + dip * breathe(u),
      p: { ...domeP, radius: (u) => SPHERE * (1 - dip * 0.5 + dip * 0.5 * breathe(u)), turn: 1 },
      close: { size: keys([0, 1], [0.2, 1.05], [1, 0]), p: { rim: keys([0, 1], [0.6, 1], [1, 0]) } },
    });

    // The light on the ground round the base, breathing with the dome. Soft themes only: a see-through pool is a grey
    // ghost in flat ones.
    if (soft) {
      fx.shape(glow, {
        name: 'glow', at: THREAD, space: 'ground', size: R * 1.5, color: glowPaint, color2: glowPaint, glow: 1,
        alpha: (u) => 0.22 + 0.2 * fx.p.pulse * breathe(u), p: { power: 1.6 },
        close: { size: keys([0, 1], [1, 0.4]), alpha: fade(0, 0.8) },
      });
    }

    // Embers lifting off the flame, buoyant (a negative gravity, which the game's gravity option scales). A stream
    // repeats every longest life, which is one period.
    fx.sprites({
      name: 'embers', at: FLAME_AT, sprite: 'spark', rate: fx.p.emberCount * n, life: [0.9, PERIOD],
      from: { shape: 'disc', r: 0.14 * H, at: [0, flameY] }, dir: UP, spread: 0.5, speed: [0.3 * fx.p.emberRise, 0.9 * fx.p.emberRise],
      gravity: -0.5 * fx.p.emberRise, drag: 0.3, wobble: { amp: 0.15, freq: 1 },
      size: [0.035, 0.07], aspect: [1, 1.8], rot: [0, 6.28], sizeOver: pix ? keys([0, 0.5], [0.15, 1], [0.8, 0.8], [1, 0]) : keys([0, 0.4], [0.15, 1], [0.8, 0.8], [1, 0.2]),
      alphaOver: pix ? undefined : fade(0.1, 0.4), color: emberPaint, glow: 1, close: { size: keys([0, 1], [0.35, 0]) },
    });

    fx.light({ name: 'light', at: THREAD, pos: [0, bowl + 0.4], color: own('light', 'gold', 'primary'), intensity: (u) => 0.9 + 0.4 * fx.p.pulse * breathe(u), radius: 2.5 * R + 1 });

    // ---- the ending: a last gutter of embers, the thread of light drawing back down into the base.
    fx.sprites({
      name: 'embers', when: 'stop', sprite: 'spark', count: 10 * n, emit: 0.12, life: [0.25, 0.4],
      from: { shape: 'disc', r: 0.2 * H, at: [0, flameY] }, dir: UP, spread: 1, speed: [1.2, 2.6], drag: 1.5, size: [0.04, 0.07],
      sizeOver: keys([0, 1], [0.7, 0.9], [1, 0]), color: emberPaint, glow: 1,
    });
    fx.ribbon({
      name: 'thread', when: 'stop', dur: 0.4, path: thread, head: (u) => 1 - ease.in(u), tail: 0,
      width: Math.max(0.07, 0.07 * chunk), alpha: 1, color: ['core', 'primary'], glow: 1, segments: 14,
    });

    fx.sound('rise', { volume: 0.7 });
    fx.sound('sparkle', { at: THREAD * 0.9, volume: 0.5 });
    fx.sound('heal', { loop: true, volume: 0.2 });
    fx.sound('whoosh', { when: 'stop', volume: 0.4 });
  },
});

