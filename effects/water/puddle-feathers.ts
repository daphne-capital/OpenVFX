import { defineEffect, keys, TAU } from '../../core/index.ts';
import { quillWake, rainHollow, wetPlume } from '../../shapes/water-puddle-feathers.ts';

// Positions in shoreline radii, heading and size relative to the leading feather.
const moorings = [
  [-0.045, 0.02, 0.49, 1], [-0.31, 0.34, 2.92, 0.59], [0.29, -0.34, -0.24, 0.64],
  [0.46, 0.15, 1.98, 0.41], [-0.47, -0.15, -1.23, 0.4],
] as const;

export default defineEffect({
  id: 'water.puddle-feathers', category: 'water', title: 'Black feathers floating on a puddle',
  use: 'Place at the centre of a rain puddle to float black feathers in a gentle backwash.',
  find: {
    en: ['black feathers floating puddle', 'crow feathers on water', 'raven quills adrift', 'wet feathers in a rain pool'],
    zh: ['水洼上漂浮的黑羽毛', '鸦羽随波漂动', '水面黑羽', '雨后积水中的羽毛'],
  },
  events: ['water.splash'], timing: 'loop', duration: 6, release: 0.85,
  extent: 3, extentMax: 4, kind: 'reflect', objects: ['puddle'],
  params: {
    radius: { default: 3, min: 1.8, max: 4, about: 'Half the width of the puddle in world units.' },
    depth: { default: 0.73, min: 0.58, max: 0.94, about: 'Front to back reach relative to the width.' },
    count: { default: 3, min: 1, max: 5, about: 'Number of floating quills at normal intensity.' },
    length: { default: 0.4, min: 0.29, max: 0.46, about: 'Length of the leading feather relative to the puddle width.' },
    breadth: { default: 1, min: 0.68, max: 1.36, about: 'Width of both vanes about each shaft.' },
    drift: { default: 0.09, min: 0.025, max: 0.14, about: 'Distance the backwash carries each feather in pool radii.' },
    turn: { default: 0.21, min: 0.06, max: 0.42, about: 'Swing in radians as the current turns.' },
    ripple: { default: 0.85, min: 0.44, max: 1.15, about: 'Spread of the wake around each quill tip.' },
  },
  variants: {
    solitary: { about: 'One broad flight feather rocks slowly in a small pool.', params: { count: 1, breadth: 1.32, length: 0.46, radius: 2 }, speed: 0.72 },
    squall: { about: 'A cluster of short feathers turns sharply on wind-ruffled water.', params: { count: 5, turn: 0.4, length: 0.31, drift: 0.13, ripple: 1.1 }, speed: 1.4 },
    moonlit: { about: 'Silver plumes catch the moon in a wide blue puddle.', colors: ['#5488af', '#162447', '#a3e4ed'], parts: { feathers: { colors: ['#c9e6ff', '#6e94d4', '#ffffff'] } }, params: { depth: 0.6, count: 2 } },
  },
  build(fx) {
    const { radius, depth, count, length, breadth, drift, turn, ripple } = fx.p as Record<
      'radius' | 'depth' | 'count' | 'length' | 'breadth' | 'drift' | 'turn' | 'ripple', number>;
    const strength = Math.sqrt(fx.intensity);
    const w = radius * strength, h = w * depth;
    const motion = fx.reduced ? 0.18 : 1;
    const bank = fx.rand.angle();
    const ground = { space: 'ground', dur: fx.duration, glow: 0 } as const;
    const settle = { size: keys([0, 1], [0.15, 0.82], [0.39, 0]) };
    const coolBank = fx.look.solid > 0 && !fx.recoloured('puddle');
    fx.shape(rainHollow, {
      ...ground, name: 'puddle', size: [w, h], color: coolBank ? 'accent' : 'primary',
      color2: 'secondary', color3: coolBank ? 'core' : 'accent',
      close: { size: keys([0, 1], [0.32, 0.94], [0.73, 0.2], [0.9, 0]) },
      p: { bank, phase: u => TAU*u, swell: motion, palette: fx.recoloured('puddle') ? 1 : 0 },
    });
    const n = Math.min(moorings.length, Math.max(1, Math.round(count*strength)));
    const tone = fx.recoloured('feathers', true) ? 0.94 : fx.recoloured() ? 0.35 : 0.042;
    for (let i = 0; i < n; i++) {
      const [x, y, angle, scale] = moorings[i]!;
      const seed = fx.rand.angle(), bend = fx.rand.range(0.1, 0.2) * (i % 2 ? -1 : 1);
      const span = w * length * scale * fx.rand.range(0.93, 1.04) * (n > 3 ? 0.87 : 1);
      const heading = angle + fx.rand.range(-0.13, 0.13);
      const phase = (u: number) => TAU*u + seed;
      const rot = (u: number) => heading + turn * motion * Math.sin(phase(u) + 0.58);
      const travel = motion * drift * scale;
      const px = (u: number) => w * (x + travel*Math.cos(phase(u)));
      const py = (u: number) => h * (y + travel*0.7*Math.sin(phase(u)*2));
      const wave = span * ripple * 0.73;
      fx.shape(quillWake, {
        ...ground, name: 'ripples', size: [wave, wave*depth*0.68], close: settle,
        pos: u => [px(u) - span*0.67*Math.cos(rot(u)), py(u) - span*0.67*Math.sin(rot(u))],
        color: 'core', color2: 'accent',
        p: { age: u => fx.reduced ? 0.41 + 0.07*Math.sin(phase(u)) : (u*2 + seed/TAU)%1, weight: fx.look.chunk },
      });
      fx.shape(wetPlume, {
        ...ground, name: 'feathers', size: span, rot, close: settle, pos: u => [px(u), py(u)],
        color: 'primary', color2: 'secondary', color3: 'core',
        p: { bend, breadth, tone, salt: seed, gleam: u => 0.14 + 0.47*motion*Math.sin(phase(u)) },
      });
    }
    fx.sound('rain', { loop: true, volume: 0.075, pitch: 0.8 });
  },
});
