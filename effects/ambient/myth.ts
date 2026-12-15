import { defineEffect, ease, fade, keys, pulse, TAU } from '../../core/index.ts';
import type { Fx, Particle, Role } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'drift' | 'amount' | 'glowSize' | 'flickerRate' | 'flicker' | 'wander' | 'area' | 'warmth' | 'sparks' | 'pools';

const UP = Math.PI / 2;
/** One cycle. 3 s is a whole number of drawings at 12 and 15 fps, and every light's life divides it. */
const PERIOD = 3;
/** Seconds the lights take to go out after stop(). */
const RELEASE = 0.7;
/** Seconds the lights take to come up. */
const ATTACK = 0.6;
/** Where the bog's surface is, in units under the origin. Lights are born just above it. */
const SURFACE = -0.5;
/** Rings that grow to the edge of their quad get a quad this much bigger, so their glow is not cut into flat sides. */
const ROOM = 1.3;

/**
 * Paint for a part: unrecoloured, the part keeps the pale marsh-light colour of its default; given colours of its
 * own (the whole play or the part), it takes the role that lets every colour of a game's list show.
 */
function painter(fx: Fx<Params>): (part: string, own: Role, plain: Role) => Role {
  return (part, own, plain) => (fx.recoloured(part) ? own : plain);
}

/** Both versions share one builder; `calm` is the reduced-motion one: slower and with no flicker or sparks. */
function make(fx: Fx<Params>, calm: boolean): void {
  const n = fx.intensity;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;
  const hot: Role = fx.look.backdrop === 'light' ? 'primary' : 'core';
  const own = painter(fx);

  const half = fx.p.area / 2;
  const drift = fx.p.drift * (calm ? 0.6 : 1);
  const depth = calm ? 0 : fx.p.flicker;
  const rate = fx.p.flickerRate;
  // Two warm columns and cold water between them: where a light is decides how bright it burns. The phases are made
  // once per play so every cycle sees the same bog.
  const phaseA = fx.rand.range(0, TAU);
  const phaseB = fx.rand.range(0, TAU);
  const heat = (x: number, y: number): number => 0.5 + 0.35 * Math.sin(1.1 * x + phaseA + 0.35 * y) + 0.15 * Math.sin(2.3 * x - 0.6 * y + phaseB);

  // What a light does with its brightness: warm air lifts it, cold water dims it, and it flickers on its own clock.
  // Flat themes turn a lowered alpha into a smaller mark, so the same lines make it breathe in size there.
  const burn = (p: Particle): void => {
    const field = 1 - fx.p.warmth * (1 - heat(p.x, p.y)) * 1.1;
    const flick = depth > 0 ? 1 - depth * 0.7 * (0.5 + 0.5 * Math.sin(TAU * (rate * p.age + p.r[0]))) : 1;
    p.alpha *= Math.max(0, Math.min(1, field * flick));
    if (flat && p.alpha < 0.18) p.alpha = 0;
  };

  const lightPaint: readonly Role[] = fx.recoloured('lights') ? ['primary', 'secondary', 'accent'] : [hot, 'primary', 'primary', 'primary'];
  const sparkPaint: Role | readonly Role[] = fx.recoloured('sparks') ? ['accent', 'core', 'accent'] : [hot, 'primary'];
  const hazePaint = own('haze', 'secondary', 'primary');
  const ripplePaint = own('ripples', 'accent', 'primary');
  const shrink = { size: keys([0, 1], [0.4, 0]) };
  const size = fx.p.glowSize;
  // Hard-edged themes already draw small marks larger (chunk), so their lights start a little smaller.
  const tame = flat ? 0.75 : 1;

  // ---- haze: a low, wide glow lying on the bog, breathing slowly (soft themes only: flat ones have no soft paint)
  if (soft) {
    const breathe = pulse(1);
    fx.shape(glow, {
      name: 'haze', pos: [0, SURFACE + 0.35], size: [half + 0.8, 0.9 + 0.25 * size], color: hazePaint, color2: 'core', glow: 1,
      alpha: (u) => 0.13 + 0.07 * breathe(u), p: { power: 1.8 },
    });
  }

  // ---- ripples: cold water under the lights, rings opening on the bog
  const pools = Math.round(fx.p.pools);
  for (let i = 0; i < pools; i++) {
    const x = fx.rand.range(-half, half);
    const y = SURFACE + fx.rand.range(-0.25, 0.1);
    const shift = i / Math.max(pools, 1);
    // The ripple's own clock in seconds, offset so the pools open one after another yet every cycle joins up.
    const clock = (u: number): number => ((u + shift) % 1) * PERIOD;
    const span = 1.5;
    const big = 0.55 + 0.25 * size;
    if (flat) {
      fx.shape(solidRing, {
        name: 'ripples', dur: PERIOD, pos: [x, y], space: 'ground', size: big, color: ripplePaint, color2: hot, color3: 'accent', glow: 0,
        p: {
          radius: (u) => ease.out(Math.min(1, clock(u) / span)) * 0.9,
          width: (u) => (clock(u) < span ? 0.16 * chunk * (1 - clock(u) / span) * Math.min(1, clock(u) / 0.25) : 0),
        },
        close: { size: keys([0, 1], [0.3, 0]) },
      });
    } else {
      fx.shape(ring, {
        name: 'ripples', dur: PERIOD, pos: [x, y], space: 'ground', size: big * ROOM, color: ripplePaint, color2: hot, color3: 'accent', glow: 0.6,
        alpha: (u) => (clock(u) < span ? 0.5 * (1 - clock(u) / span) * Math.min(1, clock(u) / 0.25) : 0),
        p: { radius: (u) => (ease.out(Math.min(1, clock(u) / span)) * 0.9) / ROOM, width: (u) => (0.1 - 0.08 * Math.min(1, clock(u) / span)) / ROOM, bloom: 0.7 },
      });
    }
  }

  // ---- lights: pale sparks lifting off the bog, each wandering on its own path. Buoyant through a negative gravity (the
  // game's gravity scales it); the wander is sideways wobble, so wind still pushes them.
  const lights = {
    name: 'lights', sprite: 'mote' as const, rate: fx.p.amount * n, life: [1.5, PERIOD] as const,
    from: { shape: 'box' as const, w: fx.p.area, h: 0.5, at: [0, SURFACE] as const },
    dir: UP, spread: 0.9, speed: [0.3 * drift, 0.8 * drift] as const, gravity: -0.22 * drift, drag: 0.35,
    wobble: { amp: 0.35 * fx.p.wander, freq: 2 / PERIOD },
    size: [0.17 * size * tame, 0.28 * size * tame] as const,
    sizeOver: pix ? keys([0, 0.4], [0.2, 1], [0.8, 1], [1, 0]) : keys([0, 0.3], [0.2, 1], [0.75, 0.9], [1, 0.4]),
    alphaOver: pix ? undefined : fade(0.2, 0.45),
    color: lightPaint, glow: 1, each: burn, close: shrink,
  };
  fx.sprites(lights);

  // ---- sparks: tiny quick flecks thrown off where the warm air is
  if (!calm && fx.p.sparks > 0) {
    fx.sprites({
      name: 'sparks', sprite: 'spark', rate: fx.p.sparks * n, life: [0.4, 0.75],
      from: { shape: 'box', w: fx.p.area, h: 0.5, at: [0, SURFACE] }, dir: UP, spread: 0.7, speed: [1.2 * drift, 2.2 * drift], gravity: -0.4 * drift, drag: 1.2,
      size: [0.06 * size, 0.1 * size], aspect: [1.8, 3], sizeOver: keys([0, 0.5], [0.15, 1], [1, 0]), alphaOver: pix ? undefined : fade(0.1, 0.5),
      color: sparkPaint, glow: 1, each: burn, close: shrink,
    });
  }

  fx.light({
    name: 'lights', pos: [0, 0.6], color: own('lights', 'primary', 'primary'), radius: 2 + fx.p.area * 0.6,
    intensity: (u) => 0.35 + (depth > 0 ? 0.12 * Math.sin(TAU * u * Math.max(1, Math.round(rate))) : 0),
  });

  fx.sound('rise', { loop: true, volume: 0.22, pitch: 0.7 });
}

export default defineEffect({
  id: 'ambient.myth',
  title: 'Peat glow drift',
  category: 'ambient',
  use: 'A bog, marsh or haunted fen at dusk. Play it centred on the wet ground and stop it when the scene leaves the marsh.',
  find: {
    en: ['will-o-the-wisp', 'peat glow', 'marsh lights', 'bog lights', 'ghost lights', 'swamp glow', 'wisps', 'fen fire', 'folklore ambience', 'spirit lights'],
    zh: ['鬼火', '沼泽光', '磷火', '泥炭地', '游魂', '沼泽', '幽光'],
  },
  events: ['ambient.fireflies'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: ATTACK,
  extent: 3,
  center: [0, 1],
  // Widest bog, fastest drift and biggest lights: the lights lift higher and the bog's edge wanders outward.
  extentMax: 6.5,
  params: {
    drift: { default: 1, min: 0.4, max: 2, about: 'How fast the lights lift and drift: 0.4 barely stirring, 2 briskly rising.' },
    amount: { default: 7, min: 2, max: 20, about: 'Lights born per second.' },
    glowSize: { default: 1, min: 0.5, max: 2.2, about: 'Size of every light and its glow, and of the haze and ripples under them.' },
    flickerRate: { default: 1.5, min: 0.3, max: 4, about: 'How fast each light flickers, in flickers per second: 0.3 slow breathing, 4 a jittery gutter.' },
    flicker: { default: 0.6, min: 0, max: 1, about: 'How deep the flicker goes: 0 burns steady, 1 gutters nearly out.' },
    wander: { default: 1, min: 0.3, max: 2.2, about: 'How far each light strays sideways from a straight rise.' },
    area: { default: 5, min: 2, max: 10, about: 'Width of the bog the lights rise from, in units.' },
    warmth: { default: 0.7, min: 0, max: 1, about: 'How strongly warm air brightens a light and cold water dims it: 0 lights burn evenly.' },
    sparks: { default: 5, min: 0, max: 14, about: 'Tiny quick sparks thrown off per second; 0 for none.' },
    pools: { default: 3, min: 0, max: 6, about: 'Cold pools whose ripples open on the bog; 0 for none. Rounded to a whole number.' },
  },
  variants: {
    toxic: {
      about: 'Sickly green swamp gas: bigger, slower lights guttering hard over a wide fen.',
      colors: ['#9dff4a', '#3f9a2a', '#e3ff9a', '#ffe66b'], params: { drift: 0.7, glowSize: 1.4, flicker: 0.9, area: 7 },
    },
    corpseCandle: {
      about: 'A few small, steady orange flames walking a narrow path.',
      colors: ['#ff9a3a', '#c2461b', '#ffd27a', '#fff0b8'], params: { amount: 5, glowSize: 1.1, flicker: 0.25, area: 3.5, sparks: 0 },
    },
    swarm: {
      about: 'A restless swarm of tiny, quick lights with sparks flying off.',
      params: { amount: 18, glowSize: 0.6, drift: 1.7, flickerRate: 3.5, sparks: 12, wander: 1.8 },
    },
    still: {
      about: 'Calm, steady marsh lights lifting slowly with no flicker, pools or sparks.',
      params: { drift: 0.5, flicker: 0, sparks: 0, pools: 0, warmth: 0.3 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
