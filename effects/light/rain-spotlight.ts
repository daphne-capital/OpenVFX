import { clamp01, defineEffect, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { disc, ring } from '../../shapes/basic.ts';
import { rainProjection, rainShaft } from '../../shapes/rain-spotlight.ts';

type Params = 'height' | 'radius' | 'sweep' | 'depth' | 'haze' | 'rain' | 'length' | 'slant' | 'star';
const period = 4;
const turn = 2 * Math.PI;

function project(fx: Fx<Params>, calm: boolean): void {
  const p = fx.p;
  const flat = fx.look.solid > 0;
  const phase = fx.rand.angle();
  const angle = (u: number) => phase + (calm ? 0 : turn * u);
  const travel = (u: number) => p.sweep * Math.cos(angle(u)) * (calm ? 0.22 : 1);
  const radius = (u: number) => p.radius * (1 + 0.15 * Math.sin(angle(u))) * Math.pow(fx.intensity, 0.16);
  const lens = 0.14 * p.radius;
  const half = p.sweep + 1.26 * p.radius * Math.pow(fx.intensity, 0.16);
  const shut = keys([0, 1], [0.21, 0.91], [0.64, 0]);
  const pool = (u: number) => radius(u) / 0.8;
  fx.shape(rainShaft, {
    name: 'beam', pos: [0, p.height / 2], size: [half, p.height / 1.8],
    color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.42,
    p: { offset: u => travel(u) / half, foot: u => radius(u) / half, lens: lens / half,
      iris: 1, phase: angle, haze: p.haze },
    close: { p: { iris: shut }, alpha: keys([0, 1], [0.63, 1], [0.65, 0]) },
  });
  fx.shape(rainProjection, {
    name: 'pool', space: 'ground', pos: u => [travel(u), 0], size: [pool, u => pool(u) * p.depth],
    color: 'accent', color2: 'primary', color3: 'core', glow: 0.45,
    p: { phase: angle, star: p.star }, close: { size: shut },
  });
  fx.shape(disc, {
    name: 'lens', pos: [0, p.height], size: [lens * 2.8, lens * 1.42], color: 'primary', color2: 'core',
    p: { radius: 0.5, hole: -0.2, bloom: 0.56 }, glow: 0.7, close: { size: keys([0, 1], [0.56, 0.84], [0.81, 0]) },
  });

  // Stagger showers so each particle's age also gives the exact phase of the
  // rotating light. Sample the actual wind- and gravity-displaced position.
  const width = p.sweep + p.radius;
  const life = calm ? 2 : 1;
  const steps = 16;
  const pull = fx.look.gravity;
  const slope = p.slant;
  const speed = p.height / life;
  const drag = 0.42 / life;
  const fall = speed * Math.abs(pull);
  const dir = Math.atan2(pull < 0 ? 1 : -1, slope);
  const inked = flat && fx.look.outline > 0 && !fx.look.theme.pixel;
  const size = (inked ? 0.043 : flat ? 0.032 : 0.029) * Math.pow(fx.intensity, 0.14);
  const streak = p.length * (inked ? 0.4 : flat ? 0.62 : 1);
  const birth = pull < 0 ? 0 : p.height;
  const shift = slope * p.height * 0.5;
  const rainClose = { size: keys([0, 1], [0.32, 0]) };
  for (let i = 0; i < steps; i++) {
    const at = i * period / steps;
    fx.sprites({
      name: 'rain', at, count: p.rain * fx.intensity * period / steps / life, life,
      from: { shape: 'box', w: 2 * width, h: p.height * 0.44, at: [-shift, birth] },
      sprite: inked ? 'mote' : 'spark', dir, spread: 0, speed: fall * Math.hypot(1, slope),
      gravity: [speed * drag * slope * Math.abs(pull), -speed * drag], drag,
      size: [size * 0.78, size * 1.24], aspect: [5.4 * streak, 8.6 * streak], rot: 'velocity',
      color: ['accent', 'core', 'core', 'primary'], glow: 0.58, close: rainClose,
      each(drop) {
        const u = (at + drop.age) / period;
        const h = 1 - drop.y / p.height;
        const reach = lens + (radius(u) - lens) * clamp01(h);
        const distance = Math.abs(drop.x - travel(u) * h);
        const lit = clamp01((reach - distance) / 0.16 + 0.4);
        const mask = clamp01(h * 12) * clamp01((1 - h) * 17) * clamp01((width - Math.abs(drop.x)) * 4);
        drop.alpha *= mask * (0.53 + 0.47 * lit);
        drop.size *= 0.85 + 0.48 * lit;
      },
    });
  }
  // Reflections spread sideways from individual pinpricks on the wet floor.
  if (p.rain > 0) {
    // Overlapping wavelets merge as the downpour thickens.
    const ripples = Math.ceil(Math.sqrt(p.rain * fx.intensity));
    for (let i = 0; i < ripples; i++) {
      const start = fx.rand.next();
      const x = travel(start) + fx.rand.range(-0.74, 0.74) * radius(start);
      const y = fx.rand.range(-0.5, 0.5) * radius(start) * p.depth;
      const span = fx.rand.range(0.2, 0.44) * p.radius;
      const age = (u: number) => ((u - start + 1) * (calm ? 2 : 5)) % 1;
      const wave = (u: number) => Math.sqrt(age(u));
      const thickness = (u: number) => 0.13 * clamp01(age(u) * 8) * clamp01((1 - age(u)) * 2);
      fx.shape(ring, {
        name: 'ripples', space: 'ground', pos: [x, y], size: [span * 1.45, span * 0.5],
        color: 'accent', color2: 'core', glow: 0.55,
        p: { radius: u => 0.36 * wave(u), width: thickness, bloom: 0 },
        alpha: u => clamp01((1 - age(u)) * 4) * clamp01(age(u) * 10),
        close: { p: { width: keys([0, 1], [0.74, 0]) }, alpha: shut },
      });
    }
  }
  fx.sound('rain', { loop: true, volume: Math.min(0.84, p.rain / 120) });
  fx.sound('sweep', { volume: 0.22, pitch: 0.8 });
}

export default defineEffect({
  id: 'light.rain-spotlight', title: 'Rotating spotlight on rain', category: 'light',
  use: 'Place at the centre of a wet stage or street to sweep a revolving beam across falling rain and puddles.',
  find: {
    en: ['rotating spotlight on rain', 'searchlight in a downpour', 'rain lit by a moving beam', 'wet stage light', 'sweeping spotlight'],
    zh: ['雨中旋转聚光灯', '雨夜探照灯', '扫过雨幕的光束', '湿地舞台灯光'],
  },
  events: ['weather.rain', 'weather.storm'], kind: 'glow', objects: [],
  timing: 'loop', duration: period, release: 0.56, center: [0, 1.6], extent: 2.8, extentMax: 3.65,
  params: {
    height: { default: 3.9, min: 2.9, max: 4.8, about: 'Height of the pivot above the floor.' },
    radius: { default: 1.04, min: 0.65, max: 1.38, about: 'Radius of the lit patch at mid-turn.' },
    sweep: { default: 1.1, min: 0, max: 1.68, about: 'Sideways travel of the beam, 0 to turn in place.' },
    depth: { default: 0.36, min: 0.2, max: 0.72, about: 'Depth of the projected pool relative to its width.' },
    haze: { default: 0.64, min: 0.28, max: 0.94, about: 'Amount of mist catching the shaft of light.' },
    rain: { default: 76, min: 0, max: 135, about: 'Number of falling drops, 0 for a dry stage without ripples.' },
    length: { default: 1, min: 0.55, max: 1.55, about: 'Length of the rain streaks.' },
    slant: { default: -0.12, min: -0.32, max: 0.32, about: 'Sideways drift per unit of falling rain.' },
    star: { default: 0, min: 0, max: 1, about: 'Depth of the five notches in the projection, 0 for a round spot.' },
  },
  variants: {
    starStage: { about: 'A golden spinning star travels across a dry violet stage.',
      colors: ['#ffba39', '#8d49dd', '#fff291', '#fffbe2'], params: { star: 1, depth: 0.71, sweep: 0.46, rain: 0, radius: 1.32 } },
    squall: { about: 'A narrow ice-blue searchlight races through long slanting sheets of rain.',
      colors: ['#63dafa', '#3551af', '#8feaff'], speed: 1.35, params: { slant: -0.31, length: 1.36, rain: 124, radius: 0.76, sweep: 1.55 } },
    drizzle: { about: 'A wide rose light turns slowly in sparse fine drizzle.',
      colors: ['#ff7799', '#b33773', '#ffca92'], speed: 0.72, params: { rain: 32, length: 0.72, radius: 1.31, sweep: 0.64, haze: 0.42 } },
  },
  build(fx) { project(fx, false); },
  reduced(fx) { project(fx, true); },
});
