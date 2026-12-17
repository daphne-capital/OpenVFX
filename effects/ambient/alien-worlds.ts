import { clamp01, defineEffect, ease, fade, keys } from '../../core/index.ts';
import type { Fx, Particle, Role } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { shaft } from '../../shapes/ambient-shaft.ts';

type Params = 'density' | 'slant' | 'haze' | 'bands' | 'area' | 'height' | 'length' | 'glints' | 'reach';

/** One cycle, in seconds: a whole number of drawings in toon (15 a second) and pixel (12), so loops close. */
const PERIOD = 2;
/** The near drops live a third of the period and the far ones half of it, so every stream repeats exactly. */
const NEAR_LIFE = PERIOD / 3;
const FAR_LIFE = PERIOD / 2;
/** Drag on the drops: each is pulled by DRAG times its own speed, so it falls steadily at that speed. */
const DRAG = 4;

interface Depth {
  name: string;
  life: number;
  /** Drops a second for each unit of width, at density 1. */
  perUnit: number;
  size: readonly [number, number];
  aspect: readonly [number, number];
  alpha: number;
  /** The farther rain is painted a deeper colour of the haze. */
  far: boolean;
}

const FAR: Depth = { name: 'farDrops', life: FAR_LIFE, perUnit: 4, size: [0.04, 0.055], aspect: [5, 8], alpha: 0.5, far: true };
const NEAR: Depth = { name: 'drops', life: NEAR_LIFE, perUnit: 5, size: [0.06, 0.09], aspect: [6, 9], alpha: 0.9, far: false };

export default defineEffect({
  id: 'ambient.alien-worlds',
  title: 'Methane drizzle',
  category: 'ambient',
  kind: 'drops',
  objects: ['dunes'],
  use: 'An alien or frozen world has a slow methane drizzle falling through orange haze onto the dunes: play it centred on the landscape and stop it when the rain ends.',
  find: {
    en: ['methane rain', 'alien rain', 'cold drizzle', 'alien world', 'orange haze', 'hazy sky', 'light rain', 'drizzle', 'exoplanet weather', 'dune rain'],
    zh: ['甲烷雨', '外星雨', '外星世界', '橙色薄雾', '细雨', '沙丘', '异星天气'],
  },
  events: ['weather.rain'],
  source: 'alien-worlds/cold-drizzle-shadow',
  timing: 'sustained',
  duration: PERIOD,
  release: 0.9,
  attack: 0.6,
  extent: 5.5,
  // At area 20 and height 10, the whole width of the rain and its haze.
  extentMax: 11.5,
  params: {
    density: { default: 1, min: 0.2, max: 3, about: 'How many drops fall: 0.3 a few stray beads, 1 a steady drizzle, 3 a heavy shower.' },
    slant: { default: 0.25, min: -1, max: 1, about: 'Lean of the falling drops: sideways units per unit of fall; negative blows to the left.' },
    haze: { default: 1, min: 0, max: 2, about: 'How thick the orange haze is: 0 for none, 1 a warm veil, 2 a heavy murk.' },
    bands: { default: 3, min: 0, max: 6, about: 'Pale bands of sunlight slanting through the haze, as a whole number: 0 for none. They show in the haze, so a thin haze weakens them.' },
    area: { default: 9, min: 4, max: 20, about: 'Width of the drizzle in units.' },
    height: { default: 6, min: 3, max: 10, about: 'Height of the drizzle in units, from where the drops appear to the dunes they land on.' },
    length: { default: 1, min: 0.5, max: 2, about: 'Length of each falling streak: 0.5 short beads, 2 long threads.' },
    glints: { default: 1, min: 0, max: 3, about: 'How many refraction streaks flash on the dunes where drops land: 0 for none.' },
    reach: { default: 1, min: 0.5, max: 2.5, about: 'How long each refraction streak on the dunes is stretched.' },
  },
  variants: {
    diamond: {
      about: 'Pale diamond sleet falling through a cold blue haze, with thin sharp streaks.',
      colors: ['#3d9bff', '#1f5fbf', '#8fd6ff', '#e8f6ff'], params: { length: 0.7, glints: 1.8, haze: 0.5, slant: 0.1, density: 1.4 },
    },
    toxic: {
      about: 'A sickly green downpour for a poisonous world, thicker haze and more drops.',
      colors: ['#a8e63a', '#4c8f1e', '#e9ff7a'], params: { density: 2, haze: 1.5 }, glow: 1.4,
    },
    gale: {
      about: 'A driving gale: long threads slanting hard, under a thin haze with few bands.',
      params: { slant: 0.85, length: 1.6, density: 1.8, haze: 0.5, bands: 1 }, speed: 1.2,
    },
    mist: {
      about: 'A near-still mist: a few slow beads in a deep haze, with no bands of light.',
      params: { density: 0.6, haze: 1.8, length: 0.7, slant: 0, bands: 0 }, speed: 0.7,
    },
    morningHaze: {
      about: 'Warm golden morning haze drifting low over shimmering water with soft sunbeams.',
      colors: ['#ffe270', '#f5b83d', '#ffe078', '#fff9db'],
      params: { density: 1.3, slant: 0.12, haze: 2, bands: 3, area: 11, height: 4.5, glints: 2.8, reach: 2.4 },
      parts: {
        drops: { off: true },
        farDrops: { off: true },
        bands: { colors: ['#fff0a8', '#ffd257'], stretch: [1.8, 1] },
        dunes: { colors: ['#3b7d94', '#ebb446'], size: 1.35 },
        glints: { colors: ['#ffd866', '#fff2b8', '#ffffff'] },
      },
      glow: 1.35, speed: 0.55,
    },
    coldMist: {
      about: 'Cold blue mist hovering low over dark water with pale icy surface shimmers.',
      colors: ['#8ed8ff', '#3a8fd6', '#b8e8ff', '#eef9ff'],
      params: { density: 1.1, slant: 0, haze: 2, bands: 0, area: 11, height: 4.2, glints: 2.2, reach: 2.4 },
      parts: {
        drops: { off: true },
        farDrops: { off: true },
        bands: { off: true },
        dunes: { colors: ['#246299', '#6fb6eb'], size: 1.35 },
        glints: { colors: ['#6cc4f5', '#b8e6ff', '#f0faff'] },
      },
      glow: 1.25, speed: 0.45,
    },
    neonDrizzle: {
      about: 'Light night drizzle catching vivid cyan, magenta, and violet neon glints through a soft neon haze as drops speckle the ground.',
      colors: ['#00bfff', '#ff14b8', '#8a2eff', '#e8fcff'],
      params: { density: 1.1, slant: 0.16, haze: 0.75, bands: 0, area: 10, height: 6, length: 0.95, glints: 3, reach: 1.05 },
      parts: {
        bands: { off: true },
        dunes: { off: true },
        haze: { colors: ['#1e56c8', '#991ec8'], alpha: 0.75 },
        farDrops: { colors: ['#3570d4'], alpha: 0.75 },
        drops: { colors: ['#00c8ff', '#ff14b8', '#8c2eff', '#eefcff'], size: 1.15, glow: 1.7 },
        glints: { colors: ['#ff14b8', '#00c4ff', '#9c38ff'], size: 2.15, density: 1.8, glow: 2.1 },
      },
      glow: 1.5,
    },
  },
  build(fx) {
    const p = fx.p;
    const half = p.area / 2;
    const top = p.height / 2;
    const k = fx.intensity;
    // Which way the rain falls, and how strongly: the game's own gravity, 0 in a top-down game.
    const up = fx.look.gravity < 0 ? -1 : 1;
    const pull = Math.abs(fx.look.gravity);
    const dir = Math.atan2(-up, p.slant);
    const stretch = Math.hypot(1, p.slant);
    const drift = p.slant * p.height;
    const soft = fx.look.edge > 0.2;
    const pix = fx.look.theme.pixel > 0;
    const inked = fx.look.outline > 0;
    const chunk = fx.look.chunk;
    const side = Math.min(1.2, half * 0.5);
    const floor = -top;

    // ---- colours: every one a role a recolour reaches.
    // Left to itself the haze is the warm 'gold' of the world's sky; recoloured, it takes the second colour. The drops
    // are pale, catching the light: the hot 'core' going to the main colour. Refraction streaks are the third colour.
    const hazeRole = (part: string): Role => (fx.recoloured(part) ? 'secondary' : 'gold');
    const onDark = fx.look.backdrop !== 'light';
    const dropPaint = (far: boolean): readonly Role[] => {
      if (far) return [fx.recoloured('farDrops') ? 'secondary' : 'gold'];
      if (fx.recoloured('drops')) return onDark ? ['core', 'primary', 'secondary', 'accent'] : ['primary', 'secondary', 'accent'];
      return onDark ? ['core', 'primary', 'accent'] : ['primary', 'primary', 'accent'];
    };

    // ---- the haze: a warm veil, slow wisps drifting through it.
    if (soft && p.haze > 0) {
      fx.shape(glow, {
        name: 'haze', pos: [0, -0.1 * top], size: [half * 1.25 + 0.6, top * 1.15 + 0.6], color: hazeRole('haze'), color2: fx.recoloured('haze') ? 'accent' : 'gold', glow: 0.8,
        alpha: (u) => Math.min(0.42, 0.24 * p.haze) * (0.85 + 0.15 * Math.sin(2 * Math.PI * u)), p: { power: 1.3 },
      });
    }
    if (soft && p.haze > 0) {
      fx.sprites({
        name: 'haze', sprite: 'puff', rate: 1.1 * p.haze * (p.area / 9) * k, life: PERIOD,
        from: { shape: 'box', w: p.area * 0.9, h: p.height * 0.7, at: [0, -0.05 * top] }, dir: 0, spread: 0.5, speed: [0.15, 0.4], drag: 0.3,
        size: [0.9, 1.6], sizeOver: keys([0, 0.6], [0.5, 1], [1, 1.2]), rot: [-0.3, 0.3], spin: [-0.1, 0.1],
        color: [hazeRole('haze'), fx.recoloured('haze') ? 'accent' : 'gold'], alpha: 0.17, alphaOver: fade(0.35, 0.4), glow: 0.4,
        each: (q: Particle): void => {
          q.alpha *= ease.smooth(clamp01((half - Math.abs(q.x) + 0.3) / side));
        },
      });
    }

    // ---- sunlight bands: pale slanted shafts leaning the way the rain leans, breathing in and out.
    const n = Math.round(p.bands);
    for (let i = 0; i < n; i++) {
      const x0 = (n === 1 ? 0 : -0.5 + i / (n - 1)) * p.area * 0.75;
      const phase = (i * 2.399) % (2 * Math.PI);
      const wide = soft ? 0.35 : 0.05;
      const tilt = -0.35 - 0.1 * ((i * 7) % 3);
      fx.shape(shaft, {
        name: 'bands', pos: (u) => [x0 + 0.35 * Math.sin(2 * Math.PI * u + phase), -0.15 * top], size: [0.9 + 0.12 * (i % 3), top * 0.8], rot: () => tilt - 0.2 * p.slant,
        color: fx.recoloured('bands') ? 'secondary' : 'core', color2: 'accent', glow: 0.7,
        alpha: (u) => (soft ? (0.1 + 0.1 * Math.min(1, p.haze)) * (0.65 + 0.35 * Math.sin(2 * Math.PI * u + phase))   : 0.55),
        p: { width: wide * (0.8 + 0.2 * (i % 2)), hold: 0.45 },
      });
    }

    // ---- the falling drops. Born above the top, each falls to the dunes within its life and lands there.
    const reach = (d: Depth): number => (p.height + 0.8) / d.life;
    const clip = (d: Depth) => (q: Particle): void => {
      const y = up * q.y;
      q.alpha *= ease.smooth(clamp01((top + 0.5 - y) / 1.2)) * clamp01((y - floor + 0.05) / 0.3)
        * ease.smooth(clamp01((half - Math.abs(q.x)) / side));
      if (d.far && pix) q.alpha *= 0;
    };
    const depths = pix ? [NEAR] : [FAR, NEAR];
    for (const d of depths) {
      const vy = reach(d);
      const speed = vy * stretch;
      const w = p.area + Math.abs(drift);
      const long = inked && !pix ? Math.sqrt(p.length) : p.length;
      const size: readonly [number, number] = [d.size[0] * (1 + 0.3 * fx.look.edge) * (inked ? 1.1 : 1), d.size[1] * (1 + 0.3 * fx.look.edge) * (inked ? 1.1 : 1)];
      fx.sprites({
        name: d.name, sprite: inked ? 'disc' : 'streak', life: d.life, rate: d.perUnit * p.area * p.density * k,
        from: { shape: 'box', w, h: 0.5, at: [-drift / 2, up * (top + 0.55)] },
        dir, spread: 0.03, speed: [0.92 * speed * pull, speed * pull], drag: DRAG,
        gravity: [Math.cos(dir) * speed * DRAG * up, Math.sin(dir) * speed * DRAG * up],
        size, aspect: [d.aspect[0] * long / (inked && !pix ? 3 : 1), d.aspect[1] * long / (inked && !pix ? 3 : 1)], rot: 'velocity',
        color: dropPaint(d.far), alpha: pix ? 1 : d.alpha, alphaOver: 1, glow: 0.6, each: clip(d),
        close: { alpha: keys([0, 1], [0.6, 1], [1, 0]) },
      });
    }

    // ---- refraction streaks: a short bright line opens along the dune where a drop lands, then thins away.
    if (p.glints > 0 && pull > 0 && up > 0) {
      const landAt = NEAR_LIFE * 0.85;
      const gl = { x: Math.max(1, p.area - side), y: floor + 0.12 };
      fx.sprites({
        name: 'glints', sprite: 'streak', at: landAt, rate: 6 * p.area * p.density * p.glints * k * 0.45, life: [0.3, 0.4],
        from: { shape: 'box', w: gl.x, h: 0.5, at: [0, gl.y] }, size: [0.035 * chunk, 0.055 * chunk],
        aspect: [4 * p.reach, 8 * p.reach], rot: [-0.06, 0.06], sizeOver: keys([0, 0.4], [0.3, 1], [1, 0.5]),
        color: ['secondary', 'accent', 'core'], alpha: 0.9, alphaOver: fade(0.1, 0.6), glow: 0.8, close: {},
      });
    }

    // ---- the dunes: two low ridge lines the drops land on.
    const ridge = (s: number, off: number, ph: number): readonly [number, number] => [(s - 0.5) * (p.area + 1), floor - 0.15 - off + 0.22 * Math.sin(s * 5 + ph) + 0.1 * Math.sin(s * 11 + ph * 2)];
    fx.ribbon({
      name: 'dunes', path: (s, u) => ridge(s, 0, 0.4 + 0.5 * Math.sin(2 * Math.PI * u)), width: 0.1 * chunk, color: ['secondary', 'accent'], alpha: soft ? 0.55 : 1, glow: 0.4,
      head: 1, tail: 0, taper: (s) => Math.min(1, Math.min(s, 1 - s) * 6),
    });

    fx.light({ name: 'bands', pos: [0, top * 0.5], color: 'gold', intensity: 0.5 + 0.2 * p.haze, radius: p.area * 0.6 + 2 });
    fx.sound('rain', { loop: true, volume: Math.min(0.7, 0.25 + 0.2 * p.density), pitch: 0.8 });
  },
});
