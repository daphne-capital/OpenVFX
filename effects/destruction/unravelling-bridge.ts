import { defineEffect, fall } from '../../core/index.ts';

const duration = 2.4;
function smooth(t: number) {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
}

type Builder = Parameters<Parameters<typeof defineEffect>[0]['build']>[0];
type Point = [number, number];

function bridge(fx: Builder, calm: boolean) {
  const { span, sag, height, strands, gauge, curl, snap, scatter } = fx.p as Record<
    'span' | 'sag' | 'height' | 'strands' | 'gauge' | 'curl' | 'snap' | 'scatter', number
  >;
  const n = Math.round(strands);
  const k = Math.sqrt(fx.intensity);
  const weight = gauge * (1 + 0.24 * fx.look.solid) * k;
  const load = (u: number) => smooth((u - 0.025) / snap);
  const fade = (u: number) => 1 - smooth((u - 0.76) / 0.19);
  // The loaded midpoint reaches the play origin exactly when the binding parts.
  const deck = sag;
  const first = snap * duration;
  const twist = fx.rand.range(0, Math.PI * 2);
  const fitting = { segments: 3, dur: duration, head: fade };
  const cable = { segments: 24, dur: duration, head: (u: number) => 1 - smooth((u - 0.78) / 0.16) };

  for (const side of [-1, 1]) {
    const x = side * span;
    // Two short posts with a socket at the deck and a ferrule at the cable seat.
    fx.ribbon({
      name: 'posts', ...fitting, color: ['secondary', 'primary', 'secondary'],
      path: s => [x, deck - 0.34 + s * (height + 0.52)],
      width: u => 0.19 * weight * fade(u),
    });
    for (const y of [deck, deck + height]) {
      fx.ribbon({
        name: 'posts', ...fitting, color: ['accent', 'core', 'accent'],
        path: s => [x + (s - 0.5) * 0.36, y], width: u => 0.11 * weight * fade(u),
      });
    }

    // Each end stays clamped. A release wave travels from the cut back towards the clamp.
    function line(s: number, u: number, lane: number, rail: boolean): Point {
      const t = u - snap - (rail ? 0.115 : 0.12 * (lane + 1) / 2);
      const free = smooth((t - 0.12 * (1 - s)) / (calm ? 0.28 : 0.19));
      const pull = smooth(t / (calm ? 0.34 : 0.24));
      const bend = s * (2 - s);
      const slack = sag * (0.1 + 0.9 * load(u));
      const turn = 9 * s + lane * 2.4 + side * 0.5 - 10 * t;
      const unravel = curl * free * s * s;
      const twitch = calm ? 0 : Math.sin(17 * s - 36 * t) * free * (1 - pull) * s;
      const weave = rail ? 0 : lane * (0.105 + 0.055 * Math.cos(14 * s + twist)) * (1 - free);
      const px = x * (1 - s + s * pull * (calm ? 0.21 : 0.37 + 0.07 * lane))
        + side * unravel * 0.26 * Math.cos(turn);
      const py = deck + (rail ? height * (1 - 0.48 * bend) : 0) - slack * bend + weave
        + unravel * (0.62 * Math.sin(turn) + lane * 0.7 - 0.65) + 0.25 * twitch;
      return [px, py];
    }

    for (let j = 0; j < 5; j++) {
      const a = (j + 0.5) / 5;
      const end = (u: number) => 1 - smooth((u - snap - 0.17 * (1 - a)) / 0.16);
      fx.ribbon({
        name: 'hangers', ...fitting, head: end, color: ['secondary', 'accent'],
        path(s, u) {
          const low = line(a, u, 0, false);
          const high = line(a, u, 0, true);
          const f = s * end(u);
          return [high[0] + (low[0] - high[0]) * f, high[1] + (low[1] - high[1]) * f];
        },
        width: u => 0.095 * weight * end(u),
      });
      fx.ribbon({
        name: 'slats', ...fitting, head: end, color: ['secondary', 'primary', 'accent'],
        path(s, u) {
          const [cx, cy] = line(a, u, 0, false);
          return [cx + (s - 0.5) * 0.27, cy + (s - 0.5) * 0.34];
        },
        width: u => 0.165 * weight * end(u),
      });
    }
    fx.ribbon({
      name: 'handrails', ...cable, color: ['accent', 'primary', 'accent'],
      path: (s, u) => line(s, u, 0, true), width: u => 0.137 * weight * fade(u),
      taper: s => 1 - 0.35 * Math.pow(s, 8), glow: 0.32,
    });
    for (let i = 0; i < n; i++) {
      const lane = 2 * i / (n - 1) - 1;
      fx.ribbon({
        name: 'strands', ...cable,
        color: i % 3 === 0 ? ['secondary', 'accent'] : i % 3 === 1 ? ['primary', 'core'] : ['accent', 'primary'],
        path: (s, u) => line(s, u, lane, false), width: u => 0.137 * weight * fade(u),
        taper: s => 1 - 0.41 * Math.pow(s, 12), glow: 0.42,
      });
    }
  }
  fx.sprites({
    name: 'splinters', at: first, sprite: 'spark', count: scatter * fx.intensity,
    emit: 0.19, life: [0.24, 0.58], speed: calm ? [0.4, 1.4] : [1, 3.7], drag: 2.1, gravity: 6,
    size: [0.055, 0.095], aspect: [1.5, 3.4], sizeOver: fall(0.12), color: ['core', 'accent', 'secondary'], glow: 0.7,
  });
  fx.signal('snap', first);
  fx.feel({ at: first, shake: 0.13 });
  fx.sound('hit', { at: first, pitch: 1.45 });
  fx.sound('hit', { at: first + 0.27, pitch: 0.74 });
}

export default defineEffect({
  id: 'destruction.unravelling-bridge',
  title: 'Unravelling bridge strands',
  category: 'destruction',
  use: 'Place at the middle of a failing crossing as its deck bows, the binding snaps and loose strands curl back to either bank.',
  find: {
    en: ['unravelling sagging bridge strands', 'rope bridge coming apart', 'fraying suspension cables', 'bridge strands unraveling', 'snapping footbridge'],
    zh: ['吊桥绳索散开', '绳桥下垂断裂', '悬索桥崩塌', '桥索脱线'],
  },
  events: ['hit.heavy'],
  timing: 'once', duration, center: [0, 0.48], extent: 3.65, extentMax: 4.6,
  kind: 'cord', objects: ['posts', 'hangers', 'slats', 'handrails'], elemental: true,
  params: {
    span: { default: 3.15, min: 2.35, max: 4, about: 'Distance from the middle to each anchor post.' },
    sag: { default: 1.05, min: 0.48, max: 1.48, about: 'Depth of the loaded deck below its ends.' },
    height: { default: 1.12, min: 0.75, max: 1.65, about: 'Height of the handrails at the posts.' },
    strands: { default: 4, min: 3, max: 6, about: 'Number of twisted cords supporting the deck.' },
    gauge: { default: 1, min: 0.7, max: 1.45, about: 'Thickness of the ropes and bridge fittings.' },
    curl: { default: 0.76, min: 0.34, max: 1.12, about: 'Reach of the loose coils after the binding breaks.' },
    snap: { default: 0.39, min: 0.26, max: 0.49, about: 'Fraction of the play before the first strand parts.' },
    scatter: { default: 17, min: 6, max: 36, about: 'Number of flecks thrown from the split.' },
  },
  variants: {
    lightBridge: {
      about: 'A luminous cyan walkway sags and snaps into fine violet light trails.',
      colors: ['#1befff', '#643cff', '#68acff', '#ebffff'], glow: 1.7, speed: 1.24,
      params: { strands: 6, snap: 0.32, sag: 1.26, scatter: 32 }, parts: { slats: { off: true }, posts: { off: true } },
    },
    hemp: {
      about: 'A short, heavy rope crossing slowly sheds three thick twists of hemp.',
      colors: ['#bc7139', '#743c27', '#f7bd53'], speed: 0.8,
      params: { gauge: 1.39, span: 2.5, height: 0.85, strands: 3, curl: 0.53, snap: 0.48 },
    },
    cableFan: {
      about: 'A braided bundle splits at the center and fans out into three colorful cables on each side.',
      colors: ['#7938f5', '#ffcb12', '#ff5121', '#00ddea'], glow: 0.52,
      params: { strands: 3, gauge: 1.32, curl: 1.12, sag: 0.5, snap: 0.29 },
      parts: {
        posts: { off: true }, hangers: { off: true }, slats: { off: true },
        handrails: { off: true }, splinters: { off: true },
      },
    },
    silk: {
      about: 'Long silken threads fling out wide loops as a delicate hanging bridge tears.',
      colors: ['#fc91c9', '#813f9f', '#ffdbb6'], params: { curl: 1.09, gauge: 0.77, sag: 0.55, height: 1.55, scatter: 7 },
      parts: { hangers: { off: true } },
    },
  },
  build(fx) { bridge(fx, false); },
  reduced(fx) { bridge(fx, true); },
});
