import { defineEffect, keys } from '../../core/index.ts';
import { morseLens, quadcopter } from '../../shapes/drone-morse.ts';

const tau = Math.PI * 2;
// SOS: a dot takes one unit, a dash three. Leave a full word space before repeating.
const marks = [[0, 1], [2, 1], [4, 1], [8, 3], [12, 3], [16, 3], [22, 1], [24, 1], [26, 1]] as const;

function keyed(u: number, edge: number): number {
  // Split the seven-unit word space around the seam so the airframe can settle first.
  const t = 34 * u - 1;
  for (const [start, length] of marks) {
    const dt = t - start;
    if (dt >= 0 && dt < length) {
      const a = Math.min(1, dt / edge, (length - dt) / edge);
      return a * a * (3 - 2 * a);
    }
  }
  return 0;
}

export default defineEffect({
  id: 'light.drone-morse', title: 'Drone lights blinking Morse code', category: 'light',
  use: 'Place at a hovering rescue drone to transmit SOS in synchronized short and long flashes.',
  find: {
    en: ['drone lights blinking morse code', 'quadcopter SOS signal', 'drone distress beacon', 'short and long navigation light flashes'],
    zh: ['无人机灯光闪烁摩尔斯电码', '四旋翼求救信号', '无人机短长闪灯', '摩斯密码求救灯'],
  },
  events: ['player.lowhealth'], kind: 'lamprow', objects: ['airframe'], elemental: true,
  timing: 'loop', duration: 6, release: 0.42, extent: 2.1, extentMax: 2.8,
  params: {
    span: { default: 1.12, min: 0.82, max: 1.36, about: 'Distance from the centre to each pair of wing lights.' },
    depth: { default: 0.72, min: 0.53, max: 0.93, about: 'Front and rear light offset from the wing axis.' },
    rotor: { default: 0.52, min: 0.36, max: 0.63, about: 'Radius of each rotor guard.' },
    lens: { default: 0.7, min: 0.45, max: 0.96, about: 'Size of each signalling lamp and its flare.' },
    rays: { default: 0.86, min: 0.36, max: 0.98, about: 'Horizontal reach of the diffraction points.' },
    edge: { default: 0.19, min: 0.09, max: 0.47, about: 'Rise and fall time as a fraction of one Morse dot.' },
    hover: { default: 0.13, min: 0, max: 0.27, about: 'Hover excursion in units, 0 to stay in place.' },
  },
  variants: {
    rescue: { about: 'Large amber rescue lamps on a wide airframe.', colors: ['#ff9632', '#8b3f2f', '#ffe460'], params: { span: 1.32, lens: 0.96 } },
    scout: { about: 'A compact blue scout with small rotors and narrow glints.', colors: ['#39c6ff', '#32529b', '#8cfff8'], params: { span: 0.84, depth: 0.55, rotor: 0.38, rays: 0.4, lens: 0.55 } },
    fixed: { about: 'Slow, soft-edged pulses from a stationary drone for a distant waypoint.', speed: 0.7, params: { hover: 0, edge: 0.47, depth: 0.92, rotor: 0.61 } },
    codedEyes: {
      about: 'Two red robot eyes flash SOS in short and long bursts.',
      colors: ['#ffbb52', '#651124', '#f22a37'],
      params: { hover: 0, span: 0.82, depth: 0.53, lens: 0.96, rays: 0.58, edge: 0.13 },
      parts: {
        airframe: { off: true },
        frontLights: { stretch: [1, 1.8], offset: [0, 0.954] },
        rearLights: { offset: [0, -0.53] },
      },
    },
  },
  build(fx) {
    const { span, depth, rotor, lens, rays, edge, hover } = fx.p as Record<'span' | 'depth' | 'rotor' | 'lens' | 'rays' | 'edge' | 'hover', number>;
    const phase = fx.rand.next() * tau;
    const angle = fx.rand.next() * tau;
    const k = Math.sqrt(fx.intensity);
    const drift = fx.reduced ? 0 : hover;
    const at = (u: number): [number, number] => [
      k * drift * 0.58 * Math.sin(tau * u + phase),
      k * drift * Math.sin(2 * tau * u + phase),
    ];
    const key = (u: number) => fx.reduced ? 0.54 + 0.18 * keyed(u, 0.45) : keyed(u, edge);
    const box = Math.max(span + rotor + 0.07, span + lens * rays + 0.04, depth + lens * 0.75);
    const frame = { pos: at, size: box * k, close: { size: keys([0, 1], [0.78, 0]) } };
    fx.shape(quadcopter, {
      ...frame, name: 'airframe', color: 'secondary', color2: 'primary', color3: 'accent',
      p: { span: span / box, depth: depth / box, rotor: rotor / box, trim: 0.022,
        turn: u => angle + (fx.reduced ? 0 : tau * 9 * u) },
    });
    for (const row of [-1, 1]) {
      fx.shape(morseLens, {
        ...frame, name: row > 0 ? 'rearLights' : 'frontLights', glow: 0.8,
        close: { ...frame.close, p: { key: keys([0, 1], [0.35, 0]) } },
        color: row > 0 ? 'primary' : 'accent', color2: row > 0 ? 'accent' : 'primary', color3: 'core',
        p: { key, ray: rays, flat: fx.look.solid > 0 ? 1 : 0, span: span / box, row: row * depth / box,
          lens: lens * (row > 0 ? 0.87 : 1) / box },
      });
    }
    fx.sound('pop', { volume: 0.18, pitch: 1.4 });
  },
});
