import { clamp01, defineEffect, ease } from '../../core/index.ts';
import { fallingCube } from '../../shapes/falling-cube-echoes.ts';

export default defineEffect({
  id: 'trail.falling-cube-echoes',
  title: 'Fading afterimages of falling cubes',
  category: 'trail',
  use: 'Play midway down a block drop to leave fading cube silhouettes suspended above the falling pieces.',
  find: {
    en: ['fading afterimages of falling cubes', 'descending voxel trail', 'falling blocks with ghost copies', 'cube drop echoes'],
    zh: ['下落方块的渐隐残影', '立方体坠落拖影', '方块下坠', '体素幻影'],
  },
  events: ['item.drop'],
  timing: 'once', duration: 1.65, extent: 3.35, extentMax: 3.95,
  kind: 'echo', objects: ['cubes'], elemental: true,
  params: {
    count: { default: 3, min: 2, max: 4, about: 'Number of blocks dropping in staggered lanes.' },
    radius: { default: 0.54, min: 0.39, max: 0.65, about: 'Half-size of the largest block in units.' },
    spread: { default: 1.35, min: 1.08, max: 1.78, about: 'Distance from the centre to either outer lane.' },
    distance: { default: 3.68, min: 2.85, max: 4.4, about: 'Drop distance at normal gravity in units.' },
    copies: { default: 4, min: 2, max: 5, about: 'Impressions left along each descent.' },
    linger: { default: 0.56, min: 0.38, max: 0.62, about: 'Seconds for an impression to lose its faces and disappear.' },
    tumble: { default: 0.62, min: 0.12, max: 1.55, about: 'Roll angle during the fall in radians.' },
    rim: { default: 0.082, min: 0.05, max: 0.14, about: 'Width of the bevel and ghost edges relative to block size.' },
  },
  variants: {
    twins: { about: 'Two heavy gold blocks leave broad, widely spaced prints.', colors: ['#ffa337', '#c63a41', '#ffeb91'], params: { count: 2, copies: 2, radius: 0.65, spread: 1.08, rim: 0.135 }, speed: 0.8 },
    shower: { about: 'Four small blocks tumble rapidly across a wide lane.', params: { count: 4, radius: 0.4, spread: 1.77, tumble: 1.53, linger: 0.41 }, speed: 1.3 },
    phantom: { about: 'Slow purple blocks leave closely packed, fine blue cages in the air.', colors: ['#aa75ff', '#5351c7', '#75eaff'], params: { copies: 5, tumble: 0.13, rim: 0.055, linger: 0.62, distance: 3.2 }, speed: 0.72 },
  },
  build(fx) {
    const { count, radius, spread, distance, copies, linger, tumble, rim } = fx.p as Record<
      'count' | 'radius' | 'spread' | 'distance' | 'copies' | 'linger' | 'tumble' | 'rim', number>;
    const calm = fx.reduced;
    const flat = fx.look.solid > 0;
    const scale = Math.sqrt(fx.intensity);
    const lanes = Math.round(count);
    const prints = calm ? 2 : Math.round(copies);
    const { gravity, wind, lift, floor } = fx.look;
    for (let i = 0; i < lanes; i++) {
      const lane = 2 * i / (lanes - 1) - 1;
      const depth = 1 - 0.17 * Math.abs(lane) + fx.rand.range(-0.035, 0.035);
      const size = radius * scale * depth;
      const start = (i + Math.floor(lanes / 2)) % lanes * 0.18 / (lanes - 1);
      const flight = fx.rand.range(0.77, 0.89);
      const tilt = fx.rand.range(-0.24, 0.24);
      const spin = (i % 2 ? -1 : 1) * tumble * fx.rand.range(0.8, 1.15);
      const drift = fx.rand.range(-0.17, 0.17);
      const pitch = fx.rand.range(0.32, 0.43);
      // Both the rolling block and the stationary exposures sample one ballistic path.
      const place = (t: number): [number, number] => {
        const seconds = t * flight;
        const x = scale * (lane * spread + drift * t) + wind * seconds ** 2 / 2;
        const y = scale * distance * (0.5 - gravity * t * t) + lift * seconds ** 2 / 2;
        return [x, floor ? Math.max(floor.y, y) : y];
      };
      const turn = (t: number) => tilt + spin * (t - 0.45);
      for (let j = 0; j < prints; j++) {
        // Equal distances keep the first impressions from piling up at the apex.
        const t = Math.sqrt((j + 0.08) / prints);
        fx.shape(fallingCube, {
          name: j < prints / 2 ? 'upperEchoes' : 'lowerEchoes', at: start + (calm ? 0 : flight * t), dur: calm ? 1.16 : linger,
          pos: place(t), rot: turn(t), color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.28,
          size: u => size * (flat ? 0.94 * (1 - ease.smooth(clamp01((u - 0.12) / 0.8))) : 0.98 - 0.22 * u),
          alpha: flat ? 1 : u => 0.83 * (1 - u ** 1.45),
          p: { pitch, rim, hollow: u => 0.54 + 0.46 * ease.smooth(u) },
        });
      }
      const dur = flight + 0.24;
      const time = (u: number) => calm ? 0.94 : Math.min(1, u * dur / flight);
      const release = (u: number) => ease.smooth(clamp01((1 - u) * dur / 0.27));
      fx.shape(fallingCube, {
        name: 'cubes', at: start, dur, pos: u => place(time(u)), rot: u => turn(time(u)),
        size: u => size * ease.outCubic(clamp01(u * 10)) * release(u),
        color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.13,
        alpha: flat ? 1 : release, p: { pitch, rim },
      });
      fx.sound('hit', { at: start + flight, volume: 0.13 * depth, pitch: 1.42 - 0.17 * i });
    }
  },
});
