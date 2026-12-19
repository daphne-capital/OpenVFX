import { defineEffect, ease, type Fx } from '../../core/index.ts';
import { contactPin, pinSocket, polishStar } from '../../shapes/dipping-metal-pins.ts';

type Control = 'count' | 'spacing' | 'length' | 'radius' | 'gauge' | 'depth' | 'stagger' | 'spark';

function smooth(t: number) {
  return ease.smooth(Math.max(0, Math.min(1, t)));
}

function stroke(calm: boolean) {
  return function build(fx: Fx<Control>) {
    const { count, spacing, length, radius, gauge, depth, stagger, spark } = fx.p as Record<Control, number>;
    const n = Math.round(count);
    const k = Math.sqrt(fx.intensity);
    const seat = -0.64 * k;
    const h = length * k;
    const r = radius * k;
    const opening = (u: number) => smooth(u / 0.1) * smooth((0.955 - u) / 0.135);
    // Tile both halves of the row around the moving shafts, keeping the pitch fixed as the rims shrink.
    const sockets = {
      name: 'sockets', pos: [0, seat] as const,
      size: [spacing * k * n / 2, (u: number) => r * 0.81 * opening(u)] as const,
      color: 'accent', color2: 'secondary', color3: 'primary', glow: 0,
    } as const;
    const row = { count: n, halfSpan: n / 2, widthRatio: (u: number) => 1.17 * radius * opening(u) / spacing };
    fx.shape(pinSocket, { ...sockets, p: row });
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * spacing * k;
      const lag = stagger * i / (n - 1);
      const gap = fx.rand.range(0.19, 0.27) * k;
      const travel = depth * (calm ? 0.44 : 1) * h;
      const skew = fx.rand.range(-0.34, 0.14);
      // A cam drives the contact into the socket, pauses, then lets the spring lift it back out.
      const offset = (u: number) => {
        const t = u - lag;
        const press = smooth((t - 0.12) / 0.18) - smooth((t - 0.43) / 0.17);
        const spring = calm ? 0 : 0.084 * (smooth((t - 0.53) / 0.07) - smooth((t - 0.6) / 0.07));
        return h * 0.94 + gap - travel * (press - spring);
      };
      fx.shape(contactPin, {
        name: 'pins', pos: u => [x, seat + offset(u) * opening(u)],
        size: [u => r * opening(u), u => h * opening(u)],
        color: 'primary', color2: 'secondary', color3: 'core', glow: 0,
        p: { gauge, stopY: u => -offset(u) / h,
          sweep: u => -0.93 + 1.92 * smooth((u - lag - 0.31) / 0.29) },
      });
      const flash = (u: number) => smooth((u - lag - 0.446) / 0.092) * smooth((lag + 0.648 - u) / 0.11);
      fx.shape(polishStar, {
        name: 'glints', pos: u => [x - 0.71 * r, seat + (offset(u) + 0.89 * h) * opening(u)],
        size: u => spark * k * flash(u) * (calm ? 0.53 : 1), rot: u => skew + 0.28 * flash(u),
        color: 'primary', color2: 'accent', color3: 'core', glow: 0.55,
      });
    }
    fx.shape(pinSocket, { ...sockets, p: { ...row, front: 1 } });
    fx.sound('hit', { at: 1.2 * (0.3 + stagger / 2), volume: 0.22, pitch: 1.65 });
    fx.sound('sparkle', { at: 1.2 * (0.53 + stagger / 2), volume: spark * 0.42, pitch: 1.38 });
  };
}

export default defineEffect({
  id: 'tech.dipping-metal-pins', title: 'Small metal pins dipping down', category: 'tech',
  use: 'Centre on a connector or lock as its row of spring pins presses down into the sockets and lifts free.',
  find: {
    en: ['small metal pins dipping down', 'spring loaded contact pins', 'connector pins pressing down', 'retracting lock pins'],
    zh: ['小金属针下沉', '弹簧触针下压', '插针压入插座', '锁芯弹子回弹'],
  },
  events: ['hit.light'], timing: 'once', duration: 1.2, extent: 1.39, extentMax: 2.23,
  kind: 'jolt', objects: ['sockets', 'pins'],
  params: {
    count: { default: 5, min: 3, max: 6, about: 'Number of contacts in the row.' },
    spacing: { default: 0.53, min: 0.45, max: 0.65, about: 'Distance between pin centres.' },
    length: { default: 0.69, min: 0.55, max: 0.84, about: 'Half length of each contact before it dips.' },
    radius: { default: 0.19, min: 0.14, max: 0.21, about: 'Width of the pinhead measured from its centre to the edge of its frame.' },
    gauge: { default: 0.42, min: 0.31, max: 0.55, about: 'Shaft radius as a fraction of the cap frame radius.' },
    depth: { default: 1.02, min: 0.42, max: 1.24, about: 'Downstroke in pin half lengths.' },
    stagger: { default: 0.13, min: 0, max: 0.21, about: 'Fraction of the play between first and last press, 0 for simultaneous contact.' },
    spark: { default: 0.21, min: 0.12, max: 0.44, about: 'Length of the four rays reflected from the rising cap.' },
  },
  variants: {
    polished: { about: 'Freshly cleaned steel pins rise into a bright ripple of reflected sparks.',
      colors: ['#88b8d9', '#334961', '#f6d28c', '#f8ffff'], params: { count: 4, spacing: 0.61, depth: 0.56, spark: 0.44, stagger: 0.21 } },
    brassLock: { about: 'Three stout brass tumblers dip together as a lock disengages.',
      colors: ['#efb955', '#794321', '#d58436', '#fff5bc'], params: { count: 3, gauge: 0.55, radius: 0.21, depth: 1.21, stagger: 0 }, speed: 0.83 },
    fineProbe: { about: 'A quick bank of six slender test probes dips in close succession.',
      params: { count: 6, spacing: 0.45, radius: 0.15, gauge: 0.33, length: 0.8, stagger: 0.07, spark: 0.13 }, speed: 1.37 },
  },
  build: stroke(false), reduced: stroke(true),
});
