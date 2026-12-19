import { defineEffect } from '../../core/index.ts';
import { clamp01, lerp } from '../../core/curve.ts';

const smooth = (x: number) => {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
};

export default defineEffect({
  id: 'ambient.cord-drop', category: 'ambient', title: 'Cord dropping onto boards',
  use: 'Place at the landing spot when a loose length of rope slips free and spills across a plank floor.',
  find: {
    en: ['dropped cord loops onto boards', 'rope falls in loose coils', 'cable landing on floorboards', 'slack line flops onto deck'],
    zh: ['绳子掉落在木板上', '绳索落地盘成圈', '缆绳散落甲板', '电线落在木地板上'],
  },
  events: ['spawn'], timing: 'once', duration: 1.65, extent: 2.15, extentMax: 2.55,
  center: [0, 0.64], kind: 'cord', objects: ['boards'],
  params: {
    loops: { default: 3, min: 2, max: 4, about: 'Number of loose turns spilling from left to right.' },
    spread: { default: 1.04, min: 0.75, max: 1.24, about: 'Half the distance between the outer folds.' },
    radius: { default: 0.53, min: 0.42, max: 0.66, about: 'Radius of a loop before perspective flattens it.' },
    gauge: { default: 0.128, min: 0.085, max: 0.18, about: 'Thickness of the woven line.' },
    height: { default: 1.68, min: 1.05, max: 1.95, about: 'Clearance above the boards at release.' },
    stagger: { default: 0.36, min: 0.14, max: 0.56, about: 'Seconds between the first and last ends coming loose.' },
    plankWidth: { default: 0.38, min: 0.31, max: 0.46, about: 'Visible depth of each floorboard.' },
  },
  variants: {
    hawser: { about: 'A heavy dock line drops in two broad turns.', params: { gauge: 0.18, radius: 0.65, loops: 2, stagger: 0.2 }, colors: ['#dda256', '#633e32', '#ffdc8c'] },
    extensionLead: { about: 'A thin orange lead unrolls slowly across the floor.', params: { loops: 4, gauge: 0.09, stagger: 0.55, spread: 1.22 }, colors: ['#ff722a', '#28334e', '#ffce55'] },
    shortToss: { about: 'A small bundle lands quickly in a tight pile on existing scenery.', objects: false, speed: 1.24, params: { spread: 0.76, height: 1.1, radius: 0.45, stagger: 0.15 } },
  },
  build(fx) {
    const { loops, spread, radius, gauge, height, stagger, plankWidth } = fx.p as Record<
      'loops' | 'spread' | 'radius' | 'gauge' | 'height' | 'stagger' | 'plankWidth', number>;
    const n = Math.round(loops), k = Math.sqrt(fx.intensity), duration = fx.duration * 0.94;
    const { gravity, wind } = fx.look;
    const calm = fx.reduced ? 0.25 : 1;
    const twist = fx.rand.range(-0.22, 0.22), tilt = fx.rand.range(-0.13, 0.13);
    const phase = fx.rand.range(0, Math.PI * 2);
    const width = gauge * k;
    const close = (u: number) => 1 - smooth((u - 0.72) / 0.21);
    const weight = (u: number) => smooth(u / 0.065) * close(u);
    const full = () => 1;

    // Stagger the cut ends and split the grain around a knot in each plank.
    for (let row = 0; row < 4; row++) {
      const y = (1.5 - row) * plankWidth;
      const left = -1.97 + fx.rand.range(0, 0.2), right = 1.97 - fx.rand.range(0, 0.2);
      const knot = fx.rand.range(0.13, 0.87);
      const board = (u: number) => smooth(u / 0.075) * (1 - smooth((u - 0.73 - row * 0.017) / 0.18));
      const grain = (s: number, u: number, offset: number): [number, number] => [
        k * lerp(left, right, s) * board(u), k * (y + plankWidth * offset) * board(u),
      ];
      fx.ribbon({ dur: duration, name: 'boards', segments: 3, taper: full, glow: 0, color: 'secondary',
        path: (s, u) => grain(s, u, 0), width: u => k * plankWidth * 1.06 * board(u) });
      const joint = (row % 2 ? 0.77 : 0.23) + fx.rand.range(-0.08, 0.08);
      fx.ribbon({ dur: duration, name: 'boards', segments: 2, taper: full, glow: 0, color: 'ink',
        path: (s, u) => grain(joint + s * 0.016, u, s - 0.5), width: u => k * 0.045 * board(u) });
      for (const dx of [-0.022, 0.04]) {
        fx.ribbon({ dur: duration, name: 'boards', segments: 2, taper: full, glow: 0, color: 'core',
          path: (s, u) => grain(joint + dx, u, 0.14 * s - 0.18), width: u => k * 0.066 * board(u) });
      }
      fx.ribbon({ dur: duration, name: 'boards', segments: 2, taper: full, glow: 0, color: 'accent',
        path: (s, u) => grain(s, u, -0.395), width: u => k * plankWidth * 0.25 * board(u) });
      fx.ribbon({ dur: duration, name: 'boards', segments: 9, taper: s => Math.sin(Math.PI * s),
        glow: 0, color: 'primary', width: u => k * plankWidth * 0.08 * board(u),
        path: (s, u) => grain(s, u, 0.19 + 0.13 * Math.exp(-180 * (s - knot) ** 2) + 0.04 * Math.sin(13 * s + row)) });
    }

    // A turn lands progressively along its length. The free side is still upright
    // while the first bight is already flat; impact sends a low rebound down the line.
    const span = n + 0.5;
    const travel = Math.sqrt(height / (12 * Math.max(0.01, Math.abs(gravity))));
    const point = (z: number, u: number, shadow = false): [number, number] => {
      const s = (z + 0.25) / span, side = 2 * s - 1;
      const loose = smooth((Math.abs(side) - (1 - 0.6 / span)) * span / 0.6);
      const theta = z * 2 * Math.PI + twist + 0.16 * Math.sin(3.5 * z + phase);
      const r = radius * (1 + 0.16 * Math.sin(z * 3 + phase));
      const t = Math.max(0, u * duration - stagger * s);
      const drop = gravity > 0 ? clamp01((t / travel) ** 2) : 0;
      const rest = Math.max(0, t - travel);
      const bounce = gravity > 0 ? Math.sin(Math.PI * clamp01(rest / 0.19)) * 0.13 * calm : 0;
      const air = calm * (1 - drop);
      const x = side * spread * (1 - 0.52 * air) + r * Math.sin(theta + air * 0.55)
        + 0.5 * wind * Math.min(travel, t) ** 2 + air * 0.12 * Math.cos(z + phase);
      const base = lerp(-0.62 * r * Math.cos(theta), -0.21, loose) + tilt * side
        + 0.105 * Math.sin(10 * s + phase) + 0.055 * Math.sin(theta) * side;
      const up = air * (height + 0.35 * side - 0.35 * r * Math.cos(theta)) + bounce;
      const lift = gravity < 0 ? -12 * gravity * t * t * calm : 0;
      const scale = k * close(u) * (0.55 + 0.45 * smooth(u / 0.065));
      return [scale * x, scale * (base + (shadow ? -0.055 : up + lift))];
    };
    fx.ribbon({ dur: duration, name: 'shadow', path: (s, u) => point(s * span - 0.25, u, true),
      segments: n * 16, taper: full, width: u => width * 1.22 * weight(u), color: 'dark', glow: 0,
      alpha: u => 0.55 * smooth((u * duration - travel + 0.16) / (stagger + 0.16)) });

    // Paint one turn at a time so the top strand hides the edge of the one below it.
    for (let i = -1; i <= n; i++) {
      const a = Math.max(-0.25, i), b = Math.min(n + 0.25, i + 1);
      const segments = Math.round((b - a) * 20);
      const path = (s: number, u: number) => point(lerp(a, b, s), u);
      fx.ribbon({ dur: duration, name: 'cord', segments, path, width: u => width * 1.26 * weight(u), taper: full, glow: 0, color: 'ink' });
      fx.ribbon({ dur: duration, name: 'cord', segments, path, width: u => width * weight(u), taper: full, glow: 0, color: 'primary' });
      fx.ribbon({ dur: duration, name: 'braid', segments, glow: 0, color: 'accent', width: u => width * 0.48 * weight(u),
        taper: s => 0.58 + 0.42 * Math.cos(lerp(a, b, s) * Math.PI * 28),
        path: (s, u) => {
          const [x, y] = path(s, u);
          return [x, y + width * 0.16 * weight(u)];
        } });
    }
    for (const end of [0, 1]) {
      const z = end ? n + 0.25 : -0.25;
      const dir = end ? -1 : 1;
      fx.ribbon({ dur: duration, name: 'bindings', segments: 6, path: (s, u) => point(z + dir * s * 0.085, u),
        taper: full, glow: 0, color: ['core', 'accent', 'core'], width: u => width * 1.42 * weight(u) });
    }
    if (gravity > 0 && travel + stagger < duration * 0.8) {
      fx.sound('hit', { at: travel, volume: 0.28, pitch: 0.78 });
      fx.sound('hit', { at: travel + stagger, volume: 0.15, pitch: 1.14 });
    }
  },
});
