import { defineEffect, keys, pulse } from '../../core/index.ts';
import type { Role } from '../../core/index.ts';
import { disc, glow } from '../../shapes/basic.ts';

/** One slow cycle of the suns' drift. 6 s is a whole number of drawings in toon (15 a second) and pixel (12). */
const PERIOD = 6;
/** Seconds the ending takes: the suns and everything under them shrink away. */
const RELEASE = 1.2;
/** Where the ground lies, in units below the origin. */
const GROUND = -0.9;
/** How far away the suns' arc sits, in units: how high they stand at a given elevation. */
const SKY = 2.6;
/** The lowest a sun may sink, in radians; any lower and a shadow runs off the world. */
const LOWEST = 0.26;
/** How far nearer or farther each post in turn stands from the line of the yard, in units, so shadows do not pile up. */
const ROWS: readonly number[] = [0, 0.5, -0.5];
/** Width of the shadow a post throws, in units: its depth along the yard seen from the side. */
const POST = 0.26;

export default defineEffect({
  id: 'cosmic.space-opera',
  title: 'Double noon shadows',
  category: 'cosmic',
  kind: 'shadow',
  objects: ['sand', 'posts'],
  use: 'A desert world under two suns: fence posts on a dusty yard throw two shadows each, in opposite directions, while the suns slowly sink and rise. Play it over a settlement or a ranch as a scene-setting ambience.',
  find: {
    en: ['two suns', 'double sun', 'binary sun', 'twin suns', 'double shadow', 'desert planet', 'space opera', 'dusty yard', 'fence shadows', 'sunset', 'noon', 'sand'],
    zh: ['双日', '两个太阳', '双重阴影', '沙漠星球', '太空歌剧', '尘土飞扬', '栅栏影子', '日落'],
  },
  events: ['ambient.dust'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.5,
  extent: 4.7,
  extentMax: 6.4,
  source: 'space-opera/double-noon-shadow',
  params: {
    gap: { default: 2.4, min: 0.8, max: 5, about: 'Sun gap: how far apart the two suns stand, in units. A wider gap throws the two shadows of each post to more different lengths.' },
    soft: { default: 0.5, min: 0, max: 1, about: 'Shadow softness: how wide the fuzzy edge round each shadow is; 0 for hard-edged shadows with no edge.' },
    dust: { default: 14, min: 0, max: 40, about: 'Sand dust: specks drifting over the yard per second; 0 for a clean yard.' },
    posts: { default: 3, min: 1, max: 5, about: 'Fence posts standing in the yard. Rounded to a whole number.' },
    spacing: { default: 1.6, min: 0.8, max: 2, about: 'Distance between neighbouring posts, in units.' },
    height: { default: 1, min: 0.6, max: 1.6, about: 'Height of the posts, in units; taller posts throw longer shadows.' },
    elevation: { default: 0.62, min: 0.3, max: 1.2, about: 'How high the suns stand, in radians: 1.2 is near noon with short shadows, 0.3 is low and long.' },
    sink: { default: 0.14, min: 0, max: 0.3, about: 'How far the suns sink and rise again each cycle, in radians; 0 holds them still.' },
    size: { default: 0.45, min: 0.25, max: 0.8, about: 'Size of each sun, in units.' },
  },
  variants: {
    dusk: {
      about: 'Low red suns: long, deep shadows and a warm dusty yard, with the suns sinking further.',
      colors: ['#ff8a3c', '#a8321c', '#ffd9a0', '#7a2a6a'], params: { elevation: 0.34, sink: 0.12, soft: 0.8, dust: 24 },
    },
    noon: {
      about: 'High pale suns: short, hard shadows straight under the posts and a bleached yard.',
      colors: ['#e8e2c0', '#b8a878', '#ffffff', '#6aa8d8'], params: { elevation: 1.2, soft: 0, sink: 0.04, dust: 4 },
    },
    dustStorm: {
      about: 'A dust storm: a thick haze of sand blowing over a murky yard with soft, smeared shadows.',
      colors: ['#c8914a', '#7a5226', '#f0d9a8', '#a85a2a'], params: { dust: 40, soft: 1, size: 0.65 }, parts: { posts: { opacity: 0.8 } },
    },
    snowFence: {
      about: 'Blue fence shadows tremble across the snow beneath a row of wooden posts.',
      colors: ['#f8fbff', '#446392', '#dce8f1', '#ffffff'], glow: 0.25,
      params: { posts: 5, spacing: 1.25, height: 1.15, gap: 1.8, elevation: 1.02, sink: 0.29, soft: 0.24, dust: 14 },
      parts: {
        suns: { off: true }, posts: { colors: ['#745948', '#685661', '#946b55', '#ffffff'], speed: 15 },
        shadows: { speed: 15 }, penumbra: { speed: 15 },
      },
    },
    lonely: {
      about: 'A single post under two widely parted suns, with no dust at all.',
      params: { posts: 1, gap: 5, dust: 0, height: 1.5 }, parts: { dust: { off: true } },
    },
  },
  build(fx) {
    const { gap, soft, posts, spacing, height, size } = fx.p;
    const n = Math.max(1, Math.round(posts));
    const flat = fx.look.solid > 0;
    const sky = fx.look.edge > 0.2;
    const pix = fx.look.theme.pixel > 0;
    const chunk = fx.look.chunk;
    const breathe = pulse(1);
    /** Elevation of a sun over the yard at the share u of the cycle: they sink and rise again, joining up. */
    const elevation = (u: number, side: -1 | 1): number => Math.max(LOWEST, fx.p.elevation - fx.p.sink * breathe(u) + side * 0.045 * gap);
    const cot = (e: number): number => Math.cos(e) / Math.sin(e);
    /** Where a post stands: along the yard, and a little nearer or farther, so the shadows do not pile up in one line. */
    const placed = (i: number): [number, number] => [(i - (n - 1) / 2) * spacing, GROUND + (ROWS[i % 3] ?? 0)];
    const lowest = Math.max(LOWEST, fx.p.elevation - fx.p.sink) - 0.045 * gap;
    const reachX = ((n - 1) / 2) * spacing + height * cot(Math.max(LOWEST, lowest)) + 0.5;

    // Shadows: dark where the game's colours are the theme's own, the second colour once recoloured (a game's colours
    // never reach `dark`).
    const own = (part: string, role: Role): Role => (fx.recoloured(part) ? role : 'dark');
    const shadowPaint = own('shadows', 'secondary');
    const edgePaint: Role = flat ? 'secondary' : own('penumbra', 'secondary');
    const ending = { size: keys([0, 1], [0.7, 0]), alpha: keys([0, 1], [0.75, 0]) };

    // The yard: a broad pale strip of sand the shadows lie on.
    fx.ribbon({
      name: 'sand', path: (s) => [(2 * s - 1) * reachX, GROUND], head: 1, tail: 0, width: (u) => 2.1 * (1 + 0.04 * breathe(u)), taper: (s) => Math.min(1, Math.sin(Math.PI * s) * 4) ** 0.6,
      color: ['primary', 'primary', 'primary', 'accent', 'accent'], alpha: 1, glow: 0.35, segments: 24, close: ending,
    });

    // Each post throws two shadows along the yard, one from each sun, in opposite directions: the left sun's to the right.
    const sunsLit = (side: -1 | 1) => (i: number, wide: number) => {
      const [x0, y0] = placed(i);
      return {
        path: (s: number, u: number): [number, number] => [x0 - side * s * height * cot(elevation(u, side)), y0],
        width: POST * wide,
      };
    };
    for (let i = 0; i < n; i += 1) {
      for (const side of [-1, 1] as const) {
        const make = sunsLit(side);
        const wide = make(i, 1);
        if (soft > 0) {
          const edge = make(i, 1 + 3.2 * soft);
          fx.ribbon({
            name: 'penumbra', path: edge.path, head: 1, tail: 0, width: edge.width, taper: (s) => 1 - 0.5 * s, color: edgePaint,
            alpha: flat ? 1 : 0.38, glow: 0, segments: 18, close: ending,
          });
        }
        fx.ribbon({
          name: 'shadows', path: wide.path, head: 1, tail: 0, width: wide.width * Math.sqrt(chunk) * 0.8, taper: (s) => 1 - 0.35 * s, color: shadowPaint,
          alpha: 1, glow: 0, segments: 18, close: ending,
        });
      }
    }

    // The posts, upright, each with a bright cap.
    for (let i = 0; i < n; i += 1) {
      const [x, y] = placed(i);
      fx.ribbon({
        name: 'posts', path: (s, u) => [x + 0.04 * s * (breathe(u) - 0.5), y + s * height], head: 1, tail: 0, width: 0.22 * Math.sqrt(chunk), taper: () => 1, color: 'accent', alpha: 1,
        glow: 0.3, segments: 4, close: ending,
      });
    }

    // The two suns, pale discs in a halo that follow the cycle's drift up and down.
    for (const side of [-1, 1] as const) {
      const at = (u: number): [number, number] => [side * gap / 2, GROUND + SKY * Math.sin(elevation(u, side)) + 0.4];
      if (sky) {
        fx.shape(glow, {
          name: 'suns', pos: at, size: size * 3.2, color: 'primary', color2: 'core', glow: 1, alpha: 0.5, p: { power: 1.8 }, close: ending,
        });
      }
      fx.shape(disc, {
        name: 'suns', pos: at, size: size / 0.6, color: 'primary', color2: 'core', glow: 1, alpha: 1, p: { radius: 0.6, bloom: 0.8 }, close: ending,
      });
    }

    // Dust lifts off the sand and drifts slowly along the yard. It is buoyant (a small negative gravity the game's
    // `gravity` scales) and each speck lives at most half the cycle, so the stream joins up at the loop.
    fx.sprites({
      name: 'dust', sprite: 'mote', rate: fx.p.dust * fx.intensity, life: [1.5, PERIOD / 2],
      from: { shape: 'box', w: reachX, h: 0.3, at: [0, GROUND + 0.1] }, dir: 0, spread: 1.2, speed: [0.05, 0.3], gravity: -0.12, drag: 0.4,
      size: pix ? [0.05, 0.09] : [0.03, 0.08], sizeOver: keys([0, 0.3], [0.2, 1], [0.8, 0.9], [1, pix ? 0 : 0.2]),
      alphaOver: pix ? undefined : keys([0, 0], [0.2, 0.8], [0.8, 0.6], [1, 0]), color: ['core', 'accent', 'core', 'secondary'], glow: 0.8,
      close: { size: keys([0, 1], [0.4, 0]) },
    });

    fx.sound('whoosh', { volume: 0.18, pitch: 0.7, loop: true });
  },
});
