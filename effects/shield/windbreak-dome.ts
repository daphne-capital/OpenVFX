import { defineEffect, ease, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';

type Controls = 'radius' | 'height' | 'rim' | 'gusts' | 'strength' | 'clearance' | 'curl' | 'crossing';

const arch = (s: number, r: number, h: number): Vec2 => [-r * Math.cos(Math.PI * s), h * Math.sin(Math.PI * s)];
const spindle = (s: number): number => Math.sin(Math.PI * s) ** 0.65;

function build(calm: boolean) {
  return (fx: Fx<Controls>): void => {
    const { radius, height, rim, gusts, strength, clearance, curl, crossing } = fx.p as Record<Controls, number>;
    const k = Math.sqrt(fx.intensity);
    const flat = fx.look.solid > 0;
    const r = radius * k;
    const h = height * k;
    const w = rim * k * (flat ? 1.32 : 1.13);
    const start = 0.32;
    const shell = { at: start, dur: 2.2 };
    const open = (u: number): number => ease.outCubic(Math.min(1, u / 0.16));
    const close = (u: number): number => 1 - ease.inOut(Math.max(0, (u - 0.79) / 0.21));
    const hold = (u: number): number => open(u) * close(u);
    const reach = (u: number): number => calm ? 1 : 0.7 + 0.3 * hold(u);
    const crown = (u: number): number => calm ? 1 : 0.16 + 0.84 * hold(u);

    // A few unbroken crosswinds establish what the shelter cuts off.
    if (!calm) {
      for (let i = 0; i < 4; i++) {
        const y = h * (0.16 + i * 0.19);
        fx.ribbon({
          name: 'gusts', at: i * 0.055, dur: 0.4, segments: 10,
          path: s => [5.5 * k * (s - 0.5), y + 0.075 * k * Math.sin(TAU * s + i)],
          head: u => Math.min(1, 1.6 * u), tail: u => Math.max(0, 1.6 * u - 0.6),
          width: u => strength * k * spindle(u), taper: spindle,
          color: ['secondary', 'primary', 'core'], glow: 0.42,
        });
      }
    }

    // The foot stays pinned to the floor while the canopy rises from it.
    for (const side of [-1, 1]) {
      fx.ribbon({
        ...shell, name: 'seal', segments: 16,
        path: (s, u) => arch(s, r * reach(u), side * r * 0.18 * reach(u)),
        width: u => w * (side < 0 ? 0.86 : 0.47) * hold(u), taper: s => 0.36 + 0.64 * spindle(s),
        color: side < 0 ? ['secondary', 'primary', 'core', 'primary', 'secondary'] : 'secondary', glow: 0.36,
      });
    }
    for (const band of [0, 1]) {
      fx.ribbon({
        ...shell, name: 'canopy', segments: 22,
        path: (s, u) => arch(s, (r - w * 0.28 * band) * reach(u), (h - w * 0.28 * band) * crown(u)),
        width: u => w * (band ? 0.56 : 1.32) * hold(u), taper: s => 0.8 + 0.2 * spindle(s),
        color: band ? ['primary', 'core', 'primary', 'primary'] : ['secondary', 'primary', 'secondary'],
        glow: band ? 0.68 : 0.2,
      });
    }
    // Offset reflections on the glass leave the sheltered character unobscured.
    for (const flank of [-1, 1]) {
      fx.ribbon({
        ...shell, name: 'sheen', segments: 9,
        path: (s, u) => {
          const a = 0.11 + 0.29 * s + (calm ? 0 : 0.035 * Math.sin(TAU * u));
          return arch(flank < 0 ? a : 1 - a, r * 0.84 * reach(u), h * 0.9 * crown(u));
        },
        width: u => w * (flank < 0 ? 0.95 : 0.46) * hold(u), taper: spindle,
        color: ['secondary', 'accent', 'core'], glow: 0.5,
      });
    }

    // Each streamline approaches horizontally, climbs the windward wall, then
    // rolls into a small eddy above the lee. The tail catches the slowing head.
    const n = Math.max(4, Math.round(gusts * k * (calm ? 0.48 : 1)));
    // Keep gaps between ribbons when many long-lived gusts coincide.
    const overlap = Math.max(1, gusts * crossing / (1.95 - crossing) / 12.5);
    const weight = strength * k * (flat ? 1.76 : 1.48) / Math.sqrt(overlap);
    for (let i = 0; i < n; i++) {
      const lane = ((i * 0.618 + fx.rand.next() * 0.12) % 1);
      const gap = k * (0.16 + clearance * lane);
      const y = h * (0.12 + 0.64 * lane);
      const top = h + gap;
      const bend = r + gap * 0.68;
      const roll = curl * k * (0.65 + 0.35 * lane);
      const length = k * (2.65 + fx.rand.next() * 0.23);
      const thickness = weight * (0.82 + fx.rand.next() * 0.58);
      const lee = (0.78 + 0.56 * lane) * r + 0.25 * roll;
      const path = (s: number): Vec2 => {
        if (s < 0.32) {
          const t = s / 0.32;
          return [-length + (length - bend) * t, y + (top - y) * 0.24 * t ** 3];
        }
        if (s < 0.78) {
          const t = (s - 0.32) / 0.46;
          return [-bend + (bend + lee) * t, top - (top - y) * 0.76 * (1 - t) ** 3.8];
        }
        const t = (s - 0.78) / 0.22;
        const a = t * 1.63 * Math.PI;
        return [lee + roll * Math.sin(a) * (1 - 0.62 * t), top - roll * (1 - Math.cos(a) * (1 - 0.62 * t))];
      };
      const at = 0.24 + i / n * (1.95 - crossing);
      const pause = 0.13 + 0.18 * lane;
      fx.ribbon({
        name: 'gusts', at, dur: crossing, segments: 18, path,
        head: calm ? 0.69 + 0.28 * lane : u => 1 - (1 - u) ** 2.15,
        tail: calm ? pause : u => Math.max(0, (u - pause) / (1 - pause)),
        width: u => thickness * spindle(u) * (1.34 - 0.65 * u), taper: s => 0.3 + 0.7 * spindle(s),
        color: i % 3 === 0 ? ['secondary', 'primary', 'core'] : ['secondary', 'accent', 'accent'], glow: 0.38,
      });
    }
    // In the lee the only movement left is a short, slow drift.
    for (let i = 0; i < 3; i++) {
      fx.ribbon({
        name: 'wisps', at: 1.03 + i * 0.23, dur: 0.85, segments: 10,
        path: (s, u) => [r + k * (0.16 + 0.65 * s + (calm ? 0 : u * 0.32)), h * (0.62 - 0.19 * i) + k * 0.045 * Math.sin(TAU * s)],
        width: u => strength * k * 1.12 * spindle(u), taper: spindle, color: ['secondary', 'accent'], glow: 0.24,
      });
    }
    fx.sound('whoosh', { volume: 0.53, pitch: 0.82 });
    fx.sound('shield', { at: start, volume: 0.65 });
  };
}

export default defineEffect({
  id: 'shield.windbreak-dome', title: 'Windbreak dome', category: 'shield',
  use: 'Place at a character’s feet when a protective dome diverts a gale and leaves still air inside.',
  find: {
    en: ['protective dome calming strong wind', 'windbreak dome', 'wind shelter', 'gale deflecting barrier', 'calm the storm', 'wind shield'],
    zh: ['防风穹顶', '平息强风的护罩', '挡风屏障', '避风结界', '风暴护盾'],
  },
  events: ['shield.hit'], timing: 'once', duration: 2.6,
  kind: 'trail', objects: [], elemental: true, center: [0, 1], extent: 3, extentMax: 3.25,
  params: {
    radius: { default: 1.3, min: 1, max: 1.65, about: 'Half the span of the sheltered ground.' },
    height: { default: 1.65, min: 1.25, max: 2, about: 'Height of the protective arch above the ground.' },
    rim: { default: 0.115, min: 0.08, max: 0.17, about: 'Thickness of the shell and its reflections.' },
    gusts: { default: 13, min: 8, max: 19, about: 'Number of gusts swept over the canopy.' },
    strength: { default: 0.078, min: 0.055, max: 0.12, about: 'Breadth of the wind streaks and sheltered wisps.' },
    clearance: { default: 0.72, min: 0.38, max: 1.04, about: 'Spread of the deflected air above the roof.' },
    curl: { default: 0.23, min: 0.12, max: 0.34, about: 'Size of the rolling tips as the gusts lose force.' },
    crossing: { default: 0.95, min: 0.68, max: 1.22, about: 'Seconds for a gust to cross the dome and dissipate.' },
  },
  variants: {
    sandstorm: { about: 'A broad amber shelter turns aside dense bands of blowing sand.', colors: ['#ffbc57', '#cf5638', '#ffe89d'], params: { radius: 1.6, height: 1.32, gusts: 18, strength: 0.106 } },
    mountain: { about: 'A high ice-blue shell breaks fast mountain winds into tight curls.', colors: ['#75e7ff', '#485ed7', '#c0fff7'], params: { height: 2, radius: 1.1, crossing: 0.7, curl: 0.14 } },
    sanctuary: { about: 'A slow jade ward with a thick rim calms a few broad gusts.', colors: ['#42ecae', '#1d887b', '#edff9b'], params: { rim: 0.16, gusts: 8, crossing: 1.2, clearance: 0.52 }, speed: 0.8 },
  },
  build: build(false), reduced: build(true),
});
