import { defineEffect, ease, fall, keys } from '../../core/index.ts';
import { sentinelGaze, sentinelStone } from '../../shapes/cracked-statue-eyes.ts';

export default defineEffect({
  id: 'earth.cracked-statue-eyes-ignite',
  title: 'Cracked statue eyes ignite',
  category: 'earth',
  use: 'Play at the centre of a dormant stone guardian’s face when a blow wakes it and its eyes light up.',
  find: {
    en: ['cracked statue eyes ignite', 'stone idol awakens', 'glowing eyes in broken stone', 'golem eyes flare', 'light spreads through statue cracks'],
    zh: ['开裂石像双眼燃起', '石像觉醒', '雕像双眼发光', '石像裂缝透光', '石巨人苏醒'],
  },
  events: ['hit.heavy'],
  timing: 'once', duration: 1.6, extent: 1.9, extentMax: 2.55,
  kind: 'glow', objects: ['statue'], elemental: true,
  params: {
    radius: { default: 1.72, min: 1.22, max: 2.25, about: 'Half-size of the carving and its paired lights in units.' },
    spacing: { default: 0.33, min: 0.285, max: 0.39, about: 'Distance from the bridge to each socket in face radii.' },
    height: { default: 1, min: 0.56, max: 1.35, about: 'Height of the burning slit in each socket.' },
    split: { default: 0.018, min: 0.01, max: 0.032, about: 'Width of the stone fractures in face radii.' },
    delay: { default: 0.32, min: 0.18, max: 0.54, about: 'Seconds the carved eyes stay dark before ignition.' },
    count: { default: 7, min: 3, max: 15, about: 'Number of embers cast from each eye.' },
    speed: { default: 1.55, min: 0.85, max: 2.35, about: 'Launch speed of the hottest grains in units per second.' },
  },
  variants: {
    magma: { about: 'Deep orange fire pours out of wide cracks in a volcanic idol.', colors: ['#ff8735', '#622539', '#ffd354', '#fffddd'], params: { split: 0.032, height: 1.25, count: 14 } },
    watchman: { about: 'Narrow icy eyes wake slowly without shedding sparks.', colors: ['#64cfff', '#435288', '#a6fff4'], params: { delay: 0.52, height: 0.58 }, parts: { embers: { off: true } } },
    curse: { about: 'A little violet idol stirs suddenly and spits a shower of fast green sparks.', scale: 0.76, speed: 1.3, colors: ['#9951f5', '#48266a', '#aaff55'], params: { delay: 0.18, count: 12, speed: 2.25, spacing: 0.38 }, parts: { embers: { colors: '#aaff55' } } },
  },
  build(fx) {
    const { radius, spacing, height, split, delay, count, speed } = fx.p as Record<'radius' | 'spacing' | 'height' | 'split' | 'delay' | 'count' | 'speed', number>;
    const r = radius * Math.sqrt(fx.intensity);
    const fault = 0.092 * (fx.rand.next() - 0.5);
    const dur = fx.duration;
    const size = keys([0, 0.68*r], [0.095, r], [0.77, r], [0.87, 0.75*r], [0.96, 0]);
    const ignite = delay/dur;
    const heat = keys([ignite, 0], [ignite+0.09, 1], [ignite+0.23, 0.6], [0.63, 0.5], [0.8, 0]);
    const carving = { spacing, split, fault };
    fx.shape(sentinelStone, {
      name: 'statue', dur, size, color: 'secondary', color2: 'primary', color3: 'accent',
      p: { ...carving, heat, mute: fx.recoloured('statue') ? 0 : 0.55 },
    });
    fx.shape(sentinelStone, {
      name: 'fissures', dur, size, color: 'primary', color2: 'secondary', color3: 'core', glow: 0.65,
      p: { ...carving, veins: 1, reach: keys([ignite+0.045, -0.15], [ignite+0.29, 0.99], [0.65, 0.96], [0.84, -0.13]) },
    });
    fx.shape(sentinelGaze, {
      name: 'eyes', at: delay, dur: 1.32-delay, size: r, color: 'accent', color2: 'primary', color3: 'core', glow: 0.88,
      p: { spacing, height, opening: keys([0, 0.05], [0.12, 1.16], [0.26, 0.94], [0.63, 1], [0.84, 0.81], [1, 0]),
        flare: keys([0, 0], [0.12, 1], [0.32, 0]) },
      alpha: fall(0.88),
    });
    for (const side of [-1, 1]) {
      const pos: [number, number] = [side*spacing*r, 0.085*r];
      fx.sprites({
        name: 'embers', at: delay+0.07, from: { shape: 'point', at: pos }, sprite: 'spark',
        count: count*fx.intensity, emit: 0.23, life: [0.31, 0.63], dir: side === 1 ? 0.65 : Math.PI-0.65,
        spread: 1.65, speed: [speed*0.36, speed], gravity: -2.3, drag: 1.6,
        size: [0.05, 0.092], aspect: [1.1, 2.4], sizeOver: fall(0.42, ease.in),
        color: ['core', 'accent', 'primary'], glow: 0.85,
      });
      fx.light({ name: 'eyes', at: delay, dur: 0.65, pos, radius: 0.5*r, color: 'accent', intensity: keys([0, 0], [0.17, 1.2], [1, 0]) });
    }
    fx.feel({ at: delay+0.08, shake: 0.1 });
    fx.sound('hit', { at: delay, pitch: 0.63, volume: 0.65 });
  },
});
