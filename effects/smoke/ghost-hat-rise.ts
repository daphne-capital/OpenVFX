import { defineEffect, ease, type Fx, type Vec2 } from '../../core/index.ts';
import { phantomTopHat } from '../../shapes/phantom-top-hat.ts';

const params = {
  count: { default: 3, min: 1, max: 5, about: 'Number of top hats in the procession.' },
  radius: { default: 0.82, min: 0.56, max: 1.02, about: 'Half-width of the leading apparition before the brim rolls in.' },
  height: { default: 3.15, min: 2.1, max: 4, about: 'Height gained by the leading hat as it fades.' },
  spread: { default: 1.21, min: 0.84, max: 1.58, about: 'Sideways reach of the pair flanking the leading hat.' },
  crown: { default: 0.8, min: 0.58, max: 0.96, about: 'Height of the crown relative to the brim radius.' },
  delay: { default: 0.69, min: 0.38, max: 0.92, about: 'Seconds between the first and last apparitions.' },
  sway: { default: 0.17, min: 0.04, max: 0.31, about: 'Sideways drift and tilt of each bobbing hat.' },
  veil: { default: 1.18, min: 0.64, max: 1.6, about: 'Length of the smoke curls in hat radii.' },
  motes: { default: 23, min: 6, max: 42, about: 'Number of flecks lofted through the gaps.' },
};

function build(fx: Fx<keyof typeof params>) {
  const { count, radius, height, spread, crown, delay, sway, veil, motes } = fx.p as Record<keyof typeof params, number>;
  const calm = fx.reduced;
  const scale = Math.sqrt(fx.intensity);
  const total = Math.round(count);
  const sign = fx.rand.sign();
  const drift = sway * (calm ? 0.16 : 1);
  const rise = height * fx.look.gravity * (calm ? 0.32 : 1);
  const wind = Math.tanh(fx.look.wind / 12) * 0.65;
  const base = calm ? 0.91 : 0.16;
  const dur = fx.duration - (total > 1 ? delay : 0) - 0.08;

  fx.sprites({
    name: 'stardust', count: motes * fx.intensity, emit: 1.16, life: [0.72, 1.34], sprite: 'mote',
    from: { shape: 'box', w: 1.85 * spread, h: 0.45, at: [0, base + 0.16] },
    speed: [0.12, 0.42], gravity: calm ? -0.38 : -0.94 * height, drag: 0.32,
    size: [0.05, 0.095], sizeOver: u => Math.sin(Math.PI * u),
    color: ['secondary', 'accent', 'core'], glow: 0.8,
  });

  for (let i = 0; i < total; i++) {
    const lane = i === 0 ? 0 : (i % 2 ? sign : -sign) * (i < 3 ? 1 : 0.38);
    const at = i * delay / Math.max(1, total - 1);
    const r = radius * scale * (i ? fx.rand.range(0.68, 0.82) : 1);
    const phase = fx.rand.angle();
    const lean = fx.rand.range(-0.12, 0.12) + lane * 0.18;
    const reach = i === 0 ? 1 : i < 3 ? fx.rand.range(0.78, 0.91) : fx.rand.range(0.58, 0.69);
    const angle = (u: number) => lean + drift * Math.sin(phase + 5.3 * u);
    const envelope = (u: number) => ease.outCubic(Math.min(1, u / 0.24)) * ease.smooth(Math.min(1, (1 - u) / 0.34));
    const size = (u: number) => r * envelope(u) * (0.91 + 0.13 * Math.sin(3.8 * u));
    const pos = (u: number): Vec2 => [
      lane * spread * (0.64 + 0.36 * ease.outCubic(u)) + drift * Math.sin(phase + 6.2 * u) + wind * u * u,
      base + rise * reach * (u + 0.36 * u * (1 - u)) + drift * 0.37 * Math.cos(phase + 7 * u),
    ];

    // Two tapering folds share the brim's local frame, even as the hat rocks.
    for (const side of [-1, 1]) {
      fx.ribbon({
        name: 'wisps', at, dur, segments: 22, color: ['secondary', 'primary', 'accent'],
        width: u => size(u) * (side < 0 ? 0.43 : 0.27), taper: s => s * (1.3 - 0.3 * s),
        alpha: fx.look.solid ? 1 : 0.58, glow: 0.52,
        path: (s, u) => {
          const [x, y] = pos(u);
          const a = angle(u), t = 1 - s, m = size(u);
          const wave = Math.sin(phase + 6 * t - u * (calm ? 1 : 8));
          const localX = side * (0.28 - 0.20 * t) + Math.sin(t * 2.4) * wave * 0.26;
          const localY = -0.27 - t * veil * (side < 0 ? 1 : 0.72);
          return [x + m * (localX * Math.cos(a) - localY * Math.sin(a)),
            y + m * (localY * Math.cos(a) + localX * Math.sin(a))];
        },
      });
    }
    fx.shape(phantomTopHat, {
      name: 'hats', at, dur, pos, size: u => 1.22 * size(u), rot: angle, color: 'primary', color2: 'secondary', color3: 'accent',
      glow: 0.42, alpha: fx.look.solid ? 1 : u => 0.95 * envelope(u),
      p: { crown, shimmer: u => 0.08 * Math.sin(phase + u * (calm ? 1 : 5)) },
    });
  }
  fx.sound('sweep', { at: 0.04, volume: 0.35, pitch: 0.76 });
  fx.sound('sparkle', { at: delay, volume: 0.23, pitch: 1.14 });
}

export default defineEffect({
  id: 'smoke.ghost-hat-rise', title: 'Rising ghost hats', category: 'smoke',
  use: 'Play at the feet of a vanishing magician to send spectral top hats drifting up through the air.',
  find: {
    en: ['ghostly hat shapes rising', 'floating phantom top hats', 'spectral hats drifting upward', 'haunted magician hat smoke'],
    zh: ['幽灵礼帽升起', '漂浮的魔术帽', '烟雾幻影高顶帽'],
  },
  events: ['spell.cast', 'teleport.out'], timing: 'once', duration: 2.65,
  center: [0, 1.36], extent: 2.46, extentMax: 3.28, elemental: true,
  kind: 'vapour', objects: ['hats'], params,
  variants: {
    solo: { about: 'One tall hat rises slowly with a long veil for a quiet disappearance.',
      speed: 0.78, params: { count: 1, radius: 1, crown: 0.95, veil: 1.55, motes: 9 } },
    parade: { about: 'Five small hats fan out quickly for a lively stage exit.',
      speed: 1.26, params: { count: 5, radius: 0.62, spread: 1.5, delay: 0.9, motes: 37 } },
    moonlit: { about: 'Low silver-blue hats sway in a broad arc for a nocturnal spell.',
      colors: ['#a1eaff', '#5348ad', '#e6faff'], params: { crown: 0.6, sway: 0.3, height: 2.4, delay: 0.4 } },
  },
  build, reduced: build,
});
