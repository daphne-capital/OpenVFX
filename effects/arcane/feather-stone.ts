import { defineEffect, keys } from '../../core/index.ts';
import { faultStone, flightQuill, stoneRadiance } from '../../shapes/feather-stone.ts';

export default defineEffect({
  id: 'arcane.feather-stone', title: 'Pulsing feather stone', category: 'arcane',
  use: 'Place on a shrine or charm to send a pulse from a cracked stone out along two wings of bird feathers.',
  find: {
    en: ['bird feathers pulsing stone glow', 'winged stone charm', 'glowing rock with flight feathers', 'feathered shrine heartbeat'],
    zh: ['鸟羽环绕的脉动发光石', '羽翼灵石', '羽毛护符', '石缝律动微光'],
  },
  kind: 'glow', objects: ['stone', 'feathers'], events: ['buff.regen'],
  timing: 'loop', duration: 3, release: 0.72, elemental: true,
  extent: 2.35, extentMax: 3.05,
  params: {
    count: { default: 4, min: 2, max: 5, about: 'Number of flight feathers on each side of the stone.' },
    length: { default: 1.85, min: 1.3, max: 2.38, about: 'Length of the uppermost quill in game units.' },
    width: { default: 0.39, min: 0.27, max: 0.49, about: 'Width of the vanes relative to their length.' },
    fan: { default: 1.12, min: 0.72, max: 1.56, about: 'Angle between the first and last quill on each side in radians.' },
    radius: { default: 0.72, min: 0.51, max: 0.96, about: 'Half-size of the stone before the corners are chipped away.' },
    fissure: { default: 0.043, min: 0.018, max: 0.09, about: 'Width of the luminous fault in the stone.' },
    beats: { default: 2, min: 1, max: 4, about: 'Whole pulses that pass through the wings in three seconds.' },
    reach: { default: 1.62, min: 1.15, max: 2.24, about: 'Reach of the light behind the stone.' },
  },
  variants: {
    sunWing: { about: 'Long golden wings open wide around a bright sunstone.', colors: ['#ffbd42', '#b44628', '#fff1a4'],
      params: { fan: 1.55, length: 2.32, count: 5, reach: 2.17 } },
    nightCharm: { about: 'Two slim pairs of blue quills surround a slow, violet pulse.', colors: ['#5185e9', '#35296d', '#d593ff'],
      params: { count: 2, beats: 1, width: 0.27, fan: 0.75, radius: 0.57 } },
    emberHeart: { about: 'A large red stone beats rapidly between short, broad plumes.', colors: ['#ff6240', '#852947', '#ffcc69'],
      params: { length: 1.32, width: 0.43, radius: 0.95, beats: 4, fissure: 0.08, count: 3 } },
  },
  build(fx) {
    const { count, length, width, fan, radius, fissure, beats, reach } = fx.p as Record<
      'count' | 'length' | 'width' | 'fan' | 'radius' | 'fissure' | 'beats' | 'reach', number>;
    const k = Math.sqrt(fx.intensity);
    const n = Math.round(count);
    const cycles = fx.reduced ? 1 : Math.round(beats);
    const motion = fx.reduced ? 0.16 : 1;
    const tau = 2 * Math.PI;
    const heat = (u: number) => 0.48 + motion * (0.5 * Math.cos(tau * (cycles*u - 0.16)) + 0.02);
    const close = { size: keys([0, 1], [0.22, 0.91], [0.79, 0], [1, 0]) };
    fx.shape(stoneRadiance, {
      name: 'radiance', color: 'accent', color2: 'primary', glow: 0.72,
      size: u => k * reach * (0.82 + 0.18*heat(u)), p: { heat }, close,
    });

    // Pivot about the buried root of each quill rather than spinning the vane about its centre.
    for (let j = n - 1; j >= 0; j--) {
      const rank = j / (n-1);
      for (const side of [-1, 1]) {
        const h = k * length * 0.5 * (1 - 0.29*rank) * fx.rand.range(0.96, 1.04);
        const root = 1 + 0.34 * radius * k / h;
        const tilt = 0.2 + (fan + 0.25) * (0.5 - rank) + fx.rand.range(-0.038, 0.038);
        const lag = 0.11*rank + fx.rand.range(0.01, 0.045);
        const angle = (u: number) => tilt + 0.085 * motion * Math.sin(tau*(cycles*u - lag));
        const crest = (u: number) => fx.reduced ? 0.52 + 0.05*heat(u) : 1.56*((cycles*u+1-lag)%1) - 0.28;
        const padding = 1.16;
        fx.shape(flightQuill, {
          name: 'feathers', size: [h * width * padding, h * (1 + root) * padding], rot: u => side * (angle(u) - Math.PI/2),
          color: 'secondary', color2: 'primary', color3: 'accent',
          p: { root, padding, bend: side*fx.rand.range(0.18, 0.34), grain: fx.rand.range(0, 1), flash: heat, crest }, close,
        });
      }
    }
    fx.shape(faultStone, {
      name: 'stone', size: u => k * radius * (0.98 + 0.06*heat(u)), rot: fx.rand.range(-0.095, 0.095),
      color: 'secondary', color2: 'primary', color3: 'core', p: { heat, fissure }, close,
    });
    fx.sound('hum', { loop: true, volume: 0.23 });
  },
});
