import { defineEffect, ease, fall } from '../../core/index.ts';
import { burst } from '../../shapes/basic.ts';
import { socketHead } from '../../shapes/bolt-rim-arcs.ts';

export default defineEffect({
  id: 'light.bolt-rim-arcs',
  title: 'Bright arcs on a metal bolt',
  category: 'light',
  use: 'Center on a fastener as a tool bites and bright crescents race around the hex head.',
  find: {
    en: ['bright metal arcs on bolt', 'hex bolt glint', 'socket head sparks', 'fastener rim flash', 'polished steel arcs'],
    zh: ['螺栓金属弧光', '六角螺栓反光', '螺丝火花', '金属边缘闪光'],
  },
  events: ['hit.light'],
  timing: 'once', duration: 0.92, extent: 1.76, extentMax: 2.35,
  kind: 'sweep', objects: ['bolt'], elemental: true,
  params: {
    radius: { default: 1, min: 0.68, max: 1.26, about: 'Size of the bolt and its surrounding arcs.' },
    socket: { default: 0.25, min: 0.15, max: 0.36, about: 'Width of the recessed hex drive relative to the head.' },
    count: { default: 3, min: 2, max: 5, about: 'Number of crescents that catch the light in turn.' },
    reach: { default: 0.57, min: 0.32, max: 0.72, about: 'How far each arc bows out from the bevel.' },
    width: { default: 0.125, min: 0.075, max: 0.21, about: 'Thickness of the polished arc at its widest point.' },
    sweep: { default: 0.51, min: 0.32, max: 0.61, about: 'Seconds for one reflection to sweep past the bolt.' },
    sparks: { default: 9, min: 3, max: 17, about: 'Number of chips of light thrown off at first contact.' },
  },
  variants: {
    brass: { about: 'A slow pair of golden reflections for a polished brass fitting.', colors: ['#e7a637', '#703515', '#ffdf7e', '#fff6d9'], params: { count: 2, width: 0.18, sweep: 0.61, sparks: 3 } },
    shortCircuit: { about: 'Five thin blue arcs flare beyond the washer in a short circuit.', colors: ['#56d7ff', '#303899', '#96fff7'], params: { count: 5, width: 0.085, reach: 0.7, sweep: 0.37, sparks: 16 } },
    snug: { about: 'A tight, quick glint on a small screw with no loose sparks.', scale: 0.76, params: { socket: 0.32, reach: 0.32, sweep: 0.36 }, parts: { sparks: { off: true } } },
  },
  build(fx) {
    const { radius, socket, count, reach, width, sweep, sparks } = fx.p as Record<
      'radius' | 'socket' | 'count' | 'reach' | 'width' | 'sweep' | 'sparks', number>;
    const r = radius * Math.sqrt(fx.intensity);
    const start = fx.rand.range(0.45, 2.68);
    const n = Math.round(count);
    const travel = fx.reduced ? 0.26 : 1;
    const clamp = (u: number) => Math.min(1, Math.max(0, u));
    const size = (u: number) => r * ease.outCubic(clamp(u / 0.16)) * (1 - clamp((u - 0.67) / 0.3)) ** 1.65;
    fx.shape(socketHead, {
      name: 'bolt', size, dur: fx.duration, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
      p: { socket, angle: u => start + 1.45 * travel * u, sweep: u => (u - 0.36) * 2.5 * travel },
    });

    for (let i = 0; i < n; i++) {
      const at = 0.085 + 0.12 * i / (n - 1);
      const angle = start + i * 2 * Math.PI / n;
      const span = 5.4 / n;
      const bow = reach * fx.rand.range(0.87, 1.08);
      const arcRadius = (u: number) => size((at + u * sweep) / fx.duration);
      const path = (s: number, u: number): [number, number] => {
        const a = angle + span * (s + 0.35 * travel * u);
        const d = arcRadius(u) * (0.68 + bow * Math.sin(Math.PI * s)) * (1 - 0.16 * u * u);
        return [d * Math.cos(a), d * Math.sin(a)];
      };
      const band = {
        name: 'arcs', at, dur: sweep, segments: 28, path,
        head: (u: number) => 1 - travel * (1 - ease.outCubic(clamp(u / 0.68))),
        tail: (u: number) => travel * clamp((u - 0.27) / 0.73) ** 1.5,
        taper: (s: number) => Math.sin(Math.PI * s) ** 0.68,
      };
      const weight = (u: number) => arcRadius(u) * width * Math.sin(Math.PI * u) ** 0.72;
      fx.ribbon({ ...band, width: u => 1.75 * weight(u), color: ['secondary', 'accent', 'secondary'], glow: 0.1 });
      fx.ribbon({ ...band, width: weight, color: ['accent', 'core', 'core', 'accent'], glow: 0.87 });
      fx.shape(burst, {
        name: 'glints', at, dur: sweep,
        pos: u => path(band.tail(u) + (band.head(u) - band.tail(u)) * 0.68, u),
        size: u => arcRadius(u) * (width + 0.15) * Math.sin(Math.PI * u) ** 1.6,
        rot: u => angle + 0.56 * travel * u, color: 'secondary', color2: 'core', glow: 0.58,
        p: { radius: 0.96, spikes: 4, sharp: 2.45, inner: 0.24, jitter: 0.08 },
      });
    }
    // Chips skim the two leading flats as each reflection catches the tool.
    const chips = Math.round(sparks * fx.intensity);
    for (let j = 0; j < 2; j++) {
      const angle = start + j * 2 * Math.PI / n;
      const speed = r * (fx.reduced ? 1.7 : 4.8);
      fx.sprites({
        name: 'sparks', sprite: 'spark', at: 0.1 + j * 0.12 / (n - 1), emit: 0.047,
        count: j === 0 ? Math.ceil(chips * 0.58) : Math.floor(chips * 0.42),
        from: { shape: 'point', at: [0.68 * r * Math.cos(angle), 0.68 * r * Math.sin(angle)] },
        dir: angle + 0.95, spread: 0.91, life: [0.17, 0.35], speed: [0.64 * speed, speed],
        gravity: 5.2 * r, drag: 3.8, rot: 'velocity', aspect: [1.6, 3.1],
        size: [0.034 * r, 0.064 * r], sizeOver: fall(0.26), color: ['core', 'accent', 'primary'], glow: 0.82,
      });
    }
    fx.sound('hit', { at: 0.095, volume: 0.32, pitch: 1.65 });
    fx.feel({ shake: 0.04 });
  },
});
