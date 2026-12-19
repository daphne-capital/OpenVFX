import { defineEffect, keys, TAU, type Fx, type Vec2 } from '../../core/index.ts';
import { pendantGlass, pendantAura } from '../../shapes/light-twisting-pendants.ts';

type Param = 'count' | 'span' | 'drop' | 'stagger' | 'turns' | 'windup' | 'gauge' | 'radius' | 'length' | 'halo';

function pendants(calm: boolean) {
  return function build(fx: Fx<Param>) {
    const { count, span, drop, stagger, turns, windup, gauge, radius, length, halo } = fx.p as Record<Param, number>;
    const n = Math.round(count);
    const offset = fx.rand.range(-0.09, 0.09);
    const tension = (u: number) => {
      const t = u < windup ? u / windup : (1 - u) / (1 - windup);
      const ease = 0.5 - 0.5 * Math.cos(Math.PI * t);
      return calm ? 0.32 + 0.045 * ease : ease;
    };
    const turn = (u: number) => TAU * turns * tension(u);
    const close = { size: keys([0, 1], [0.16, 0.88], [0.54, 0]) };
    const line = { head: 1, tail: 0, taper: () => 1, close: { ...close, alpha: keys([0, 1], [0.45, 1], [0.56, 0]) } };
    const strand = gauge * (fx.look.theme.pixel > 0 ? 1.5 : fx.look.solid > 0 ? 1.3 : 1) * Math.sqrt(fx.intensity);
    const lamps = Array.from({ length: n }, (_, i) => {
      const azimuth = TAU * i / n + offset + (n === 2 ? Math.PI / 2 : 0);
      const tail = i * stagger + fx.rand.range(0, 0.085);
      const phase = fx.rand.range(-0.25, 0.25);
      const h = length * fx.rand.range(0.94, 1.03);
      const w = radius * fx.rand.range(0.96, 1.06);
      const wire = (s: number, u: number): Vec2 => {
        // One shared height for the braid; only below it do the different drops fan out.
        const depth = (drop + tail) * s;
        const t = Math.min(1, depth / (0.73 * drop));
        const open = Math.max(0, (depth - 0.73 * drop) / (0.27 * drop + tail));
        const shoulder = Math.min(1, t * 4);
        const bend = tension(u) * shoulder * (1 - open);
        const sweep = azimuth + turn(u) * t * (0.42 + 0.58 * t * (3 - 2 * t));
        const spread = span * (1 - 0.76 * bend);
        const x = n === 1 ? 0.09 * span * Math.sin(turn(u)) * s : spread * Math.sin(sweep);
        return [x, -depth + 0.16 * t * tension(u)];
      };
      const center = (u: number): Vec2 => {
        const [x, y] = wire(1, u);
        return [x, y - 0.88 * h];
      };
      const roll = (u: number) => turn(u) + azimuth + phase;
      return { wire, center, roll, h, w };
    });
    for (const [index, { center, roll, h, w }] of lamps.entries()) {
      const pool = (u: number) => halo * (0.95 + 0.05 * Math.cos(roll(u))) * Math.sqrt(fx.intensity);
      fx.shape(pendantAura, { name: 'radiance', pos: u => {
        const [x, y] = center(u);
        return [x, y - 0.13 * h];
      }, size: [u => w * pool(u), u => h * pool(u)], color: index % 2 ? 'accent' : 'primary', color2: 'accent',
        glow: 0.84, p: { angle: roll }, close });
    }
    for (let i = 0; i < n; i++) {
      const { wire } = lamps[i]!;
      const tint = i % 2 === 0 ? 'primary' : 'accent';
      fx.ribbon({ ...line, name: 'cords', path: wire, segments: 40, width: strand * 1.65, color: 'secondary' });
      fx.ribbon({ ...line, name: 'cords', path: wire, segments: 40, width: strand * 0.76, color: tint });
    }
    for (const [index, { center, roll, h, w }] of lamps.entries()) {
      fx.shape(pendantGlass, { name: 'bulbs', pos: center, size: [w, h], color: index % 2 ? 'accent' : 'primary',
        color2: 'secondary', color3: index % 2 ? 'core' : 'accent', p: { turn: roll }, close });
      // A curved reflection follows one meridian of the spinning shell from shoulder to belly.
      fx.ribbon({ ...line, name: 'edgeLight', segments: 24, color: ['accent', 'core', 'accent'],
        glow: 0.65, width: u => w * (n === 1 ? 0.20 + 0.045 * Math.sin(roll(u)) : 0.14 + 0.05 * Math.cos(roll(u))),
        taper: s => Math.sqrt(4 * s * (1 - s)), path(s, u) {
          const [x, y] = center(u);
          const a = roll(u);
          const v = 0.56 - 1.07 * s + 0.17 * Math.cos(a);
          const edge = (0.78 - 0.19 * v - 0.08 * v * v) * Math.sqrt(1 - v * v);
          return [x + (w * edge - 0.105 * w) * Math.sin(a + 0.39 * v), y + h * (0.78 * v - 0.13)];
        } });
    }
    fx.sound('sparkle', { volume: 0.19, pitch: 0.89, at: 4 * windup });
  };
}

export default defineEffect({
  id: 'light.twisting-pendants', title: 'Hanging lights twisting then unwinding', category: 'light',
  use: 'Place at the ceiling between the hooks when hanging lights wind their cords together and unwind again.',
  find: { en: ['hanging lights twisting then unwinding', 'pendant cords braiding', 'twirling suspended bulbs', 'lamps untwisting'],
    zh: ['吊灯缠绕后松开', '灯线扭转再展开', '旋转的悬挂灯泡'] },
  events: ['ambient.fireflies'], elemental: true, timing: 'loop', duration: 4, release: 0.48,
  center: [0, -2.08], extent: 2.43, extentMax: 4.48, kind: 'glow', objects: ['cords', 'bulbs'],
  params: {
    count: { default: 3, min: 1, max: 4, about: 'Number of lights on the suspension.' },
    span: { default: 1.24, min: 0.84, max: 1.5, about: 'Radius of the circle of ceiling hooks.' },
    drop: { default: 2.24, min: 1.65, max: 2.6, about: 'Cord length above the first lamp.' },
    stagger: { default: 0.49, min: 0.28, max: 0.56, about: 'Extra cord between successive lamp heights.' },
    turns: { default: 1.16, min: 0.55, max: 1.65, about: 'Turns of the cords at full tension.' },
    windup: { default: 0.56, min: 0.35, max: 0.7, about: 'Fraction of the cycle spent winding up.' },
    gauge: { default: 0.053, min: 0.034, max: 0.082, about: 'Thickness of each braided cord.' },
    radius: { default: 0.36, min: 0.24, max: 0.57, about: 'Width of the blown glass from axis to rim.' },
    length: { default: 0.45, min: 0.31, max: 0.75, about: 'Half height of each hanging pod.' },
    halo: { default: 1.87, min: 1.55, max: 2.32, about: 'Spread of light around each bulb in bulb radii.' },
  },
  variants: {
    edgePod: { about: 'A lone elongated pod turns slowly as a bright reflection rolls around its edge.',
      params: { count: 1, radius: 0.56, length: 0.75, turns: 0.68, drop: 1.79, halo: 1.55 },
      colors: ['#36cea9', '#15486b', '#fff796', '#f9ffff'], parts: { radiance: { off: true }, edgeLight: { colors: ['#fff69c', '#ffffff'] } } },
    amberPair: { about: 'Two golden lamps orbit on thick flex and unwind together.',
      params: { count: 2, gauge: 0.077, radius: 0.47, span: 1.44, turns: 0.87 }, colors: ['#ffb54a', '#934221', '#ffe88b'] },
    carousel: { about: 'Four small party lights wind into a tight braid before springing apart.',
      params: { count: 4, turns: 1.57, radius: 0.26, length: 0.34, windup: 0.67, stagger: 0.37 }, speed: 1.18,
      colors: ['#fe70ba', '#684adf', '#6ffff0'] },
  },
  build: pendants(false), reduced: pendants(true),
});
