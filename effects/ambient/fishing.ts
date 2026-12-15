import { clamp01, defineEffect, ease, keys, ramp } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { disc, glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';

type Param = 'reach' | 'arc' | 'loop' | 'snap' | 'slack' | 'splash' | 'ripples' | 'lure' | 'thickness';

const DURATION = 1.5;
/** When the cast begins and how long the line is drawn. */
const START = 0.04;
const LIFE = 1.4;
/** Height of the rod tip above the water, in units: where the lure comes down relative to the caster's hand. */
const HAND = 1.1;
const TAU = Math.PI * 2;
/** Share of the line, from the head back, taken up by the turning loop. */
const LOOP_SPAN = 0.12;

/**
 * An overhead cast. The rod flicks forward, the line uncoils in a tight bright loop that travels out along a high
 * arc and opens into a long curve, the lure lands on the water with a splash and rings, and the line is drawn in.
 * `calm` is the reduced-motion version: the same cast unrolling slowly, with a gentle loop and no splash.
 */
function cast(fx: Fx<Param>, calm: boolean): void {
  const n = fx.intensity;
  const D = fx.p.reach;
  const A = fx.p.arc;
  const rho0 = fx.p.loop * (calm ? 0.6 : 1);
  const snap = fx.p.snap * (calm ? 1.3 : 1);
  const slack = fx.p.slack;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const chunk = fx.look.chunk;
  const hot: Role = fx.look.backdrop === 'light' ? 'primary' : 'core';
  const own = (part: string): boolean => fx.recoloured(part);
  const hotFor = (part: string): Role => (fx.recoloured(part, true) ? 'primary' : hot);
  const LAND = START + snap;

  // How far out the line has run, 0..1, at the line layer's time u, and how far it has settled onto the water.
  const head = (u: number): number => ease.out(clamp01((u * LIFE) / snap));
  const settle = (u: number): number => ease.inOut(clamp01((u * LIFE - snap) / 0.3));
  const loopR = (u: number): number => rho0 * (1 - head(u) ** 2);
  /** The line's point at place s (0 at the rod, 1 at the lure) at the layer's time u. */
  const point = (s: number, u: number): [number, number] => {
    const k = settle(u);
    const rho = loopR(u);
    const s0 = Math.max(LOOP_SPAN / 2, head(u) - LOOP_SPAN / 2 - 0.03);
    const theta = TAU * clamp01((s - (s0 - LOOP_SPAN / 2)) / LOOP_SPAN);
    const flying = A * Math.sin(Math.PI * s) - HAND * s * s;
    const lying = -HAND * ease.out(Math.min(1, s * 1.3)) + slack * 0.9 * s * (1 - s) * Math.sin(s * 9 + 0.6) * (0.6 + 0.4 * k);
    return [D * s - rho * Math.sin(theta), flying * (1 - k) + lying * k + rho * (1 - Math.cos(theta))];
  };

  // The rod's flick: the tip swings from behind and above to forward in a blink, a bright streak of its path.
  fx.ribbon({
    name: 'flick', dur: 0.22, path: (s) => {
      const a = 2.3 - 1.7 * s;
      return [-1.1 + 1.4 * Math.cos(a), -0.7 + 1.4 * Math.sin(a)];
    },
    head: ramp(0, 1, ease.outCubic), tail: keys([0, 0], [0.3, 0], [1, 1]),
    width: keys([0, 0.06], [0.5, 0.34 * Math.sqrt(chunk)], [1, 0]), color: ['secondary', 'primary', hotFor('flick')], alpha: 0.9, glow: 0.8, segments: 16,
  });

  // The line itself: thin and bright, its head running out to the lure, a loop turning in it as it goes, settling
  // onto the water, then drawn in from the rod.
  const w = fx.p.thickness * (0.8 + 0.2 * chunk);
  const linePaint: readonly Role[] = own('line') ? ['secondary', 'primary', 'accent'] : ['secondary', 'primary', hot];
  fx.ribbon({
    name: 'line', at: START, dur: LIFE, path: point,
    head, tail: (u) => 0.985 * ease.in(clamp01((u - 0.72) / 0.27)),
    width: (u) => w * keys([0, 0.3], [0.1, 1], [0.8, 1], [1, 0.2])(u), taper: (s) => 0.5 + 0.5 * s,
    color: linePaint, glow: 0.9, segments: 60,
  });
  // The loop's bright knot, riding the turning part of the line while it is still a loop.
  if (soft) {
    fx.shape(glow, {
      name: 'line', at: START, dur: LIFE,
      pos: (u) => {
        const s0 = Math.max(LOOP_SPAN / 2, head(u) - LOOP_SPAN / 2 - 0.03);
        const [x, y] = point(s0, u);
        return [x, y];
      },
      size: (u) => 0.45 * (0.3 + loopR(u) / Math.max(rho0, 0.01)) * (1 - ease.in(clamp01((u * LIFE - snap) / 0.25))) + 0.001,
      color: own('line') ? 'primary' : hot, color2: 'secondary', glow: 1, alpha: 0.6, p: { power: 1.4 },
    });
  }

  // The lure rides the head of the line, lands where the line ends and bobs there until the line is drawn in.
  const bob = (u: number): number => (u * LIFE > snap ? 0.05 * Math.sin((u * LIFE - snap) * 14) * (1 - clamp01((u * LIFE - snap) / 0.7)) : 0);
  fx.shape(disc, {
    name: 'lure', at: START, dur: LIFE,
    pos: (u) => {
      const [x, y] = point(head(u), u);
      return [x, y + bob(u)];
    },
    size: (u) => 0.3 * fx.p.lure * (1 - ease.in(clamp01((u - 0.86) / 0.14))) + 0.001,
    color: 'accent', color2: hotFor('lure'), glow: 0.6, p: { radius: 0.55, bloom: 0.3 },
  });

  // Rings on the water where the lure lands, one after another. Flat themes thin a solid ring; soft ones fade it.
  const rings = Math.round(fx.p.ripples);
  const sink = [D, -HAND] as const;
  for (let i = 0; i < rings; i += 1) {
    const at = LAND + i * 0.08;
    const size = (0.8 + 0.3 * D / 6) * (1 + 0.15 * i);
    if (flat) {
      fx.shape(solidRing, {
        name: 'ripples', space: 'ground', at, dur: 0.55, pos: [sink[0], sink[1]], size, color: 'primary', color2: own('ripples') ? 'secondary' : hot, glow: 0,
        p: { radius: ramp(0.2, 0.92, ease.outCubic), width: ramp(0.14 * chunk, 0, ease.out) },
      });
    } else {
      fx.shape(ring, {
        name: 'ripples', space: 'ground', at, dur: 0.55, pos: [sink[0], sink[1]], size, color: 'primary', color2: own('ripples') ? 'secondary' : hot, glow: 0.8,
        alpha: keys([0, 0], [0.1, 0.8], [1, 0]), p: { radius: ramp(0.15, 0.92, ease.outCubic), width: ramp(0.16, 0.03, ease.out), bloom: 0.7 },
      });
    }
  }

  // The splash: drops thrown up where the lure lands, falling back under gravity.
  if (fx.p.splash >= 1 && !calm) {
    fx.sprites({
      name: 'spray', sprite: 'drop', at: LAND, count: fx.p.splash * n, emit: 0.04, life: [0.45, 0.8], from: { shape: 'point', at: [sink[0], sink[1]] },
      dir: Math.PI / 2, spread: 1.3, speed: [2.5, 5.5], drag: 0.4, gravity: 12, size: [0.08, 0.14], aspect: [1.2, 1.8], sizeOver: keys([0, 1], [0.7, 0.9], [1, 0]),
      rot: 'velocity', color: own('spray') ? ['primary', 'accent', 'secondary'] : ['core', 'primary', 'primary'], glow: 0.7,
    });
  }
  fx.light({ name: 'ripples', at: LAND, dur: 0.5, pos: [sink[0], sink[1] + 0.3], color: 'primary', intensity: keys([0, 0], [0.2, 0.7], [1, 0]), radius: 2 });
  fx.sound('whoosh', { volume: 0.7 });
  fx.sound('pop', { at: LAND, volume: 0.8 });
}

export default defineEffect({
  id: 'ambient.fishing',
  title: 'Overhead cast',
  category: 'ambient',
  use: 'An angler casts a line: play it at the rod tip, aimed along +x toward the water, and the lure lands the set reach away and a little below.',
  find: {
    en: ['fishing cast', 'cast', 'fishing line', 'fly cast', 'angler', 'rod flick', 'lure', 'bobber', 'fishing', 'splash'],
    zh: ['钓鱼', '抛竿', '甩竿', '鱼线', '鱼饵', '垂钓', '水花'],
  },
  events: ['water.splash', 'attack.shoot'],
  timing: 'once',
  duration: DURATION,
  extent: 4.4,
  center: [3, 0.3],
  extentMax: 7.8,
  params: {
    reach: { default: 6, min: 3, max: 9, about: 'How far out the lure lands from the rod, in units.' },
    arc: { default: 2.2, min: 0.8, max: 4, about: 'How high the line climbs on its way out, in units: a low skimming cast or a high lob.' },
    loop: { default: 0.8, min: 0.4, max: 1.2, about: 'How big the loop is that turns in the line as it unrolls: small is tight, large is open.' },
    snap: { default: 0.5, min: 0.28, max: 0.9, about: 'Seconds the line takes to reach the water: a short number is a sharp flick, a long one a lazy cast.' },
    slack: { default: 0.6, min: 0, max: 1.5, about: 'How much the line sags in loose curves on the water after it lands; 0 lies it straight.' },
    splash: { default: 18, min: 0, max: 30, about: 'How many drops the lure throws up where it lands; 0 for none.' },
    ripples: { default: 3, min: 1, max: 5, about: 'How many rings spread over the water where the lure lands. Rounded to a whole number.' },
    lure: { default: 1, min: 0.5, max: 2.2, about: 'Size of the lure.' },
    thickness: { default: 0.16, min: 0.09, max: 0.32, about: 'Width of the line, in units.' },
  },
  variants: {
    lob: {
      about: 'A high, lazy lob: the line climbs steeply, takes its time and lands far out with a big loop.',
      params: { arc: 3.6, snap: 0.8, loop: 1.2, reach: 7.5 },
    },
    skim: {
      about: 'A low sidearm skim across the water: a flat quick cast with a tight loop and a short splash.',
      params: { arc: 0.9, snap: 0.3, loop: 0.45, splash: 8, ripples: 2 },
    },
    deepSea: {
      about: 'A heavy deep-sea cast: a thick line and a big lure thrown a long way, landing with a huge splash.',
      colors: ['#2fa8ff', '#0d4a8a', '#ffd27a'], params: { reach: 8.5, thickness: 0.3, lure: 1.8, splash: 30, ripples: 4, snap: 0.7 },
    },
    lava: {
      about: 'A cast into molten rock: a glowing orange line and ripples of heat.',
      colors: ['#ff7a1a', '#c1260f', '#ffd24a'], params: { slack: 0, splash: 20 },
    },
  },
  source: 'fishing/overhead-flick',
  build(fx) {
    cast(fx, false);
  },
  reduced(fx) {
    cast(fx, true);
  },
});
