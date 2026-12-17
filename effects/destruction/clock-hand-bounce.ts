import { clamp01, defineEffect, ease, fade, keys } from '../../core/index.ts';
import type { Fx, Role } from '../../core/types.ts';
import { clockHandDial } from '../../shapes/clock-hand-bounce.ts';

type Controls = 'radius' | 'rim' | 'length' | 'width' | 'drop' | 'bounce' | 'spread' | 'delay' | 'specks' | 'grain';
const duration = 2.35;

function clock(fx: Fx<Controls>, quiet: boolean) {
  const p = fx.p;
  const r = p.radius;
  const fixed = p.drop === 0;
  const end = fixed ? 2.2 : 0.86 + p.delay;
  const close = (t: number) => ease.smooth(clamp01((end - t) / (fixed ? 0.37 : 0.53)));
  const open = (t: number) => 0.78 + 0.22 * ease.outCubic(clamp01(t / 0.16));
  fx.shape(clockHandDial, {
    name: 'dial', dur: end, size: u => r * open(u * end) * close(u * end),
    color: 'primary', color2: 'accent', color3: 'secondary', glow: 0.08,
    p: { rim: p.rim, baton: 0.125 },
  });

  // Each centre of mass lies part way up the blade, not at the shared pin.
  for (const side of [-1, 1]) {
    const long = side === 1;
    const name = long ? 'minuteHand' : 'hourHand';
    const length = p.length * r * (long ? 1 : 0.72);
    const width = p.width * r * (long ? 0.95 : 1.14) * (fx.look.edge > 0.2 ? 1.32 : 1);
    const release = 0.32 + (long ? 0 : p.delay);
    const tilt = (long ? 0.57 : 0.64) + fx.rand.range(-0.065, 0.065);
    const blade: Role = long ? 'accent' : 'primary';
    const depth = p.drop * (quiet ? 0.69 : 1);
    const turn = (quiet ? 1.4 : 4.9) * fx.rand.range(0.95, 1.05);
    const run = p.spread * (quiet ? 0.62 : 1) * fx.rand.range(0.95, 1.05);
    fx.sim({
      name,
      init() {
        return { x: side * 0.32 * length * Math.cos(tilt), y: 0.32 * length * Math.sin(tilt),
          vx: side * run, vy: 0, a: tilt, hits: 0, strike: -1, contact: 0, base: 0 };
      },
      step(s, dt, t, rng, io) {
        if (fixed || t < release) return;
        const floor = io.floor?.y ?? -depth;
        s.vy -= (quiet ? 5.8 : 11.5) * io.gravity * dt;
        s.vx += io.wind * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        if (!s.hits) s.a -= turn * dt;
        else {
          const rest = s.a < -Math.PI / 2 ? -Math.PI : 0;
          s.a += (rest - s.a) * (1 - Math.exp(-dt * (s.hits > 1 ? 22 : 6)));
        }
        // Test the low end of the rotating hand, so its tip cannot sink through the ground.
        const sin = Math.sin(s.a);
        const tip = -0.68 * length * sin + width * 0.4;
        const heel = 0.51 * length * sin + width;
        const edge = Math.max(tip, heel, 0.32 * length * sin + 1.84 * width);
        if (s.y - edge <= floor && s.vy < 0) {
          s.y = floor + edge;
          if (s.vy < -1) {
            s.strike = t;
            s.contact = s.x + side * length * (tip > heel ? 0.68 : -0.51) * Math.cos(s.a);
            s.base = floor;
          }
          s.hits++;
          s.vy = s.vy > -0.42 ? 0 : -s.vy * (io.floor?.bounce ?? (quiet ? 0.19 : p.bounce));
          s.vx *= 1 - (io.floor?.friction ?? 0.6);
        }
      },
      draw(s, pen, t, io) {
        const k = open(t) * (fixed ? close(t) : ease.smooth(clamp01((2.23 - t) / 0.43)));
        if (k <= 0) return;
        const dx = side * Math.cos(s.a), dy = Math.sin(s.a);
        const rot = Math.atan2(dy, dx);
        const x = s.x * (fixed || t < release ? k : 1);
        const y = s.y * (fixed || t < release ? k : 1);
        function detail(at: number, size: number, aspect: number, sprite: 'square' | 'diamond' | 'disc' | 'ring', color: Role) {
          const d = (at - 0.32) * length * k;
          pen.mark({ x: x + dx * d, y: y + dy * d, size: size * k, aspect, rot, sprite, color, glow: 0 });
        }
        detail(0.31, width, 0.49 * length / width, 'square', 'secondary');
        detail(0.33, width * 0.63, 0.70 * length / width, 'square', blade);
        detail(0.74, width * 1.67, 0.156 * length / width, 'diamond', blade);
        detail(0.73, width * 0.63, 0.23 * length / width, 'diamond', 'core');
        detail(-0.18, width, 1, 'disc', blade);
        detail(0, width * 1.87, 1, 'disc', 'secondary');
        detail(0, width * 1.46, 1, 'ring', blade);
        detail(0, width * 0.65, 1, 'disc', 'core');
        const u = (t - s.strike) / 0.26;
        if (!quiet && u >= 0 && u < 1 && k > 0.3 && io.density > 0) {
          pen.mark({ x: s.contact, y: s.base, sprite: 'diamond', color: 'accent',
            size: 0.047 * r * (1 - u) * k, aspect: 3.8 + 3 * u, rot: 0 });
          const n = Math.round(5 * io.density * Math.sqrt(io.intensity));
          for (let j = 0; j < n; j++) {
            const a = (j + 0.5) * Math.PI / n;
            const d = (0.09 + 0.22 * ease.out(u)) * r;
            pen.mark({ x: s.contact + d * Math.cos(a), y: s.base + d * Math.sin(a),
              sprite: 'spark', size: width * 0.8 * (1 - u) * k, aspect: 2.4, rot: a, color: blade });
          }
        }
      },
    });
  }
  fx.sprites({
    name: 'specks', sprite: 'disc', count: p.specks * fx.intensity, emit: 1.06, life: [0.78, 1.08],
    from: { shape: 'line', from: [-0.94 * r, r], to: [0.94 * r, r] },
    gravity: (quiet ? 2.1 : 4.15) * r, speed: [0, 0.15], dir: 0, spread: 6.28,
    size: [p.grain * 0.6, p.grain * 1.25], sizeOver: keys([0, 0], [0.15, 1], [0.78, 1], [1, 0]),
    color: fx.recoloured('specks', true) ? 'primary' : 'core', glow: 0.32, alphaOver: fade(0.08, 0.16),
  });
  fx.sound('coin', { at: 0.08, volume: 0.28, pitch: 1.32 });
  if (!fixed) {
    fx.sound('hit', { at: 0.32, volume: 0.32, pitch: 1.7 });
    fx.sound('hit', { at: 0.32 + p.delay, volume: 0.25, pitch: 1.24 });
  }
}

export default defineEffect({
  id: 'destruction.clock-hand-bounce', title: 'Falling clock hands', category: 'destruction',
  use: 'Play at the spindle of a broken clock as its minute and hour hands fall free and bounce on the floor.',
  find: {
    en: ['clock pointers falling and bouncing', 'clock hands drop and rebound', 'broken watch hands', 'hour and minute hands fall off', 'clock face breaking'],
    zh: ['时钟指针掉落弹跳', '钟表指针脱落', '时针分针反弹', '破碎表盘'],
  },
  events: ['break.glass'], timing: 'once', duration, kind: 'debris', objects: ['dial'],
  extent: 1.88, extentMax: 2.35, center: [0, -0.16],
  params: {
    radius: { default: 1.32, min: 1, max: 1.5, about: 'Half the width of the clock case.' },
    rim: { default: 0.09, min: 0.055, max: 0.15, about: 'Thickness of the bevel around the dial.' },
    length: { default: 0.69, min: 0.53, max: 0.8, about: 'Reach of the longer hand relative to the clock radius.' },
    width: { default: 0.049, min: 0.036, max: 0.064, about: 'Thickness of the hands and their pivot rings.' },
    drop: { default: 1.53, min: 0, max: 1.9, about: 'Distance to the floor, or 0 to leave the hands pinned to the clock.' },
    bounce: { default: 0.62, min: 0.32, max: 0.77, about: 'Fraction of fall speed kept on each rebound.' },
    spread: { default: 0.85, min: 0.46, max: 1.18, about: 'Outward speed as the two hands separate.' },
    delay: { default: 0.17, min: 0.06, max: 0.32, about: 'Pause between the minute and hour hands breaking loose.' },
    specks: { default: 18, min: 0, max: 90, about: 'Number of flecks falling over the face, 0 for none.' },
    grain: { default: 0.034, min: 0.022, max: 0.058, about: 'Radius of the falling specks.' },
  },
  variants: {
    snowClock: { about: 'White specks fall across an intact midnight clock for a winter countdown.',
      colors: ['#74b8ed', '#334670', '#ffc874'], parts: { specks: { colors: '#ffffff' } },
      params: { drop: 0, specks: 86, grain: 0.045, radius: 1.44 }, speed: 0.78 },
    brass: { about: 'Heavy brass pointers land with a short hop and little scatter.',
      colors: ['#eda345', '#914526', '#ffe085'], params: { width: 0.063, rim: 0.14, spread: 0.54, bounce: 0.33, specks: 6 } },
    spring: { about: 'Long enamel hands spring far apart like a toy clock coming undone.',
      colors: ['#ff608a', '#6c398f', '#42e2bd'], params: { bounce: 0.76, spread: 1.15, length: 0.77, delay: 0.28, specks: 0 } },
  },
  build(fx) { clock(fx, false); },
  reduced(fx) { clock(fx, true); },
});
