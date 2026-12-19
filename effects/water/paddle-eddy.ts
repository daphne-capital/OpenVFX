import { clamp01, defineEffect, ease, keys, type Fx, type Vec2 } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';

function build(fx: Fx) {
  const { radius, pull, curl, width, count, bead, strokeTime, blade } = fx.p as Record<
    'radius' | 'pull' | 'curl' | 'width' | 'count' | 'bead' | 'strokeTime' | 'blade', number>;
  const k = Math.sqrt(fx.intensity);
  const calm = !!fx.reduced;
  const flat = fx.look.solid > 0;
  const phase = fx.rand.angle();
  const r = k * radius;
  const travel = pull * k * (calm ? 0.58 : 1);
  const roll = (t: number) => calm ? 0.8 + 0.17 * t : ease.outCubic(clamp01(t * 1.38));
  const draw = (t: number) => ease.outCubic(clamp01(t / strokeTime));
  const weight = keys([0, 0.2], [0.14, 1], [0.37, 0.87], [0.68, 0.54], [0.95, 0]);

  // The two sides of the blade shed opposite vortices. The outside of each
  // scroll is drawn out along the stroke while its inner coils keep turning.
  for (const side of [1, -1]) {
    const major = side === 1;
    const at = major ? 0 : strokeTime * 0.24;
    const dur = major ? 2.16 : 1.72;
    const size = major ? r : 0.52 * r;
    const cx = major ? 0 : travel * 0.46;
    const cy = major ? 0 : -1.26 * r;
    const turns = curl * (major ? 1 : 0.81);
    const twist = (u: number) => (calm ? 0.08 : 1.25) * u;
    function spiral(s: number, u: number, lane: number): Vec2 {
      const spun = roll(u);
      const a = -side * (Math.PI / 2 + s * (turns * (0.52 + 0.48 * spun) + twist(u)));
      const wave = Math.sin(13 * s + phase + side * 3 * u);
      const d = size * (1 - 0.91 * s + lane * (0.58 + 0.42 * wave) + 0.028 * wave) * (0.77 + 0.29 * spun);
      const neck = Math.max(0, 1 - 4.8 * s) ** 2;
      const lead = (travel * draw(at + u * dur) - cx) * neck;
      const y = cy + 0.82 * d * Math.sin(a);
      return [cx + lead + d * Math.cos(a), y + neck * (-0.84 * r - y)];
    }
    const base = {
      at, dur, space: 'ground' as const, segments: 55,
      head: (u: number) => calm ? 1 : 0.08 + 0.92 * ease.outCubic(clamp01(u * 2.05)),
      tail: (u: number) => 0.7 * clamp01((u - 0.32) / 0.68) ** 2,
    };
    const w = width * size;
    if (!flat) fx.shape(glow, {
      name: 'current', at, dur, space: 'ground', pos: [cx, cy], size: u => size * (1.1 + 0.72 * roll(u)),
      alpha: u => weight(u) * 0.53, glow: 0.86, color: major ? 'secondary' : 'accent', color2: 'primary', p: { power: 1.65 },
    });
    fx.ribbon({ ...base, name: 'current', path: (s, u) => spiral(s, u, 0),
      width: u => w * weight(u) * (flat ? 1.16 : 1.72), taper: s => Math.sin(Math.PI * s) ** 0.54 * (1.45 - s),
      color: ['primary', 'secondary', 'accent', 'secondary'], alpha: flat ? 1 : 0.5, glow: 0.51,
    });
    for (const lane of [-0.12, 0.085]) {
      fx.ribbon({ ...base, name: 'filaments', path: (s, u) => spiral(s, u, lane),
        width: u => w * weight(u) * (lane < 0 ? 0.33 : 0.19),
        taper: s => Math.sin(Math.PI * s) ** 0.48 * (0.84 + 0.32 * Math.sin(18 * s + phase)),
        color: lane < 0 ? ['secondary', 'primary', 'accent', 'primary'] : ['primary', 'core', 'primary', 'accent'], glow: 0.76,
      });
    }
    // Seed little colonies along the moving front, not all over a ring.
    const groups = major ? 16 : 8;
    for (let i = 0; i < groups; i++) {
      const s = (i + 0.5) / groups;
      const born = (calm ? 0.12 : 0.05 + 0.36 * s + (i % 3 === 1 ? 0.18 * (1 - s) : 0)) * dur;
      const point = spiral(s, born / dur, 0.13 * Math.sin(phase + 19 * i));
      const angle = Math.atan2(point[1] - cy, point[0] - cx);
      const drift = size * (calm ? 0.05 : 0.68) * (1.1 - s * 0.73);
      const dot = bead * k * (0.83 + 0.26 * Math.sin(i * 5 + phase));
      fx.sprites({
        name: 'plankton', at: at + born, space: 'ground', sprite: 'mote',
        count: Math.round(count * fx.intensity / 24), emit: 0.18,
        from: { shape: 'disc', at: point, r: size * (0.1 + 0.12 * (1 - s)) },
        dir: angle - side * Math.PI / 2, spread: 0.86, speed: [0.25 * drift, drift], drag: 2,
        orbit: major && !calm ? [-0.79, -0.35] : 0, pull: { to: [cx, cy], over: u => u * (calm ? 0.03 : 0.12) },
        life: [dur * 0.24, dur * (0.54 - 0.11 * s)], size: [dot * 0.42, dot * (flat ? 1.02 : 1.43)],
        sizeOver: keys([0, 0.18], [0.16, 1], [0.45, 0.76], [0.64, 0.88], [1, 0]),
        color: i % 3 === 0 ? ['core', 'accent', 'secondary'] : ['core', 'primary', 'accent'], glow: 1,
      });
    }
  }

  const span = strokeTime * 1.6;
  const lift = (u: number) => ease.outCubic(clamp01((u - 0.55) / 0.45));
  const grip = keys([0, 0.84], [0.15, 1], [0.68, 1], [0.86, 0.64], [1, 0]);
  function oar(distance: number, u: number, ridge: number): Vec2 {
    const a = calm ? 1.21 : 1.7 - 0.76 * draw(u * span) + 0.48 * lift(u);
    const h = grip(u) * k;
    return [travel * draw(u * span) + h * (distance * Math.cos(a) - ridge * Math.sin(a)),
      -r * 0.84 + (calm ? 0.07 : 0.52) * k * lift(u) + h * (distance * Math.sin(a) + ridge * Math.cos(a))];
  }
  const shaft = { name: 'paddle', space: 'ground' as const, dur: span, glow: 0, segments: 12 };
  fx.ribbon({ ...shaft, path: (s, u) => oar(0.54 + s * 1.23, u, 0),
    width: u => k * grip(u) * blade * 0.26, taper: () => 1, color: ['accent', 'secondary', 'primary'],
  });
  fx.ribbon({ ...shaft, path: (s, u) => oar(-0.16 + s * 0.91, u, 0),
    width: u => k * grip(u) * blade, taper: keys([0, 0.54], [0.08, 0.94], [0.32, 1], [0.71, 0.7], [0.94, 0.29], [1, 0.24]),
    color: ['secondary', 'primary', 'accent', 'secondary'],
  });
  fx.ribbon({ ...shaft, path: (s, u) => oar(-0.08 + s * 0.78, u, blade * 0.18 * (1 - s)),
    width: u => k * grip(u) * blade * 0.14, taper: s => Math.sin(Math.PI * s), color: ['primary', 'core', 'primary'],
  });
  fx.sound('pop', { volume: 0.34, pitch: 0.69 });
  fx.sound('pop', { at: strokeTime * 0.92, volume: 0.19, pitch: 1.32 });
}

export default defineEffect({
  id: 'water.paddle-eddy', title: 'Glowing plankton behind a paddle', category: 'water',
  use: 'Place at the centre of a paddle eddy to light up plankton as the blade pulls to the right.',
  find: {
    en: ['glowing plankton swirling behind paddle', 'bioluminescent paddle eddy', 'luminous oar swirl', 'kayak plankton wake'],
    zh: ['船桨搅动发光浮游生物', '划桨蓝眼泪', '桨后发光漩涡', '荧光水流'],
  },
  events: ['water.splash'], timing: 'once', duration: 2.2, extent: 2.22, extentMax: 2.98, center: [0.46, -0.19],
  kind: 'sweep', objects: ['paddle'], elemental: true,
  params: {
    radius: { default: 1.14, min: 0.8, max: 1.48, about: 'Radius of the larger eddy.' },
    pull: { default: 1.42, min: 0.88, max: 1.9, about: 'Horizontal travel of the blade.' },
    curl: { default: 8.6, min: 6.3, max: 11, about: 'Angle wound into the main spiral in radians.' },
    width: { default: 0.2, min: 0.1, max: 0.39, about: 'Thickness of the coloured current relative to its radius.' },
    count: { default: 168, min: 48, max: 264, about: 'Number of individual plankton in the two eddies.' },
    bead: { default: 0.081, min: 0.063, max: 0.117, about: 'Size of each luminous speck.' },
    strokeTime: { default: 0.64, min: 0.43, max: 0.94, about: 'Seconds the paddle pulls before lifting out.' },
    blade: { default: 0.46, min: 0.31, max: 0.62, about: 'Width of the paddle blade.' },
  },
  variants: {
    dye: { about: 'A paddle folds two thick streams of pink and violet dye into the water.',
      colors: ['#ff3587', '#5823bc', '#ff893f', '#ffe4b9'], params: { width: 0.39, curl: 10, strokeTime: 0.9 },
      parts: { plankton: { off: true }, current: { blend: 'normal' } } },
    moonlit: { about: 'A quiet silver stroke leaves a few large, slowly fading lights.',
      colors: ['#91dcff', '#375aaa', '#d6cfff'], params: { count: 72, bead: 0.114, width: 0.12, curl: 6.6 }, speed: 0.77 },
    bloom: { about: 'A long hard pull sets a dense green bloom spinning in a broad curl.',
      colors: ['#18ffc1', '#0775b9', '#afff49'], params: { radius: 1.44, count: 264, pull: 1.88, strokeTime: 0.46, curl: 10.8 } },
  },
  build, reduced: build,
});
