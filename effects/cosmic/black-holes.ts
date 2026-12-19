import { clamp01, defineEffect, ease, fall, keys, ramp } from '../../core/index.ts';
import { disc, ring } from '../../shapes/basic.ts';
import { lensedGalaxy } from '../../shapes/cosmic-lens.ts';

const D = 2.4;
/** The Einstein ring's radius as a share of the quad's half-size: the ring sits well inside, with room for the drift. */
const RING = 0.34;
/** The moment the source lies exactly behind the lens, as a share of the whole play. */
const ALIGN = 0.5;

export default defineEffect({
  id: 'cosmic.black-holes',
  title: 'Einstein ring',
  category: 'cosmic',
  kind: 'rings',
  objects: ['lens'],
  use: 'A far galaxy slides behind a heavy one and its light splits into arcs, closes into a ring and breaks open. Play it over the body that bends the light.',
  find: {
    en: ['einstein ring', 'gravitational lens', 'lensing', 'black hole', 'light ring', 'arcs', 'alignment', 'distant galaxy'],
    zh: ['爱因斯坦环', '引力透镜', '黑洞', '光环', '星系', '光弧'],
  },
  events: ['spell.cast', 'level.complete'],
  timing: 'once',
  duration: D,
  extent: 2,
  // At lensMass 2 the ring has radius 1.13 and its far images reach 1.84 times that, with the long, thick source at the end.
  extentMax: 2.9,
  params: {
    lensMass: { default: 1, min: 0.4, max: 2, about: 'How heavy the lensing galaxy is: it sets the size of the ring, 0.4 a tight ring, 2 a wide one.' },
    sourceOffset: { default: 0.12, min: 0, max: 0.7, about: 'How far off the line of sight the far galaxy passes: 0 closes a perfect ring, higher stays two arcs of unequal length.' },
    ringThickness: { default: 0.2, min: 0.07, max: 0.4, about: 'How wide the distant galaxy is, which sets the thickness of the arcs and the ring.' },
    sourceStretch: { default: 1.6, min: 1, max: 3, about: 'How elongated the far galaxy is: 1 a round blob making an even ring, 3 a long smear making long, thin arcs.' },
    driftAngle: { default: 0.4, min: 0, max: 3.14, about: 'The direction the far galaxy slides across, in radians, so the arcs form and break up on another side.' },
    lensGlow: { default: 1, min: 0.5, max: 1.6, about: 'Size of the bright core of the lensing galaxy at the middle.' },
    halo: { default: 1, min: 0.6, max: 1.5, about: 'Size of the pulse of light that rings out the moment the ring closes.' },
    stars: { default: 16, min: 0, max: 40, about: 'How many background stars twinkle behind the scene; 0 for none.' },
    glints: { default: 10, min: 0, max: 20, about: 'How many sparkles flare around the ring as it closes; 0 for none.' },
  },
  variants: {
    lyreSoundhole: {
      about: 'Two fine strands of golden light bend around the rim of a lyre soundhole and meet in a circle.',
      colors: { primary: '#e6801e', secondary: '#723412', accent: '#ffc655', core: '#ffcf65' },
      speed: 1.3, glow: 0.5,
      params: { lensMass: 1.2, sourceOffset: 0.085, ringThickness: 0.17, sourceStretch: 2.4, driftAngle: 1.35, stars: 0, glints: 0 },
      parts: { lens: { off: true }, halo: { off: true } },
    },
    vapourLens: {
      about: 'Light bends into a pale ring of vapour that thins and drifts apart in two wisps.',
      colors: { primary: '#89b5c4', secondary: '#506982', accent: '#b6d9dc', core: '#d9edee' },
      speed: 0.8, glow: 0.55,
      params: { sourceOffset: 0.025, ringThickness: 0.14, sourceStretch: 1.8, driftAngle: 1.9, halo: 1.07, stars: 0, glints: 0 },
      parts: { lens: { off: true } },
    },
    greenLock: {
      about: 'Green light spreads along two blue arcs until they close into a bright green ring.',
      colors: { primary: '#157df5', secondary: '#102e61', accent: '#7eff62', core: '#24ff39' },
      intensity: 1.3, glow: 1.35,
      params: { sourceOffset: 0, sourceStretch: 1, ringThickness: 0.23, driftAngle: 0, stars: 0, glints: 0, halo: 0.96 },
      parts: { lens: { off: true }, halo: { colors: { secondary: '#00ff28', accent: '#7cff50' } } },
    },
    quasar: {
      about: 'A gold quasar behind the lens: a thin, hot, even ring with a burst of glints.',
      colors: { primary: '#ffb62e', secondary: '#c4521a', accent: '#fff0a8', core: '#fffbe8' },
      params: { ringThickness: 0.1, sourceStretch: 1, sourceOffset: 0, glints: 20 },
    },
    arcs: {
      about: 'A near miss: a long smear that never closes, only two long arcs that swing past each other.',
      params: { sourceOffset: 0.6, sourceStretch: 2.8, driftAngle: 1.2, halo: 0.6, glints: 0 },
    },
    giant: {
      about: 'A cluster-sized lens in cold blue: a wide, fat ring around a big bright core.',
      colors: ['#5da8ff', '#2a3fb0', '#b8e0ff'], params: { lensMass: 1.9, ringThickness: 0.35, lensGlow: 1.5, stars: 30 }, scale: 0.8,
    },
    wisp: {
      about: 'A faint, delicate ring in pale violet: a hairline arc with a dim core and no flare.',
      colors: ['#8a6cff', '#4a2fb0', '#d9ccff'], params: { lensMass: 0.55, ringThickness: 0.13, sourceStretch: 1.2, lensGlow: 0.5, halo: 0.6, glints: 0 },
    },
  },
  build(fx) {
    const k = Math.sqrt(fx.intensity);
    const Rin = 0.8 * Math.sqrt(fx.p.lensMass);
    const K = (Rin / RING) * k;
    const angle = fx.p.driftAngle;
    const cx = Math.cos(angle);
    const cy = Math.sin(angle);
    // The far galaxy slides across the line of sight and lingers near the alignment: the offset along its path is
    // 0 at ALIGN, and `sourceOffset` is how far it passes beside the lens.
    const along = (u: number): number => {
      const w = clamp01((u - 0.05) / 0.9) * 2 - 1;
      return Math.sign(w) * Math.abs(w) ** 1.7 * 1.45;
    };
    const across = fx.p.sourceOffset;
    const sx = (u: number): number => along(u) * cx - across * cy;
    const sy = (u: number): number => along(u) * cy + across * cx;
    const closeness = (u: number): number => clamp01(1 - Math.hypot(along(u), across) / 0.9);
    // The galaxy's own size grows into view and shrinks out of it, so nothing is left at either end.
    const growth = (u: number): number => ease.smooth(clamp01(u / 0.12)) * (1 - ease.smooth(clamp01((u - 0.88) / 0.12)));
    const size = (u: number): number => fx.p.ringThickness * growth(u);

    fx.sprites({
      name: 'stars', sprite: 'mote', count: fx.p.stars * fx.intensity, emit: 0.2, life: [1.4, 2.2], from: { shape: 'box', w: 1.6 * Rin * 2, h: 1.6 * Rin * 2 },
      speed: 0, size: [0.035, 0.07], sizeOver: keys([0, 0], [0.25, 1], [0.75, 1], [1, 0]), alphaOver: keys([0, 0], [0.3, 1], [0.7, 1], [1, 0]),
      color: ['core', 'accent', 'secondary'], glow: 1,
    });

    // The dense galaxy in front: a bright round core.
    fx.shape(disc, {
      name: 'lens', dur: D, size: (u) => 0.13 * K * fx.p.lensGlow * (0.5 + 0.5 * ease.smooth(clamp01(u / 0.15))) * (1 - ease.in(clamp01((u - 0.88) / 0.12))),
      color: 'secondary', color2: 'accent', alpha: keys([0, 0], [0.12, 1], [0.88, 1], [1, 0]), glow: 0.9, p: { radius: 0.8, bloom: 0.9 },
    });

    // The lensed light itself.
    fx.shape(lensedGalaxy, {
      name: 'ring', dur: D, size: K, color: 'primary', color2: 'core', color3: 'secondary', glow: 0.9, alpha: keys([0, 0], [0.04, 1], [0.9, 1], [1, 0]),
      p: {
        radius: RING, sx, sy, size, stretch: fx.p.sourceStretch, turn: angle + 0.6,
        heat: (u) => 0.25 + 0.75 * closeness(u),
      },
    });

    // A pulse of light rings out as the ring closes.
    fx.shape(ring, {
      name: 'halo', at: (ALIGN - 0.04) * D, dur: 0.7, size: 1.45 * Rin * k * fx.p.halo, color: 'secondary', color2: 'accent',
      alpha: fall(0.15, ease.out), glow: 0.8, p: { radius: ramp(0.69, 0.79, ease.outCubic), width: ramp(0.12, 0.02, ease.out) },
    });

    if (fx.p.glints >= 1) {
      fx.sprites({
        name: 'glints', sprite: 'spark', at: (ALIGN - 0.04) * D, count: fx.p.glints * fx.intensity, emit: 0.2, life: [0.3, 0.7],
        from: { shape: 'ring', r: Rin * 0.97 }, speed: [0.3, 1.4], drag: 2.5, size: [0.04, 0.085], aspect: [1.5, 3], sizeOver: fall(0.3),
        color: ['core', 'accent', 'primary'], glow: 1,
      });
    }

    fx.light({ name: 'lens', dur: D, color: 'primary', radius: 3 * K, intensity: keys([0, 0], [ALIGN, 1.4], [1, 0]) });
    fx.sound('rise');
    fx.sound('sparkle', { at: (ALIGN - 0.02) * D, volume: 0.8 });
  },
});
