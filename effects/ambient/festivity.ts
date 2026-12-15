import { bump, clamp01, defineEffect, ease, fade, keys, lerp, ramp } from '../../core/index.ts';
import type { Fx, Particle } from '../../core/index.ts';
import { burst, disc, glow, ring } from '../../shapes/basic.ts';

type Param = 'radius' | 'petals' | 'fadeTime' | 'height' | 'climb' | 'sink' | 'glitter' | 'smoke' | 'trail';

/** 4 s: a whole number of drawings in toon (15 a second) and pixel (12 a second). */
const DURATION = 4;
/** How far the shell drifts sideways on its way up, in units. */
const LEAN = 0.35;
/** Pieces the shell's climb is cut into, each shedding its own share of sparks as the shell passes. */
const PIECES = 8;
/** How many speeds a petal's drag takes: a petal thrown at `radius * DRAG` units a second drifts to about `radius`. */
const DRAG = 3.2;

/** Where the shell is at a share s (0..1) of its climb: a straight rise with a small wobble. */
const stem = (height: number, s: number): readonly [number, number] => [LEAN * s + 0.06 * Math.sin(s * 9), height * s];

/**
 * The shell climbs on a thin spark trail, bursts into a round peony and hangs its petals while they sink, then a soft
 * ring of smoke is left. `calm` is the reduced-motion version: the same shell and the same peony, but a slower, gentler
 * burst with no flash and no twinkle.
 */
function peony(fx: Fx<Param>, calm: boolean): void {
  const n = fx.intensity;
  const R = fx.p.radius;
  const H = fx.p.height;
  const climb = calm ? fx.p.climb * 1.2 : fx.p.climb;
  const life = fx.p.fadeTime;
  const soft = fx.look.edge > 0.2;
  const pix = fx.look.theme.pixel > 0;
  const top = stem(H, 1);
  // A shell slows as it climbs: it has gone `s` of the way after this many seconds.
  const rise = (u: number): number => 1 - (1 - clamp01(u)) ** 2;
  const reaches = (s: number): number => climb * (1 - Math.sqrt(1 - Math.min(s, 1)));

  // ---- the shell: a bright head and a thin ribbon of light behind it
  const flightEnd = climb + 0.06;
  fx.ribbon({
    name: 'trail', dur: flightEnd, path: (s) => stem(H, s), head: (u) => rise(u * (flightEnd / climb)),
    tail: (u) => {
      const h = rise(u * (flightEnd / climb));
      const ending = ease.smooth(clamp01((u * flightEnd - climb * 0.8) / (flightEnd - climb * 0.8)));
      return lerp(Math.max(0, h - 0.3 * fx.p.trail), 1, ending);
    },
    width: (u) => 0.1 * (1 - 0.5 * u), color: ['secondary', 'primary', 'core'], alpha: 0.9, glow: 1, segments: 18,
  });
  fx.shape(disc, {
    name: 'shell', dur: climb, pos: (u) => stem(H, rise(u)), size: 0.28, color: 'core', color2: 'primary', alpha: 1, glow: 1, p: { radius: 0.7, bloom: 1 },
  });
  // Sparks shed from the trail as the shell passes each piece of the climb.
  for (let i = 0; i < PIECES; i++) {
    const s0 = i / PIECES;
    const s1 = (i + 1) / PIECES;
    const at = reaches(s0);
    fx.sprites({
      name: 'trail', sprite: 'spark', at, count: Math.max(1, Math.round(fx.p.trail * 3 * n)), emit: Math.max(0.02, reaches(s1) - at),
      life: [0.25, 0.5], from: { shape: 'line', from: stem(H, s0), to: stem(H, s1) }, dir: -Math.PI / 2, spread: 1.4, speed: [0.2, 0.8], gravity: 1.2, drag: 1.5,
      size: [0.04, 0.075], aspect: [1.5, 2.5], sizeOver: ramp(1, 0), alphaOver: fade(0.05, 0.4), color: ['core', 'primary', 'secondary'], glow: 1,
    });
  }

  // ---- the break
  const b = climb;
  if (!calm) {
    fx.shape(glow, { name: 'flash', at: b, dur: 0.16, pos: top, size: ramp(0.6, 1.5 * Math.sqrt(R), ease.outExpo), color: 'core', color2: 'primary', alpha: keys([0, 1], [1, 0]), glow: 1 });
    fx.shape(ring, {
      name: 'flash', at: b, dur: 0.4, pos: top, size: 1.1 * R, color: 'primary', color2: 'core', alpha: keys([0, 0.9], [1, 0]), glow: 0.8,
      p: { radius: ramp(0.1, 0.95, ease.outExpo), width: ramp(0.14, 0.02, ease.out), bloom: 0.8 },
    });
    fx.shape(burst, {
      name: 'flash', at: b, dur: 0.14, pos: top, size: ramp(0.6, 1.5 * R, ease.outExpo), rot: fx.rand.angle(), color: 'primary', color2: 'core',
      alpha: keys([0, 1], [1, 0.1]), glow: 0.9, p: { spikes: 14, sharp: 1.8, inner: ramp(0.4, 0.1), jitter: 0.4 },
    });
  }

  // The petals: two shades laid as a round peony. Most leave fast and stop at the rim, so the shell is a dense ring with a
  // fuller middle, and each petal cools from white through its colour to the deep one as it hangs and sinks.
  // A petal is thrown at `radius * DRAG` units a second at most: with drag it drifts to about `radius`.
  const throwFast = R * DRAG * (calm ? 0.8 : 1);
  const sink = fx.p.sink;
  const drag = calm ? DRAG * 0.8 : DRAG;
  const total = fx.p.petals * n;
  const petalLook = {
    sprite: 'spark' as const, aspect: pix || !soft ? ([1, 1.5] as const) : ([2.2, 4.2] as const), size: pix ? ([0.1, 0.14] as const) : soft ? ([0.085, 0.14] as const) : ([0.1, 0.15] as const),
    sizeOver: keys([0, 1], [0.8, 0.8], [1, 0]), glow: 1,
  };
  const petals = (name: string, count: number, from: number, to: number, paint: readonly ('core' | 'primary' | 'secondary' | 'accent')[], delay: number) => {
    if (count < 1) return;
    fx.sprites({
      ...petalLook, name, at: b + delay, count, emit: 0.04, from: { shape: 'point', at: top }, life: [0.85 * life, 1.05 * life], speed: [from * throwFast, to * throwFast], drag, gravity: sink,
      alphaOver: pix ? undefined : fade(0.02, 0.3), color: paint,
    });
  };
  // The outer shell, in the main colour and in the contrasting one; the inner fill, a touch later.
  petals('petals', total * 0.34, 0.8, 1, ['core', 'primary', 'primary', 'secondary'], 0);
  petals('petals', total * 0.34, 0.8, 1, ['core', 'accent', 'accent', 'secondary'], 0);
  petals('petals', total * 0.32, 0.3, 0.8, ['core', 'primary', 'accent'], 0.02);

  // Glitter: small stars that stay a little longer and twinkle as they sink.
  if (fx.p.glitter >= 1) {
    const twinkle = (p: Particle): void => {
      if (calm) return;
      const k = 0.55 + 0.45 * Math.sin(p.age * 22 + p.r[0] * 6.28);
      p.size *= soft ? 0.7 + 0.3 * k : 1;
      if (soft) p.alpha *= 0.5 + 0.5 * k;
    };
    fx.sprites({
      name: 'glitter', sprite: 'mote', at: b + 0.12, count: fx.p.glitter * n, emit: 0.2, from: { shape: 'point', at: top }, life: [0.8 * life, 1.15 * life], speed: [0.4 * throwFast, 0.95 * throwFast],
      drag, gravity: sink * 0.8, size: pix ? [0.08, 0.12] : [0.05, 0.1], sizeOver: keys([0, 0.5], [0.15, 1], [0.8, 0.8], [1, 0]),
      alphaOver: pix ? undefined : fade(0.05, 0.35), color: ['core', 'accent', 'primary'], glow: 1, each: twinkle,
    });
  }

  // The smoke ring: a soft ring of puffs that opens slowly round the burst once the petals are out.
  if (fx.p.smoke >= 1) {
    fx.sprites({
      name: 'smoke', sprite: 'puff', at: b + 0.2, count: fx.p.smoke * n, emit: 0.2, life: [1.3, 1.9], from: { shape: 'ring', r: 0.55 * R, at: top },
      speed: [0.2 * R, 0.5 * R], drag: 1.6, gravity: -0.15, size: [0.22 * Math.sqrt(R), 0.38 * Math.sqrt(R)], sizeOver: ramp(0.6, 1.4, ease.outCubic),
      rot: [0, 6.28], spin: [-0.3, 0.3], color: ['secondary', 'secondary', 'accent'], alpha: 0.55, alphaOver: bump(0.25), glow: 0.1,
    });
  }

  fx.light({
    name: 'light', at: b, dur: 0.9 * life, pos: top, color: 'primary', radius: 5 * R,
    intensity: calm ? keys([0, 0], [0.15, 0.9], [1, 0]) : keys([0, 3], [0.1, 1.8], [1, 0]),
  });
  fx.light({ name: 'light', dur: flightEnd, pos: stem(H, 0.6), color: 'secondary', radius: 3, intensity: keys([0, 0.2], [0.8, 0.9], [1, 0]) });
  fx.sound('shoot', { volume: 0.5 });
  fx.sound('explosion', { at: b, volume: calm ? 0.4 : 0.7 });
  fx.sound('sparkle', { at: b + 0.2, volume: 0.5 });
  if (!calm) fx.feel({ at: b, shake: 0.08, hitstop: 0 });
}

export default defineEffect({
  id: 'ambient.festivity',
  title: 'Firework peony',
  category: 'ambient',
  use: 'A celebration, a level cleared or a festival night: a firework shell climbs and bursts into a round peony. Play it at the launch point on the ground.',
  find: {
    en: ['firework', 'fireworks', 'peony', 'shell burst', 'celebration', 'festival', 'new year', 'rocket', 'skyrocket', 'pyrotechnics'],
    zh: ['烟花', '牡丹烟花', '庆典', '节日', '焰火', '礼花'],
  },
  events: ['level.complete', 'achievement', 'reward.big'],
  timing: 'once',
  duration: DURATION,
  extent: 5.2,
  center: [0, 3.8],
  extentMax: 12,
  elemental: true,
  params: {
    radius: { default: 2.4, min: 1, max: 4, about: 'Radius the peony opens to, in units: a tight chrysanthemum or a sky-wide bloom.' },
    petals: { default: 110, min: 30, max: 200, about: 'How many petals make the peony: few is a loose sparkler, many a dense ball.' },
    fadeTime: { default: 2, min: 0.8, max: 2.6, about: 'Seconds the petals hang and sink before they go out.' },
    height: { default: 3.6, min: 1.5, max: 6, about: 'How high the shell climbs before it breaks, in units.' },
    climb: { default: 0.7, min: 0.4, max: 1.1, about: 'Seconds the shell takes to climb.' },
    sink: { default: 1.4, min: 0, max: 4, about: 'How fast the petals sink once they hang, in units per second squared; 0 keeps them hanging where they stopped.' },
    glitter: { default: 30, min: 0, max: 80, about: 'How many small twinkling stars hang with the petals; 0 for none.' },
    smoke: { default: 12, min: 0, max: 30, about: 'How many puffs make the soft ring of smoke left after the burst; 0 for none.' },
    trail: { default: 1, min: 0.5, max: 2, about: 'How long and how rich the shell\'s spark trail is as it climbs: low a thin thread, high a long bright tail.' },
  },
  variants: {
    classic: {
      about: 'A red and gold peony, the festival classic, with a thick ring of smoke.',
      colors: { primary: '#ff2a2a', secondary: '#a80f1a', accent: '#ffc21a', core: '#fff1c0' }, params: { smoke: 20 },
    },
    chrysanthemum: {
      about: 'A tighter, denser golden ball whose petals hang a long time.',
      colors: ['#ffd24a', '#ff9a1a', '#fff3b0'], params: { radius: 1.7, petals: 160, fadeTime: 2.2, sink: 0.8 },
    },
    willow: {
      about: 'A silver willow: a wide bloom whose slow petals sink long and low, with little glitter.',
      colors: ['#e6f1ff', '#8fb4ff', '#ffffff'], params: { radius: 3.2, petals: 130, fadeTime: 2.4, sink: 3, glitter: 8 },
    },
    mini: {
      about: 'A small low shell for a cheap pop: a short climb, a small burst and little smoke.',
      scale: 0.6, params: { height: 2.2, petals: 50, glitter: 10, smoke: 4, climb: 0.5 },
    },
  },
  build(fx) {
    peony(fx, false);
  },
  reduced(fx) {
    peony(fx, true);
  },
});
