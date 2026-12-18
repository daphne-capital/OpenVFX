import { defineEffect } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { burnbackFlame } from '../../shapes/burnback-flame.ts';

const clamp = (t: number) => Math.min(1, Math.max(0, t));

export default defineEffect({
  id: 'fire.forked-burnback',
  title: 'Forking fire paths burning back',
  category: 'fire',
  use: 'Place the root at the caster’s feet to send fire along branching paths and burn them back from the tips to the caster.',
  find: {
    en: ['forking fire paths burning back', 'branching flame trails', 'fire running back to its source', 'receding fire veins', 'reverse fuse chain'],
    zh: ['分叉火路回燃', '火焰沿分支烧回起点', '火线回溯', '分岔火焰轨迹', '逆向引燃'],
  },
  events: ['spell.cast'],
  elemental: true,
  kind: 'branch',
  objects: [],
  timing: 'once',
  duration: 1.95,
  extent: 2.45,
  extentMax: 3.45,
  center: [1.9, 0.2],
  params: {
    length: { default: 3.8, min: 2.7, max: 4.9, about: 'Distance from the root to the end of the main fire path.' },
    spread: { default: 1.38, min: 0.85, max: 1.95, about: 'Sideways reach of the outer forks.' },
    forks: { default: 3, min: 2, max: 4, about: 'Number of alternating side paths off the main line.' },
    width: { default: 0.21, min: 0.13, max: 0.32, about: 'Thickness of the burning seam at the root.' },
    height: { default: 0.54, min: 0.36, max: 0.73, about: 'Height scale of the tongues of fire at the advancing edges.' },
    returnTime: { default: 0.94, min: 0.64, max: 1.12, about: 'Seconds for fire to eat its way from the outermost tips back to the root.' },
    sparks: { default: 6, min: 3, max: 12, about: 'Embers thrown up as each branch burns through.' },
  },
  variants: {
    brushFire: { about: 'Wide, densely forked fire for a spreading brush fire.', params: { forks: 4, spread: 1.9, height: 0.68, sparks: 10 } },
    fuse: { about: 'Two thin paths burn back in a hurry for a short trap fuse.', params: { length: 3, forks: 2, width: 0.13, height: 0.37, returnTime: 0.66 }, speed: 1.18 },
    witchFire: { about: 'A slow violet flame creeps along a narrow magical vein.', colors: ['#ab5aff', '#431990', '#5effcd'], params: { spread: 0.94, length: 4.5, returnTime: 1.1, width: 0.27 } },
  },
  build: drawPaths(false),
  reduced: drawPaths(true),
});

type Controls = 'length' | 'spread' | 'forks' | 'width' | 'height' | 'returnTime' | 'sparks';

function drawPaths(calm: boolean) {
  return function build(fx: Fx<Controls>) {
    const { length, spread, forks, width, height, returnTime, sparks } = fx.p;
    const k = Math.sqrt(fx.intensity);
    const phase = fx.rand.angle();
    const count = Math.round(forks);
    const ignition = 0.42;
    const finish = ignition + returnTime;
    const trunk = (s: number): Vec2 => [length * s,
      0.115 * Math.sin(10 * s) + 0.058 * (Math.sin(22 * s + phase) - Math.sin(phase))];

    // Each junction has one distance on the trunk clock. A fork reaches zero
    // exactly when the returning front of the trunk reaches that distance.
    for (let i = 0; i <= count; i++) {
      const main = i === 0;
      const side = i % 2 ? 1 : -1;
      const start = main ? 0 : 0.18 + (i - 1) * 0.53 / (count - 1) + 0.036 * fx.rand.next();
      const end = main ? 1 : 0.86 + 0.13 * fx.rand.next();
      const root = trunk(start);
      const reach = length * (0.31 - 0.12 * start + 0.065 * fx.rand.next());
      const rise = spread * (1.08 - 0.52 * start) * (0.91 + 0.14 * fx.rand.next());
      const bend = fx.rand.angle();
      const path = main ? trunk : (s: number): Vec2 => [
        root[0] + reach * (s + 0.065 * Math.sin(s * 8)) + 0.055 * Math.sin(s * 16),
        root[1] + side * (rise * (s * (1.37 - 0.37 * s)) + 0.075 * Math.sin(11 * s + bend) * Math.sin(Math.PI * s)),
      ];
      const at = start * 0.35;
      const dur = finish - start * returnTime - at;
      const head = (u: number) => clamp(Math.min(u * dur / (0.35 * (end - start)), (1 - u) * dur / (returnTime * (end - start))));
      const weight = width * (main ? 1.18 : 0.83) * k;
      const taper = (s: number) => (1 - 0.38 * s) * (1 + 0.14 * Math.sin(s * 29 + bend) + 0.09 * Math.sin(s * 53));
      const seam = { at, dur, path, head: calm ? 1 : head, tail: 0, segments: main ? 44 : 28, taper };
      const heat = (u: number) => calm ? clamp(u * 5) * clamp((0.94 - u) * 4) : clamp((1 - u) * 10);
      fx.ribbon({ ...seam, name: 'coals', color: 'secondary', glow: 0.22,
        width: u => weight * 1.55 * heat(u) });
      fx.ribbon({ ...seam, name: 'veins', color: ['primary', 'accent', 'primary'], glow: 0.52,
        width: u => weight * (calm ? 0.94 : 0.94 + 0.09 * Math.sin(24 * u + bend)) * heat(u) });
      // The tip follows the same clock as the ribbons, lingering briefly
      // at the root as the three tongues collapse into a single spark.
      const crown = (u: number) => height * k * (main ? 1.1 : 0.86) * (calm ? 0.72 : 1 + 0.09 * Math.sin(26 * u + bend))
        * clamp(u * 7) * clamp((1 - u) * 6);
      fx.shape(burnbackFlame, { name: 'fronts', at, dur: dur + 0.11,
        pos: u => {
          const [x, y] = path(calm ? 0.94 : head(clamp(u * (dur + 0.11) / dur)));
          return [x, y + crown(u) * 0.58];
        }, size: crown, color: 'core', color2: 'primary', color3: 'accent', glow: 0.42,
        p: { lean: u => calm ? 0 : 0.15 * Math.sin(14 * u + bend) } });
      if (!calm) for (const s of [0.88, 0.36]) {
        fx.sprites({ name: 'embers', at: finish - (start + (end - start) * s) * returnTime,
          from: { shape: 'point', at: path(s) }, sprite: 'spark', count: sparks * 0.5 * fx.intensity,
          life: [0.18, 0.35], gravity: -3.4, speed: [0.45, 1.55], dir: 1.3, spread: 1.26, drag: 2.2,
          size: [0.035, 0.067], aspect: [1.25, 2.2], sizeOver: u => 1 - u * u,
          color: ['core', 'accent', 'primary'], glow: 0.78 });
      }
    }
    fx.sprites({ name: 'embers', at: finish - 0.04, count: 1.6 * sparks * fx.intensity,
      sprite: 'mote', life: [0.23, 0.42], speed: [0.5, 1.7], dir: 1.16, spread: 1.46,
      gravity: -3.2, drag: 2, size: [0.047, 0.09], sizeOver: u => (1 - u) ** 0.75,
      color: ['core', 'primary', 'secondary'], glow: 0.65 });
    fx.sound('whoosh', { volume: 0.48, pitch: 1.24 });
    fx.sound('whoosh', { at: ignition, volume: 0.58, pitch: 0.78 });
    fx.sound('pop', { at: finish, volume: 0.38, pitch: 0.85 });
  };
}
