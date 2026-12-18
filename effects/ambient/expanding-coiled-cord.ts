import { clamp01, defineEffect } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';

const smooth = (x: number) => {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
};

function cord(fx: Fx, calm: boolean) {
  const p = fx.p;
  const turns = Math.round(p.coilTurns!);
  const k = Math.sqrt(fx.intensity);
  const tilt = (fx.rand.next() - 0.5) * 0.16;
  const lean = 0.48 + fx.rand.next() * 0.09;
  const open = (u: number) => {
    const t = smooth((u - 0.04) / p.unfold!);
    return calm ? 0.62 + 0.26 * t : t;
  };
  // Cross the subpixel part of the exit quickly rather than lingering as scattered dots.
  const width = (u: number) => k * p.thickness! * smooth(u / 0.11) * Math.sqrt(smooth((1 - u) / 0.18));
  // A thick jacket limits how closely adjacent turns can pack together.
  const packing = smooth((turns * p.thickness! / p.length! - 0.25) / 0.35);
  const span = (u: number) => p.length! * (1 - p.slack! * (1 - 0.48 * packing) * (1 - open(u)));
  const radius = (u: number) => p.radius! * (0.86 + 0.14 * open(u));
  const place = (x: number, y: number): Vec2 => [k * (x - tilt * y), k * (y + tilt * x)];
  const band = { dur: fx.duration * 0.925, head: 1, tail: 0, taper: () => 1, glow: 0 };

  // Split each turn at its two tangencies so the near strand crosses over the far strand.
  for (const near of [false, true]) {
    for (let i = 0; i < turns; i++) {
      const path = (s: number, u: number): Vec2 => {
        const a = (s + (near ? 0 : 1)) * Math.PI;
        const t = (i + a / (2 * Math.PI)) / turns;
        const r = radius(u);
        const reach = span(u);
        const depth = Math.max(lean * r, 0.4 * reach / turns);
        const x = (t - 0.5) * reach + depth * Math.sin(a);
        const sag = p.sag! * 4 * t * (1 - t) * (1 - 0.75 * open(u));
        return place(x, r * Math.cos(a) - sag);
      };
      fx.ribbon({
        ...band, name: 'jacket', path, segments: 12, width,
        color: near ? ['accent', 'primary', 'primary', 'secondary'] : ['secondary', 'secondary', 'secondary', 'accent'],
      });
      fx.ribbon({
        ...band, name: 'stripe', path, segments: 12, width: u => width(u) * p.stripe!,
        color: near ? ['primary', 'core', 'accent', 'accent'] : ['accent', 'primary', 'secondary', 'primary'],
      });
    }
  }

  for (const side of [-1, 1]) {
    const path = (s: number, u: number): Vec2 => place(
      side * (span(u) * 0.5 + p.lead! * s), radius(u) * (1 - 0.7 * smooth(s)),
    );
    fx.ribbon({ ...band, name: 'leads', path, segments: 16, width, color: ['accent', 'primary', 'secondary'] });
    fx.ribbon({ ...band, name: 'leads', path, segments: 16, width: u => width(u) * p.stripe!, color: ['primary', 'core', 'accent'] });
    fx.ribbon({
      ...band, name: 'leads', path, segments: 8, tail: 0.68, width: u => width(u) * 1.6,
      color: 'secondary', taper: s => 0.85 + 0.15 * smooth((s - 0.68) / 0.16),
    });
    fx.ribbon({
      ...band, name: 'leads', path, segments: 4, tail: 0.78, head: 0.88,
      width: u => width(u) * 1.62, color: 'accent',
    });
  }
  fx.sound('sweep', { at: fx.duration * 0.08, volume: 0.16, pitch: 0.72 });
}

export default defineEffect({
  id: 'ambient.expanding-coiled-cord',
  title: 'Coiled cord gently expanding',
  category: 'ambient',
  use: 'Center on a spring cable as its ends draw apart and the tight turns ease open.',
  find: {
    en: ['coiled cord gently expanding', 'stretching telephone cable', 'elastic helix opening', 'curly wire extending', 'spring cord release'],
    zh: ['卷曲的电线缓缓伸展', '弹簧线拉长', '螺旋软线展开', '电话线伸缩'],
  },
  kind: 'cord', objects: [], events: ['charge.release'],
  timing: 'once', duration: 2.4, extent: 2.05, extentMax: 2.65,
  params: {
    coilTurns: { default: 5, min: 3, max: 7, about: 'Number of full turns between the leads.' },
    length: { default: 2.65, min: 2.2, max: 3.45, about: 'Length of the helix after the pull.' },
    radius: { default: 0.64, min: 0.47, max: 0.84, about: 'Radius of each open loop.' },
    thickness: { default: 0.135, min: 0.09, max: 0.18, about: 'Diameter of the insulated cord.' },
    slack: { default: 0.48, min: 0.25, max: 0.58, about: 'Fraction of the span held back at the start.' },
    sag: { default: 0.21, min: 0.04, max: 0.42, about: 'Initial dip at the middle of the relaxed cord.' },
    unfold: { default: 0.68, min: 0.4, max: 0.78, about: 'Share of the play spent easing the turns apart.' },
    stripe: { default: 0.32, min: 0.18, max: 0.52, about: 'Width of the reflective stripe relative to the jacket.' },
    lead: { default: 0.54, min: 0.38, max: 0.74, about: 'Reach of the two free ends including their cuffs.' },
  },
  variants: {
    handset: { about: 'A fine, densely wound cable for a handset being lifted.', colors: ['#5385c6', '#273468', '#79deda'], params: { coilTurns: 7, thickness: 0.1, radius: 0.48, length: 3.3 } },
    bungee: { about: 'A heavy three-turn safety cord easing out of a deep sag.', colors: ['#ff9332', '#ac3625', '#ffdf63'], params: { coilTurns: 3, thickness: 0.18, radius: 0.82, sag: 0.4, stripe: 0.46 } },
    slowPull: { about: 'A long, slow pull on a loose coil with extended leads.', speed: 0.68, params: { lead: 0.74, length: 3.4, unfold: 0.77, coilTurns: 4, slack: 0.56 } },
  },
  build(fx) { cord(fx, false); },
  reduced(fx) { cord(fx, true); },
});
