import { defineEffect, ease } from '../../core/index.ts';
import { strandSand } from '../../shapes/strand-sand.ts';

const duration = 2.2;
const smooth = (t: number) => ease.smooth(Math.max(0, Math.min(1, t)));

export default defineEffect({
  id: 'ambient.plastic-strand-uncoil',
  title: 'Plastic strand unwinding on sand',
  category: 'ambient',
  use: 'Centre on a sandy patch when a loose plastic strand springs open and skims to the right.',
  find: {
    en: ['curling plastic strand unwinding sand', 'uncoil plastic filament on a beach', 'glossy plastic curl rolling across sand', 'springy nylon line unrolling'],
    zh: ['塑料丝在沙地上展开', '卷曲的塑料线松开', '尼龙线在沙滩上弹开', '塑料卷丝扬起沙粒'],
  },
  events: ['ui.confirm'], timing: 'once', duration, extent: 2.3, extentMax: 2.95,
  kind: 'sweep', objects: ['sand'],
  params: {
    length: { default: 3.45, min: 2.5, max: 4.25, about: 'Length of strand laid across the sand.' },
    radius: { default: 0.87, min: 0.64, max: 1.08, about: 'Outside radius of the starting coil.' },
    turns: { default: 1.65, min: 1.15, max: 2.05, about: 'Turns wound around the free end before release.' },
    gauge: { default: 0.17, min: 0.105, max: 0.22, about: 'Thickness of the shiny plastic strand.' },
    ripple: { default: 0.14, min: 0.045, max: 0.24, about: 'Residual bends in the unrolled length.' },
    release: { default: 0.62, min: 0.39, max: 0.72, about: 'Share of the play spent unwinding.' },
    grains: { default: 42, min: 18, max: 84, about: 'Sand grains flicked out by the turning coil.' },
    grit: { default: 1, min: 0.65, max: 1.55, about: 'Coarseness of the sand and scattered grains.' },
  },
  variants: {
    fishingLine: {
      about: 'A fine strand of sea-green line unwinds slowly on pale beach sand.',
      colors: ['#18bcaf', '#155592', '#75f5c9', '#f2fff9'], parts: { sand: { colors: ['#f6d99b', '#ae6c46', '#ffedc8'] } },
      params: { gauge: 0.11, length: 4.2, turns: 2, release: 0.71, grains: 22, grit: 0.75 },
    },
    packingStrap: {
      about: 'A short orange band snaps open in a spray of coarse grit.',
      colors: ['#ff6e18', '#782932', '#ffce34', '#fff7de'], speed: 1.22,
      params: { length: 2.7, gauge: 0.22, turns: 1.22, grains: 80, grit: 1.37, release: 0.41 },
    },
    beachLitter: {
      about: 'A wide loop of pink plastic relaxes into deep kinks on a small dune.',
      colors: ['#f34790', '#682f69', '#ffb98c', '#ffedef'], speed: 0.8,
      params: { radius: 1.07, ripple: 0.24, turns: 1.38, length: 3, grains: 28 },
    },
  },
  build(fx) {
    const { length, radius, turns, gauge, ripple, release, grains, grit } = fx.p as Record<
      'length' | 'radius' | 'turns' | 'gauge' | 'ripple' | 'release' | 'grains' | 'grit', number>;
    const k = Math.sqrt(fx.intensity);
    const phase = fx.rand.range(-0.6, 0.6);
    const calm = fx.reduced;
    const roll = (u: number) => {
      const t = smooth((u - 0.06) / release);
      return calm ? 0.38 + 0.23 * t : t;
    };
    const edge = (u: number) => 0.31 + 0.69 * roll(u);
    const swell = (u: number) => smooth(u / 0.085) * (1 - smooth((u - 0.75) / 0.155));
    const width = (u: number) => k * gauge * swell(u);
    const base = -0.48;
    const bed = (s: number) => base + ripple * Math.sin(s * 9.5 + phase) * (0.8 + 0.2 * Math.cos(s * 6));
    const left = -length * 0.55;
    const bank = (u: number) => k * smooth(u / 0.075) * (1 - smooth((u - 0.81) / 0.15));
    fx.shape(strandSand, {
      name: 'sand', dur: duration, pos: [0, k * (base - 0.12)],
      size: [u => bank(u) * (length * 0.57 + 0.34), u => bank(u) * 0.53],
      color: 'gold', color2: 'secondary', color3: 'core', glow: 0,
      p: { grain: grit, cover: u => smooth(u / 0.1) * (1 - smooth((u - 0.77) / 0.21)) },
    });
    // The tangent at the bottom of the spiral feeds directly into the laid strand.
    // Keep the laid bends in place as the point of contact moves over them.
    function point(s: number, u: number, seam: number): [number, number] {
      const front = edge(u);
      const t = roll(u);
      const off = width(u) * seam;
      if (s <= 0.38) {
        const p = front * s / 0.38;
        return [k * (left + length * p), k * bed(p) + off];
      }
      const q = (s - 0.38) / 0.62;
      const theta = Math.PI * 2 * q * (turns * (1 - t) + 0.52 * t);
      const outer = radius * (1 - 0.56 * t);
      const r = outer * (1 - (0.75 - 0.37 * t) * q);
      return [k * (left + length * front) + (r * k - off) * Math.sin(theta),
        k * (bed(front) + outer) - (r * k - off) * Math.cos(theta)];
    }
    const band = {
      dur: duration, segments: 100, glow: 0,
      alpha: (u: number) => smooth(swell(u) / 0.35),
      taper: (s: number) => 1 - 0.28 * smooth((s - 0.91) / 0.09),
    };
    fx.ribbon({ ...band, name: 'rim', path: (s, u) => point(s, u, 0), width: u => 1.32 * width(u), color: 'secondary' });
    fx.ribbon({ ...band, name: 'strand', path: (s, u) => point(s, u, 0), width,
      color: ['accent', 'accent', 'primary', 'accent', 'primary', 'accent', 'primary'] });
    fx.ribbon({ ...band, name: 'shine', path: (s, u) => point(s, u, 0.21), width: u => width(u) * 0.23,
      color: ['primary', 'core', 'accent', 'core', 'primary', 'core', 'accent', 'core'], glow: 0.08 });
    for (let i = 0; i < 7; i++) {
      const u = 0.06 + release * (i + 1) / 8;
      const p = edge(u);
      const speed = k * (calm ? 0.4 : 1);
      fx.sprites({ name: 'spray', at: u * duration, count: Math.round(fx.intensity * grains / 7),
        from: { shape: 'point', at: [k * (left + length * p), k * bed(p)] },
        sprite: 'mote', dir: 2.15, spread: 2.1, speed: [0.95 * speed, 2.9 * speed], drag: 1.8, gravity: 9 * speed,
        size: [0.032 * grit * k, 0.073 * grit * k], sizeOver: v => 1 - v * v, life: [0.19, 0.4],
        color: ['core', 'accent', 'secondary'], glow: 0 });
    }
    fx.sound('whoosh', { at: duration * (0.06 + 0.28 * release), volume: 0.22 });
  },
});
