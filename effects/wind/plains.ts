import { TAU, clamp01, defineEffect, ease, fade, keys } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { BASE, gustSheen, grassField } from '../../shapes/wind-plains.ts';

type Params =
  | 'gusts' | 'spacing' | 'bladeLength' | 'bandWidth' | 'stemDensity' | 'width' | 'flatten' | 'sway' | 'chaff' | 'sheen';

/**
 * One loop, in seconds. 2 s is a whole number of drawings at 12 fps (pixel) and 15 fps (toon), so stepped themes join
 * up exactly. A band of wind crosses `spacing` units of grass `gusts` times in it.
 */
const PERIOD = 2;
const RELEASE = 0.6;
/** The glint's opacity at its default brightness. */
const SHEEN_AT = 0.35;

/** How tall the quad is for blades `len` units long: the rows' spread, the longest blade and a margin. */
const spread = (len: number): number => 0.9 + 0.35 * len;

function meadow(fx: Fx<Params>): void {
  const half = fx.p.width / 2;
  const len = fx.p.bladeLength;
  const tall = spread(len) + len * 1.1 + 0.2 + BASE;
  const quad: readonly [number, number] = [half, tall / 2];
  const at: readonly [number, number] = [0, tall / 2 - BASE];
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const gusts = Math.round(fx.p.gusts);
  // Blades are thin, and a flat theme's marks are drawn bigger to keep their weight: they stay as thick as an art pixel.
  const wid = 0.07 * (1 + 0.5 * Math.min(1, fx.look.chunk - 1)) * (fx.look.theme.pixel > 0 ? 1.4 : 1);
  const gap = Math.max(fx.p.spacing, fx.p.bandWidth + 3.2);

  // Left to the theme, grass is green with golden seed heads and a pale straw gust: the colours that carry the meaning.
  // Given colours of its own, a part takes the roles a game's list is laid on, so every colour of it shows.
  const own = (part: string, given: Role, plain: Role): Role => (fx.recoloured(part) ? given : plain);
  const strawPale: Role = fx.look.backdrop === 'light' ? 'gold' : 'core';
  const band = (part: string): Role => (fx.recoloured(part) ? 'core' : strawPale);

  const ranks = (part: string, row: number, body: Role, dim: number) => ({
    name: part, pos: at, size: quad, color: body, color2: band(part), color3: own(part, 'accent', 'gold'), glow: 0,
    close: { size: (e: number): number => 1 - ease.in(e) },
    p: {
      gap, band: fx.p.bandWidth, gusts, len, density: fx.p.stemDensity, row, sway: fx.p.sway, flat: fx.p.flatten,
      wid, spread: spread(len), pale: 1, dim, half: quad[1],
    },
  });

  // The grass behind, darker and shorter, in the second colour; then the nearest rows over it.
  fx.shape(grassField, ranks('farGrass', 0, own('farGrass', 'secondary', 'good'), fx.recoloured('farGrass') ? 1 : 0.72));
  fx.shape(grassField, ranks('blades', 2, own('blades', 'primary', 'good'), 1));

  // The soil the stems stand in, a thin dark line along the nearest row's roots.
  fx.ribbon({
    name: 'soil', path: (s, u) => [(s - 0.5) * fx.p.width, -0.04 + 0.03 * Math.sin(TAU * (s * fx.p.width * 0.3 - 2 * u))], width: fx.p.bladeLength * 0.12 + 0.06,
    taper: (s) => Math.min(1, 6 * s, 6 * (1 - s)) + 0.0001, color: own('soil', 'secondary', 'dark'), alpha: 0.8,
    close: { size: (e) => 1 - ease.in(e), alpha: (e) => 1 - ease.in(e) },
  });

  // The glint riding each gust: soft light, so soft themes only (a flat theme would turn it into a grey patch).
  if (soft && fx.p.sheen > 0) {
    fx.shape(gustSheen, {
      name: 'sheen', pos: at, size: quad, color: band('sheen'), color2: own('sheen', 'accent', 'gold'), glow: 0.7,
      alpha: fx.p.sheen * SHEEN_AT,
      p: { gap, band: fx.p.bandWidth, gusts, flat: fx.p.flatten, rise: 0.4 + len * 0.6, half: quad[1] },
    });
  }

  // Seeds and cut stems torn off by the gust and carried along it. Each is born over the whole field but only shows
  // while a gust is over it (see each), so they ride the bands. Particles feel the game's wind and lift.
  const rate = fx.p.chaff * fx.intensity * (gap / 8) * Math.max(0.5, half / 5);
  if (rate > 0) {
    const speed = Math.min((gap * gusts) / PERIOD, 6);
    fx.sprites({
      name: 'chaff', sprite: 'mote', count: Math.max(1, Math.round(rate * PERIOD)), emit: PERIOD, life: 0.5,
      from: { shape: 'box', w: Math.max(2, fx.p.width - 2.5), h: 0.4 + len * 0.7, at: [0, 0.25 + len * 0.55] }, dir: 0.5, spread: 0.7,
      speed: [speed * 0.4, speed * 0.7], gravity: -0.4, drag: 0.3, size: [0.05, 0.09], sizeOver: keys([0, 0.3], [0.2, 1], [1, 0.4]),
      alphaOver: fade(0.1, 0.4), wobble: { amp: 0.15, freq: 2 },
      color: fx.recoloured('chaff') ? ['accent', 'core', 'secondary'] : ['gold', strawPale], glow: 0.6,
      close: { size: keys([0, 1], [0.4, 0]) },
      // Seeds are lifted only where a gust is: each is born over the whole field and shows while a band is over it.
      each: (p) => {
        const t = (p.i / p.n) * PERIOD + p.age;
        const d = (((gusts * t) / PERIOD - p.x / gap) % 1 + 1) % 1 * gap;
        p.alpha *= (1 - ease.smooth(clamp01((d - 0.5 * fx.p.bandWidth) / (0.5 * fx.p.bandWidth + 1.2)))) * ease.smooth(clamp01(d / 0.5));
      },
    });
  }

  fx.sound('whoosh', { loop: true, volume: 0.35 });
}

export default defineEffect({
  id: 'wind.plains',
  title: 'Wind over grass',
  category: 'wind',
  kind: 'wave',
  objects: ['soil'],
  source: 'plains/wind-over-bluestem',
  use: 'A gust rolls across tall grass on a prairie or savanna: play it centred on the field, with its roots at the bottom of the strip, and stop it when the wind drops.',
  find: {
    en: ['wind over grass', 'prairie wind', 'gust', 'tall grass', 'bluestem', 'savanna', 'grassland', 'wind', 'wind bands', 'swaying grass'],
    zh: ['风吹草地', '草原风', '阵风', '高草', '草浪', '草原', '风'],
  },
  events: ['ambient.dust'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  extent: 5.4,
  center: [0, 1.4],
  extentMax: 9.6,
  params: {
    gusts: { default: 1, min: 1, max: 3, about: 'Times a gust sweeps the field every two seconds: the gust speed. Rounded to a whole number so the loop joins up.' },
    spacing: { default: 8, min: 6, max: 14, about: 'Distance between one gust band and the next, in units; the field shows more bands when it is small.' },
    bladeLength: { default: 1.2, min: 0.6, max: 2.2, about: 'How tall the blades stand, in units.' },
    bandWidth: { default: 1.4, min: 0.6, max: 2.4, about: 'Width of the pale band of flattened stems, in units.' },
    stemDensity: { default: 4, min: 2.5, max: 6, about: 'Blades per unit of width in each row: 2.5 a sparse field, 6 thick turf.' },
    width: { default: 10, min: 5, max: 16, about: 'Width of the field in units.' },
    flatten: { default: 1, min: 0.5, max: 1.3, about: 'How far a gust lays the stems over: 0.5 a stoop, 1.3 pressed flat.' },
    sway: { default: 0.4, min: 0, max: 1.5, about: 'How much the stems nod between gusts; 0 holds them still.' },
    chaff: { default: 12, min: 0, max: 40, about: 'Seeds and torn stems carried along each gust, per second; 0 for none.' },
    sheen: { default: 1, min: 0, max: 2, about: 'Brightness of the glint riding each gust in soft styles; 0 for none.' },
  },
  variants: {
    drought: {
      about: 'Dry yellow-brown grass, sparse and low, with a thin pale band and plenty of dust and seed.',
      colors: ['#c9a84a', '#8a6b2a', '#f2e3a0', '#fff1c4'], params: { stemDensity: 3, bladeLength: 0.8, chaff: 30, bandWidth: 1 },
    },
    storm: {
      about: 'A hard storm wind: fast, close bands that press the stems flat, with grey-green grass.',
      colors: ['#7fc99a', '#4f9a6f', '#e4f2e8', '#b5d6c2'], params: { gusts: 3, spacing: 6, flatten: 1.3, bandWidth: 2, chaff: 28 },
    },
    breeze: {
      about: 'A light breeze: tall blades that nod gently, a single narrow band drifting slowly across.',
      params: { gusts: 1, spacing: 14, bandWidth: 0.7, flatten: 0.55, sway: 1.2, chaff: 3, bladeLength: 1.7 }, speed: 0.8,
    },
    afterGust: {
      about: 'A narrow ripple passes through the grass, leaving the blades upright and still.',
      colors: ['#89ce60', '#438756', '#d7da87', '#b3de79'], speed: 0.52,
      params: { spacing: 14, width: 7.6, bladeLength: 1.35, stemDensity: 5.6, bandWidth: 0.85, flatten: 0.68, sway: 0, chaff: 0, sheen: 0 },
    },
    slowLift: {
      about: 'Flattened grass blades slowly lift back upright in a wave across a small patch of turf.',
      colors: ['#9ade55', '#509b48', '#d4ed86', '#b1df67'], speed: 0.28, scale: 1.35,
      params: { spacing: 6.5, width: 5, bladeLength: 2, stemDensity: 5.2, bandWidth: 2.4, flatten: 1.2, sway: 0, chaff: 0, sheen: 0 },
    },
    autumn: {
      about: 'Russet and amber autumn prairie, thick tall stems and a bright pale gust.',
      colors: ['#c4642a', '#8f3a1a', '#ffd27a', '#ffe9b8'], params: { bladeLength: 1.6, stemDensity: 5 },
    },
    meadow: {
      about: 'A short, lush spring meadow seen close up, with tiny flowers for seed heads.',
      colors: ['#58c24a', '#2e8a3e', '#ff7ab8', '#fff6c8'], params: { bladeLength: 0.7, stemDensity: 5.5, chaff: 20 }, particleSize: 1.3,
    },
    lavender: {
      about: 'A dense bed of purple flowers swaying in a gentle wave, shedding violet petals into the breeze.',
      colors: ['#b044ff', '#7024d6', '#ff85fa', '#f6dcff'],
      params: { gusts: 1, spacing: 8, bladeLength: 0.85, bandWidth: 1.6, stemDensity: 5.8, flatten: 0.85, sway: 1.4, chaff: 30, sheen: 1.1 },
      parts: {
        soil: { colors: ['#2f7d40'] },
        chaff: { colors: ['#ff88fa', '#d46bff', '#ffe8ff'], size: 1.7, density: 1.6, glow: 1.2 },
      },
    },
    seagrass: {
      about: 'A slow underwater current bends long teal seagrass in a rolling wave.',
      colors: ['#26cfa0', '#087692', '#38dfbc', '#52dad9'], speed: 0.48,
      params: { spacing: 6.5, bladeLength: 2.2, bandWidth: 2.4, stemDensity: 4.8, flatten: 0.74, sway: 1.35, chaff: 24, sheen: 1.15 },
      parts: {
        soil: { off: true },
        chaff: { colors: ['#53cbeb', '#8feaff', '#d5ffff'], size: 1.9 },
      },
    },
    grassLightPulse: {
      about: 'A faint pulse of pale green light sweeps across nearly still grass.',
      colors: ['#46a466', '#246949', '#7eb47a', '#dbffbd'], speed: 0.68,
      params: { spacing: 13, bladeLength: 0.95, bandWidth: 2.35, stemDensity: 5.4, flatten: 0.5, sway: 0.08, chaff: 2, sheen: 1.55 },
      parts: { sheen: { colors: ['#efffd7'], glow: 1.35 } },
    },
    grassShockwave: {
      about: 'A bright shockwave races across still grass, pressing the blades flat and kicking up seeds.',
      colors: ['#76ce4e', '#23734b', '#afd75a', '#a6faff'], speed: 2.4,
      params: { spacing: 14, bladeLength: 1.55, stemDensity: 5.8, bandWidth: 1.35, flatten: 1.3, sway: 0, chaff: 36, sheen: 2 },
      parts: {
        sheen: { colors: ['#8afaff'], glow: 1.6 },
        chaff: { colors: ['#baffd4', '#76eaff', '#ffffff'], size: 2.3, density: 2 },
      },
    },
    pollen: {
      about: 'Wind flipping green blades to their pale undersides while lifting a thick cloud of golden pollen.',
      colors: ['#48b848', '#2a7a38', '#ffe436', '#e8ffc4'],
      params: { gusts: 2, spacing: 8, bladeLength: 1.3, bandWidth: 2.0, stemDensity: 4.5, flatten: 1.2, sway: 0.9, chaff: 40, sheen: 1.2 },
      parts: {
        chaff: { colors: ['#ffe838', '#fff58a', '#ffbb1c'], size: 1.9, density: 2.5, glow: 1.4 },
      },
    },
  },
  build(fx) {
    meadow(fx);
  },
});
