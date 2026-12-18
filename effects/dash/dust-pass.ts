import { defineEffect, fade, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { passToken } from '../../shapes/dust-pass.ts';

type Controls = 'reach' | 'radius' | 'clearance' | 'crossTime' | 'count' | 'puffSize' | 'scatter';

function crossing(calm: boolean) {
  return function build(fx: Fx<Controls>) {
    const { reach, radius, clearance, crossTime, count, puffSize, scatter } = fx.p as Record<Controls, number>;
    const k = Math.sqrt(fx.intensity);
    const travel = reach * (calm ? 0.48 : 1);
    const body = radius * k;
    const size = keys([0, 0], [0.12, 1], [0.8, 1], [0.91, 0.78], [1, 0]);
    const dust = puffSize * k / Math.sqrt(fx.look.chunk);
    const toss = scatter * (calm ? 0.42 : 1);
    const flat = fx.look.solid > 0;
    const bend = fx.rand.range(0.87, 1.13);
    // Both tracks bow away from the centre just enough for the two rims to clear.
    for (const side of [1, -1] as const) {
      const path = (u: number): [number, number] => {
        const t = 2 * u - 1;
        const arch = (1 - t * t) ** 2;
        return [side * travel * t * (1.23 - 0.23 * t * t),
          side * (body * (0.38 + 0.5 * arch) + clearance * arch * bend)];
      };
      const back = side > 0 ? Math.PI : 0;
      // Kick up separate clumps at increasing distances as the bodies accelerate.
      for (let i = 0; i < 9; i++) {
        const u = 0.12 + 0.09 * i + fx.rand.range(-0.016, 0.016);
        const [x, y] = path(u);
        const at = crossTime * u;
        const foot: [number, number] = [x - side * body * 0.4, y - body * 0.58];
        const surge = 1 + 0.65 * Math.max(0, 1 - Math.abs(u - 0.5) * 5);
        const swell = dust * (flat ? 1.08 : 1.95) * (1 - 0.43 * Math.abs(2 * u - 1));
        const [nextX, nextY] = path(u + 0.07);
        fx.sprites({
          name: 'dust', sprite: 'puff', at, count: (count + 1) * fx.intensity, emit: 0.055,
          from: { shape: 'line', from: foot, to: [nextX - side * body * 0.4, nextY - body * 0.58] },
          life: [0.27, 0.49], dir: back - side * 0.42, spread: 1.25 * surge,
          speed: [0.4 * toss, 1.16 * toss * surge], drag: 3.8, gravity: 2.1,
          rot: [0, 6.28], spin: [-1.8, 1.8], size: [0.55 * swell, swell],
          sizeOver: keys([0, 0.27], [0.26, 1], [0.56, 0.85], [1, 0]),
          alpha: flat ? 0.84 : 0.86, alphaOver: fade(0.06, 0.42), glow: 0,
          color: ['secondary', 'primary', 'accent'],
        });
        fx.sprites({
          name: 'grit', sprite: 'mote', at, count: count * 1.4 * fx.intensity, emit: 0.035,
          from: { shape: 'disc', at: foot, r: swell * 0.5 },
          life: [0.18, 0.42], dir: back - side * 0.58, spread: 1.15,
          speed: [0.78 * toss, 1.9 * toss], gravity: 6.8, drag: 2.5,
          size: [0.14 * dust, 0.32 * dust], sizeOver: keys([0, 0.75], [0.17, 1], [1, 0]),
          color: ['core', 'accent', 'secondary'], alphaOver: fade(0.03, 0.55), glow: 0.15,
        });
      }
      fx.shape(passToken, {
        name: side > 0 ? 'disc' : 'diamond', dur: crossTime,
        pos: path, size: u => body * size(u), rot: u => side * (calm ? 0.04 : 0.16) * Math.sin(2 * Math.PI * u),
        color: side > 0 ? 'primary' : 'accent', color2: 'secondary', color3: 'core',
        p: { diamond: side > 0 ? 0 : 1 }, glow: 0.08,
      });
    }
    fx.sound('whoosh', { at: crossTime * 0.29, volume: 0.46, pitch: 1.12 });
    fx.sound('whoosh', { at: crossTime * 0.48, volume: 0.31, pitch: 0.78 });
    fx.signal('pass', crossTime * 0.5);
  };
}

export default defineEffect({
  id: 'dash.dust-pass',
  title: 'Two shapes passing with dust',
  category: 'dash',
  use: 'Place at the midpoint of a near miss as a disc and a diamond dash past each other, kicking up twin dust trails.',
  find: {
    en: ['two shapes passing with dust', 'dusty crossover', 'circle and diamond swap sides', 'opposing dashes', 'near miss dust trails'],
    zh: ['两个图形擦肩而过扬起灰尘', '圆形和菱形交错', '双向冲刺', '尘土飞扬', '擦身而过'],
  },
  events: ['dash'], timing: 'once', duration: 1.46, extent: 2.4, extentMax: 3.25,
  kind: 'trail', objects: ['disc', 'diamond'],
  params: {
    reach: { default: 1.85, min: 1.35, max: 2.5, about: 'Distance from the crossing to either end of a track.' },
    radius: { default: 0.46, min: 0.32, max: 0.62, about: 'Half-size of each passing shape in units.' },
    clearance: { default: 0.09, min: 0.025, max: 0.35, about: 'Extra room on either side of the midpoint as the shapes pass.' },
    crossTime: { default: 0.94, min: 0.7, max: 1.04, about: 'Seconds to travel from one side to the other.' },
    count: { default: 3, min: 1, max: 6, about: 'Puffs kicked up at each step along a track, with grit in proportion.' },
    puffSize: { default: 0.22, min: 0.14, max: 0.31, about: 'Radius of the largest dust clumps before they disperse.' },
    scatter: { default: 1.55, min: 0.75, max: 2.3, about: 'Launch speed of dust and grit behind the shapes.' },
  },
  variants: {
    closeShave: { about: 'Two large shapes squeeze past with a fast, tight spray of grit.', params: { clearance: 0.025, radius: 0.58, crossTime: 0.73, scatter: 2.1 }, speed: 1.15 },
    desert: { about: 'A slow pass carves wide trails through ochre sand.', colors: ['#f2a545', '#984526', '#ffe4a5'], params: { reach: 2.3, puffSize: 0.31, count: 5, crossTime: 1.04 }, speed: 0.8 },
    wideBerth: { about: 'Small shapes veer far apart with just a wisp of powder behind each one.', params: { radius: 0.34, clearance: 0.35, count: 2, puffSize: 0.16 }, parts: { grit: { off: true } } },
  },
  build: crossing(false),
  reduced: crossing(true),
});
