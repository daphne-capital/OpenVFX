import { defineEffect, ease, fade, keys, type Fx } from '../../core/index.ts';
import { dustBluff, dustRoll } from '../../shapes/cliff-dust.ts';

type Param = 'count' | 'radius' | 'reach' | 'curl' | 'drop' | 'grains' | 'depth';

function roll(fx: Fx<Param>, calm: boolean) {
  const p = fx.p;
  const k = Math.sqrt(fx.intensity);
  const flat = fx.look.solid > 0;
  const drift = calm ? 0.45 : 1;
  const lip = keys([0, 0], [0.11, 1], [0.74, 1], [0.96, 0]);
  const tuck = (u: number) => ease.out(lip(u));
  fx.shape(dustBluff, {
    name: 'cliff', pos: u => [-1.15 * tuck(u), -p.depth * 0.86 * tuck(u)],
    size: [u => 1.3 * tuck(u), u => p.depth * tuck(u)],
    color: 'accent', color2: 'secondary', color3: 'primary', glow: 0,
    p: { reveal: u => 0.6 + 0.4 * lip(u) }, alpha: flat ? 1 : lip,
  });

  // A train of overlapping eddies runs along the shelf. The leading one rolls
  // out into clear air, the low ones break up just as they reach the lip.
  const count = Math.max(4, Math.round(p.count));
  const swell = keys([0, 0], [0.17, 0.77], [0.44, 1], [0.72, 0.94], [1, 0]);
  for (let i = 0; i < count; i++) {
    const lane = i / (count - 1);
    const high = i % 2 === 0;
    const offset = fx.rand.range(-0.14, 0.14);
    const phase = fx.rand.angle();
    const radius = p.radius * (high ? 1.05 : 0.74) * fx.rand.range(0.79, 1.17) * Math.sqrt(k);
    const start = (-1.86 + offset + 0.62 * (1 - lane)) * drift;
    const end = (p.reach - 0.76 * lane) * drift;
    const turn = (u: number) => phase + u * p.curl * drift;
    const size = (u: number) => radius * swell(u);
    fx.shape(dustRoll, {
      name: high ? 'bank' : 'rollers', at: 0.05 + 0.91 * lane, dur: 1.88 - 0.2 * lane,
      pos: u => [start + (end - start) * (u * 0.72 + 0.28 * ease.out(u)),
        size(u) * ((high ? 0.49 : 0.19) + 0.11 * Math.sin(turn(u)))],
      size: [u => size(u) * 1.26, size], p: { turn, rough: high ? 1 : 0.85 },
      color: high ? 'primary' : 'accent', color2: 'secondary', color3: high ? 'accent' : 'core',
      glow: 0, alpha: flat ? 1 : u => 0.85 * fade(0.22, 0.41)(u),
    });
  }

  // Dust detaches at the rim; from here both the fine powder and the grit
  // follow the game's gravity, wind and floor instead of the shelf path.
  fx.sprites({
    name: 'spill', at: 0.6, emit: 1.15, count: (flat ? 28 : 48) * fx.intensity,
    from: { shape: 'box', at: [0.02, 0.06], w: 0.33, h: 0.24 },
    sprite: flat ? 'puff' : 'mote', life: [0.92, 1.34], dir: 0, spread: 0.38, speed: [0.18 * drift, 0.95 * drift],
    gravity: p.drop * drift, spin: [-2.5 * drift, -0.6 * drift],
    size: flat ? [p.radius * 0.23, p.radius * 0.52] : [p.radius * 0.48, p.radius * 0.92],
    sizeOver: keys([0, 0], [0.16, 0.74], [0.58, 1], [0.8, 0.88], [1, 0]),
    alpha: 0.87, alphaOver: fade(0.13, 0.38), color: ['primary', 'primary', 'secondary'], glow: 0,
  });
  fx.sprites({
    name: 'grit', at: 0.61, emit: 1.28, count: p.grains * fx.intensity,
    from: { shape: 'line', from: [-0.12, 0.07], to: [0.16, 0.21] },
    sprite: 'mote', life: [0.52, 1.08], dir: 0, spread: 0.62, speed: [0.55 * drift, 1.92 * drift],
    gravity: p.drop * 1.46 * drift, size: [0.025, 0.068], sizeOver: swell, alphaOver: fade(0.07, 0.3),
    color: ['core', 'accent', 'secondary'], glow: 0.12,
  });
  fx.sound('whoosh', { at: 0.1, pitch: 0.68, volume: 0.32 });
  fx.sound('sweep', { at: 0.73, pitch: 0.59, volume: 0.18 });
}

export default defineEffect({
  id: 'earth.cliff-dust', title: 'Dust rolling over a cliff', category: 'earth',
  use: 'Place at the lip of a precipice to send a rolling bank of dust from the left down the face.',
  find: {
    en: ['dust rolling over cliff', 'dust spilling over ledge', 'powder tumbling off a bluff', 'cliff edge dust cascade'],
    zh: ['尘土翻过悬崖', '崖边扬尘', '沙尘滚落山崖', '尘雾越过断崖'],
  },
  events: ['break.stone'], kind: 'vapour', objects: ['cliff'],
  timing: 'once', duration: 3.3, extent: 2.65, extentMax: 3.55, center: [0, -0.44],
  params: {
    count: { default: 9, min: 6, max: 12, about: 'Number of interleaved curls in the travelling bank.' },
    radius: { default: 0.78, min: 0.49, max: 1, about: 'Size of the billows and the powder they shed.' },
    reach: { default: 1.53, min: 0.92, max: 2.45, about: 'How far the leading curl travels past the edge.' },
    curl: { default: 5.6, min: 2, max: 9, about: 'Radians each eddy turns as it crosses the rim.' },
    drop: { default: 3.1, min: 1.4, max: 4, about: 'Downward acceleration of the loose dust at the edge.' },
    grains: { default: 42, min: 15, max: 80, about: 'Number of flecks carried out of the cloud.' },
    depth: { default: 1.29, min: 0.82, max: 1.65, about: 'Height of the exposed rock face below the rim.' },
  },
  variants: {
    paleBank: {
      about: 'A broad pale dust bank rolls across open ground with no drop or cliff.',
      colors: ['#f3deb9', '#bba68f', '#fff2da', '#fffbee'],
      params: { reach: 2.45, count: 12, radius: 0.91, curl: 4 },
      parts: { cliff: { off: true }, spill: { off: true }, grit: { off: true } }, speed: 0.83,
    },
    redMesa: {
      about: 'A fast red sandstone squall sheds coarse grit down a tall canyon wall.',
      colors: ['#e48748', '#76372c', '#ffb85f', '#fff3c4'], speed: 1.29,
      params: { depth: 1.62, drop: 3.9, grains: 75, curl: 8.5, reach: 1.13 },
    },
    ashVeil: {
      about: 'Small cold ash curls drift off a low shelf in a thin veil without grit.',
      colors: ['#a5b3c6', '#4c4e67', '#d9e1e7'], speed: 0.68,
      params: { depth: 0.88, radius: 0.52, count: 7, drop: 1.55, curl: 2.3 }, parts: { grit: { off: true } },
    },
  },
  build(fx) { roll(fx, false); },
  reduced(fx) { roll(fx, true); },
});
