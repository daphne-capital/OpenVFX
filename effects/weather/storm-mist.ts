import { defineEffect, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { stormMist } from '../../shapes/storm-mist.ts';

type Param = 'radius' | 'height' | 'curls' | 'drift' | 'density' | 'reach' | 'thickness' | 'linger';

function weather(calm: boolean) {
  return function build(fx: Fx<Param>) {
    const { radius, height, curls, drift, density, reach, thickness, linger } = fx.p as Record<Param, number>;
    const scale = Math.sqrt(fx.intensity);
    const r = radius * scale;
    const h = height * scale;
    const phase = fx.rand.next() * Math.PI * 2;
    const close = { size: keys([0, 1], [0.52, 0.42], [0.88, 0]) };
    const extinguish = keys([0, 1], [0.25, 0]);
    const strokeEnd = { size: extinguish, alpha: extinguish };
    // A leader followed by a brighter return stroke; the second pocket answers later.
    const pulse = keys([0, 0], [0.09, 0.66], [0.26, 0.14], [0.37, 1], [0.54, 0.76], [0.78, 0.23], [1, 0]);
    const charge = (start: number) => (u: number) => calm
      ? 0.23 + 0.13 * Math.cos((u - start) * 2 * Math.PI)
      : pulse((u - start) * 4 / linger);
    const west = charge(0.12);
    const east = charge(0.62);
    const travel = drift * (calm ? 0.12 : 1);
    fx.shape(stormMist, {
      name: 'mist', size: [r, h], pos: [0, h * 0.47], close,
      color: 'secondary', color2: 'primary', color3: 'core', glow: 0.09,
      p: { phase, curls, drift: travel, density, west, east },
    });

    for (const side of [-1, 1]) {
      const flash = side < 0 ? west : east;
      const jitter = Array.from({ length: 15 }, () => fx.rand.next() - 0.5);
      const points = jitter.map((v, i) => {
        const t = i / 14;
        const x = r * side * (0.29 + reach * (t - 0.5) + 0.026 * Math.sin(i * 2.5));
        const y = h * (0.31 + Math.sin(t * Math.PI) * (0.88 + 0.58 * v) + v * 0.33);
        return [x, y] as [number, number];
      });
      const width = (u: number) => thickness * scale * Math.sqrt(flash(u)) * (1 + 0.25 * fx.look.solid);
      const body = (s: number): [number, number] => {
        const n = Math.min(13, Math.max(0, Math.floor(s * 14)));
        const f = s * 14 - n;
        const [x, y] = points[n]!;
        const [endX, endY] = points[n + 1]!;
        return [x + f * (endX - x), y + f * (endY - y)];
      };
      const taper = (s: number) => 0.12 + 0.88 * Math.sin(Math.PI * s) ** 0.36;
      fx.ribbon({
        name: 'lightning', segments: 14, path: body, taper,
        width: u => width(u) * (fx.look.solid > 0 ? 1.66 : 2.9),
        color: ['secondary', 'primary', 'accent'], glow: 0.48, close: strokeEnd,
      });
      fx.ribbon({
        name: 'lightning', segments: 14, path: body, taper,
        width, color: ['primary', 'core', 'core', 'accent'], glow: 0.85, close: strokeEnd,
      });
      for (const joint of [4, 9]) {
        const [x, y] = points[joint]!;
        const sign = joint === 4 ? -1 : 1;
        fx.ribbon({
          name: 'forks', segments: 5,
          path: s => {
            const n = Math.min(4, Math.max(0, Math.floor(s * 5)));
            const jump = jitter[n]! + (s * 5 - n) * (jitter[n + 1]! - jitter[n]!);
            return [x + side * sign * reach * r * 0.24 * s, y + h * (0.42 * s + 0.20 * (jump - jitter[0]!))];
          },
          width: u => width(u) * 0.72, taper: s => 1 - s * s,
          color: ['core', 'primary'], glow: 0.65, close: strokeEnd,
        });
      }
    }
    fx.shape(stormMist, {
      name: 'wisps', size: [r * 0.92, h * 0.52], pos: [0, h * 0.18], close,
      color: 'primary', color2: 'accent', color3: 'core', glow: 0.15,
      p: { phase: phase + 2.4, curls: curls * 1.4, drift: -travel, density: density * 0.87, west, east },
    });
    fx.sound('rain', { loop: true, volume: 0.16 * density });
  };
}

export default defineEffect({
  id: 'weather.storm-mist',
  title: 'Lightning in ground mist',
  category: 'weather',
  use: 'Place at ground level for a low bank of rolling fog lit from within by forked lightning.',
  find: {
    en: ['low ground mist lightning flicker', 'electrified fog', 'sheet lightning in mist', 'storm haze', 'crawling ground lightning'],
    zh: ['贴地薄雾闪电闪烁', '低空雷雾', '雾中闪电', '带电地雾', '雷暴雾气'],
  },
  events: ['weather.storm'],
  timing: 'loop', duration: 4, release: 0.7,
  extent: 3.4, extentMax: 4.6, center: [0, 0.48],
  kind: 'vapour', objects: [], elemental: true,
  params: {
    radius: { default: 3.3, min: 2.3, max: 4.5, about: 'Half the span of mist across the ground.' },
    height: { default: 0.97, min: 0.64, max: 1.36, about: 'Height of the rolling fog and its lightning crests.' },
    curls: { default: 4.8, min: 2.5, max: 8, about: 'Number of rolling eddies across each half of the bank.' },
    drift: { default: 0.88, min: 0.32, max: 1.6, about: 'Distance the wisps travel through the eddies per cycle.' },
    density: { default: 1, min: 0.62, max: 1.38, about: 'Thickness of the mist between the lit crests.' },
    reach: { default: 0.78, min: 0.48, max: 1.06, about: 'Span of each discharge as a share of the mist radius.' },
    thickness: { default: 0.073, min: 0.044, max: 0.13, about: 'Width of the brightest lightning channel.' },
    linger: { default: 0.86, min: 0.56, max: 1.24, about: 'Seconds from the first flicker to the last afterglow.' },
  },
  variants: {
    marsh: { about: 'Sluggish green fog with thin, lingering arcs for a charged swamp.', colors: ['#479b87', '#194c60', '#acdf76'], speed: 0.74, params: { linger: 1.18, drift: 0.46, thickness: 0.048 } },
    frost: { about: 'A low, wide layer of ice mist with long bolts across a frozen path.', colors: ['#75cfff', '#395caa', '#c7f4ff'], params: { radius: 4.1, height: 0.68, reach: 1.03, curls: 7 } },
    squall: { about: 'A dense, fast violet squall with thick short-lived discharges.', colors: ['#ac84ee', '#443889', '#f295bf'], speed: 1.22, params: { height: 1.26, density: 1.29, thickness: 0.12, linger: 0.66 } },
  },
  build: weather(false),
  reduced: weather(true),
});
