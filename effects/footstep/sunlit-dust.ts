import { defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';

export default defineEffect({
  id: 'footstep.sunlit-dust',
  title: 'Sunlit footstep dust',
  category: 'footstep',
  use: 'Play at the heel as a step kicks dry dust into a shaft of yellow sunlight.',
  find: {
    en: ['yellow sunlight through footstep dust', 'backlit boot scuff', 'sunbeams in kicked up dust', 'golden dust motes at feet'],
    zh: ['黄色阳光穿过脚步扬尘', '逆光脚步尘土', '脚下金色尘埃', '光束中的浮尘'],
  },
  events: ['footstep'],
  timing: 'once',
  duration: 0.94,
  center: [0, 0.51],
  extent: 1.26,
  extentMax: 1.8,
  kind: 'vapour',
  objects: [],
  params: {
    count: { default: 38, min: 14, max: 72, about: 'Number of fine grains caught in the light.' },
    spread: { default: 0.86, min: 0.48, max: 1.17, about: 'How far the heel scatters dust to either side.' },
    lift: { default: 1, min: 0.65, max: 1.3, about: 'Upward kick imparted to the finer dust.' },
    billow: { default: 0.2, min: 0.11, max: 0.28, about: 'Radius of the rolling clumps of powder.' },
    slant: { default: 0.54, min: 0.12, max: 0.83, about: 'Horizontal lean of the sun shafts per unit of height.' },
    width: { default: 0.34, min: 0.17, max: 0.52, about: 'Width of the main shaft of sunlight.' },
    height: { default: 1.42, min: 0.92, max: 1.74, about: 'Height of the sunlit air above the step.' },
  },
  variants: {
    highNoon: { about: 'A crisp upright beam catches a short, brisk step on a dry road.', speed: 1.3,
      params: { slant: 0.13, width: 0.22, height: 1.7, spread: 0.6, billow: 0.13 } },
    sunset: { about: 'Low copper rays rake a wide lingering cloud after a heavy boot lands.',
      colors: ['#ffad38', '#a44938', '#ffdc83', '#fff2ce'], speed: 0.82,
      params: { slant: 0.82, width: 0.48, height: 1.1, spread: 1.14, billow: 0.26 } },
    moonlit: { about: 'A narrow shaft of blue light picks out a few drifting grains on a quiet night walk.',
      colors: ['#91cdff', '#575ba7', '#92f3f7', '#edfaff'], scale: 0.8,
      params: { count: 18, width: 0.18, lift: 1.24, billow: 0.12 }, parts: { tread: { off: true } } },
    slowSettle: { about: 'A heel strike kicks up a low cloud of dust that settles slowly around the print.',
      colors: ['#dfb77f', '#bc956a', '#d6b587', '#ecd4ac'], speed: 0.34, gravity: -6.8, glow: 0.08,
      params: { count: 62, spread: 0.94, lift: 0.65, billow: 0.23 },
      parts: { sunbeams: { off: true }, grit: { off: true }, tread: { speed: 1.6 }, motes: { size: 0.72 } } },
  },
  build(fx) {
    const { count, spread, lift, billow, slant, width, height } = fx.p;
    const k = Math.sqrt(fx.intensity);
    const flat = fx.look.solid > 0;
    const sun = fx.recoloured('sunbeams') ? 'primary' : 'gold';
    const dust = fx.recoloured('powder') ? 'primary' : 'gold';
    const shade = fx.recoloured('powder') ? 'secondary' : 'gold';
    const glint = fx.recoloured('motes') ? 'accent' : 'gold';
    const tread = fx.recoloured('tread') ? 'secondary' : 'gold';
    // The lit column is fixed in space; only the length visible through the dust changes.
    for (const [offset, breadth, reach] of [[0.12, 1, 1], [-0.22, 0.28, 0.77], [0.41, 0.14, 0.87]] as const) {
      fx.ribbon({
        name: 'sunbeams', at: 0.025, dur: 0.76,
        path(s, u) {
          const y = height * reach * (0.64 + 0.36 * ease.outCubic(u)) * s;
          return [(offset - y * slant) * k, y * k];
        },
        width: u => width * k * breadth * fade(0.18, 0.34)(u) * (flat ? 0.74 : 1.34),
        taper: s => (1.25 - 0.55 * s) * Math.min(1, 0.55 + 4 * s, 4 * (1 - s)),
        color: [sun, flat ? 'core' : sun, sun], alpha: flat ? 1 : 0.43, glow: 0.58,
      });
    }
    // Broken heel and forefoot bars remain on the ground as the loose powder lifts off.
    for (const [x, length] of [[-0.28, 0.11], [-0.17, 0.12], [0.04, 0.135], [0.15, 0.15], [0.26, 0.12]] as const) {
      fx.ribbon({
        name: 'tread', space: 'ground', dur: 0.52,
        path: s => [(x + 0.045 * Math.abs(2 * s - 1)) * k, (2 * s - 1) * length * k],
        width: u => 0.076 * k * fall(0.35)(u), taper: s => Math.sin(Math.PI * s) ** 0.3,
        color: [tread, 'gold', tread], alpha: flat ? 1 : 0.72, glow: 0,
      });
    }
    for (const sign of [-1, 1]) {
      fx.sprites({
        name: 'powder', sprite: 'puff', count: 7 * fx.intensity, emit: 0.085,
        life: [0.38, 0.68], dir: sign < 0 ? 2.72 : 0.42, spread: 0.63,
        speed: [1.35 * spread, 4.4 * spread], drag: 4.8, gravity: -0.58,
        size: [billow * 0.56, billow * 1.24], aspect: [1.05, 1.55], rot: [-0.5, 0.5],
        sizeOver: keys([0, 0.22], [0.25, 1], [0.58, 1.18], [1, 0.1]),
        color: [shade, shade, dust], alpha: flat ? 0.58 : 0.82, alphaOver: fall(0.35), glow: 0.1,
      });
      fx.sprites({
        name: 'grit', sprite: 'shard', count: 6 * fx.intensity, life: [0.19, 0.38],
        dir: sign < 0 ? 2.59 : 0.55, spread: 0.42, speed: [1.8 * spread, 3.5 * spread],
        gravity: 8, drag: 2, size: [0.025, 0.063], sizeOver: fall(0.42),
        color: ['gold', 'secondary'], glow: 0.08,
      });
    }
    fx.sprites({
      name: 'motes', at: 0.045, emit: 0.18, sprite: 'mote', count: count * fx.intensity,
      life: [0.43, 0.7], dir: 1.78, spread: 1.65, speed: [0.95 * lift, 3.15 * lift],
      drag: 2.55, gravity: -0.45, size: [0.044, 0.093], sizeOver: ramp(1, 0.56, ease.out),
      color: [glint, glint, 'core'], alphaOver: fade(0.08, 0.46), glow: 0.75,
      each(p) {
        const distance = (p.x + slant * p.y - 0.12 * k) / (width * k);
        p.alpha *= 0.42 + 0.58 * Math.exp(-3 * distance * distance);
      },
    });
    fx.sound('step' as Parameters<typeof fx.sound>[0]);
  },
});
