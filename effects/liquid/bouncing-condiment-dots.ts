import { defineEffect } from '../../core/index.ts';
import type { Fx } from '../../core/types.ts';

const params = {
  count: { default: 5, min: 3, max: 8, about: 'Number of large sauce dots in the fan.' },
  radius: { default: 0.155, min: 0.105, max: 0.21, about: 'Radius of a full dollop before it flattens.' },
  height: { default: 1.48, min: 0.78, max: 2.02, about: 'Height of the centre hop above the serving surface.' },
  spread: { default: 1.24, min: 0.8, max: 1.65, about: 'Half width of the fan at its first landing.' },
  bounce: { default: 0.55, min: 0.32, max: 0.7, about: 'Share of the landing speed kept for the next hop.' },
  stagger: { default: 0.13, min: 0.03, max: 0.23, about: 'Seconds between the first squeeze and the last dot.' },
  squash: { default: 0.47, min: 0.22, max: 0.68, about: 'How far the sauce spreads sideways at contact.' },
};

function squeeze(fx: Fx<keyof typeof params>, calm: boolean) {
  const p = fx.p;
  const k = Math.sqrt(fx.intensity);
  const g = 34 * k;
  const up = Math.sqrt(2 * g * k * p.height * (calm ? 0.14 : 1));
  const side = fx.rand.sign();
  const { lift } = fx.look;

  // Interleave the smaller beads with the big ones rather than covering their faces.
  function fan(name: string, n: number, scale: number, reach: number, delay: number) {
    const body = fx.recoloured(name) ? 'primary' : 'good';
    const softness = fx.look.edge;
    const rim = softness > 0.2 && !fx.recoloured(name) ? 'good' : 'secondary';
    fx.sim({
      name,
      init: () => ({ dots: [] as {
        x: number; y: number; vx: number; vy: number; r: number; start: number;
        hit: number; rest: boolean; end: number; lean: number;
      }[], ready: false }),
      step(state, dt, t, rng, io) {
        if (!state.ready) {
          state.ready = true;
          const count = Math.round(n * fx.intensity * io.density);
          for (let i = 0; i < count; i++) {
            const lane = side * ((i + 0.5) * 2 / count - 1 + rng.range(-0.28, 0.28) / count);
            const vy = up * Math.sqrt(scale) * (1 - 0.35 * lane * lane) * rng.range(0.86, 1.04);
            const distance = lane * k * p.spread * reach;
            const origin = calm ? 0.76 : 0.27 + 0.2 * Math.min(1, count * scale / 8);
            state.dots.push({
              x: distance * origin, y: io.floor?.y ?? 0, vx: distance * (1 - origin) * g / (2 * vy), vy,
              start: delay + p.stagger * (0.5 + 0.42 * lane + rng.range(-0.08, 0.08)),
              r: k * scale * p.radius * rng.range(0.82, 1.14), hit: -1, rest: false,
              end: fx.duration - rng.range(0.06, 0.21) - (1 - scale) * 0.42,
              lean: rng.range(-0.3, 0.3),
            });
          }
        }
        const floor = io.floor?.y ?? 0;
        for (const d of state.dots) {
          if (t >= d.start && t < d.end && !d.rest) {
            d.vx += io.wind * dt;
            d.vy += (lift - g * io.gravity) * dt;
            d.x += d.vx * dt;
            d.y += d.vy * dt;
            if (d.y <= floor && d.vy < 0) {
              d.y = floor;
              d.hit = t;
              d.vy *= -(io.floor?.bounce ?? (calm ? 0.2 : p.bounce));
              d.vx *= 1 - (io.floor?.friction ?? 0.69);
              d.rest = d.vy < 1.35;
            }
          }
        }
      },
      draw(state, pen, t) {
        for (const d of state.dots) if (t > d.start && t < d.end) {
          const size = d.r * (1 + 0.47 * softness) * Math.min(1, (t - d.start) / 0.055, (d.end - t) / 0.24);
          const contact = d.rest ? 1 : Math.max(0, 1 - (t - d.hit) / 0.095) ** 2;
          const pull = d.rest ? 0 : Math.min(1, Math.abs(d.vy) / up) * (1 - contact);
          const w = size * (1 + p.squash * contact - 0.13 * pull);
          const h = size * (1 - p.squash * contact + 0.29 * pull);
          const x = d.x, y = d.y + h * 0.8;
          const rot = Math.PI / 2;
          // The trailing nib retracts into the round drop at the apex.
          if (scale === 1 && pull > 0.1) {
            pen.mark({ sprite: 'disc', color: rim, x: x - w * d.lean, y: y - Math.sign(d.vy) * h * 0.65,
              size: w * 0.54 * pull, aspect: 1.64, rot });
          }
          // A single mark is enough for the pinpricks of spray. The mid-size
          // beads carry the lighter sauce tone, with a glint instead of a rim.
          if (scale === 1) {
            pen.mark({ sprite: 'disc', color: rim, x, y, size: w, aspect: h / w, rot });
            pen.mark({ sprite: 'disc', color: body, x: x - w * 0.07, y: y + h * 0.1,
              size: w * 0.83, aspect: h / w, rot });
            pen.mark({ sprite: 'disc', color: 'accent', x: x - w * 0.23, y: y + h * 0.31,
              size: w * 0.5, aspect: 0.76 * h / w, rot: 0.48 });
          } else {
            pen.mark({ sprite: 'disc', color: scale > 0.4 && fx.recoloured(name) ? 'accent' : body,
              x, y, size: w, aspect: h / w, rot });
          }
          if (scale > 0.4) {
            pen.mark({ sprite: 'disc', color: 'core', x: x - w * 0.39, y: y + h * 0.46,
              size: size * 0.19, aspect: 1.35, rot: 0.56 });
          }
        }
      },
    });
  }
  fan('spatter', p.count * 1.6, 0.35, 1.24, 0.08);
  fan('pearls', p.count + 1, 0.58, 1.09, 0.045);
  fan('dollops', p.count, 1, 1, 0);
  fx.sound('pop', { volume: 0.48, pitch: 1.14 });
  fx.sound('pop', { at: 2 * up / g + p.stagger * 0.45, volume: 0.27, pitch: 0.82 });
}

export default defineEffect({
  id: 'liquid.bouncing-condiment-dots',
  title: 'Bouncing green condiment dots',
  category: 'liquid',
  use: 'Play at the surface of a dish when a squeeze of sauce sends glossy dots hopping and settling into dabs.',
  find: {
    en: ['bouncing green condiment dots', 'salsa verde droplets', 'bouncy sauce splatter', 'wasabi beads', 'pesto dollops'],
    zh: ['弹跳的绿色酱料点', '青酱飞溅', '芥末酱滴', '弹起的调味汁'],
  },
  events: ['hit.light'],
  timing: 'once', duration: 1.42, extent: 1.85, extentMax: 2.52, center: [0, 0.74],
  kind: 'drops', objects: [], params,
  variants: {
    salsaVerde: { about: 'A loose shower of small green salsa beads for a fresh garnish.',
      colors: ['#78c936', '#286523', '#cef35a', '#fffcca'], params: { count: 8, radius: 0.115, spread: 1.54 } },
    ketchup: { about: 'Three heavy tomato-red splats make a short, sticky landing.',
      colors: ['#ed3323', '#8f1617', '#ff9452', '#fff1bf'], params: { count: 3, height: 0.88, radius: 0.205, bounce: 0.35, squash: 0.62 } },
    mustard: { about: 'A quick narrow squirt of golden mustard skips high off the plate.',
      colors: ['#ffc014', '#bb5a0c', '#ffe66b', '#ffffdb'], speed: 1.24, params: { spread: 0.86, height: 1.92, stagger: 0.21 } },
  },
  build(fx) { squeeze(fx, false); },
  reduced(fx) { squeeze(fx, true); },
});
