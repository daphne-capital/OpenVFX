import { defineEffect, ease, keys } from '../../core/index.ts';
import type { Role } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { brandBand, brandGloss, brandPlate } from '../../shapes/ambient-brand-mark.ts';

/** The emblem's silhouette is this share of its quad's half-size, so a game's `radius` is the emblem's radius in units. */
const FILL = 0.8;
/** Seconds the emblem takes to pop in, before the band starts. */
const INTRO = 0.35;
/** Seconds the glossy surface takes to dull back to matte once the settle delay is over. */
const DULL = 0.4;
/** Seconds the emblem takes to shrink away at the end. It is gone this long before the effect's duration is up. */
const OUT = 0.3;
/** Seconds before the end of the play that the emblem is already at nothing, so a stepped theme never holds a last scrap. */
const CLEAR = 0.12;

export default defineEffect({
  id: 'ambient.brand-stings',
  title: 'Logo glint sting',
  category: 'ambient',
  use: 'A studio, team or title mark for a splash screen, a level title or a sign-off: play it where the mark sits and a thin band of light crosses it, turning its matte surface glossy and back.',
  find: {
    en: ['logo reveal', 'brand sting', 'logo glint', 'shine sweep', 'glint band', 'emblem shine', 'splash screen', 'title card', 'logo sheen', 'badge shine'],
    zh: ['标志闪光', '徽章扫光', '品牌动画', '开场标志', '光带扫过', '徽标高光'],
  },
  events: ['level.start', 'achievement', 'checkpoint', 'reward.big'],
  timing: 'once',
  duration: 2.5,
  extent: 1.6,
  extentMax: 2.9,
  source: 'brand-stings/glint-band',
  params: {
    radius: { default: 1, min: 0.6, max: 1.8, about: 'Radius of the emblem in units: 1 suits a mark about a character wide.' },
    sides: { default: 6, min: 3, max: 8, about: 'Corners of the emblem: 3 a triangle, 4 a diamond, 6 a hexagon, 8 nearly round. Rounded to a whole number.' },
    roundness: { default: 0.14, min: 0, max: 0.3, about: 'How rounded the emblem\'s corners are, as a share of its radius: 0 sharp, 0.3 soft pebble.' },
    bandWidth: { default: 0.22, min: 0.06, max: 0.5, about: 'Width of the band of light, as a share of the emblem\'s radius: 0.06 a hairline, 0.5 a broad swipe.' },
    sweepAngle: { default: 40, min: -70, max: 70, about: 'Direction the band travels, in degrees below horizontal: 0 straight across, 40 from the upper left to the lower right, negative upward.' },
    sweepTime: { default: 0.9, min: 0.4, max: 1.1, about: 'Seconds the band takes to cross the emblem.' },
    settleDelay: { default: 0.15, min: 0, max: 0.25, about: 'Seconds the surface stays glossy after the band has left, before it dulls back to matte; 0 dulls at once.' },
    gloss: { default: 1, min: 0.3, max: 1.6, about: 'How much light the glossy surface catches: width of its streaks and its lit edge.' },
    twin: { default: 0.5, min: 0, max: 1, about: 'Strength of the thin second line trailing the band; 0 for the band alone.' },
    sparkles: { default: 6, min: 0, max: 16, about: 'Glints that twinkle where the band leaves the emblem; 0 for none.' },
  },
  variants: {
    gold: {
      about: 'A gold seal: warm gold surface with a wide gloss and a strong second line.',
      colors: ['#ffb627', '#7a4a00', '#fff1a8'], params: { gloss: 1.4, twin: 0.9, roundness: 0.2 },
    },
    quick: {
      about: 'A quick flash: a narrow band that crosses in a blink, with no pause and no sparkles.',
      params: { sweepTime: 0.4, settleDelay: 0, bandWidth: 0.1, sparkles: 0, twin: 0 },
    },
    grand: {
      about: 'A grand reveal: a large eight-sided crest with a broad, slow band and a shower of glints.',
      params: { radius: 1.6, sides: 8, bandWidth: 0.4, sweepTime: 1.1, settleDelay: 0.25, sparkles: 14, gloss: 1.5 },
    },
    chrome: {
      about: 'A steel badge: cool grey metal with a hairline band and a thin lit edge, no glow behind it.',
      colors: ['#9fb4c8', '#2b3440', '#ffffff'], params: { sides: 4, roundness: 0.08, bandWidth: 0.12, twin: 1, gloss: 1.2 }, parts: { halo: { off: true } },
    },
    mini: {
      about: 'A small pin: a little triangular badge with a short sweep and a couple of glints.',
      params: { radius: 0.6, sides: 3, sweepTime: 0.6, sparkles: 3, bandWidth: 0.3 },
    },
  },
  build(fx) {
    const { radius, bandWidth, sweepTime, settleDelay, gloss, twin } = fx.p;
    const sides = Math.round(fx.p.sides);
    const round = fx.p.roundness;
    const sparkles = fx.p.sparkles;
    const soft = fx.look.edge > 0.2;
    const light = fx.look.backdrop === 'light';
    const angle = (fx.p.sweepAngle * Math.PI) / 180;

    // ---- the timeline, in seconds. Every layer of the emblem shares one life of `life` seconds, so a time is a share.
    const bandStart = INTRO;
    const bandEnd = bandStart + sweepTime;
    const glossEnd = bandEnd + settleDelay;
    const dullEnd = glossEnd + DULL;
    const life = dullEnd + OUT;
    const at = (seconds: number): number => seconds / life;
    // The longest play is 1.1 + 0.25 + 0.35 + 0.4 + 0.3 = 2.4 s, inside the effect's 2.5 s.

    // The quad's half-size in units, and the emblem's silhouette inside it.
    const quad = radius / FILL;
    const hw = (bandWidth * FILL) / 2;
    // The band starts and ends clear of the silhouette, with room for its trailing line.
    const from = -(FILL + 4 * hw + 0.05);
    const to = FILL + hw + 0.05;
    const travel = (u: number): number => {
      const s = Math.min(1, Math.max(0, (u - at(bandStart)) / (at(bandEnd) - at(bandStart))));
      // A little ease at both ends keeps the band from arriving at a walking pace.
      return from + (to - from) * (0.6 * s + 0.4 * ease.smooth(s));
    };
    const level = keys([0, 0], [at(bandStart), 1], [at(glossEnd), 1], [at(dullEnd), 0], [1, 0]);
    // The emblem pops in, holds, then shrinks to nothing a moment before the end. Solid in every theme: a fade would show
    // as a ghost in the flat ones.
    const outStart = at(life - OUT);
    const gone = at(life - CLEAR);
    const grow = (u: number): number => {
      if (u < at(INTRO)) return quad * ease.outBack(u / at(INTRO));
      if (u < outStart) return quad;
      return quad * Math.max(0, 1 - ease.smooth(Math.min(1, (u - outStart) / (gone - outStart))));
    };

    // ---- the colours. The emblem is the effect's deep colour with the main colour for its rim and the accent for its
    // inlay; the band is the hot core. Over a light backdrop the theme turns the core deep like ink, which would vanish
    // on the emblem's deep body, so there the band takes the accent and the surface the main colour.
    const body: Role = light ? 'primary' : 'secondary';
    const rim: Role = light ? 'secondary' : 'primary';
    const hot: Role = light ? 'accent' : 'core';
    const common = { radius: FILL, sides, round };

    // A soft pool of light behind the emblem, brightest while it is glossy. Flat themes have no soft light.
    if (soft) {
      fx.shape(glow, {
        name: 'halo', dur: life, size: 1.6 * radius, color: 'primary', color2: 'accent', glow: 1,
        alpha: (u) => 0.16 + 0.22 * level(u) * Math.min(1, grow(u) / quad), p: { power: 2.2 },
      });
    }

    fx.shape(brandPlate, {
      name: 'plate', dur: life, size: grow, color: body, color2: rim, color3: 'accent', glow: 0.3,
      p: { ...common, rim: 0.11, inlay: 0.56 },
    });
    fx.shape(brandGloss, {
      name: 'gloss', dur: life, size: grow, color: light ? 'secondary' : 'primary', color2: light ? 'secondary' : hot, glow: 0.5,
      p: { ...common, angle, pos: travel, level, gloss, rim: 0.11 },
    });
    fx.shape(brandBand, {
      name: 'band', dur: life, size: grow, color: hot, color2: 'primary', glow: 1,
      p: { ...common, angle, pos: travel, width: bandWidth * FILL, twin },
    });

    // A ring of light leaves the emblem as the band does, solid and thinning in flat themes.
    const ringRoom = 1.6 * radius;
    const reach = (u: number): number => (0.95 + 0.45 * ease.out(u)) * radius / ringRoom;
    if (soft) {
      fx.shape(ring, {
        name: 'ripple', at: bandEnd - 0.05, dur: 0.55, size: ringRoom, color: 'accent', color2: 'core', glow: 0.8,
        alpha: keys([0, 0], [0.15, 0.6], [1, 0]), p: { radius: reach, width: (u) => 0.07 * (1 - 0.7 * u), bloom: 0.6 },
      });
    } else {
      fx.shape(solidRing, {
        name: 'ripple', at: bandEnd - 0.05, dur: 0.5, size: ringRoom, color: 'accent', color2: 'primary', glow: 0,
        p: { radius: reach, width: keys([0, 0.07 * fx.look.chunk], [0.85, 0.02], [1, 0]) },
      });
    }

    // Glints twinkle where the band leaves the emblem, at its far edge along the sweep.
    const exit: [number, number] = [Math.cos(angle) * 0.75 * radius, -Math.sin(angle) * 0.75 * radius];
    fx.sprites({
      name: 'glints', sprite: 'flare', at: bandEnd - 0.2, count: sparkles * fx.intensity, emit: 0.3, life: [0.35, 0.65],
      from: { shape: 'disc', r: 0.4 * radius, at: exit }, speed: [0.1, 0.6], drag: 2,
      size: [0.1, 0.2], sizeOver: keys([0, 0], [0.3, 1], [0.7, 0.8], [1, 0]), rot: [-0.3, 0.3],
      color: ['core', 'accent', 'primary'], glow: 1,
    });

    fx.light({
      name: 'light', dur: life, pos: [0, 0], color: 'primary', radius: 3.5 * radius,
      intensity: (u) => 0.2 + 0.7 * level(u),
    });
    fx.sound('pop', { volume: 0.5 });
    fx.sound('sweep', { at: bandStart });
    fx.sound('sparkle', { at: bandEnd - 0.05 });
  },
});
