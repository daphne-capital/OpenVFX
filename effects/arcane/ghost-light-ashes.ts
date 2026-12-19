import { defineEffect, keys } from '../../core/index.ts';
import { disc } from '../../shapes/basic.ts';
import { ashDrift, spiritPearl } from '../../shapes/ghost-light-ashes.ts';

function step(a: number, b: number, x: number) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

export default defineEffect({
  id: 'arcane.ghost-light-ashes',
  title: 'Ghost light retreating into ashes',
  category: 'arcane',
  use: 'Place at the foot of a defeated spirit as its last light sinks into the ash pile and goes out.',
  find: {
    en: ['ghost light retreating into ashes', 'spectral flame sinking into ash', 'will-o-wisp snuffed out', 'soul returning to cinders', 'spirit light fades into dust'],
    zh: ['鬼火没入灰烬', '幽光沉入灰堆', '灵魂归烬', '魂火熄灭'],
  },
  events: ['death.enemy'],
  kind: 'glow', objects: ['ashes'], elemental: true,
  timing: 'once', duration: 1.8, center: [0, 1.05], extent: 1.75, extentMax: 2.42,
  params: {
    height: { default: 1.62, min: 1.08, max: 1.96, about: 'Height of the hovering light above the ashes.' },
    radius: { default: 0.52, min: 0.35, max: 0.67, about: 'Size of the flame and its luminous heart.' },
    sway: { default: 0.24, min: 0.05, max: 0.49, about: 'Sideways drift as the spirit descends.' },
    veil: { default: 0.92, min: 0.52, max: 1.19, about: 'Length of the curved wisps trailing above the flame.' },
    sinkTime: { default: 1.15, min: 0.89, max: 1.32, about: 'Seconds until the heart is swallowed by the ash.' },
    spread: { default: 1.44, min: 1.02, max: 1.85, about: 'Half-width of the ash drift and the loosened flakes.' },
    count: { default: 22, min: 8, max: 42, about: 'Number of loose flakes stirred by the returning light.' },
  },
  variants: {
    funeralPyre: { about: 'A broad bed of hot embers catches a large amber spirit.', colors: ['#ff8a36', '#66374c', '#ffcf64'], params: { radius: 0.66, spread: 1.82, count: 39, sway: 0.08 } },
    straySoul: { about: 'A little wandering soul darts sideways into a small heap.', speed: 1.23, params: { radius: 0.36, sway: 0.48, spread: 1.05, sinkTime: 0.9, count: 10 } },
    moonlit: { about: 'A high silver-blue wisp trails long veils down to a quiet grave.', colors: ['#76e7fc', '#493c80', '#c6acff'], speed: 0.78, params: { height: 1.94, veil: 1.17, sinkTime: 1.31, count: 9 } },
  },
  build(fx) {
    const { height, radius, sway, veil, sinkTime, spread, count } = fx.p as Record<
      'height' | 'radius' | 'sway' | 'veil' | 'sinkTime' | 'spread' | 'count', number>;
    const k = Math.sqrt(fx.intensity);
    const calm = fx.reduced ? 0.32 : 1;
    const phase = fx.rand.angle();
    const grain = fx.rand.range(0, 9);
    const high = height * (0.57 + 0.43 * calm);
    const side = (u: number) => sway * calm * Math.sin(phase + u * 6.8) * (1 - step(0.35, 0.9, u));
    const down = (u: number) => high * (1 - step(0.12, 0.94, u)) + 0.055 * calm * Math.sin(phase + 9 * u) * (1 - u);
    const heart = (u: number): [number, number] => [side(u), down(u)];
    const size = (u: number) => radius * k * (1 + 0.09 * calm * Math.sin(9 * u)) * (1 - step(0.57, 1, u));
    const bedLife = 1.75;
    const cool = (u: number) => step(sinkTime + 0.04, bedLife, u * bedLife);
    const heat = (u: number) => 0.12 + 0.88 * step(0.47, 0.87, u * bedLife / sinkTime) * (1 - step(sinkTime, sinkTime + 0.3, u * bedLife));

    fx.shape(ashDrift, {
      name: 'ashes', dur: bedLife, size: [u => spread * (1 - cool(u)), u => 0.47 * (1 - cool(u))],
      color: 'secondary', color2: 'accent', color3: 'primary', glow: 0,
      p: { grain, heat, erosion: u => 0.47 * cool(u) },
    });
    // A slit of light remains between the cinders after the head is gone.
    const after = sinkTime * 0.56;
    const seam = keys([0, 0], [0.36, 1], [0.59, 0.76], [1, 0]);
    fx.shape(disc, {
      name: 'afterglow', at: after, dur: sinkTime + 0.31 - after, pos: [0, 0.02],
      size: [u => spread * 0.69 * seam(u), u => radius * 0.32 * seam(u)],
      color: 'primary', color2: 'secondary', glow: 0.68, p: { radius: 0.6, hole: -0.15 },
    });

    // The two veils follow different moments on the same path, then fold into the heart.
    for (const sign of [-1, 1]) {
      const curl = fx.rand.range(0.17, 0.32);
      fx.ribbon({
        name: 'veils', dur: sinkTime, segments: 26,
        path: (s, u) => {
          const lag = Math.max(0, u - s * 0.19 * (1 - u));
          const bow = Math.sin(4.8 * s - 0.42) * 0.51 + 0.36;
          const wave = Math.sin(phase + 5.5 * s - 6 * u * calm) * curl;
          return [side(lag) + size(u) * (sign * bow + wave),
            down(lag) + (s * veil * (sign > 0 ? 1 : 0.78) - 0.11) * (1 - step(0.6, 1, u))];
        },
        width: u => size(u) * 0.29, taper: s => Math.sin(Math.PI * s) * (1.4 - s),
        color: ['primary', 'secondary', 'secondary', 'accent'], glow: 0.55,
      });
    }
    fx.shape(spiritPearl, {
      name: 'wisp', dur: sinkTime, pos: heart, size: [u => size(u) * 1.52, u => size(u) * 1.87],
      color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.48,
      p: { bend: u => calm * 0.28 * Math.sin(phase + 6 * u), veil: 0.68 },
    });
    fx.shape(disc, {
      name: 'heart', dur: sinkTime, pos: u => [side(u), down(u) - size(u) * 0.31],
      size: u => size(u) * 0.48, color: 'primary', color2: 'core', glow: 0.9,
      p: { radius: 0.6, hole: -0.15 },
    });
    // The near lip hides the bottom of the pearl before the last light goes out.
    fx.shape(ashDrift, {
      name: 'ashes', dur: bedLife, pos: u => [0, -0.115 * (1 - cool(u))],
      size: [u => spread * 0.85 * (1 - cool(u)), u => 0.26 * (1 - cool(u))],
      color: 'secondary', color2: 'accent', color3: 'primary', glow: 0,
      p: { grain: grain + 1.9, heat: u => 0.48 * heat(u), erosion: u => 0.64 * cool(u) },
    });
    const flake = 1 / Math.sqrt(Math.max(1, fx.look.chunk));
    fx.sprites({
      name: 'flakes', at: sinkTime * 0.76, emit: 0.18, count: count * fx.intensity,
      sprite: 'shard', from: { shape: 'line', from: [-spread * 0.61, 0.05], to: [spread * 0.61, 0.05] },
      life: [0.29, 0.54], speed: [0.56 * calm, 1.85 * calm], dir: Math.PI / 2, spread: 1.55,
      gravity: 5.5 * calm, drag: 1.15, spin: [-5 * calm, 5 * calm], size: [0.035 * flake, 0.074 * flake], aspect: [1, 1.55],
      sizeOver: keys([0, 0.2], [0.16, 1], [0.56, 0.8], [1, 0]), color: ['accent', 'primary', 'secondary'], glow: 0.14,
    });
    fx.sound('hit', { at: sinkTime * 0.86, pitch: 0.62, volume: 0.18 });
  },
});
