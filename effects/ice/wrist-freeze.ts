import { defineEffect, keys } from '../../core/index.ts';
import { bracedHand, frostClasp, wristCrystal } from '../../shapes/wrist-freeze.ts';

export default defineEffect({
  id: 'ice.wrist-freeze',
  title: 'Amber wrist glow freezing blue',
  category: 'ice',
  use: 'Play at the wrist when a warm bracer locks up with frost; hide the hand to fit an existing arm.',
  find: {
    en: ['amber wrist glow freezing blue', 'golden bracelet turns to ice', 'frozen gauntlet', 'ice crystals on wrist', 'frost cuff'],
    zh: ['手腕琥珀光变冰蓝', '手镯结冰', '冰霜护腕', '冰封拳头'],
  },
  events: ['hit.heavy'],
  timing: 'once', duration: 1.5, extent: 1.38, extentMax: 1.98,
  kind: 'glow', objects: ['hand'],
  params: {
    radius: { default: 0.52, min: 0.38, max: 0.67, about: 'Half the width of the glowing wristband.' },
    thickness: { default: 0.14, min: 0.09, max: 0.2, about: 'Depth of the band and its faceted clasp.' },
    onset: { default: 0.42, min: 0.22, max: 0.65, about: 'Seconds the amber charge lasts before freezing starts.' },
    reach: { default: 0.47, min: 0.24, max: 0.73, about: 'How far ice points grow out from the wrist.' },
    count: { default: 5, min: 3, max: 7, about: 'Number of ice crystals fanning out on each side.' },
    sparks: { default: 12, min: 4, max: 23, about: 'Number of frozen chips thrown off as the cuff locks.' },
  },
  variants: {
    snap: { about: 'A thin cuff freezes with a short snap for a quick interrupt.', speed: 1.38, params: { onset: 0.23, thickness: 0.095, count: 3, reach: 0.28 } },
    deepFreeze: { about: 'A broad heavy cuff grows long blue spines for a lasting stun.', params: { reach: 0.71, thickness: 0.19, count: 7, sparks: 20 }, colors: ['#ffad25','#1971e2','#73edff','#e3ffff'] },
    curse: { about: 'A slow violet curse takes over a green bracelet without flying debris.', colors: ['#95ff4c','#7322d4','#ec85ff','#ffeafe'], params: { onset: 0.63, count: 4 }, parts: { chips: { off: true } } },
  },
  build(fx) {
    const k = Math.sqrt(fx.intensity);
    const { radius, thickness, onset, reach, count, sparks } = fx.p;
    const flat = fx.look.solid > 0;
    const chill = flat ? 'accent' : 'primary';
    const close = keys([0, 0.18], [0.1, 1], [0.76, 1], [0.89, 0.82], [1, 0]);
    const front = keys([0, -0.12], [onset/1.42, -0.08], [(onset+0.26)/1.42, 0.8], [1, 0.8]);
    const span = radius * k;
    fx.shape(bracedHand, {
      name: 'hand', dur: 1.42, size: u => 1.53*k*close(u), color: 'accent', color2: 'secondary', color3: 'core',
      p: { span: radius/0.52 }, glow: 0,
    });
    const start = onset+0.12;
    const bloom = keys([0, 0], [0.2, 1], [0.32, 0.89], [0.69, 0.91], [1, 0]);
    const box = radius+reach+0.1;
    fx.shape(wristCrystal, {
      name: 'ice', at: start, dur: 1.29-start, size: box*k,
      color: flat && !fx.recoloured('ice') ? 'accent' : 'secondary',
      color2: fx.recoloured('ice') ? 'accent' : chill, color3: 'core', glow: 0.12,
      p: {
        count: Math.round(count), root: u => radius*close((start+(1.29-start)*u)/1.42)/box,
        length: u => reach*bloom(u)/box, spread: bloom,
      },
    });
    for (const aura of [1, 0]) {
      const name = aura ? 'radiance' : 'band';
      fx.shape(frostClasp, {
        name, dur: 1.42, size: u => span*close(u)/0.59,
        color: fx.recoloured(name) ? 'primary' : 'gold',
        color2: fx.recoloured(name) ? 'secondary' : chill, color3: 'core',
        glow: aura ? 0.95 : 0.15,
        alpha: aura ? keys([0, 0], [0.19, 0.85], [onset/1.42+0.08, 0.54], [(onset+0.24)/1.42, 1], [0.79, 0.36], [1, 0]) : 1,
        p: { freeze: front, width: thickness, sheen: u => 2.8*u-0.85, aura },
      });
    }
    fx.sprites({
      name: 'chips', sprite: 'shard', at: onset+0.19, count: sparks*fx.intensity, life: [0.24, 0.48],
      speed: [2.3, 4.6], drag: 3.8, gravity: -0.9, size: [0.04, 0.079], aspect: [1.25, 2.6],
      sizeOver: keys([0, 0.4], [0.18, 1], [1, 0]), color: ['core','accent','primary'], glow: 0.48,
    });
    fx.feel({ shake: 0.055, at: onset+0.19 });
    fx.sound('hit', { at: onset+0.19 });
  },
});
