import { defineEffect, ease, fall } from '../../core/index.ts';
import { cardboardCut } from '../../shapes/cardboard-corner-snap.ts';

export default defineEffect({
  id: 'impact.cardboard-corner-snap',
  title: 'Cardboard corner snap',
  category: 'impact',
  use: 'Play at the centre of a punched cardboard cutout when its four scored corners buckle and snap off.',
  find: {
    en: ['cardboard cutout corners snapping', 'corrugated card breaking', 'snap off paper corners', 'die cut star', 'torn cardboard scraps'],
    zh: ['纸板剪影四角断裂', '瓦楞纸板崩角', '卡纸折断', '镂空星形纸板', '纸屑飞散'],
  },
  events: ['hit.heavy'],
  timing: 'once',
  duration: 0.85,
  extent: 2.25,
  extentMax: 2.85,
  kind: 'debris',
  objects: ['board'],
  params: {
    width: { default: 2.15, min: 1.65, max: 2.65, about: 'Width of the unbroken card in world units.' },
    corner: { default: 0.23, min: 0.16, max: 0.3, about: 'Share of the width torn from each end of an edge.' },
    punch: { default: 0.22, min: 0.14, max: 0.29, about: 'Radius of the star punched through the centre, relative to card width.' },
    travel: { default: 0.26, min: 0.14, max: 0.33, about: 'Distance the tips spring out as a fraction of the width.' },
    twist: { default: 1.85, min: 0.55, max: 3.2, about: 'How far the tips turn in radians as they break free.' },
    tension: { default: 0.17, min: 0.1, max: 0.26, about: 'Seconds spent bending the corners before the break.' },
    fibres: { default: 6, min: 2, max: 11, about: 'Number of paper splinters ejected at each tear.' },
  },
  variants: {
    kraft: { about: 'A heavy packing board sheds thick brown wedges and a shower of fibres.', colors: ['#d79a51', '#713d23', '#ffe3a9'], params: { corner: 0.3, fibres: 11, tension: 0.25 } },
    ticket: { about: 'A small bright ticket loses just its tips with a quick click.', colors: ['#ff6273', '#8c2047', '#fff2c1'], params: { width: 1.7, corner: 0.16, tension: 0.1, fibres: 3 }, speed: 1.25 },
    pinwheel: { about: 'Wide spinning scraps fly off a large star opening in slow motion.', params: { punch: 0.29, travel: 0.33, twist: 3.2 }, speed: 0.76, parts: { fibres: { off: true } } },
  },
  build(fx) {
    const { width, corner, punch, travel, twist, tension, fibres } = fx.p as Record<'width' | 'corner' | 'punch' | 'travel' | 'twist' | 'tension' | 'fibres', number>;
    const size = width * Math.sqrt(fx.intensity);
    const grain = fx.rand.range(0, 1);
    const turn = fx.rand.range(-0.11, 0.11);
    const after = (u: number) => Math.max(0, (u * 0.82 - tension) / (0.82 - tension));
    const bend = (u: number) => Math.min(1, u * 0.82 / tension);
    const grow = (u: number) => size * (0.84 + 0.16 * ease.outCubic(bend(u)));
    const paper = { cut: corner, grain, tooth: 0.018, hole: punch };
    fx.shape(cardboardCut, {
      name: 'board', dur: 0.82, rot: turn, color: 'primary', color2: 'secondary', color3: 'accent',
      size: u => grow(u) * (1 - 0.08 * Math.sin(10 * after(u)) * Math.exp(-5 * after(u))) * fall(0.42)(after(u)),
      p: paper, glow: 0,
    });
    fx.shape(cardboardCut, {
      name: 'corners', dur: 0.82, rot: turn, color: 'accent', color2: 'secondary', color3: 'core',
      size: grow, alpha: u => fall(0.78)(after(u)), glow: 0,
      p: {
        ...paper, piece: 1,
        shrink: u => fall(0.44)(Math.min(1, after(u) / 0.79)),
        fold: u => 1 - 0.56 * bend(u) ** 3 * (1 - Math.min(1, after(u) * 8)),
        gap: u => travel * ease.outCubic(after(u)),
        twist: u => twist * ease.out(after(u)),
      },
    });
    for (const x of [-1, 1]) for (const y of [-1, 1]) {
      const sx = x * (0.49 - corner / 2) * size;
      const sy = y * (0.39 - corner / 2) * size;
      const dir = Math.atan2(y, x) + turn;
      fx.sprites({
        name: 'fibres', at: tension, sprite: 'shard', count: Math.round(fibres * fx.intensity),
        from: { shape: 'point', at: [sx * Math.cos(turn) - sy * Math.sin(turn), sx * Math.sin(turn) + sy * Math.cos(turn)] },
        dir, spread: 1.35, speed: [1.6, 4.3], gravity: 5, drag: 3.7, life: [0.22, 0.49],
        size: [0.052, 0.088], aspect: [1.55, 3.1], sizeOver: fall(0.32),
        color: ['core', 'accent', 'secondary'], glow: 0,
      });
    }
    fx.feel({ at: tension, shake: 0.07 });
    fx.sound('hit', { at: tension, volume: 0.54 });
  },
});
