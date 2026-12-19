import { defineEffect, ease, keys } from '../../core/index.ts';
import { billow } from '../../shapes/matter.ts';

const smooth = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};

export default defineEffect({
  id: 'ice.mist-strands', title: 'Frosty mist tearing into strands', category: 'ice',
  use: 'Place at the centre of a cold fog bank as a crosswind pulls it apart after a frost spell.',
  find: {
    en: ['frosty mist tearing into strands', 'icy fog pulled apart', 'shredded cold vapour', 'frost wisps', 'wind shearing mist'],
    zh: ['冰雾撕成细丝', '寒雾散开', '冷风撕裂雾气', '丝状冻雾', '霜雾飘散'],
  },
  kind: 'vapour', objects: [], elemental: true, events: ['hit.heavy'],
  timing: 'once', duration: 1.8, extent: 2.65, extentMax: 3.55,
  params: {
    radius: { default: 1, min: 0.72, max: 1.25, about: 'Size of the bank before it splits.' },
    count: { default: 6, min: 3, max: 8, about: 'Number of vapour strands pulled from the bank.' },
    reach: { default: 2.35, min: 1.6, max: 3.1, about: 'Distance the longest wisps stretch to either side.' },
    spread: { default: 0.86, min: 0.42, max: 1.32, about: 'Vertical separation of the outer wisps from the middle.' },
    curl: { default: 0.18, min: 0.06, max: 0.31, about: 'Height of the eddies running down each thread.' },
    width: { default: 0.19, min: 0.12, max: 0.29, about: 'Thickness of a newly pulled strand.' },
    split: { default: 0.43, min: 0.29, max: 0.56, about: 'Fraction of the play at which the first threads snap.' },
    flecks: { default: 23, min: 8, max: 38, about: 'Ice crystals shaken free as the mist parts.' },
  },
  variants: {
    whiteout: { about: 'A thick, slow drift peels into broad curling sheets.', speed: 0.78, params: { radius: 1.24, width: 0.28, count: 8, split: 0.53, curl: 0.28 } },
    knifeWind: { about: 'A narrow gust cuts the bank into long fine streaks.', speed: 1.35, params: { spread: 0.43, reach: 3, curl: 0.07, split: 0.3, width: 0.13 } },
    highPass: { about: 'A small isolated patch frays into three widely separated tufts.', scale: 0.76, params: { count: 3, radius: 0.78, spread: 1.18, reach: 1.75, flecks: 9 } },
  },
  build(fx) {
    const { radius, count, reach, spread, curl, width, split, flecks } = fx.p as Record<
      'radius' | 'count' | 'reach' | 'spread' | 'curl' | 'width' | 'split' | 'flecks', number>;
    const k = Math.sqrt(fx.intensity);
    const motion = fx.reduced ? 0.46 : 1;
    const flat = fx.look.solid > 0;
    const life = 1.8;
    const swell = keys([0, 0.28], [0.21, 1], [0.55, 0.92], [0.8, 0.55], [1, 0]);
    // The middle evaporates first. The two shoulders feed the withdrawing ends.
    for (const i of [0, -1, 1, -2, 2]) {
      const side = i / 2;
      const r = k * radius * (1.22 - 0.48 * Math.abs(side));
      const h = fx.rand.range(-0.3, 0.3);
      const drift = fx.rand.range(0.5, 0.84) * motion;
      fx.shape(billow, {
        name: 'bank', at: Math.abs(i) * 0.048, dur: life * (split + 0.12 + 0.06 * Math.abs(i)),
        pos: u => [side * k * (radius * 0.95 + drift * u * u), r * (h + 0.08 * Math.sin(4 * u + i))],
        size: [u => r * (1.13 + u * 0.46) * swell(u), u => r * 0.92 * swell(u)],
        color: 'secondary', color2: i === 0 ? 'accent' : 'primary', color3: 'core',
        p: { age: u => 0.07 + 0.92 * u * u, light: u => 0.85 * (1 - u) },
        alpha: u => (flat ? 1 : 0.77) * smooth(u * 6) * smooth((1 - u) * 2.5), glow: 0.08,
      });
    }

    const n = Math.round(count);
    for (let i = 0; i < n; i++) {
      const lane = 2 * i / (n - 1) - 1;
      const phase = fx.rand.range(0, Math.PI * 2);
      const fray = fx.rand.range(0.34, 0.66);
      const tear = split + fx.rand.range(-0.075, 0.12);
      const length = reach * fx.rand.range(0.77, 1.04);
      const drift = fx.rand.range(-0.16, 0.16);
      const weight = width * fx.rand.range(0.72, 1.18);
      const roll = fx.rand.range(4.6, 8.5);
      const pull = (u: number) => smooth((u - 0.04) / (tear + 0.16));
      const gap = (u: number) => smooth((u - tear) / (1 - tear));
      // Both torn ends sample the same moving curve, so there is no jump at the break.
      const path = (s: number, u: number): [number, number] => {
        const x = 2 * s - 1;
        const tension = pull(u);
        const wave = roll * s + phase - motion * u * 4;
        const span = 0.64 * radius + (length - 0.64 * radius) * tension * (0.5 + 0.5 * motion);
        const separation = 0.24 * radius + (spread - 0.24 * radius) * tension * (0.64 + 0.36 * motion);
        const bend = curl * (Math.sin(wave) + 0.3 * Math.sin(2.3 * wave + phase));
        return [k * (x * span + drift * tension), k * (lane * separation * (0.74 + 0.26 * x * x) + bend + 0.12 * x)];
      };
      const thickness = (u: number) => k * weight * smooth((u - 0.04) * 5) * (1 - 0.24 * pull(u)) * smooth((0.97 - u) * 3.35);
      for (const right of [false, true]) {
        const head = (u: number) => right ? 1 : fray * (1 - gap(u));
        const tail = (u: number) => right ? fray + (1 - fray) * gap(u) : 0;
        const taper = (s: number) => Math.pow(Math.max(0, Math.sin(Math.PI * s)), 0.8) *
          (0.91 + 0.18 * Math.sin(9 * s + phase) + 0.07 * Math.sin(17 * s - phase));
        const thread = { dur: life * 0.92, segments: 12, path, head, tail, taper };
        fx.ribbon({ ...thread, name: 'wisps', width: u => thickness(u) * (flat ? 1.38 : 2.25),
          color: i % 2 ? ['secondary', 'accent', 'secondary'] : ['secondary', 'primary', 'secondary'],
          alpha: flat ? 1 : u => 0.42 * (1 - gap(u)), glow: 0.05 });
        fx.ribbon({ ...thread, name: 'filaments', width: u => thickness(u) * (flat ? 0.51 : 0.72),
          color: i % 2 ? ['primary', 'core', 'accent'] : ['accent', 'primary', 'core'],
          alpha: flat ? 1 : u => 0.72 * (1 - gap(u)), glow: 0.26 });
      }
    }
    for (const side of [-1, 1]) {
      fx.sprites({ name: 'rime', sprite: 'flare', at: life * (split - 0.12), emit: 0.22,
        count: Math.ceil(flecks * fx.intensity / 2), from: { shape: 'disc', r: 0.58 * radius * k },
        dir: side < 0 ? Math.PI : 0, spread: 1.35, speed: [0.7 * motion * k, 2.9 * motion * k],
        gravity: 0.64, drag: 1.45, life: [0.38, 0.71], size: [0.05 * k, 0.115 * k],
        sizeOver: u => smooth(5 * u) * ease.outCubic(1 - u), color: ['core', 'accent', 'primary'], glow: 0.55 });
    }
    fx.sound('whoosh', { at: 0.08, volume: 0.29, pitch: 0.82 });
  },
});
