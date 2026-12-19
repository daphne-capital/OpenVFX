import { defineEffect } from '../../core/index.ts';
import type { Fx } from '../../core/types.ts';

const duration = 1.8;
const tau = 2 * Math.PI;
const smooth = (x: number) => {
  const t = Math.max(0, Math.min(1, x));
  return t * t * (3 - 2 * t);
};

function weave(fx: Fx, calm: boolean) {
  const p = fx.p;
  const k = Math.sqrt(fx.intensity);
  const flat = fx.look.solid > 0;
  const count = Math.max(3, Math.round(p.count! * Math.sqrt(k) * (calm ? 0.7 : 1)));
  const angle = fx.rand.angle();
  const parts = ['loops', 'wisps', 'twists'] as const;
  const roles = ['primary', 'secondary', 'accent'] as const;
  for (let i = 0; i < count; i++) {
    const j = i % 3;
    const lane = i / (count - 1) - 0.5;
    const phase = angle + 2.4 * i;
    const at = j * 0.055 + fx.rand.range(0, 0.04);
    const dur = duration - at - 0.08;
    const weight = fx.rand.range(0.8, 1.08);
    const turns = fx.rand.range(1.48, 2.09);
    const width = p.width! * k * (j === 1 ? 0.87 : 1) * (fx.look.theme.pixel > 0 ? 1.65 : flat ? 1.28 : 1);
    const head = (u: number) => smooth(u / (calm ? 0.26 : 0.17));
    const unravel = 0.62 + 0.045 * j;
    const tail = (u: number) => smooth((u - unravel) / 0.25);
    const taper = (s: number) => 0.57 + 0.43 * Math.sin(Math.PI * s);
    const path = (s: number, u: number): [number, number] => {
      const t = u * dur;
      const taut = p.tension! * smooth((u - 0.14) / 0.38);
      const curl = p.curl! * (1 - taut);
      const a = s * tau * turns * (i % 2 ? -1 : 1) + phase + (calm ? 0.15 : 1.6) * u;
      const b = 0.47 + 0.53 * Math.sin(s * Math.PI);
      const x = lane * p.spread! + curl * b * (Math.sin(a) + 0.48 * Math.sin(1.53 * a + phase));
      const y = (0.5 - s) * p.length! * (1 + 0.48 * taut) + curl * (0.84 * Math.cos(a) + 0.26 * Math.cos(phase));
      const travel = 0.5 * t * t * weight * (calm ? 0.17 : 1);
      const height = k * y - p.drop! * fx.look.gravity * travel;
      return [k * x + fx.look.wind * travel, Math.max(fx.look.floor?.y ?? -Infinity, height)];
    };
    const strand = { name: parts[j]!, at, dur, path, head, tail, taper, segments: 36, color: roles[j]! };
    const thread = (u: number) => width * (1 - smooth((u - unravel - 0.04) / 0.21));
    fx.ribbon({ ...strand, width: thread, glow: 0.46 });
    fx.ribbon({ ...strand, segments: 9, color: [roles[j]!, 'core', roles[j]!], glow: 0.9,
      width: u => thread(u) * (flat ? 0.67 : 1.18),
      head: u => Math.min(head(u), 0.21 + 0.93 * u),
      tail: u => Math.max(tail(u), 0.93 * u),
    });
  }
  fx.sound('whoosh', { volume: 0.18, pitch: 1.4 });
}

export default defineEffect({
  id: 'ambient.tangled-filaments',
  title: 'Falling tangled filaments',
  category: 'ambient',
  use: 'Play at the release point when a loose knot of fine threads falls through the air.',
  find: {
    en: ['tangled filament strands falling', 'falling tangled threads', 'loose fibers dropping', 'drifting skein of silk'],
    zh: ['缠绕的丝线飘落', '细丝坠落', '乱线团下落'],
  },
  events: ['hit.light'],
  timing: 'once', duration, extent: 2.8, extentMax: 4.4, center: [0, -0.9],
  kind: 'cord', objects: [], elemental: true,
  params: {
    count: { default: 6, min: 4, max: 9, about: 'How many fine strands make up the tangle.' },
    spread: { default: 1.35, min: 0.6, max: 2.1, about: 'Distance between the two outer strands.' },
    curl: { default: 0.52, min: 0.3, max: 0.78, about: 'Radius of the loops in each thread.' },
    length: { default: 1.85, min: 1.3, max: 2.45, about: 'Length of the hanging skein before stretching.' },
    width: { default: 0.091, min: 0.046, max: 0.125, about: 'Thickness of each fiber.' },
    drop: { default: 1.95, min: 0.6, max: 2.5, about: 'Downward acceleration as the strands come loose.' },
    tension: { default: 0.18, min: 0, max: 1, about: 'How far the threads pull straight, with 0 keeping every curl.' },
  },
  variants: {
    gatherLight: { about: 'Loose glowing fibers draw together into a narrow bundle of light.', colors: ['#34edcc', '#3ca7ff', '#ffda7c'], glow: 1.85, gravity: 0, speed: 0.85, params: { count: 9, spread: 0.6, curl: 0.78, length: 1.85, width: 0.073, tension: 0.94 } },
    straighten: { about: 'Glowing knots pull taut into parallel threads of light.', colors: ['#58efff', '#9670ff', '#ff92ee'], glow: 1.8, gravity: 0, params: { tension: 1, spread: 1.85, curl: 0.68 } },
    pullRibbons: {
      about: 'Four tangled ribbons pull straight into parallel bands as the tension builds.',
      colors: ['#ea3959', '#ed9015', '#009f9d', '#ffcf88'], glow: 0, gravity: 0, speed: 0.84,
      params: { count: 4, width: 0.125, spread: 1.52, curl: 0.62, length: 1.6, tension: 1 },
      parts: { loops: { size: 2.5 }, wisps: { size: 2.85 }, twists: { size: 2.5 } },
    },
    copper: { about: 'A short, heavy snarl of copper wire drops quickly.', colors: ['#fa9147', '#bd4e36', '#ffd681'], speed: 1.25, params: { length: 1.3, width: 0.09, count: 4, drop: 2.5 } },
    gossamer: { about: 'Fine blue silk drifts down in a wide airy veil.', colors: ['#479ddd', '#455bbe', '#36bdbf'], speed: 0.82, params: { width: 0.074, spread: 2.1, drop: 1.1, count: 8, curl: 0.33 } },
  },
  build(fx) { weave(fx, false); },
  reduced(fx) { weave(fx, true); },
});
