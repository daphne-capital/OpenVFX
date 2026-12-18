import { clamp01, defineEffect, ease, fall, keys } from '../../core/index.ts';
import { saltScale, saltSpan } from '../../shapes/earth-bridge-salt-flakes.ts';

export default defineEffect({
  id: 'earth.bridge-salt-flakes',
  title: 'Salt flaking off a bridge',
  category: 'earth',
  use: 'Place at the crown of a masonry arch when a jolt dislodges white mineral crust from its underside.',
  find: {
    en: ['white salt crust flaking bridge', 'efflorescence shedding from masonry', 'salt flakes falling from an arch', 'bridge salt weathering', 'crumbling mineral deposits'],
    zh: ['桥拱白色盐壳剥落', '桥底泛碱', '石桥盐霜脱落', '盐晶碎屑掉落', '砖石风化'],
  },
  events: ['hit.light', 'hit.heavy'],
  timing: 'once',
  duration: 1.75,
  extent: 2.3,
  extentMax: 3,
  kind: 'debris',
  objects: ['bridge'],
  params: {
    span: { default: 2.15, min: 1.55, max: 2.8, about: 'Half the span of the bridge and the line of deposits in units.' },
    rise: { default: 0.72, min: 0.45, max: 0.9, about: 'How steeply the stone arch and its crust curve down to the piers.' },
    thickness: { default: 0.22, min: 0.12, max: 0.34, about: 'Depth of the encrusted salt ledges in units.' },
    delay: { default: 0.53, min: 0.22, max: 0.78, about: 'Seconds between the first loose plate and the last.' },
    flakes: { default: 4, min: 2, max: 8, about: 'Number of tumbling plates shed by each patch.' },
    chipSize: { default: 0.069, min: 0.04, max: 0.105, about: 'Half-width of the largest loose flakes in units.' },
    fallRate: { default: 7.8, min: 4, max: 10, about: 'Downward acceleration of loose flakes in units per second squared.' },
    grains: { default: 7, min: 3, max: 14, about: 'Fine salt grains that trail each group of flakes.' },
  },
  variants: {
    powder: {
      about: 'A thin bloom of powder that sifts down slowly in a fine shower.',
      params: { flakes: 2, chipSize: 0.04, thickness: 0.13, grains: 14, fallRate: 4.5, delay: 0.74 },
    },
    slabs: {
      about: 'A thick brittle seam breaks all at once into heavy, broad plates.',
      params: { flakes: 6, thickness: 0.34, chipSize: 0.103, fallRate: 9.6, delay: 0.23, grains: 3 },
    },
    seaWall: {
      about: 'A long shallow sweep of sea salt flakes away against blue coastal stone.',
      params: { span: 2.72, rise: 0.46, delay: 0.77, thickness: 0.27 },
      parts: { bridge: { colors: ['#799fac', '#233c51', '#b3d1c7'] } },
    },
  },
  build(fx) {
    const { span, rise, thickness, delay, flakes, chipSize, fallRate, grains } = fx.p as Record<
      'span' | 'rise' | 'thickness' | 'delay' | 'flakes' | 'chipSize' | 'fallRate' | 'grains', number>;
    const height = 1.45;
    const k = Math.sqrt(fx.intensity);
    const hand = fx.rand.sign();
    const fadeOut = 0.94 + delay;
    const withdraw = fall(1 - 0.46 / fadeOut, ease.smooth);
    fx.shape(saltSpan, {
      name: 'bridge', dur: fadeOut, size: [1.12 * span, 1.12 * height], color: 'secondary', color2: 'primary', color3: 'accent',
      p: { rise, reveal: u => 1.26 * withdraw(u) - 0.08 },
      alpha: fx.look.solid > 0 ? fall(1 - 0.18 / fadeOut) : withdraw, glow: 0,
    });

    // Each point sits on the same ellipse as the inner course of stones. Release
    // the chips at the lifting edge of their parent plate, not across a box.
    for (let i = 0; i < 9; i++) {
      const s = i / 8;
      const a = hand * ((s - 0.5) * 2.02 + fx.rand.range(-0.043, 0.043));
      const x = span * 0.76 * Math.sin(a);
      const y = height * rise * (Math.cos(a) - 1);
      const angle = Math.atan2(-height * rise * Math.sin(a), span * 0.76 * Math.cos(a));
      const width = span * fx.rand.range(0.108, 0.149);
      const depth = thickness * fx.rand.range(0.69, 1.17);
      const at = 0.18 + s * delay + fx.rand.range(-0.032, 0.032);
      const end = at + 0.145;
      const peel = (u: number) => ease.smooth(clamp01((u * end - at + 0.09) / 0.235));
      fx.shape(saltScale, {
        name: 'crust', dur: end, pos: [x, y], size: [1.35 * width, 1.35 * depth],
        rot: u => angle + hand * 0.31 * peel(u), p: { split: peel },
        color: fx.recoloured('crust', true) ? 'primary' : 'core', color2: 'primary', color3: 'accent', glow: 0,
      });
      fx.sprites({
        name: 'flakes', sprite: 'square', count: Math.round(flakes * fx.intensity), at, emit: 0.075,
        from: { shape: 'point', at: [x, y - 0.24 * depth] }, life: [0.48, 0.67],
        dir: -Math.PI / 2, spread: 2.94, speed: [0.15, 0.66], drag: 0.75, gravity: fallRate,
        rot: [angle - 0.35, angle + 0.35], spin: [-6, 6], aspect: [1.35, 2.45],
        size: [chipSize * 0.71 * k, chipSize * k], sizeOver: keys([0, 0.65], [0.11, 1], [0.63, 0.95], [1, 0]),
        color: ['core', 'core', 'core', 'primary', 'accent'], alphaOver: fall(0.72), glow: 0,
      });
      fx.sprites({
        name: 'grains', sprite: 'diamond', at: at + 0.025, count: Math.round(grains * fx.intensity), emit: 0.11,
        from: { shape: 'disc', r: width * 0.45, at: [x, y] }, life: [0.27, 0.58],
        dir: -Math.PI / 2, spread: 3.8, speed: [0.25, 1.2], gravity: fallRate * 0.74, drag: 1.35,
        size: [0.016 * k, 0.04 * k], rot: [0, Math.PI], spin: [-3, 3], sizeOver: fall(0.47),
        color: ['primary', 'core', 'core'], alphaOver: fall(0.55), glow: 0.07,
      });
    }
    fx.sound('hit', { at: 0.18, volume: 0.26 });
    fx.sound('hit', { at: 0.18 + delay * 0.68, volume: 0.14 });
  },
});
