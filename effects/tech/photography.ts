import { defineEffect, ease } from '../../core/index.ts';
import { burst, disc, glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { aperture } from '../../shapes/tech-aperture.ts';

/** Seconds the whole effect may take: the slowest opening, the longest hold, then the close, the click and the shrink. */
const DURATION = 2.2;
/** Seconds the shut lens takes to appear. */
const APPEAR = 0.1;
/** Seconds the blades take to snap shut. */
const SNAP = 0.13;
/** Seconds the lens sits shut after the click. */
const CLICK = 0.12;
/** Seconds the shut lens takes to shrink away. */
const SHRINK = 0.16;
/** The opening at its default speed takes this long. */
const OPEN_AT_1 = 0.55;

export default defineEffect({
  id: 'tech.photography',
  title: 'Lens aperture',
  category: 'tech',
  use: 'A camera takes a picture, a lens opens or a scanner looks. Place it where the lens is: a ring of blades irises open, light rushes through, and they snap shut with a click.',
  find: {
    en: ['camera', 'aperture', 'lens', 'shutter', 'iris', 'photo', 'snapshot', 'camera click', 'diaphragm', 'film camera'],
    zh: ['相机', '光圈', '快门', '镜头', '拍照', '光圈叶片', '摄影'],
  },
  events: ['ui.confirm', 'checkpoint', 'achievement'],
  timing: 'once',
  duration: DURATION,
  extent: 3,
  // The widest lens with the longest rays, and sparks thrown out of the widest opening.
  extentMax: 6.7,
  source: 'photography/blade-ring-opening',
  params: {
    blades: { default: 8, min: 5, max: 12, about: 'How many blades the lens has, and so how many sides its opening has. Rounded to a whole number.' },
    open: { default: 1, min: 0.5, max: 2, about: 'How fast the blades slide open: 0.5 takes twice as long, 2 half as long. The click stays as sharp.' },
    aperture: { default: 0.7, min: 0.3, max: 0.85, about: 'How wide the opening gets, as a share of the lens (corner to centre).' },
    radius: { default: 1.2, min: 0.8, max: 2, about: 'Radius of the lens in units; the rays and the glare grow with it.' },
    hold: { default: 0.2, min: 0.05, max: 0.6, about: 'Seconds the lens stays wide open before it snaps shut.' },
    rays: { default: 1, min: 0, max: 1.5, about: 'How far the light rushes out of the opening as it widens; 0 for none.' },
    twist: { default: 0.5, min: 0, max: 1, about: 'How far the seams between the blades curl: 0 runs them straight out from the corners, 1 bends them into spirals.' },
    spin: { default: 0.5, min: 0, max: 1.2, about: 'Radians the ring of blades turns while it opens; 0 holds it still.' },
    flare: { default: 1, min: 0, max: 1.5, about: 'Size of the halo of light round the lens while it is open; 0 leaves only the glare in the opening.' },
    sparks: { default: 8, min: 0, max: 16, about: 'Glints thrown off the edge of the opening as it widens; 0 for none.' },
  },
  variants: {
    cinema: {
      about: 'A cinema lens: many blades, slow and wide, with long rays and a soft warm tint.',
      colors: ['#ffb347', '#8a4b0f', '#fff1c4'], params: { blades: 12, open: 0.6, aperture: 0.8, rays: 1.4, hold: 0.45 },
    },
    snapshot: {
      about: 'A quick snapshot: few blades, a fast open, no spin or rays, and a hard click.',
      params: { blades: 5, open: 2, hold: 0.05, rays: 0, spin: 0, sparks: 3 }, speed: 1.2,
    },
    scanner: {
      about: 'A scanner eye: a cold green lens, with straight seams and a narrow opening that stays on a while.',
      colors: ['#3dff9a', '#0b5a36', '#d6ffe9'], params: { twist: 0, aperture: 0.45, hold: 0.6, blades: 6, flare: 0.5 }, parts: { sparks: { off: true } },
    },
    mini: {
      about: 'A small lens, like a phone camera: a short burst of light and a tiny click.',
      scale: 0.6, params: { rays: 0.4, flare: 0.6, sparks: 4 }, colors: ['#5ab4ff', '#13407a', '#ffffff'],
    },
  },
  build(fx) {
    const R = fx.p.radius;
    const hmax = fx.p.aperture;
    const n = fx.intensity;
    const soft = fx.look.edge > 0.2;
    const pix = fx.look.theme.pixel > 0;
    const chunk = fx.look.chunk;
    const blades = Math.round(fx.p.blades);

    // ---- the clock, in seconds
    const openFor = OPEN_AT_1 / fx.p.open;
    const openAt = APPEAR;
    const openEnd = openAt + openFor;
    const shutAt = openEnd + fx.p.hold;
    const shutEnd = shutAt + SNAP;
    const shrinkAt = shutEnd + CLICK;
    const gone = shrinkAt + SHRINK;
    // The layers end with the effect, not at the longest it could take.
    const LD = Math.min(DURATION, gone + 0.04);
    const clamp = (x: number): number => Math.min(1, Math.max(0, x));

    // The opening, as a share of the widest: it eases open, holds, then snaps shut hard.
    const wide = (t: number): number => {
      if (t < openAt) return 0;
      if (t < shutAt) return ease.outCubic(clamp((t - openAt) / openFor));
      return 1 - ease.inCubic(clamp((t - shutAt) / SNAP));
    };
    // The lens itself pops in, then shrinks shut once the click is over.
    const grow = (t: number): number => {
      if (t < APPEAR) return 0.55 + 0.45 * ease.outBack(clamp(t / APPEAR));
      if (t < shrinkAt) return 1;
      return Math.max(0, 1 - ease.in(clamp((t - shrinkAt) / SHRINK)));
    };
    const turn = (t: number): number => fx.p.spin * (ease.inOut(clamp((t - openAt) / (openFor + fx.p.hold))) - 1);

    const Q = R * 1.18;
    const edge = R / Q;
    const lens = (v: number): number => Q * grow(v * LD);

    // The glare that fills the opening, under the blades: the light is behind them. It lights only when open.
    fx.shape(disc, {
      name: 'glare', dur: LD, size: (v) => lens(v), color: 'accent', color2: 'core', glow: soft ? 0.5 : 0,
      p: { radius: (v) => Math.max(0, edge * hmax * wide(v * LD) * 1.08), hole: 0, bloom: 0 },
    });
    if (soft && fx.p.flare > 0) {
      fx.shape(glow, {
        name: 'glare', dur: LD, size: (v) => R * (1.2 + 1.8 * fx.p.flare) * grow(v * LD) * wide(v * LD), color: 'accent', color2: 'core', glow: 1,
        alpha: 0.3, p: { power: 1.6 },
      });
    }

    // Light rushing out of the opening as it widens: thin spokes, as many as there are blades, only while it is open. They sit
    // behind the blades, so only what clears the lens shows, and the opening stays a clear many-sided hole.
    if (fx.p.rays > 0) {
      fx.shape(burst, {
        name: 'rays', dur: LD, size: (v) => R * (1.05 + 1.4 * fx.p.rays) * wide(v * LD) * grow(v * LD), color: 'core', color2: 'accent', glow: soft ? 1 : 0,
        alpha: soft ? 0.8 : 1, rot: (v) => turn(v * LD) * 0.5, p: { radius: 0.9, spikes: blades, sharp: 3, inner: 0.1, jitter: 0.25 },
      });
    }

    // The blades, the barrel round them, and nothing else: closed they are a disc.
    fx.shape(aperture, {
      name: 'blades', dur: LD, size: (v) => lens(v), color: 'secondary', color2: 'primary', color3: 'core', glow: 0,
      rot: (v) => turn(v * LD),
      p: {
        radius: edge * 0.96, hole: (v) => edge * hmax * wide(v * LD), blades, rot: 0, twist: fx.p.twist * 1.4,
      },
    });
    const rimWidth = Math.max(0.085, pix ? 0.12 : 0.06 * chunk);
    fx.shape(ring, {
      name: 'barrel', dur: LD, size: (v) => lens(v), color: 'accent', color2: 'primary', glow: 0.3,
      p: { radius: edge * 0.97, width: rimWidth, bloom: 0.2 },
    });

    // The click: a small hard ring out of the shut lens as the blades meet. Flat themes cannot fade a ring, so it thins.
    if (soft) {
      fx.shape(ring, {
        name: 'click', at: shutEnd - 0.02, dur: CLICK + 0.1, size: R * 1.8, color: 'core', color2: 'accent', glow: 0.8,
        alpha: (v) => 1 - v, p: { radius: (v) => (0.95 + 0.3 * ease.out(v)) / 1.8, width: (v) => 0.07 * (1 - v) + 0.01, bloom: 0.8 },
      });
    } else {
      fx.shape(solidRing, {
        name: 'click', at: shutEnd - 0.02, dur: CLICK + 0.1, size: R * 1.8, color: 'core', color2: 'accent', glow: 0,
        p: { radius: (v) => (0.95 + 0.3 * ease.out(v)) / 1.8, width: (v) => (0.1 * chunk) * (1 - ease.in(v)) },
      });
    }

    // Glints thrown from the edge of the opening as it widens.
    if (fx.p.sparks > 0) {
      fx.sprites({
        name: 'sparks', sprite: 'spark', at: openAt + openFor * 0.25, count: fx.p.sparks * n, emit: openFor * 0.5, life: [0.2, 0.42],
        from: { shape: 'ring', r: R * hmax * 0.8 }, speed: [2, 5], drag: 4, size: [0.05, 0.1], aspect: [2, 4], sizeOver: (v) => 1 - v,
        color: ['core', 'accent', 'primary'], glow: 1,
      });
    }

    fx.light({ name: 'glare', dur: LD, pos: [0, 0], color: 'core', intensity: (v) => 1.1 * wide(v * LD), radius: 3 * R + 1 });

    fx.sound('sweep', { volume: 0.5 });
    fx.sound('pop', { at: shutAt + 0.05, volume: 0.9 });
  },
});
