import { defineEffect, fall } from '../../core/index.ts';

type Brush = Parameters<Parameters<typeof defineEffect>[0]['build']>[0];

function paint(fx: Brush, calm: boolean) {
  const { length, width, bend, flame, frost, bubble, count } = fx.p as Record<'length' | 'width' | 'bend' | 'flame' | 'frost' | 'bubble' | 'count', number>;
  const tau = 2 * Math.PI;
  const weight = width * Math.sqrt(fx.intensity);
  const shut = (u: number) => Math.max(0, 1 - 1.4 * u) ** 1.4;
  const close = { size: shut, alpha: shut };
  const travel = calm ? 0 : 3;
  const sway = calm ? 0.09 : 1;
  const span = 3.3;
  const clamp = (v: number) => Math.max(0, Math.min(v, 1));
  const spine = (d: number, u: number) => bend * Math.sin(d * 2.35 - sway * 0.52 * Math.sin(tau * u)) * Math.min(1, d * 2);
  const taper = (d: number) => clamp((span - d) / 1.35) * clamp(d * 8);

  // Each cell is an earlier beat of the same emitter. Extra cells enter and leave
  // outside the visible wake so the three beats join across the loop boundary.
  for (let i = -3; i <= 3; i++) {
    const phase = (3 - i % 3) % 3;
    const name = (['fire', 'ice', 'poison'] as const)[phase]!;
    const tint = fx.recoloured(name) ? (['primary', 'secondary', 'accent'] as const)[phase]!
      : (['bad', fx.look.solid > 0 ? 'accent' : 'primary', 'good'] as const)[phase]!;
    const start = (u: number) => i + travel * u;
    const clip = {
      tail: (u: number) => clamp(-start(u)),
      head: (u: number) => clamp(span - start(u)),
      segments: 12,
    };
    const distance = (s: number, u: number) => start(u) + s;
    const band = (u: number) => weight * clamp((start(u) + 1) * 5) * clamp((span - start(u) - 0.24) / 1.18);
    const center = (s: number, u: number): [number, number] => {
      const d = distance(s, u);
      return [-length * d / span, spine(d, u)];
    };
    fx.ribbon({
      name, dur: 2, ...clip, path: center, width: band, taper: s => 0.72 + 0.28 * Math.sin(s * Math.PI),
      color: tint, glow: 0.16, close,
    });
    fx.ribbon({
      name, dur: 2, ...clip, path: (s, u) => {
        const [x, y] = center(s, u);
        return [x, y - band(u) * 0.09 * Math.sin(Math.PI * s)];
      },
      width: u => band(u) * 0.29, taper: s => Math.sin(Math.PI * s),
      color: ['core', tint], glow: 0.48, close,
    });

    const n = Math.round(count);
    for (let j = 0; j < n; j++) {
      const a = (j + 0.4) / n;
      const root = (u: number) => start(u) + a;
      const side = j % 2 ? -1 : 1;
      const scale = (u: number) => weight * taper(root(u)) * (0.85 + 0.22 * Math.cos(j * 4.3 + tau * u) * sway);
      if (phase === 2) {
        // Hollow beads pull away from the venom and swell before they vanish.
        const radius = (u: number) => bubble * scale(u) * (0.46 + 0.09 * Math.sin(tau * u + j) * sway) * Math.min(1, 5.4 / n);
        fx.ribbon({
          name, dur: 2, segments: 14,
          head: u => root(u) > 0 && root(u) < span ? 1 : 0,
          path: (s, u) => {
            const [x, y] = center(a, u);
            const r = radius(u);
            return [x + r * Math.cos(tau * s), y + side * scale(u) * (0.45 + root(u) * 0.48) + r * Math.sin(tau * s)];
          },
          width: u => radius(u) * 0.6, color: [tint, 'core', tint, tint], glow: 0.22, close,
        });
      } else {
        const hot = phase === 0;
        const height = hot ? flame : frost;
        fx.ribbon({
          name, dur: 2, segments: 9,
          head: u => root(u) > 0 && root(u) < span ? 1 : 0,
          path: (s, u) => {
            const [x, y] = center(a, u);
            const h = scale(u) * height;
            const flick = hot ? 0.34 * Math.sin(7 * s + j + sway * Math.sin(tau * u)) * s : 0;
            return [x - h * ((hot ? 1.08 : 0.56) * s + flick), y + h * side * ((hot ? 1.46 : 1) * s - flick)];
          },
          width: u => scale(u) * (hot ? 0.94 : 0.78),
          taper: s => hot ? (1 - s) * (1 + 0.35 * Math.sin(6 * s)) : Math.min(0.55 + 1.9 * s, (1 - s) * 1.45),
          color: hot ? ['core', tint, tint] : [tint, 'core', tint], glow: 0.22, close,
        });
      }
    }
  }
  fx.sprites({
    name: 'sparks', sprite: 'spark', rate: count * 3 * fx.intensity, life: [0.28, 0.5],
    dir: Math.PI, spread: calm ? 0.12 : 0.46, speed: [length * 0.9, length * 1.4], gravity: -1.2,
    size: [0.13 * weight, 0.26 * weight], aspect: [1.4, 2.9], sizeOver: fall(0.15),
    color: ['core', 'accent', 'secondary'], glow: 0.64, close,
  });
  fx.sound('wind' as Parameters<typeof fx.sound>[0], { loop: true, volume: 0.24 });
}

export default defineEffect({
  id: 'trail.fire-ice-poison',
  title: 'Alternating fire, ice and poison trails',
  category: 'trail',
  use: 'Attach to a moving spell or runner facing forward to leave repeating bands of flame, frost and bubbling venom behind it.',
  find: {
    en: ['alternating fire ice poison trails', 'cycling elemental wake', 'flame frost venom streak', 'three element dash trail'],
    zh: ['火冰毒交替拖尾', '三元素循环尾迹', '火焰冰晶毒泡轨迹'],
  },
  events: ['dash'],
  timing: 'loop', duration: 2, release: 0.36,
  extent: 2.65, center: [-2.15, 0], extentMax: 3.55,
  kind: 'trail', objects: [],
  params: {
    length: { default: 4.3, min: 3.2, max: 5.3, about: 'Length of the wake behind the moving point.' },
    width: { default: 0.32, min: 0.22, max: 0.46, about: 'Thickness of the stream and its crests.' },
    bend: { default: 0.36, min: 0.08, max: 0.68, about: 'Height of the wave running along the wake.' },
    flame: { default: 1.24, min: 0.68, max: 1.75, about: 'Reach of each curling flame tongue.' },
    frost: { default: 1.42, min: 0.75, max: 2, about: 'Length of the pointed ice crystals.' },
    bubble: { default: 1, min: 0.65, max: 1.45, about: 'Diameter multiplier for the hollow venom bubbles.' },
    count: { default: 5, min: 3, max: 7, about: 'Number of crests or bubbles per band and the associated spark rate.' },
  },
  variants: {
    wildfire: { about: 'Long tongues of flame rake a broad, shallow wake for a charging attack.', params: { flame: 1.75, width: 0.43, bend: 0.13, count: 7 }, speed: 1.3 },
    glacier: { about: 'A slow, deeply curved trail grows oversized frost spines.', params: { frost: 2, bend: 0.66, flame: 0.72, count: 4 }, speed: 0.72 },
    viper: { about: 'A short, quick wake sheds fat venom bubbles without stray sparks.', params: { length: 3.25, bubble: 1.45, count: 3 }, speed: 1.6, parts: { sparks: { off: true } } },
  },
  build(fx) { paint(fx, false); },
  reduced(fx) { paint(fx, true); },
});
