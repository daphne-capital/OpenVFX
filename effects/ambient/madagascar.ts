import { defineEffect, ease, keys, pulse } from '../../core/index.ts';
import { disc, glow } from '../../shapes/basic.ts';
import { baobab } from '../../shapes/ambient-baobab.ts';

/** One day sinking into evening and back. 6 s is a whole number of drawings at 12 and 15 a second, so stepped themes loop exactly. */
const PERIOD = 6;
const RELEASE = 0.7;
/** The sun's place at the left of the picture. */
const SUN_X = -2.15;
/** Half the width of the dirt road between the nearest trees. */
const ROAD = 1;
/** The right edge of the picture, where shadows are cut off. */
const EDGE_X = 2.7;

export default defineEffect({
  id: 'ambient.madagascar',
  title: 'Baobab avenue at sunset',
  category: 'ambient',
  kind: 'sky',
  objects: ['trees'],
  use: 'A level, map or title scene needs a dry road lined with giant baobabs in the setting sun. Play it as the backdrop of the road and stop it when the scene changes.',
  find: {
    en: ['baobab', 'avenue of the baobabs', 'sunset road', 'madagascar', 'long shadows', 'dusty road', 'savanna sunset', 'golden hour', 'tree shadows'],
    zh: ['猴面包树', '马达加斯加', '日落', '长影', '林荫道', '黄昏', '尘土飞扬的路'],
  },
  events: ['ambient.dust', 'weather.fog'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.5,
  extent: 2.8,
  center: [0, 0.35],
  extentMax: 3.9,
  source: 'madagascar/avenue-at-sunset',
  params: {
    sunAngle: { default: 0.85, min: 0.3, max: 1, about: 'How low the sun sinks at the end of each day: 0.3 stays high with short shadows, 1 touches the horizon and the shadows reach across the road.' },
    treeSpacing: { default: 1, min: 0.6, max: 1.6, about: 'Distance between one pair of trees and the next, along the road: 0.6 crowds them together, 1.6 spreads them out.' },
    dustHaze: { default: 8, min: 0, max: 30, about: 'Specks of golden dust hanging over the road, per second; 0 for none.' },
    pairs: { default: 4, min: 2, max: 5, about: 'Pairs of baobabs along the road. Rounded to a whole number.' },
    trunkBulge: { default: 1, min: 0, max: 1.5, about: 'How fat the bottle trunks swell: 0 a slim trunk, 1.5 a barrel.' },
    treeHeight: { default: 1, min: 0.6, max: 1.5, about: 'Height of the trees, as a share of the usual height.' },
    crown: { default: 0.9, min: 0.5, max: 1.1, about: 'Breadth of each tree\'s flat crown of leaves.' },
    roadWidth: { default: 1, min: 0.6, max: 1.5, about: 'Width of the road between the two rows of trees.' },
  },
  variants: {
    goldenHour: {
      about: 'A deep gold evening: low sun, long shadows and heavy dust over the road.',
      colors: ['#ffa21f', '#a63d00', '#ffe9a8', '#6f9a2b'], params: { sunAngle: 1, dustHaze: 24 },
    },
    dawn: {
      about: 'A pale, cool morning: a high sun, short shadows and a thin mist.',
      colors: ['#ffc7d6', '#8d6bb3', '#fff3dd', '#7aa88f'], params: { sunAngle: 0.35, dustHaze: 14 }, parts: { shadows: { opacity: 0.6 } },
    },
    sparse: {
      about: 'A lonely road: two pairs of tall, slim trees spread far apart with no dust.',
      params: { pairs: 2, treeSpacing: 1.6, trunkBulge: 0.2, treeHeight: 1.3, dustHaze: 0 },
    },
    grove: {
      about: 'A crowded grove: five pairs of fat, short baobabs packed close, so their shadows join up quickly.',
      params: { pairs: 5, treeSpacing: 0.6, trunkBulge: 1.5, treeHeight: 0.8, crown: 1.1 },
    },
    moonlit: {
      about: 'A silver night road under a cold moon, with faint shadows.',
      colors: ['#9fb6ff', '#2c3a78', '#f2f6ff', '#5f7fb8'], params: { sunAngle: 0.6, dustHaze: 4 }, parts: { shadows: { opacity: 0.5 } },
    },
    blackSilhouettes: {
      about: 'Broad black baobab silhouettes block out the amber sky above a narrow road.',
      colors: ['#ffae45', '#000000', '#ff6843', '#fff5c6'],
      params: { pairs: 3, treeSpacing: 1.2, treeHeight: 1.45, crown: 1.1, roadWidth: 0.85, trunkBulge: 1.3, dustHaze: 0 },
      parts: { trees: { colors: ['#000000', '#000000', '#000000', '#000000'] }, sky: { size: 1.8 }, shadows: { off: true } },
    },
  },
  build(fx) {
    const soft = fx.look.edge > 0.2;
    const flat = fx.look.solid > 0;
    const chunk = fx.look.chunk;
    const n = fx.intensity;
    const pairs = Math.round(fx.p.pairs);
    const spacing = fx.p.treeSpacing;
    const road = ROAD * fx.p.roadWidth;
    const reach = fx.p.sunAngle;
    // How far the evening has gone, 0 at the start of a cycle and `sunAngle` at its low point.
    const evening = (u: number): number => reach * pulse(1)(u);
    const standing = { size: (e: number): number => 1 - ease.in(e) };

    // The trees stand in rows, far to near, in perspective: the nearer, the lower, larger and wider apart.
    const rows = Array.from({ length: pairs }, (_, i) => {
      const scale = 1 / (1 + 0.24 * i * spacing);
      return { y: -0.95 + 0.42 * spacing * i, scale, x: road * (0.2 + 1.25 * scale * scale) };
    }).reverse();

    // The sky: a wide wash of evening light round the sun. Flat themes draw no soft light.
    if (soft) {
      fx.shape(glow, {
        name: 'sky', pos: (u) => [-1.1, 0.9 - 0.7 * evening(u)], size: [1.9, 1.5], color: 'primary', color2: 'accent', glow: 1,
        alpha: (u) => 0.12 + 0.4 * evening(u), p: { power: 1.5 }, close: standing,
      });
    }

    // The sun, low at the left, sinking toward the road as the evening goes on.
    fx.shape(disc, {
      name: 'sun', pos: (u) => [SUN_X, 1.05 - 0.9 * evening(u)], size: 0.4 * Math.sqrt(chunk > 1.2 ? 1.05 : 1), color: 'primary', color2: 'core', glow: 1,
      p: { radius: 0.62, bloom: 1 }, close: standing,
    });

    // Dust hanging in the air, drifting slowly with the evening breeze across the road.
    fx.sprites({
      name: 'haze', sprite: flat ? 'puff' : 'mote', rate: fx.p.dustHaze * n, life: [PERIOD * 0.5, PERIOD],
      from: { shape: 'box', w: 2.2, h: 0.55, at: [0, -0.2] }, dir: 0, spread: 0.8, speed: [0.1, 0.4], gravity: -0.03, drag: 0.1,
      size: flat ? [0.06, 0.1] : [0.04, 0.12], sizeOver: keys([0, 0.2], [0.3, 1], [1, 0.7]), alpha: flat ? 1 : 0.55, color: ['secondary', 'primary'], glow: 1,
      close: { size: keys([0, 1], [0.4, 0]) },
    });

    // Shadows first, lying on the sand under the trees: long thin bands pointing away from the sun. As the sun sinks they
    // lengthen and thicken until the bands of neighbouring trees meet in one striped avenue.
    rows.forEach((row) => {
      for (const side of [-1, 1] as const) {
        const x0 = side * row.x;
        const y0 = row.y;
        const lengthAt = (u: number): number => Math.min(EDGE_X - x0, row.scale * (0.35 + 3.2 * evening(u)));
        fx.ribbon({
          name: 'shadows', path: (s, u) => [x0 + s * lengthAt(u), y0 - 0.04 * row.scale], taper: () => 1, head: 1, tail: 0,
          width: (u) => row.scale * (0.05 + 0.24 * evening(u)) * (flat ? Math.sqrt(chunk) : 1), color: 'secondary',
          alpha: soft ? 0.55 : 1, glow: 0, segments: 4, close: { size: (e: number) => 1 - ease.in(e), alpha: (e: number) => 1 - ease.in(e) },
        });
      }
    });

    // The trees, far to near so the near ones stand in front.
    const height = 1.55 * fx.p.treeHeight;
    rows.forEach((row) => {
      for (const side of [-1, 1] as const) {
        const h = height * row.scale;
        fx.shape(baobab, {
          name: 'trees', pos: [side * row.x, row.y + 0.45 * h], size: [h * 0.75, h / 2], color: 'primary', color2: 'secondary', color3: 'accent',
          p: { lit: (u) => evening(u), bulge: fx.p.trunkBulge, crown: fx.p.crown, width: 1 }, close: standing,
        });
      }
    });

    fx.light({ name: 'sun', pos: [SUN_X, 0.5], color: 'primary', radius: 5, intensity: (u) => 0.4 + 0.6 * evening(u) });
    fx.sound('rise', { volume: 0.25, pitch: 0.7 });
  },
});
