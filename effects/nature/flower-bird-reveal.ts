import { defineEffect, ease, keys } from '../../core/index.ts';
import { liftingVeil, nectarBird, nectarBloom } from '../../shapes/nature-flower-bird-reveal.ts';

export default defineEffect({
  id: 'nature.flower-bird-reveal', title: 'Flower bird in lifting fog', category: 'nature',
  use: 'Play at a hidden garden encounter to reveal a petal-winged hummingbird feeding from a flower.',
  find: {
    en: ['fog lifts revealing flower bird', 'mist clears to reveal a hummingbird', 'petal wings at a blossom', 'flower and bird emerge from fog'],
    zh: ['雾散花鸟现', '晨雾升起露出蜂鸟和花朵', '花瓣翅膀的小鸟', '薄雾中的蜂鸟采蜜'],
  },
  events: ['spawn'], kind: 'fog', objects: ['bird', 'flower'], elemental: true,
  timing: 'once', duration: 3, extent: 2.22, extentMax: 2.7,
  params: {
    size: { default: 1.32, min: 1.04, max: 1.52, about: 'Scale of the bird and the distance its bill reaches.' },
    span: { default: 1, min: 0.76, max: 1.08, about: 'Length of the fan of petal feathers.' },
    beats: { default: 4, min: 2, max: 6, about: 'Wing strokes while hovering beside the blossom.' },
    radius: { default: 0.49, min: 0.35, max: 0.62, about: 'Radius of the flower head in stem lengths.' },
    petals: { default: 6, min: 4, max: 8, about: 'Number of petals surrounding the pollen disc.' },
    rise: { default: 1.34, min: 0.78, max: 1.76, about: 'Height gained by the clearing fog bank.' },
    clearTime: { default: 1.64, min: 1.2, max: 2.08, about: 'Seconds before the last folds of fog disperse.' },
    count: { default: 14, min: 5, max: 26, about: 'Pollen grains released as the bird dips its bill.' },
  },
  variants: {
    hibiscus: { about: 'A ruby bird visits a large five-petalled hibiscus in a quick break in the mist.', colors: ['#fa445e','#69204c','#ffaf39','#fff4b3'], params: { radius: 0.62, petals: 5, clearTime: 1.21, beats: 5 } },
    moonGarden: { about: 'A long-winged blue bird emerges slowly in silver evening fog.', colors: ['#57cbeb','#243778','#c597ff','#efffff'], params: { span: 1.08, beats: 2, rise: 1.7, clearTime: 2.06, count: 6 } },
    sunbird: { about: 'A tiny golden sunbird shakes a shower of pollen from a many-petalled bloom.', colors: ['#ffd343','#a74326','#52be85','#fff9db'], params: { size: 1.06, petals: 8, beats: 6, count: 25, rise: 0.9 } },
  },
  build(fx) {
    const { size, span, beats, radius, petals, rise, clearTime, count } = fx.p as Record<
      'size' | 'span' | 'beats' | 'radius' | 'petals' | 'rise' | 'clearTime' | 'count', number>;
    const k = Math.sqrt(fx.intensity);
    const motion = fx.reduced ? 0.19 : 1;
    const phase = fx.rand.angle();
    const fan = fx.rand.range(0.11, 0.23);
    const turn = fx.rand.angle();
    const start = 0.14 * clearTime;
    const dur = 2.91 - start;
    const exit = keys([0, 0], [0.09, 1], [0.8, 1], [0.87, 0.93], [0.94, 0.38], [1, 0]);
    const hover = (u: number) => Math.sin(4 * Math.PI * u + phase);
    const sip = (u: number) => Math.exp(-((u - 0.57) ** 2) / 0.008);
    const x = 0.97 - radius * 0.81 - 0.85 * size;
    fx.shape(nectarBloom, {
      name: 'flower', at: start, dur, pos: u => [0.97 * k * exit(u), -0.39 * k * exit(u)],
      size: u => 1.12 * k * exit(u), color: 'accent', color2: 'secondary', color3: 'core',
      p: { radius, petals: Math.round(petals), turn: u => turn + 0.16 * motion * sip(u) },
    });
    fx.shape(nectarBird, {
      name: 'bird', at: start, dur,
      pos: u => [k * exit(u) * (x + motion * (0.76 * radius * sip(u) - 0.055 * hover(u))),
        k * (0.13 + motion * (0.088 * hover(u) - 0.083 * sip(u) + 0.48 * ease.in(Math.max(0, (u - 0.8) * 5))))],
      size: u => size * k * exit(u), rot: u => motion * (0.045 * hover(u) - 0.105 * sip(u)),
      color: 'primary', color2: 'secondary', color3: 'core',
      p: { span, fan, beat: u => 0.56 + motion * 0.43 * Math.cos(2 * Math.PI * beats * u + phase) },
    });
    const nectarAt = start + 0.52 * dur;
    fx.sprites({
      name: 'pollen', at: nectarAt, emit: 0.3, count: count * fx.intensity, sprite: 'mote',
      from: { shape: 'disc', r: 0.21 * k, at: [(0.97 - 0.24 * radius) * k, -0.09 * k] },
      life: [0.52, 0.86], speed: [0.35 * motion * k, 1.1 * motion * k], gravity: -1.18 * motion * k,
      size: [0.038 * k, 0.071 * k], sizeOver: keys([0, 0], [0.19, 1], [0.55, 0.75], [1, 0]),
      color: ['core', 'accent', 'primary'], glow: 0.32,
    });
    // A central curtain rises first; thinner, offset folds peel away along the sides.
    for (const side of [0, -1, 1]) {
      const central = side === 0;
      const depth = central ? 1.47 : 0.69;
      const lift = rise * (central ? 1 : 0.8) * (fx.reduced ? 0.46 : 1);
      const drift = fx.rand.range(0.78, 1.3);
      const volume = keys([0, 0.63], [0.14, 1], [0.42, 1], [0.71, 0.77], [1, 0]);
      fx.shape(liftingVeil, {
        name: central ? 'fog' : 'wisps', dur: clearTime * (central ? 0.88 : 0.97 + 0.03 * side),
        pos: u => [side * k * (0.66 + 0.44 * motion * u), k * ((central ? 0 : -0.38 + 0.15 * side) + lift * ease.inOut(u))],
        size: [u => k * (central ? 2.12 : 1.43) * (0.78 + 0.22 * volume(u)), u => k * depth * volume(u)],
        color: 'core', color2: central ? 'primary' : 'accent', color3: 'secondary', material: 'steam',
        p: { phase: fx.rand.range(0, 12), roughness: central ? 0.2 : 0.26, drift: drift * motion * (side || 1),
          clear: u => ease.in(Math.max(0, (u - 0.4) / 0.6)) },
      });
    }
    fx.sound('whoosh', { volume: 0.17, pitch: 0.85 });
    fx.sound('sparkle', { at: nectarAt, pitch: 1.28, volume: 0.23 });
  },
});
