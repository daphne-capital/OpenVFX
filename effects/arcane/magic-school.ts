import { clamp01, defineEffect, ease, fade, fall, ramp } from '../../core/index.ts';
import type { Fx, Particle } from '../../core/index.ts';
import { disc, glow } from '../../shapes/basic.ts';

type Params = 'coughs' | 'sparks' | 'fizzle' | 'spread' | 'wire' | 'curl' | 'vigor' | 'smoke' | 'embers' | 'tilt';

const DURATION = 3;
/** The grip: where the student's hand holds the sparkler, along the wire's heading, in units. */
const GRIP = 0.35;
/** Fraction of the wire that stays straight; the rest bends. */
const STRAIGHT = 0.4;
const smooth = (a: number, b: number, x: number): number => ease.smooth(clamp01((x - a) / (b - a)));

/** The moment cough k happens: slow to start, and ever more spaced, as a failing spark is. */
const coughAt = (k: number): number => 0.1 + 0.26 * k * (1 + 0.2 * k);

function scene(fx: Fx<Params>, calm: boolean): void {
  const n = Math.round(fx.p.coughs);
  const Lw = fx.p.wire;
  const phi = fx.p.tilt;
  const side = fx.rand.sign();
  const tLast = coughAt(n - 1);
  const bend0 = tLast + 0.15;
  const bendLen = 0.8 * fx.p.fizzle;
  const tEnd = bend0 + bendLen + 0.35;
  const fadeAt = Math.min(tEnd + 0.1, DURATION - 0.45);
  const a0 = GRIP + STRAIGHT * Lw;
  const total = GRIP + Lw;
  const bendOf = (t: number): number => smooth(bend0, bend0 + bendLen, t);

  /** The place `a` units along the sparkler from the hand, when the wire has bent by `b` (0 straight, 1 fully curled). */
  const pointAt = (a: number, b: number): [number, number] => {
    let x = 0;
    let y = 0;
    const ds = 0.05;
    for (let s = 0; s < a - 1e-9; s += ds) {
      const step = Math.min(ds, a - s);
      const mid = s + step / 2;
      const q = mid > a0 ? (mid - a0) / (total - a0) : 0;
      // A curl that tightens toward the tip, with a crook in it so it never bends evenly.
      const th = phi + side * b * (fx.p.curl * 6.2832 * q ** 1.2 + 0.7 * Math.sin(q * 7 + 0.5) * q);
      x += Math.cos(th) * step;
      y += Math.sin(th) * step;
    }
    return [x, y];
  };
  const tip0 = pointAt(total, 0);
  const root = pointAt(a0, 0);

  /** How hot the wire is at time t: sputtering up at every cough, then glowing steadily, then dying with the bend. */
  const heat = (t: number): number => {
    let flash = 0;
    for (let k = 0; k < n; k += 1) if (t >= coughAt(k)) flash += Math.exp(-(t - coughAt(k)) / 0.1);
    const base = 0.5 + 0.35 * smooth(tLast, tLast + 0.2, t);
    return clamp01(smooth(0, 0.06, t) * (base + 0.5 * Math.min(1, flash))) * (1 - smooth(bend0 + 0.1, tEnd, t));
  };
  const metal = (t: number): number => 1 - smooth(fadeAt, DURATION - 0.05, t);

  fx.ribbon({
    name: 'handle', path: (s) => [Math.cos(phi) * s * GRIP, Math.sin(phi) * s * GRIP], width: 0.2, taper: () => 1, color: 'accent',
    alpha: (u) => metal(u * DURATION), glow: 0.2,
  });
  fx.ribbon({
    name: 'wire', path: (s, u) => pointAt(GRIP + s * Lw, bendOf(u * DURATION)), width: 0.07, taper: () => 1, color: 'secondary',
    alpha: (u) => metal(u * DURATION), glow: 0.3, segments: 32,
  });
  fx.ribbon({
    name: 'heat', path: (s, u) => pointAt(GRIP + s * Lw, bendOf(u * DURATION)), width: 0.1, taper: (s) => 0.5 + 0.5 * s, color: ['primary', 'core'],
    alpha: (u) => heat(u * DURATION), tail: 0.3, glow: 1, segments: 32,
  });
  if (fx.look.solid > 0) {
    // A flat theme has no soft light, and a faint one shows as a grey ghost: there the glow is a small solid bead that
    // swells and shrinks with the heat instead.
    fx.shape(disc, {
      name: 'glow', pos: (u) => pointAt(total, bendOf(u * DURATION)), size: (u) => (0.1 + 0.07 * fx.intensity) * heat(u * DURATION), color: 'primary',
      color2: 'core', glow: 0.6, p: { radius: 0.8, hole: 0, bloom: 0 },
    });
  } else {
    fx.shape(glow, {
      name: 'glow', pos: (u) => pointAt(total, bendOf(u * DURATION)), size: 0.28 + 0.1 * fx.intensity, color: 'primary', color2: 'core', glow: 1,
      alpha: (u) => 0.9 * heat(u * DURATION), p: { radius: 1, power: 1.8 },
    });
  }
  fx.light({ name: 'glow', pos: tip0, color: 'primary', intensity: (u) => 0.9 * heat(u * DURATION), radius: 1.6 });

  const weak = calm ? 0.5 : 1;
  for (let k = 0; k < n; k += 1) {
    const t = coughAt(k);
    // Each cough is a little weaker than the one before, as the sparkler runs out.
    const left = 1 - 0.12 * k;
    fx.sprites({
      name: 'sparks', sprite: 'spark', at: t, count: fx.p.sparks * left * weak * fx.intensity, emit: 0.05, life: [0.25, 0.5],
      from: { shape: 'point', at: tip0 }, dir: phi, spread: 0.9 * fx.p.spread, speed: [1.4 * fx.p.vigor, 3.2 * fx.p.vigor], gravity: 6, drag: 2,
      size: [0.06, 0.1], aspect: [2, 4], sizeOver: fall(0.3), color: ['core', 'primary', 'accent', 'secondary'], glow: 1,
    });
    if (!calm && fx.p.embers > 0) {
      fx.sprites({
        name: 'embers', sprite: 'mote', at: t + 0.04, count: (fx.p.embers / n) * fx.intensity, emit: 0.12, life: [0.5, 0.95],
        from: { shape: 'disc', r: 0.06, at: tip0 }, dir: phi, spread: 1.6 * fx.p.spread, speed: [0.3, 1.1], gravity: 2.4, drag: 0.8,
        size: [0.04, 0.07], sizeOver: fall(0.4), alphaOver: fade(0.05, 0.5), color: ['primary', 'accent', 'secondary'], glow: 0.7,
      });
    }
  }
  if (!calm && fx.p.smoke > 0) {
    // A thin curl of smoke rises from the bent part as the wire dies, sooty by darkening the second colour.
    const sooty = (p: Particle): void => {
      const [r = 0, g = 0, b = 0] = p.rgb;
      const grey = (r + g + b) / 3;
      p.rgb[0] = (r * 0.25 + grey * 0.75) * 0.6;
      p.rgb[1] = (g * 0.25 + grey * 0.75) * 0.6;
      p.rgb[2] = (b * 0.25 + grey * 0.75) * 0.6;
    };
    fx.sprites({
      name: 'smoke', sprite: 'puff', at: bend0, count: 7 * fx.p.smoke * fx.intensity, emit: bendLen, life: [0.8, 1.3],
      from: { shape: 'disc', r: 0.05, at: root }, dir: Math.PI / 2, spread: 0.5, speed: [0.2, 0.5], gravity: -0.7, drag: 0.5,
      size: [0.06, 0.1], sizeOver: ramp(0.7, 1.5), alpha: 0.45, alphaOver: fade(0.15, 0.6), color: 'secondary', glow: 0, each: sooty,
    });
  }
  for (let k = 0; k < n; k += 1) fx.sound('sparkle', { at: coughAt(k), volume: 0.35 * (1 - 0.1 * k), pitch: 0.8 });
  fx.sound('pop', { at: bend0, volume: 0.25, pitch: 0.55 });
}

export default defineEffect({
  id: 'arcane.magic-school',
  title: 'Sputter start',
  category: 'arcane',
  use: 'A nervous student\'s spell fizzles: play it at the hand holding a wand or sparkler, aimed along +x, when a cast fails or barely lights.',
  find: {
    en: ['fizzle', 'sparkler', 'failed spell', 'weak sparks', 'sputter', 'dud', 'wand fizzle', 'spell fails'],
    zh: ['施法失败', '哑火', '仙女棒', '火花熄灭', '魔杖失灵'],
  },
  events: ['spell.cast'],
  timing: 'once',
  duration: DURATION,
  extent: 1.6,
  extentMax: 3.1,
  center: [0.45, 0.9],
  params: {
    coughs: { default: 3, min: 1, max: 4, about: 'How many times it coughs out sparks before it dies, rounded to a whole number.' },
    sparks: { default: 5, min: 2, max: 12, about: 'Sparks in each cough: 2 a couple of dim flecks, 12 a proper burst.' },
    fizzle: { default: 0.9, min: 0.4, max: 1, about: 'Seconds the wire keeps glowing and bends after the last cough; 0.4 dies quickly.' },
    spread: { default: 1, min: 0.3, max: 2, about: 'How widely the sparks and embers scatter: 0.3 a narrow spit, 2 almost all round.' },
    wire: { default: 1.4, min: 0.8, max: 2.2, about: 'Length of the wire, in units.' },
    curl: { default: 0.9, min: 0.3, max: 1.6, about: 'How far the wire curls when it bends: 0.3 a slight crook, 1.6 a tight spiral.' },
    vigor: { default: 1, min: 0.5, max: 2, about: 'How hard the sparks are thrown: 0.5 they drop at once, 2 they fly.' },
    smoke: { default: 1, min: 0, max: 1.5, about: 'How much thin smoke rises as the wire dies; 0 for none.' },
    embers: { default: 8, min: 0, max: 20, about: 'Dim embers drifting down over the whole fizzle; 0 for none.' },
    tilt: { default: 1.15, min: 0.4, max: 1.9, about: 'How the sparkler is held, as an angle in radians from sideways: 0.4 almost level, 1.9 leaning back.' },
  },
  variants: {
    damp: {
      about: 'A damp, tired fizzle: one weak cough, little smoke and a slow limp curl.',
      params: { coughs: 1, sparks: 3, vigor: 0.6, fizzle: 1, smoke: 1.5 },
    },
    firecracker: {
      about: 'A spluttering firework: four quick, red-gold bursts that throw sparks wide.',
      colors: ['#ff6a2a', '#a31d0a', '#ffd24a', '#fff2c4'], params: { coughs: 4, sparks: 9, vigor: 1.5, spread: 1.5 },
    },
    frost: {
      about: 'A cold, failing charm: pale blue sparks that barely leave the wire, with a tight curl.',
      colors: ['#8fd8ff', '#3d6fa8', '#d6f1ff', '#ffffff'], params: { vigor: 0.6, spread: 0.5, curl: 1.5, smoke: 0 },
    },
    grand: {
      about: 'A bigger, longer sparkler held up high: a long wire that gives more sparks and a wide curl.',
      scale: 1.4, params: { wire: 2, sparks: 8, curl: 1.2 },
    },
  },
  build(fx) {
    scene(fx, false);
  },
  // Reduced motion: half the sparks, no embers and no smoke.
  reduced(fx) {
    scene(fx, true);
  },
});
