import { defineEffect, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { floatingSpoon, spoonGlint, spoonHalo, spoonPot } from '../../shapes/floating-spoons.ts';

type Controls = 'count' | 'radius' | 'length' | 'bowl' | 'swing' | 'bob' | 'thread' | 'pots';

function arrange(fx: Fx<Controls>, calm: boolean) {
  const p = fx.p;
  const k = Math.sqrt(fx.intensity);
  const R = p.radius * k;
  const band = Math.round(p.pots) === 1;
  const n = band ? Math.min(5, Math.round(p.count)) : Math.round(p.count);
  const offset = fx.rand.range(0, TAU / n);
  const drift = calm ? 0.12 : 1;
  const close = { size: keys([0, 1], [0.14, 1.04], [0.71, 0], [1, 0]) };
  const phase = (u: number) => offset + (calm ? 0.04 * Math.sin(TAU * u) : TAU * u);

  fx.shape(spoonHalo, {
    name: 'halo', size: R / 0.78, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.79,
    p: { width: p.thread * (1 + 0.55 * fx.look.solid), phase, bloom: fx.look.solid > 0 ? 0 : 1 }, close,
  });

  for (let i = 0; i < n; i++) {
    const slot = TAU * i / n;
    const seed = fx.rand.range(0, TAU);
    const a = (u: number) => slot + phase(u);
    const sway = (u: number) => Math.sin(2 * TAU * u + seed);
    const radius = (u: number) => R * (1 + drift * p.bob * sway(u));
    const L = p.length * k;
    // At the rim the spoon comes down fast, then rebounds more slowly.
    const beat = (u: number) => (u * 4 + i / n) % 1;
    const knock = (u: number) => Math.pow(1 - beat(u), 4) + Math.pow(beat(u), 9);
    const x = R * 1.8 * ((i + 0.5) / n - 0.5);
    const pot = Math.min(0.95 * R / n, 0.55 * k);
    const lip = -0.33 * R + 0.47 * pot;
    const lift = (u: number) => drift * (1 - knock(u)) * (0.25 * R + p.bob * R);
    const tilt = (u: number) => 0.18 + p.swing * (0.38 + 0.55 * drift * (1 - knock(u)));
    const length = band ? Math.min(L, 1.9 * R / n) : L;
    if (band) {
      fx.shape(spoonPot, {
        name: 'utensils', size: pot, pos: u => [x, -0.33 * R - 0.048 * pot * knock(u) * drift],
        rot: u => 0.09 * drift * knock(u) * Math.sin(beat(u) * 24),
        color: 'primary', color2: 'secondary', color3: 'core', glow: 0.08, close,
        p: { clang: u => drift * knock(u) },
      });
    }
    fx.shape(floatingSpoon, {
      name: 'utensils', size: length * 1.22, close, glow: 0.13,
      color: 'primary', color2: 'secondary', color3: 'core',
      pos: u => band
        ? [x + 0.62 * length * Math.sin(tilt(u)), lip + 0.8 * length * Math.cos(tilt(u)) + lift(u)]
        : [radius(u) * Math.cos(a(u)), radius(u) * Math.sin(a(u))],
      rot: u => band ? Math.PI - tilt(u) : a(u) - Math.PI / 2 + p.swing * (0.68 + 0.32 * drift * sway(u)),
      p: { bowl: p.bowl, shine: u => Math.cos(3 * TAU * u + seed) * drift },
    });
    const gleam = (u: number) => band ? knock(u) : Math.pow(0.5 + 0.5 * Math.cos(3 * TAU * u + seed), 4);
    fx.shape(spoonGlint, {
      name: 'glints', color: 'accent', color2: 'core', glow: 0.85, close,
      size: u => length * (band ? 0.59 * drift * gleam(u) ** 2 : 0.1 + 0.27 * drift * gleam(u)),
      pos: u => band ? [x - 0.22 * pot, lip] : [R * 1.32 * Math.cos(a(u) + Math.PI / n), R * 1.32 * Math.sin(a(u) + Math.PI / n)],
      rot: u => 0.35 * drift * sway(u),
    });
  }
  fx.sound('sparkle', { volume: 0.44, pitch: 1.18 });
  fx.sound('whoosh', { when: 'stop', volume: 0.22, pitch: 1.35 });
}

export default defineEffect({
  id: 'arcane.floating-spoons',
  title: 'Glowing ring of floating spoons',
  category: 'arcane',
  use: 'Centre on a kitchen enchantment to levitate polished spoons around a ring of light.',
  find: {
    en: ['glowing ring of floating spoons', 'enchanted cutlery orbit', 'levitating silverware', 'magic kitchen utensils'],
    zh: ['发光的漂浮勺子环', '魔法餐具', '汤匙环绕', '悬浮银勺'],
  },
  events: ['ui.target'],
  kind: 'orbit', objects: ['utensils'], elemental: true,
  timing: 'loop', duration: 6, release: 0.5,
  extent: 1.9, extentMax: 2.45,
  params: {
    count: { default: 6, min: 3, max: 7, about: 'Number of spoons in the orbit, capped at five in the percussion row.' },
    radius: { default: 1.18, min: 0.93, max: 1.45, about: 'Radius of the orbit or half-span of the kitchen band.' },
    length: { default: 0.58, min: 0.4, max: 0.71, about: 'Half-length of each floating spoon.' },
    bowl: { default: 1, min: 0.78, max: 1.26, about: 'Width of the hollow at the end of the spoon.' },
    swing: { default: 0.5, min: 0.1, max: 0.9, about: 'Angle the handles swing away from a spoke in radians.' },
    bob: { default: 0.065, min: 0.015, max: 0.13, about: 'Distance the spoons float in and out as a share of the radius.' },
    thread: { default: 0.023, min: 0.012, max: 0.048, about: 'Thickness of the luminous orbit.' },
    pots: { default: 0, min: 0, max: 1, about: 'Choose 0 for an orbit without pots or 1 for a row striking metal pots.' },
  },
  variants: {
    kitchenBand: {
      about: 'Three flying spoons take turns striking metal pots for a kitchen concert.',
      params: { pots: 1, count: 3, length: 0.54, radius: 1.3 }, parts: { halo: { off: true } },
      colors: ['#a4cee6', '#3a5074', '#ffbf49', '#fffae2'], speed: 1.45,
    },
    teaspoons: {
      about: 'A tight halo of little golden teaspoons for a tea party spell.',
      params: { length: 0.41, count: 7, radius: 0.97, swing: 0.16 }, colors: ['#ffca52', '#aa4621', '#fff097'], scale: 0.8,
    },
    ladles: {
      about: 'Four broad, slowly rocking soup spoons guard a simmering cauldron.',
      params: { count: 4, bowl: 1.26, length: 0.71, bob: 0.12, thread: 0.041 }, speed: 0.65,
      colors: ['#91ffcb', '#21797f', '#ddff92'],
    },
  },
  build(fx) { arrange(fx, false); },
  reduced(fx) { arrange(fx, true); },
});
