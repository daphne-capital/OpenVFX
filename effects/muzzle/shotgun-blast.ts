import { defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx, Particle } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { blastCone } from '../../shapes/blast-cone.ts';

type Params = 'cone' | 'pellets' | 'flameWidth' | 'flameLength' | 'pelletReach' | 'smoke' | 'smokeSize' | 'cinders';

/** Hot muzzle puffs glow brightly at birth and cool rapidly into heavy gunsmoke. */
const cooling = (p: Particle): void => {
  p.glow *= (1 - p.u) * (1 - p.u);
};

/** Shared builder for normal and reduced-motion (`calm`) playback so both stay aligned. */
function make(fx: Fx<Params>, calm: boolean): void {
  const cone = fx.p.cone;
  const k = Math.sqrt(fx.intensity);
  const fLen = fx.p.flameLength * k;
  // Cone parameter widens both the pellet fan and the muzzle flame mouth.
  const coneScale = 0.75 + 0.45 * (cone / 0.56);
  const fWid = fx.p.flameWidth * Math.min(1.4, coneScale) * k;
  const reach = fx.p.pelletReach * (calm ? 0.78 : 1);
  const smSize = fx.p.smokeSize;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  // Puffs are already large; tame theme chunk scaling on flat themes, and give soft-edge smoke fuller volume.
  const P = (soft ? 1.26 : 1) / Math.sqrt(fx.look.chunk);

  // 1. Heavy billowing gunsmoke: drawn behind the blinding muzzle flash and pellet streaks so the blast lights it
  // from inside; rolls forward along +x and rises gently under negative gravity, hanging cleanly until ~0.64 s.
  const ash = fx.recoloured('smoke') ? 'primary' : 'dark';
  const smokeTotal = fx.p.smoke * fx.intensity;
  const leadCount = Math.max(2, Math.round(smokeTotal * 0.55));
  const trailCount = Math.max(2, Math.round(smokeTotal * 0.45));
  fx.sprites({
    name: 'smoke', at: 0.02, sprite: 'puff', count: leadCount, emit: 0.05,
    life: [0.38, 0.55], from: { shape: 'box', w: 0.5, h: 0.34 * fWid, at: [0.38, 0] },
    dir: 0.14, spread: Math.min(1.35, cone * 1.45), speed: [3.2, 7.2], drag: 3.3, gravity: -2.1,
    rot: [0, 6.28], spin: calm ? 0 : [-1.2, 1.2],
    size: [0.22 * smSize * P, 0.46 * smSize * P],
    sizeOver: keys([0, 0.4], [0.22, 1.05], [0.76, 1.28], [1, 0.25]),
    alpha: flat ? 1 : 0.86, alphaOver: fade(0.08, 0.44),
    color: fx.recoloured('smoke') ? ['accent', 'accent', 'secondary', ash] : ['primary', 'secondary', 'secondary', ash], glow: 0.75,
    each: cooling,
  });
  fx.sprites({
    name: 'smoke', at: 0.04, sprite: 'puff', count: trailCount, emit: 0.05,
    life: [0.42, 0.56], from: { shape: 'box', w: 0.48, h: 0.42 * fWid, at: [0.48, 0.06] },
    dir: 0.22, spread: Math.min(1.45, cone * 1.5), speed: [1.8, 4.8], drag: 2.9, gravity: -2.3,
    wobble: calm ? undefined : { amp: 0.08, freq: 1.8 },
    rot: [0, 6.28], spin: calm ? 0 : [-0.9, 0.9],
    size: [0.26 * smSize * P, 0.5 * smSize * P],
    sizeOver: keys([0, 0.45], [0.25, 1.12], [0.78, 1.32], [1, 0.3]),
    alpha: flat ? 1 : 0.76, alphaOver: fade(0.1, 0.46),
    color: ['secondary', 'secondary', ash, ash], glow: 0.22,
    each: cooling,
  });

  // 2. Broad cone of muzzle flame: opens explosively along +x in 0.04 s, wider than it is long, gone by 0.13 s.
  // Muzzle throat sits at uv.x = -0.55 inside the quad, leaving generous margin for glow and tips on all four sides.
  const quadW = 0.88 * fLen;
  const quadH = 0.96 * fWid;
  fx.shape(blastCone, {
    name: 'flame', dur: 0.13, pos: [quadW * 0.55, 0], size: [quadW, quadH],
    color: 'primary', color2: fx.recoloured('flame') ? 'accent' : 'core', color3: 'secondary', glow: flat ? 0.2 : 0.95,
    alpha: flat ? 1 : keys([0, 0.95], [0.34, 1], [0.8, 0.65], [1, 0]),
    p: {
      // Hits peak opening at ~0.04 s (u = 0.31 of 0.13 s), holds briskly through 0.09 s, then snaps shut to 0.
      open: calm
        ? keys([0, 0.48], [0.35, 0.9], [0.78, 0.5], [0.95, 0])
        : keys([0, 0.5], [0.31, 1], [0.74, 0.76], [0.92, 0]),
      fan: Math.min(1.22, 0.74 + cone * 0.36),
      tongues: 7,
      jagged: calm ? 0.25 : 0.44,
      bloom: soft ? 1.15 : 0,
      solid: flat ? 1 : 0,
    },
  });
  if (soft) {
    fx.shape(glow, {
      name: 'flame', dur: 0.12, pos: [0.3 * fLen, 0], size: [0.62 * fLen, 0.76 * fWid],
      color: 'primary', color2: fx.recoloured('flame') ? 'accent' : 'core', glow: 1,
      alpha: ramp(calm ? 0.55 : 0.92, 0, ease.out),
      p: { power: 1.7 },
    });
  }

  // 3. Pellet streaks: bold bright fan of 8 to 12 streaks shooting across the cone and fading swiftly.
  fx.sprites({
    name: 'pellets', sprite: 'spark', count: fx.p.pellets * fx.intensity, emit: 0.01,
    life: [0.11, 0.155], from: { shape: 'point', at: [0.28, 0] },
    dir: 0, spread: cone, speed: [17 * reach, 29 * reach], drag: 4.8,
    size: [0.075, 0.11], aspect: [5.5, 9],
    sizeOver: keys([0, 0.85], [0.18, 1], [0.68, 0.88], [1, 0]),
    alphaOver: fall(0.45, ease.out),
    color: ['core', 'core', 'primary', 'accent'], glow: 1,
  });

  // 4. Hot powder cinders spraying slightly wider than the pellets and falling under real gravity.
  if (fx.p.cinders > 0) {
    fx.sprites({
      name: 'cinders', at: 0.01, sprite: 'spark', count: fx.p.cinders * fx.intensity, emit: 0.025,
      life: [0.2, 0.36], from: { shape: 'box', w: 0.22, h: 0.38 * fWid, at: [0.24, 0] },
      dir: 0, spread: Math.min(2.1, cone * 1.45), speed: [5 * reach, 11.5 * reach], drag: 5, gravity: 6.5,
      size: [0.055, 0.09], aspect: [1.8, 3.2],
      sizeOver: fall(0.32), alphaOver: fall(0.45),
      color: ['core', 'primary', 'secondary'], glow: 1,
    });
  }

  // 5. Sharp muzzle light, heavy shotgun kick and booming report.
  fx.light({ name: 'light', pos: [0.4, 0], dur: 0.18, color: 'primary', intensity: ramp(2.4, 0, ease.outExpo), radius: 3.8 });
  fx.feel(calm ? { hitstop: 35 } : { shake: 0.44, hitstop: 35, zoom: 0.045 });
  fx.sound('heavy', { volume: 0.9, pitch: 1.08 });
  fx.sound('shoot', { volume: 0.75, pitch: 0.75 });
}

export default defineEffect({
  id: 'muzzle.shotgun-blast',
  title: 'Shotgun blast',
  category: 'muzzle',
  use: 'A shotgun or blunderbuss fires a wide close-range blast along +x. Place it at the muzzle tip and rotate it toward the aim direction.',
  find: {
    en: ['shotgun blast', 'muzzle flash', 'shotgun fire', 'buckshot', 'pellet spread', 'blunderbuss', 'gun blast', 'scattergun'],
    zh: ['霰弹枪口焰', '散弹枪开火', '枪口火焰', '霰弹发射', '散弹爆发'],
  },
  events: ['attack.shoot'],
  timing: 'once',
  duration: 0.7,
  extent: 1.85,
  center: [1.35, 0.2],
  // At cone 1.2, pelletReach 1.65 and smokeSize 1.7 pellets reach ~5.3 along +x (3.95 from center) and +/-2.9 in y.
  extentMax: 4.3,
  source: 'weapon-impacts/shotgun-pellet-cloud',
  params: {
    cone: { default: 0.56, min: 0.25, max: 1.2, about: 'Spread angle of the pellet fan in radians; 0.56 is about 32 degrees.' },
    pellets: { default: 10, min: 4, max: 24, about: 'How many bright pellet streaks fan out across the blast cone.' },
    flameWidth: { default: 1.55, min: 0.75, max: 2.4, about: 'Crosswise width of the broad muzzle flame cone in units; wider than it is long.' },
    flameLength: { default: 1.05, min: 0.55, max: 1.85, about: 'Forward reach of the muzzle flame cone along +x, in units.' },
    pelletReach: { default: 1, min: 0.55, max: 1.65, about: 'How far the pellet streaks shoot forward along +x.' },
    smoke: { default: 14, min: 4, max: 30, about: 'How many heavy smoke puffs roll forward and rise after the shot.' },
    smokeSize: { default: 1, min: 0.55, max: 1.7, about: 'Size of the rolling gunsmoke cloud.' },
    cinders: { default: 10, min: 0, max: 26, about: 'How many hot powder cinders spray out and fall through the smoke. Use 0 for none.' },
  },
  variants: {
    sawedOff: {
      about: 'An ultra-wide close-quarters scatter: a huge broad flame, eighteen pellets across a wide cone, thick smoke and extra kick.',
      params: { cone: 1.1, flameWidth: 2.25, flameLength: 0.85, pellets: 18, smoke: 20 },
      shake: 1.5,
    },
    dragonBreath: {
      about: 'An incendiary magnesium blast: searing orange-gold fire spraying a dense shower of twenty-six glowing cinders.',
      colors: ['#ff7a1a', '#b82500', '#ffe478'],
      params: { flameLength: 1.65, cinders: 26, pellets: 14, smoke: 10 },
    },
    slug: {
      about: 'A tight solid-slug blast: a narrow focused jet of flame and long-reaching streaks with light smoke.',
      params: { cone: 0.26, flameWidth: 0.85, flameLength: 1.55, pellets: 5, pelletReach: 1.55, smoke: 7, smokeSize: 0.7 },
    },
    plasmaScatter: {
      about: 'Electric cyan and violet streaks break into a cloud of cooling plasma motes.',
      colors: ['#45f0ff', '#6b38ff', '#d6ffff'],
      parts: { smoke: { sprite: 'star', glow: 1.4, opacity: 0.82 } },
      params: { cone: 0.85, pellets: 16, cinders: 14, smokeSize: 0.67, smoke: 23 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
