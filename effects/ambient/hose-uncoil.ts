import { defineEffect } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/types.ts';

const turn = Math.PI * 2;
const smooth = (v: number) => {
  const t = Math.max(0, Math.min(1, v));
  return t * t * (3 - 2 * t);
};

function build(calm: boolean) {
  return (fx: Fx) => {
    const { radius, loops, bore, reach, bend, pull, fitting, grit } = fx.p as Record<
      'radius' | 'loops' | 'bore' | 'reach' | 'bend' | 'pull' | 'fitting' | 'grit', number>;
    const phase = fx.rand.angle();
    const skew = fx.rand.range(-0.17, 0.17);
    const gauge = bore * Math.sqrt(fx.intensity);
    const show = (u: number) => smooth(u / 0.09) * smooth((0.92 - u) / 0.16);
    const travel = (u: number) => smooth((u - 0.07) / pull);
    const paid = (u: number) => calm ? 0.48 + 0.4 * travel(u) : travel(u);
    const start = -1.12;
    const base = -radius * 0.64;
    // The exit tangent stays horizontal. Each turn pays out from the inside
    // of the shrinking spiral, leaving the leading length free to snake.
    const free = (t: number, u: number): Vec2 => {
      const p = paid(u);
      const flex = calm ? 0 : 4 * p * (1 - p) * Math.sin(turn * (t - p) + phase);
      const wave = Math.sin(Math.PI * t) ** 2 * (1 + 0.42 * Math.sin(turn * t + skew));
      return [start + (0.62 + reach * p) * t,
        base + p * (bend * (wave + 0.34 * flex * t) + (0.38 + skew) * smooth(t))];
    };
    const path = (s: number, u: number): Vec2 => {
      const left = 1 - 0.84 * paid(u);
      const split = 0.75 * left;
      if (s >= split) return free((s - split) / (1 - split), u);
      const a = (s - split) * loops * turn / 0.75;
      const outer = radius * (0.34 + 0.66 * left);
      const r = outer - radius * 0.66 * (split - s) / 0.75;
      return [start + r * Math.sin(a), base + outer - r * Math.cos(a)];
    };
    const flat = () => 1;
    const ground = { space: 'ground', glow: 0, taper: flat, head: 1, tail: 0,
      alpha: (u: number) => smooth((0.92 - u) / 0.07) } as const;
    // Two broken expansion joints with small flecks of exposed aggregate.
    fx.ribbon({ ...ground, name: 'concrete', color: 'secondary', segments: 10,
      path: s => [-2.34 + 4.64 * s, -0.32 + 0.34 * s + 0.03 * Math.sin(15 * s)],
      taper: s => Math.min(1, 6 * s, 6 * (1 - s)), width: u => gauge * 0.25 * show(u) });
    for (const x of [-1.72, 1.22]) {
      for (const side of [-1, 1]) {
        const j = fx.rand.range(-0.12, 0.12);
        fx.ribbon({ ...ground, name: 'concrete', color: 'secondary', segments: 6,
          path: s => [x + side * 0.27 * s + j * Math.max(0, s - 0.63), -0.15 + x * 0.073 + side * radius * s * 1.3],
          taper: s => 1 - s * s, width: u => gauge * 0.28 * show(u) });
      }
    }
    for (let i = 0; i < Math.round(grit); i++) {
      const x = fx.rand.range(-2.05, 2.05);
      const y = fx.rand.range(-1.25, 1.24);
      const chip = fx.rand.range(0.035, 0.11);
      fx.ribbon({ ...ground, name: 'concrete', color: i % 3 ? 'secondary' : 'accent', segments: 2,
        path: s => [x + s * chip, y + s * chip * skew], taper: s => 1 - s * 0.7,
        width: u => chip * 0.63 * show(u) });
    }
    const tube = { ...ground, segments: 80, path };
    fx.ribbon({ ...tube, name: 'contact', color: 'dark', width: u => 1.2 * gauge * show(u),
      path: (s, u) => {
        const [x, y] = path(s, u);
        const offset = gauge * show(u);
        return [x + offset * 0.12, y - offset * 0.25];
      } });
    fx.ribbon({ ...tube, name: 'hose', color: 'secondary', width: u => gauge * 1.13 * show(u) });
    fx.ribbon({ ...tube, name: 'hose', color: 'primary', width: u => gauge * 0.81 * show(u) });
    fx.ribbon({ ...tube, name: 'stripe', color: 'accent', width: u => gauge * 0.48 * show(u) });
    // The short ferrule rides the actual tangent, including during the whip.
    const tip = (d: number, u: number): Vec2 => {
      const [x, y] = free(1, u);
      const [px, py] = free(0.98, u);
      const angle = Math.atan2(y - py, x - px);
      const len = fitting * show(u) * d;
      return [x + len * Math.cos(angle), y + len * Math.sin(angle)];
    };
    const sleeve = (a: number, b: number, w: number, color: 'secondary' | 'accent' | 'core') =>
      fx.ribbon({ ...ground, name: 'coupling', segments: 3, color,
        path: (s, u) => tip(a + s * (b - a), u), width: u => gauge * w * show(u) });
    sleeve(-0.24, 1, 1.48, 'secondary');
    sleeve(-0.18, 0.93, 1.05, 'accent');
    sleeve(0.12, 0.49, 0.46, 'core');
    sleeve(-0.14, 0.03, 1.65, 'core');
    sleeve(0.59, 0.7, 1.54, 'secondary');
    sleeve(0.77, 0.91, 1.64, 'core');
    for (const f of [0.31, 0.57, 0.82]) {
      const u = 0.07 + pull * f;
      fx.sprites({ name: 'scuffs', space: 'ground', at: u * fx.duration, sprite: 'shard',
        from: { shape: 'point', at: free(1, u) }, count: Math.ceil(grit * 0.38 * fx.intensity),
        dir: Math.PI, spread: 1.3, speed: [0.48, calm ? 0.78 : 1.7], drag: 3,
        life: [0.15, 0.34], size: [0.036, 0.073], sizeOver: t => 1 - t * t,
        color: ['core', 'accent', 'secondary'], glow: 0 });
    }
    fx.sound('hit', { at: (0.07 + pull) * fx.duration, volume: 0.24, pitch: 1.28 });
  };
}

export default defineEffect({
  id: 'ambient.hose-uncoil', title: 'Hose uncoiling on concrete', category: 'ambient',
  use: 'Place at the middle of a paved run when a hose is pulled out of its coil toward the right.',
  find: {
    en: ['uncoiling hose across concrete', 'garden hose unwinding', 'drag rubber tubing', 'hose coupling skidding on pavement'],
    zh: ['水管在混凝土地面上展开', '拉开盘绕的软管', '花园水管', '拖动橡胶软管'],
  },
  kind: 'cord', objects: ['concrete'], events: ['item.drop'], timing: 'once',
  duration: 1.8, extent: 2.65, extentMax: 3.25,
  params: {
    radius: { default: 1.07, min: 0.84, max: 1.32, about: 'Outer radius of the hose on the ground.' },
    loops: { default: 2.35, min: 1.35, max: 2.8, about: 'Number of turns stored in the coil.' },
    bore: { default: 0.195, min: 0.14, max: 0.24, about: 'Thickness of the tubing and its metal collar.' },
    reach: { default: 2.48, min: 1.65, max: 3.02, about: 'Distance the coupling slides as the hose pays out.' },
    bend: { default: 0.92, min: 0.35, max: 1.32, about: 'Height of the last bend left in the rubber.' },
    pull: { default: 0.61, min: 0.44, max: 0.7, about: 'Share of the play spent pulling the hose straight.' },
    fitting: { default: 0.42, min: 0.28, max: 0.54, about: 'Length of the ribbed coupling on the free end.' },
    grit: { default: 12, min: 6, max: 20, about: 'Amount of loose aggregate and kicked-up grit.' },
  },
  variants: {
    garden: { about: 'A slim green garden hose snakes across a patio with a brass fitting.',
      colors: ['#27a059', '#12493e', '#a2db58', '#ffd979'], params: { bore: 0.15, bend: 1.23, loops: 2.7 },
      parts: { coupling: { colors: ['#ae6627', '#eab24d', '#fff1b9'] } } },
    fireLine: { about: 'A thick red line pulls taut in a hurry and scrapes up loose grit.',
      colors: ['#f2402e', '#752031', '#ffb963', '#fff2cf'], params: { pull: 0.46, bore: 0.24, loops: 1.6, reach: 2.86, bend: 0.42, grit: 19 } },
    workshop: { about: 'A tightly wound yellow air line unrolls a short distance on a clean shop floor.',
      colors: ['#ffbf22', '#58382d', '#ffe89d'], params: { radius: 0.87, reach: 1.75, pull: 0.69, fitting: 0.3 },
      parts: { scuffs: { off: true }, concrete: { off: true } } },
  },
  build: build(false), reduced: build(true),
});
