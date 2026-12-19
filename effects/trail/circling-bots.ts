import { defineEffect, TAU } from '../../core/index.ts';
import { escortBot } from '../../shapes/circling-bots.ts';

const patrol = (calm: boolean): NonNullable<Parameters<typeof defineEffect>[0]['build']> => fx => {
  const { count, radius, depth, size, length, width, surge, fins } = fx.p as Record<
    'count' | 'radius' | 'depth' | 'size' | 'length' | 'width' | 'surge' | 'fins', number>;
  const k = Math.sqrt(fx.intensity);
  const start = fx.rand.angle();
  const beat = fx.rand.angle();
  const n = Math.round(count);
  const span = TAU / n;
  const close = { size: (u: number) => Math.max(0, 1 - u * 1.42) ** 2 };
  const cut = {
    size: (u: number) => Math.max(0, 1 - (u * 3.55) ** 1.5),
    alpha: (u: number) => Math.max(0, 1 - (u * 3.55) ** 3),
  };
  const point = (a: number, offset: number): [number, number] => [
    k * (radius + offset) * Math.cos(a), k * (radius * depth + offset) * Math.sin(a),
  ];
  const angle = (i: number, u: number) => start + i * span + (calm
    ? 0.045 * Math.sin(TAU * u + beat)
    : TAU * u + surge * Math.sin(2 * TAU * u + beat));

  // Each wake occupies a fraction of the gap to the next bot, leaving open space between flights.
  for (let i = 0; i < n; i++) {
    const arc = length * span * (calm ? 0.8 : 1);
    const wake = (s: number, u: number) => angle(i, u) - arc * (1 - s);
    fx.ribbon({ name: 'trails', close: cut, segments: 36, width: k * width, glow: 0.48,
      color: ['secondary', 'good', 'good', 'good'], taper: s => Math.sqrt(s) * (1.22 - 0.22 * s),
      path: (s, u) => point(wake(s, u), 0) });
    fx.ribbon({ name: 'filaments', close: cut, segments: 28, width: k * width * 0.26, glow: 0.58,
      color: ['good', 'core', 'good'], taper: s => 0.95 * Math.sin(Math.PI * s),
      path: (s, u) => point(wake(0.24 + s * 0.76, u), -width * 0.14) });
    fx.ribbon({ name: 'slipstream', close: cut, segments: 22, width: k * width * (fx.look.theme.pixel > 0 ? 0.67 : 0.46), glow: 0.28,
      color: ['accent', 'good', 'good'], taper: s => Math.sqrt(Math.sin(Math.PI * s)),
      path: (s, u) => point(wake(0.1 + s * 0.74, u), width * (0.33 + 0.49 * Math.sin(Math.PI * s))) });
  }
  for (let i = 0; i < n; i++) {
    const turn = (u: number) => angle(i, u);
    const gaze = (u: number) => -Math.sin(turn(u));
    const blink = fx.rand.angle();
    fx.shape(escortBot, { name: 'bots', close, pos: u => point(turn(u), 0),
      size: u => k * size * (1 + 0.13 * gaze(u)), rot: u => -0.2 * gaze(u),
      color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
      p: { gaze, fins, blink: u => calm ? 1 : 1 - 0.76 * Math.max(0, Math.cos(blink + TAU * u)) ** 84 } });
  }
  fx.sound('hit', { pitch: 1.8, volume: 0.12 });
};

export default defineEffect({
  id: 'trail.circling-bots', title: 'Circling bots with green trails', category: 'trail',
  use: 'Place at the centre of a friendly patrol to send a squad of scout bots around it with green exhaust trails.',
  find: {
    en: ['circling bots green trail', 'orbiting robot companions', 'drone squad with green exhaust', 'friendly scout patrol', 'robots flying in a circle'],
    zh: ['机器人环绕绿色拖尾', '无人机编队巡逻', '环绕飞行的机械伙伴', '绿色尾迹', '侦察机器人绕圈'],
  },
  events: ['buff.defense'], kind: 'orbit', objects: ['bots'],
  timing: 'loop', duration: 4, release: 0.52, extent: 2.56, extentMax: 3.36,
  params: {
    count: { default: 3, min: 2, max: 5, about: 'Number of scouts in the formation, rounded to a whole bot.' },
    radius: { default: 1.88, min: 1.55, max: 2.55, about: 'Horizontal reach of the patrol from its centre.' },
    depth: { default: 0.76, min: 0.58, max: 1, about: 'Height of the orbit relative to its width.' },
    size: { default: 0.56, min: 0.38, max: 0.69, about: 'Size of each scout including its aerial and side pods.' },
    length: { default: 0.76, min: 0.52, max: 0.94, about: 'Fraction of the gap between scouts occupied by each trail.' },
    width: { default: 0.22, min: 0.12, max: 0.34, about: 'Width of the green exhaust at the engine.' },
    surge: { default: 0.13, min: 0.025, max: 0.3, about: 'Amount of acceleration through the two bends of each lap.' },
    fins: { default: 0.743, min: 0.65, max: 0.82, about: 'Spacing of the stabiliser pods on either side of the visor.' },
  },
  variants: {
    escort: { about: 'Two large escorts flank a convoy on a slow, low oval.', speed: 0.74, params: { count: 2, size: 0.67, depth: 0.58, length: 0.58 } },
    interceptors: { about: 'Five small blue interceptors race around a wide perimeter.', colors: ['#47e9ff', '#394ab4', '#ffeb71'], speed: 1.42, params: { count: 5, radius: 2.47, size: 0.42, width: 0.15 } },
    quarantine: { about: 'An amber cordon of four guards leaves a nearly continuous warning circle.', colors: ['#ffa91b', '#be3542', '#fff79d'], params: { count: 4, depth: 1, length: 0.94, width: 0.32 } },
  },
  build: patrol(false), reduced: patrol(true),
});
