import { defineEffect, fall } from '../../core/index.ts';
import type { Pen, RngLike, SimIo } from '../../core/index.ts';
import { wadeFilm, wadeRings, skyColumn } from '../../shapes/ambient-wade.ts';

/** One whole walk, out and back. 3 s is a whole number of drawings at 12 and 15 fps, so stepped themes loop exactly. */
const PERIOD = 3;
/** Gravity on a flicked drop, in units per second squared, before the game's own `gravity` scales it. */
const DROP_G = 7.5;

interface Drop { x: number; y: number; vx: number; vy: number; age: number; life: number; r: number }
interface State { drops: Drop[]; k: number }

export default defineEffect({
  id: 'ambient.salt-flats',
  title: 'Heron wade rings',
  category: 'ambient',
  use: 'A wader steps through a shallow rain sheet: each footfall sends rings over the water and stands a wavering sky reflection. Play it where the bird walks; live inputs "spacing" and "wade".',
  find: {
    en: ['wading bird', 'heron', 'water ripples', 'footstep ripples', 'rain sheet', 'salt flat', 'shallow water', 'reflection', 'mirror lake', 'wade'],
    zh: ['涉水', '苍鹭', '水波纹', '脚步涟漪', '盐湖', '倒影', '浅水', '雨水薄膜'],
  },
  events: ['weather.rain'],
  timing: 'reactive',
  duration: PERIOD,
  release: 0.6,
  extent: 3,
  extentMax: 4.4,
  params: {
    steps: { default: 4, min: 2, max: 8, about: 'Footfalls in each three-second walk (rounded to a whole number): 2 is a slow wade, 8 a quick, picking stride.' },
    ringSpacing: { default: 0.3, min: 0.12, max: 0.7, about: 'Distance between the rings of one footfall, in units. The game can drive it live with handle.set("spacing", n).' },
    rings: { default: 3, min: 1, max: 4, about: 'Rings each footfall sends out (rounded to a whole number).' },
    reach: { default: 1.7, min: 0.8, max: 2.4, about: 'How far the leading ring spreads before it is gone, in units.' },
    ringLife: { default: 1.8, min: 0.9, max: 2.4, about: 'Seconds a footfall takes to spread and fade: short makes quick slaps, long lets rings from several steps overlap.' },
    ringWidth: { default: 0.11, min: 0.04, max: 0.2, about: 'Thickness of each ring line, in units.' },
    columnHeight: { default: 1.7, min: 0.5, max: 2.4, about: 'How tall the sky reflection stands above each footfall, in units.' },
    columnWidth: { default: 0.42, min: 0.12, max: 0.7, about: 'Width of the reflected column at its foot, in units.' },
    waver: { default: 0.6, min: 0.1, max: 1.2, about: 'How far the column sways from side to side as it rises: low is a calm mirror, high a shivering one.' },
    wadeSpan: { default: 2.4, min: 0.6, max: 3, about: 'Width of the walk, in units: the wader goes out across it and back.' },
    droplets: { default: 6, min: 0, max: 16, about: 'Drops each footfall flicks into the air; 0 for none.' },
  },
  variants: {
    pinkBrine: { about: 'A shallow evaporation pan: rose and salmon rings over a pale pink sky.', colors: ['#ff8fb8', '#c23a7a', '#ffe3ee', '#fff6fa'] },
    skittish: { about: 'A nervous bird picking fast: many small quick rings and a lot of flicked drops.', params: { steps: 8, reach: 1, ringLife: 1.1, rings: 2, droplets: 12, columnHeight: 0.8 }, speed: 1.1 },
    mirror: { about: 'A still, deep mirror: slow wide rings, tall steady columns and no flicked drops.', params: { steps: 2, reach: 2.2, ringLife: 2.4, rings: 4, ringSpacing: 0.45, columnHeight: 2.2, waver: 0.2, droplets: 0 } },
    storm: { about: 'Wind chops the sheet: shivering columns, tight rings and plenty of spray.', params: { waver: 1.2, ringSpacing: 0.16, ringWidth: 0.06, droplets: 14, steps: 6 }, wind: 6 },
    ghost: { about: 'Only the rings: no reflected column and no drops, for a quiet background pool.', parts: { column: { off: true }, droplets: { off: true } } },
  },
  source: 'salt-flats/heron-wade-ring',
  build(fx) {
    const steps = Math.round(fx.p.steps);
    const rings = Math.round(fx.p.rings);
    const { reach, ringLife, ringWidth, columnHeight, columnWidth, waver, wadeSpan } = fx.p;
    const wade = (): number => Math.max(0, fx.input('wade', 1));
    const stepT = PERIOD / steps;
    // The ground quad: square, over the whole walk and the widest ring.
    const half = wadeSpan / 2 + reach + ringWidth + 0.15;
    const colHalf = columnHeight / 2 + 0.2;

    // ---- the film of water: a pale oval the whole walk happens on.
    fx.shape(wadeFilm, {
      name: 'film', space: 'ground', size: [wadeSpan / 2 + reach * 0.95 + 0.2, reach * 0.85 + 0.25],
      color: 'primary', color2: 'secondary', color3: 'accent', alpha: 0.5, glow: 0.5,
      p: { grow: 1 }, close: { alpha: fall(0), p: { grow: fall(0) } },
    });

    // ---- the sky reflection: a wavering column standing at each footfall.
    fx.shape(skyColumn, {
      name: 'column', size: [wadeSpan / 2 + 0.6, colHalf], pos: [0, columnHeight / 2],
      color: 'accent', color2: 'secondary', color3: 'core', glow: 0.5,
      p: {
        span: wadeSpan, steps, period: PERIOD, life: ringLife, height: columnHeight, waver, width: columnWidth,
        live: () => wade(), cy: columnHeight / 2,
      },
      close: { alpha: fall(0), p: { live: fall(0) } },
    });

    // ---- the rings: spread over the ground from each footfall.
    fx.shape(wadeRings, {
      name: 'rings', space: 'ground', size: half, color: 'primary', color2: 'core', color3: 'accent', glow: 0.7,
      p: {
        span: wadeSpan, steps, period: PERIOD, life: ringLife, reach, spacing: () => fx.input('spacing', fx.p.ringSpacing),
        count: rings, width: ringWidth, live: () => wade(),
      },
      close: { alpha: fall(0), p: { live: fall(0) } },
    });

    // ---- drops flicked up at every footfall, falling back to the water.
    const floorOf = (io: SimIo): number => (io.floor ? io.floor.y : 0);
    const spawn = (s: State, idx: number, io: SimIo, rng: RngLike): void => {
      const ph = (idx + 0.25) / steps;
      const x0 = (0.5 - Math.abs(2 * ph - 1)) * wadeSpan;
      const n = Math.round(fx.p.droplets * io.input('wade', 1) * io.intensity * io.density);
      for (let i = 0; i < n && s.drops.length < 120; i += 1) {
        s.drops.push({
          x: x0 + rng.range(-0.15, 0.15), y: floorOf(io) + 0.03, vx: rng.range(-1.3, 1.3), vy: rng.range(1.6, 3),
          age: 0, life: rng.range(0.35, 0.55), r: rng.next(),
        });
      }
    };
    fx.sim<State>({
      name: 'droplets',
      init: () => ({ drops: [], k: -1 }),
      step: (s, dt, t, rng, io) => {
        const cur = Math.floor((t + dt) / stepT + 1e-4);
        while (s.k < cur) {
          s.k += 1;
          if (!io.stopped) spawn(s, ((s.k % steps) + steps) % steps, io, rng);
        }
        const floor = io.floor;
        for (let i = s.drops.length - 1; i >= 0; i -= 1) {
          const d = s.drops[i]!;
          d.age += dt;
          d.vy -= DROP_G * io.gravity * dt;
          d.vx += io.wind * dt;
          d.x += d.vx * dt;
          d.y += d.vy * dt;
          if (floor && d.y < floor.y) {
            d.y = floor.y;
            d.vy = d.vy < 0 ? -d.vy * floor.bounce : d.vy;
          }
          if (d.age > d.life) s.drops.splice(i, 1);
        }
      },
      draw: (s: State, pen: Pen, _t: number, io: SimIo) => {
        const soft = fx.look.edge > 0.2;
        const lowest = floorOf(io);
        for (const d of s.drops) {
          const k = d.age / d.life;
          const size = (0.05 + 0.04 * d.r) * (soft ? 1 : 1 - k * k);
          pen.mark({
            x: d.x, y: Math.max(lowest, d.y), size, sprite: 'mote', color: d.r < 0.34 ? 'core' : d.r < 0.67 ? 'primary' : 'accent',
            alpha: soft ? 1 - k : 1, glow: soft ? 1 : 0, rand: d.r,
          });
        }
      },
    });

    fx.sound('rain', { loop: true, volume: 0.3 });
  },
});
