import { defineEffect, keys } from '../../core/index.ts';
import { ropePearl } from '../../shapes/falling-rope-beads.ts';

export default defineEffect({
  id: 'ambient.falling-rope-beads',
  title: 'Beads falling from a hanging rope',
  category: 'ambient',
  use: 'Place at the lowest point of a suspended rope as a row of beads breaks loose and falls away.',
  find: {
    en: ['beads falling from hanging rope', 'pearls dropping off a cord', 'loose beads on sagging string', 'drips from a rope'],
    zh: ['悬绳上的珠子掉落', '绳子滴水', '垂绳落珠', '珠串散落'],
  },
  events: ['hit.light'],
  timing: 'once',
  duration: 1.85,
  extent: 2.15,
  center: [0, -0.46],
  extentMax: 2.85,
  kind: 'drops',
  objects: ['rope', 'braid'],
  params: {
    count: { default: 7, min: 4, max: 10, about: 'Number of beads suspended along the rope.' },
    span: { default: 1.9, min: 1.45, max: 2.45, about: 'Horizontal distance from the middle to each end of the rope.' },
    sag: { default: 1.08, min: 0.45, max: 1.65, about: 'Height of the ends above the low point.' },
    thickness: { default: 0.12, min: 0.06, max: 0.19, about: 'Width of the twisted rope.' },
    radius: { default: 0.145, min: 0.09, max: 0.19, about: 'Radius of a hanging bead before it lets go.' },
    delay: { default: 0.28, min: 0.14, max: 0.46, about: 'Seconds before the first bead lets go.' },
    cascade: { default: 0.64, min: 0.3, max: 0.78, about: 'Time between the first and last releases in seconds.' },
    pull: { default: 17, min: 10, max: 21, about: 'Downward acceleration of the detached beads.' },
  },
  variants: {
    waterChain: {
      about: 'A close chain of cool water beads clings to a fine line before dripping free.',
      colors: ['#46cfff', '#2166b2', '#95f7ff', '#f1ffff'],
      params: { count: 10, span: 1.65, sag: 0.68, thickness: 0.065, radius: 0.125, delay: 0.46, cascade: 0.77 },
    },
    garnet: {
      about: 'A few heavy garnets tumble from a deep loop of gold braid.',
      colors: ['#e53255', '#762138', '#ffab46', '#fff2cc'],
      params: { count: 5, sag: 1.52, thickness: 0.17, radius: 0.19, pull: 21, cascade: 0.38 },
    },
    loosePearls: {
      about: 'Pale pearls scatter in quick succession from a long shallow string.',
      colors: ['#ffe7d9', '#ad779a', '#ddab77', '#fffafa'],
      params: { count: 9, span: 2.36, sag: 0.5, thickness: 0.075, cascade: 0.33, delay: 0.16 },
      speed: 1.2,
    },
  },
  build(fx) { draw(fx, false); },
  reduced(fx) { draw(fx, true); },
});

function draw(fx: Parameters<Parameters<typeof defineEffect>[0]['build']>[0], calm: boolean) {
  const { span, sag, thickness, radius, delay, cascade, pull } = fx.p as Record<'span' | 'sag' | 'thickness' | 'radius' | 'delay' | 'cascade' | 'pull', number>;
  const count = Math.max(3, Math.round(fx.p.count! * Math.sqrt(fx.intensity)));
  const end = delay + cascade + 0.42;
  const height = (s: number) => sag * (2 * s - 1) ** 2;
  const width = keys([0, 0], [0.07, 1], [0.78, 1], [1, 0]);
  const turns = Math.round(0.85 * span / thickness);
  fx.ribbon({
    name: 'rope', dur: end, color: 'secondary', taper: () => 1, width: u => thickness * width(u),
    path: s => [span * (2 * s - 1), height(s)],
  });
  fx.ribbon({
    name: 'braid', dur: end, color: 'accent', taper: () => 1, width: u => thickness * 0.57 * width(u), segments: turns * 6,
    path: (s, u) => [span * (2 * s - 1), height(s) + thickness * width(u) * 0.29 * Math.sin(s * turns * 2 * Math.PI)],
  });
  const sizeOver = keys([0, 1], [0.58, 1], [0.83, 0.65], [1, 0]);
  for (let i = 0; i < count; i++) {
    const s = (i + 0.5) / count;
    const x = span * (2 * s - 1);
    const r = Math.min(radius, span * 0.85 / count) * (1 - 0.16 * (i % 3));
    const top = height(s) - thickness * 0.28;
    const y = top - r * 1.27;
    const rank = Math.round(Math.abs(i - (count - 1) / 2) * 2) - (i < (count - 1) / 2 ? 1 : 0);
    const at = delay + cascade * rank / (count - 1);
    const drift = (calm ? 0 : 0.32) * (2 * s - 1);
    const grow = keys([0, 0], [0.1 / at, 1], [1, 1]);
    const face = i % 3 === 1 ? 'accent' : 'primary';
    fx.shape(ropePearl, {
      name: 'beads', dur: at, pos: [x, y], size: u => r * grow(u) / 0.62,
      color: face, color2: 'secondary', color3: 'core',
    });
    const paint = (dx: number, dy: number, scale: number, color: 'secondary' | 'primary' | 'core' | 'accent') => {
      const px = x + r * dx, py = y + r * dy;
      fx.sprites({
        name: 'falling', at, sprite: 'disc', count: 1, from: { shape: 'point', at: [px, py] },
        speed: Math.abs(drift), dir: drift < 0 ? Math.PI : 0, spread: 0, gravity: pull * (calm ? 0.25 : 1),
        life: 0.54, size: 1.18 * r * scale / fx.look.chunk, sizeOver, alphaOver: 1, color, glow: 0,
      });
    };
    paint(0, 0, 1, 'secondary');
    paint(-0.06, 0.1, 0.8, face);
    paint(-0.31, 0.4, 0.23, 'core');
    if (rank % 2 === 0) fx.sound('pop', { at, volume: 0.22, pitch: 1.25 - 0.36 * s });
    if (!calm) fx.sprites({
      name: 'flecks', at, sprite: 'spark', count: 2 * fx.intensity, from: { shape: 'point', at: [x, top] },
      life: [0.13, 0.25], speed: [0.55, 1.45], gravity: pull * 0.5, size: r * 0.33, sizeOver,
      color: ['core', 'accent'], glow: 0.4,
    });
  }
}
