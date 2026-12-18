import { defineEffect } from '../../core/index.ts';

type Builder = Parameters<Parameters<typeof defineEffect>[0]['build']>[0];
const duration = 1.6;

function weave(fx: Builder, calm: boolean) {
  const { span, height, crossing, thickness, tension, knot, stagger } = fx.p as Record<'span' | 'height' | 'crossing' | 'thickness' | 'tension' | 'knot' | 'stagger', number>;
  const count = Math.round(fx.p.peaks!);
  const pitch = span / (count - 1 + 2 * crossing);
  const weight = Math.sqrt(fx.intensity);
  const cord = thickness * weight * (1 + 0.25 * fx.look.solid);
  const smooth = (v: number) => {
    const t = Math.min(1, Math.max(0, v));
    return t * t * (3 - 2 * t);
  };

  for (let i = 0; i < count; i++) {
    const index = i - (count - 1) / 2;
    const x = index * pitch;
    const rank = (Math.abs(index) - (count % 2 ? 0 : 0.5)) / Math.max(1, Math.floor((count - 1) / 2));
    const rise = height * (1 - 0.29 * rank + fx.rand.range(-0.04, 0.04));
    const base = -height * 0.43;
    const delay = calm ? 0 : rank * stagger;
    const pull = (u: number) => smooth((u - delay) / tension);
    const release = (u: number) => smooth((u - 0.69 + delay * 0.38) / 0.25);
    const unthread = (u: number) => calm ? smooth((release(u) - 0.8) / 0.2) : smooth((release(u) - 0.22) / 0.72);
    const strength = (u: number) => smooth((u - delay) / 0.12) * (1 - release(u) ** 2);
    const lift = (u: number) => {
      if (calm) return 1;
      const t = Math.max(0, (u - delay) / tension - 0.65);
      const pluck = 0.14 * Math.sin(9 * t) * Math.exp(-2.8 * t);
      return (0.12 + 0.88 * pull(u) + pluck) * (1 - 0.86 * release(u));
    };
    const peak = (u: number) => base + rise * lift(u);

    // Each pair shares a tip. Its feet run past the next pair's feet, making an X.
    for (const side of [-1, 1]) {
      const foot = side * pitch * crossing;
      const path = (s: number, u: number, inner: boolean): [number, number] => {
        const bend = calm ? 0 : Math.sin(Math.PI * s) * (1 - pull(u)) * 0.13;
        return [x + foot * ((1 - s) * (inner ? 0.66 : 1) + bend), base + s * (peak(u) - base)];
      };
      fx.ribbon({
        name: 'filaments', dur: duration, segments: 10, tail: unthread, path: (s, u) => path(s, u, true),
        width: u => cord * 0.69 * strength(u),
        taper: s => 1 - 0.38 * s, color: ['secondary', 'accent', 'primary'], glow: 0.45,
      });
      fx.ribbon({
        name: side < 0 ? 'upstroke' : 'downstroke', dur: duration,
        segments: 10, tail: unthread, path: (s, u) => path(s, u, false),
        width: u => cord * strength(u),
        taper: s => 0.86 + 0.5 * Math.exp(-s * 20),
        color: side < 0 ? ['secondary', 'primary', 'core'] : ['accent', 'accent', 'primary'], glow: 0.6,
      });
    }

    const radius = (u: number) => knot * weight * strength(u) * (1 + (calm ? 0 : 0.48 * Math.sin(Math.PI * pull(u))));
    fx.ribbon({
      name: 'knots', dur: duration, segments: 4,
      tail: u => 0.5 * release(u), head: u => 1 - 0.5 * release(u),
      path: (s, u) => [x, peak(u) + (2 * s - 1) * radius(u) * 1.35],
      width: u => radius(u) * 2, taper: s => 1 - Math.abs(2 * s - 1),
      color: ['primary', 'core', 'accent'], glow: 0.75,
    });
  }
  fx.sound('chime' as Parameters<typeof fx.sound>[0]);
}

export default defineEffect({
  id: 'light.crossed-string-peaks',
  title: 'Crossed string peaks',
  category: 'light',
  use: 'Center on a heavy strike to pull a fan of crossed light strings into sharp peaks and let them slacken.',
  find: {
    en: ['crossed strings forming peaks', 'crisscross threads', 'string art mountains', 'interlaced triangular cords', 'cat’s cradle of light'],
    zh: ['交叉的弦形成山峰', '交错光线', '三角形弦线', '编织光索', '翻花绳'],
  },
  events: ['hit.heavy'],
  timing: 'once', duration, extent: 2.15, extentMax: 2.75,
  kind: 'cord', objects: [], elemental: true,
  params: {
    peaks: { default: 3, min: 2, max: 5, about: 'Number of pointed loops in the weave.' },
    span: { default: 3.8, min: 2.7, max: 4.9, about: 'Distance between the two outermost string ends.' },
    height: { default: 2.2, min: 1.3, max: 3.1, about: 'Height of the tallest stretched string above its feet.' },
    crossing: { default: 0.94, min: 0.7, max: 1.22, about: 'How many peak spacings each string reaches sideways.' },
    thickness: { default: 0.115, min: 0.075, max: 0.16, about: 'Width of the main threads.' },
    tension: { default: 0.27, min: 0.16, max: 0.42, about: 'Fraction of the play the strings take to pull taut.' },
    knot: { default: 0.118, min: 0.065, max: 0.19, about: 'Half-width of each diamond knot.' },
    stagger: { default: 0.11, min: 0.02, max: 0.19, about: 'Fraction of the play between the center and outer pulls.' },
  },
  variants: {
    twin: { about: 'Two tall, thick loops catch a heavy double strike.', params: { peaks: 2, height: 3, span: 3.2, thickness: 0.11, knot: 0.17 } },
    lace: { about: 'Five low, fine points spread across a wide opening.', params: { peaks: 5, height: 1.4, span: 4.8, thickness: 0.08, knot: 0.08 }, colors: ['#f295cc', '#9850d6', '#ffcf7d'] },
    harp: { about: 'Long golden strings rise slowly from the center out for a resonant chord.', params: { peaks: 4, height: 2.8, tension: 0.4, stagger: 0.18, crossing: 0.74 }, speed: 0.76, colors: ['#ffc148', '#d3773f', '#fff395'] },
  },
  build(fx) { weave(fx, false); },
  reduced(fx) { weave(fx, true); },
});
