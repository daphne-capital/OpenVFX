import { defineEffect, fade, keys } from '../../core/index.ts';

// A stem that rolls back over itself. Keep the tangent vertical at the join
// so the first turn of the scroll flows straight out of the rising smoke.
function scroll(s: number, phase: number, height: number, bend: number, radius: number, side: number): [number, number] {
  const t = Math.min(1, s / 0.63);
  const roll = Math.max(0, (s - 0.63) / 0.37);
  const angle = roll * (7.4 + 1.18 * Math.sin(phase - 0.65));
  const r = radius * (1 - 0.85 * roll * roll) * (1 + 0.13 * Math.sin(2 * angle - phase) * roll);
  const stem = Math.sin(t * 7.8 - phase) * Math.sin(Math.PI * t) ** 2;
  const lean = t * t * (3 - 2 * t) * (0.3 * Math.sin(phase) - 0.8 * side);
  return [bend * stem + radius * lean + side * (radius - r * Math.cos(angle)),
    height * t + r * Math.sin(angle)];
}

export default defineEffect({
  id: 'smoke.pipe-embers',
  title: 'Curling pipe smoke with embers',
  category: 'smoke',
  use: 'Place at the rim of a lit pipe bowl for a rolling thread of smoke and drifting cinders until the pipe goes out.',
  find: {
    en: ['curling pipe smoke with embers', 'smoking pipe wisps', 'tobacco smoke tendrils', 'smouldering bowl sparks'],
    zh: ['烟斗袅袅青烟与火星', '烟斗烟雾', '烟丝余烬', '盘旋的轻烟'],
  },
  events: [],
  kind: 'vapour', objects: [],
  timing: 'loop', duration: 3, release: 0.6,
  extent: 1.25, center: [0, 0.98], extentMax: 1.8,
  params: {
    height: { default: 1.65, min: 1.15, max: 2.05, about: 'Height of the stem before its tip rolls over.' },
    width: { default: 0.16, min: 0.1, max: 0.24, about: 'Thickness of the smoke at the folds.' },
    sway: { default: 0.26, min: 0.1, max: 0.44, about: 'Sideways sweep of the rising bends.' },
    curl: { default: 0.34, min: 0.21, max: 0.46, about: 'Radius of the scroll at the top.' },
    rate: { default: 12, min: 5, max: 22, about: 'Number of glowing flecks shed per second.' },
    size: { default: 0.068, min: 0.045, max: 0.09, about: 'Half width of the largest embers.' },
    buoyancy: { default: 1.35, min: 0.65, max: 1.8, about: 'How quickly heat lifts the embers away from the bowl.' },
  },
  variants: {
    lastDraw: { about: 'A thin blue thread with just a few flecks for a dying pipe.', colors: ['#a4b8d2', '#647fa5', '#ff9046'], params: { width: 0.1, height: 1.3, rate: 5, sway: 0.14 }, speed: 0.72 },
    stoked: { about: 'Freshly stoked tobacco sends a thick twist and a shower of orange coals aloft.', colors: ['#d3bfac', '#867b86', '#ff722d'], params: { rate: 22, size: 0.075, width: 0.23, buoyancy: 1.75 } },
    incense: { about: 'A tall violet plume rolls into a broad spiral over a slow burning censer.', colors: ['#c08bff', '#7552bc', '#ffe186'], params: { height: 2, curl: 0.45, sway: 0.38, rate: 6 }, speed: 0.82 },
  },
  build(fx) {
    const { height, width, sway, curl, rate, size, buoyancy } = fx.p;
    const flat = fx.look.solid > 0;
    const k = Math.sqrt(fx.intensity);
    const turn = Math.PI * 2;
    const close = {
      size: keys([0, 1], [0.2, 0.84], [0.76, 0]),
      alpha: keys([0, 1], [0.36, 0.94], [0.76, 0]),
    };
    for (let i = 0; i < 3; i++) {
      const fork = i === 1;
      const fine = i === 2;
      const side = fork ? -1 : 1;
      const path = (s: number, u: number): [number, number] => {
        const phase = u * turn + (fork ? 1.2 : 0);
        const h = height * (fork ? 0.65 : 1) * (1 + 0.045 * Math.sin(phase));
        const r = curl * (fork ? 0.61 : 1) * (1 + 0.14 * Math.cos(phase));
        const [x, y] = scroll(s, phase, h, sway * (fork ? 0.85 : 1), r, side);
        const split = fine ? width * Math.sin(s * 12 - phase) * Math.sin(s * Math.PI) * 0.57 : 0;
        return [x + split, y];
      };
      fx.ribbon({
        name: fork ? 'wisp' : fine ? 'filament' : 'smoke', path, dur: 3, segments: 72,
        head: 1, tail: 0, width: width * k * (fork ? 0.61 : fine ? 0.32 : 1),
        taper: s => (0.23 + 0.83 * Math.sin(Math.PI * s) ** 0.8) * (1 - s ** 4),
        alpha: flat ? 1 : fork ? 0.48 : fine ? 0.74 : 0.58,
        color: fork ? ['secondary', 'primary', 'secondary'] : fine ? ['primary', 'core', 'primary'] : ['secondary', 'primary', 'secondary'],
        glow: 0, close,
      });
    }
    fx.ribbon({
      name: 'coal', dur: 3, path: s => [(s - 0.5) * width * 2, width * 0.17 * Math.sin(s * Math.PI)],
      head: 1, tail: 0, width: u => width * k * (0.49 + 0.12 * Math.cos(turn * u * 3)),
      taper: s => Math.sin(s * Math.PI) ** 0.5, color: ['secondary', 'accent', 'core', 'accent', 'secondary'],
      glow: 0.65, close: { size: keys([0, 1], [0.4, 0]), alpha: keys([0, 1], [0.4, 0]) },
    });
    const fleck = flat ? size * 0.76 : size;
    fx.sprites({
      name: 'embers', sprite: flat ? 'mote' : 'spark', rate: rate * fx.intensity, life: [0.62, 1.5],
      dir: Math.PI / 2, spread: 1.95, speed: [0.52, 1.12], gravity: -buoyancy, drag: 1.1,
      size: [0.65 * fleck, fleck], aspect: flat ? 1 : [1.12, 1.75], sizeOver: keys([0, 0.46], [0.18, 1], [0.72, 0.83], [1, 0]),
      color: ['core', 'accent', 'accent', 'secondary'], alphaOver: fade(0.08, 0.65), glow: 0.82,
      close: { size: keys([0, 1], [0.32, 0]) },
    });
    fx.sound('fire' as Parameters<typeof fx.sound>[0], { loop: true, volume: 0.15 });
  },
});
