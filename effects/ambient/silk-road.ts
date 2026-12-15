import { bump, defineEffect, ease, keys, lerp, ramp } from '../../core/index.ts';
import type { Vec2 } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { faiencePortal, lightBar, sunRays } from '../../shapes/ambient-faience-portal.ts';

// How far past the top of the facade the light's edge climbs, as a share of its height, so it leaves entirely.
const OVER = 1.12;
// Distance the towers stand from the edge of the block, in units.
const TOWER = 0.55;

export default defineEffect({
  id: 'ambient.silk-road',
  title: 'Dawn light on a tiled gateway',
  category: 'ambient',
  use: 'A scene-setting beat for a Silk Road square at sunrise: a band of light climbs a tall tiled portal and turns it turquoise while the towers\' shadows slide away; it holds lit until stopped.',
  find: {
    en: ['sunrise on tiles', 'dawn light', 'registan', 'blue tiled gateway', 'silk road square', 'morning light climbs', 'faience portal', 'sunlight wash'],
    zh: ['黎明光线', '丝绸之路', '蓝色瓷砖拱门', '晨光', '清真寺广场'],
  },
  events: ['objective'],
  timing: 'sustained',
  duration: 2,
  release: 0.8,
  attack: 0.1,
  extent: 4.2,
  center: [0, 0.8],
  // At a height of 6.5 and a width of 2.2 the facade, its towers and the long shadows reach 6.5 from the centre.
  extentMax: 7,
  params: {
    sun: { default: 0.45, min: -0.9, max: 0.9, about: 'Angle of the sun from straight above, in radians: the rays and the towers\' shadows lean this way; 0 is noon, negative lights from the right.' },
    tint: { default: 1, min: 0.2, max: 1, about: 'How strongly the lit tiles turn from grey to glaze colour; 0.2 leaves them pale and washed.' },
    haze: { default: 14, min: 0, max: 40, about: 'Motes of warm haze drifting in the light each second; 0 for none.' },
    climb: { default: 1.4, min: 0.6, max: 2.4, about: 'Seconds the band of light takes to climb the portal.' },
    height: { default: 4.2, min: 2.5, max: 6.5, about: 'Height of the portal, in units.' },
    width: { default: 1.1, min: 0.7, max: 2.2, about: 'Half the width of the portal block, in units; the towers stand beside it.' },
    tiles: { default: 1, min: 0.5, max: 2, about: 'How fine the tile mosaic is; 2 is twice as many tiles across.' },
    rays: { default: 3, min: 0, max: 6, about: 'How many slanting rays of sunlight cross the scene; rounded to a whole number, 0 for none.' },
    shadow: { default: 1, min: 0.3, max: 1.6, about: 'Length of the towers\' shadows on the square before they slide away.' },
  },
  variants: {
    turquoise: {
      about: 'Classic turquoise glaze with deep blue bands and warm gold trim, the colours of a blue-tiled Central Asian portal.',
      colors: ['#14b8b0', '#0c4f8f', '#ffc94a', '#fff4d0'],
    },
    lapis: {
      about: 'Deep lapis-blue glaze with gold trim and a bright amber band of light, as on a royal portal.',
      colors: ['#1f58d6', '#0a2a7c', '#ffc23d', '#fff0b8'], params: { tiles: 1.4 },
    },
    golden: {
      about: 'A low, late sun: long, strongly leaning shadows and rays, warm haze and a slow climb.',
      params: { sun: 0.85, shadow: 1.6, climb: 2.2, haze: 28, rays: 5 },
    },
    misty: {
      about: 'A pale, hazy morning: washed-out tiles, thick drifting haze and many soft rays.',
      params: { tint: 0.45, haze: 40, rays: 6, shadow: 0.5, sun: 0.2 },
    },
    brisk: {
      about: 'A quick sunrise for a loading beat: a fast climb on a small portal with little haze.',
      params: { climb: 0.6, height: 3, haze: 5, rays: 2 }, speed: 1.2,
    },
    bare: {
      about: 'Just the tiled portal turning to colour, with no rays, haze or pool of light, for a calm background.',
      parts: { rays: { off: true }, haze: { off: true }, court: { off: true } },
    },
  },
  build(fx) {
    const H = fx.p.height;
    const half = H / 2;
    const w = fx.p.width;
    const C = fx.p.climb;
    const sun = fx.p.sun;
    const flat = fx.look.solid > 0;
    const soft = fx.look.edge > 0.2;

    // The facade's own sizes, as the shape draws them: the towers stand beside the block, so everything is laid out
    // from those. The quad is centred on the block and big enough for the towers' caps.
    const tw = 0.16 + 0.1 * w;
    const tx = w + TOWER + tw;
    const reach = tx + tw * 1.4;
    const quad: [number, number] = [reach + 0.15, half * 1.06];
    const centre: Vec2 = [0, half];
    // The light's edge, as a share of the block's height: it climbs from the base to past the top.
    const edge = (u: number): number => OVER * ease.inOut(u);
    const portal = { w, h: half, tower: TOWER, tint: fx.p.tint, tiles: fx.p.tiles, shine: 1 };

    // ---- The portal: grey stone at first, the colour of the glaze below the light's edge, entirely lit at the end.
    // The climbing copy ends where the standing one begins, and they draw alike, so nothing jumps.
    fx.shape(faiencePortal, {
      name: 'portal', loop: false, dur: C, pos: centre, size: quad, color: 'primary', color2: 'accent', color3: 'secondary',
      glow: 0.15, p: { ...portal, lit: edge },
    });
    fx.shape(faiencePortal, {
      name: 'portal', at: C, pos: centre, size: quad, color: 'primary', color2: 'accent', color3: 'secondary', glow: 0.15,
      p: { ...portal, lit: OVER },
      close: { alpha: keys([0, 1], [0.5, 1], [0.9, 0]), ...(flat ? { size: keys([0, 1], [0.4, 1], [0.8, 0]) } : {}) },
    });

    // ---- The band of light that climbs: a bright line across the facade with a soft bloom, riding the light's edge.
    const bandX = reach + 0.2;
    const bandY = (u: number): number => Math.max(0, edge(u) - 0.03) * H;
    fx.ribbon({
      name: 'band', loop: false, dur: C, path: (s, u) => [lerp(-bandX, bandX, s), bandY(u)], head: 1, tail: 0, taper: () => 1,
      width: (u) => 0.26 * keys([0, 0], [0.08, 1], [0.86, 1], [1, 0])(u), color: ['accent', 'core', 'accent'], alpha: 1, glow: 1, segments: 10,
    });
    if (soft) {
      fx.shape(glow, {
        name: 'band', loop: false, dur: C, pos: (u) => [0, bandY(u)], size: [bandX * 1.1, 0.9], color: 'accent', color2: 'core',
        alpha: keys([0, 0], [0.1, 0.55], [0.85, 0.55], [1, 0]), glow: 1, p: { power: 1.6 },
      });
    }

    // ---- The towers' shadows: two long dark bars on the square, leaning away from the sun, that slide down it
    // as the light climbs and shrink to nothing, leaving the square evenly lit.
    const lean = Math.sin(sun);
    const drop = Math.cos(sun);
    const long = 2.2 * fx.p.shadow;
    const barW = tw * 1.5;
    for (const side of [-1, 1]) {
      fx.shape(lightBar, {
        name: 'shadows', loop: false, dur: C, size: [
          (u: number) => barW * keys([0, 1], [0.7, 1], [1, 0])(u),
          (u: number) => (long / 2) * keys([0, 1], [0.7, 1], [1, 0])(u),
        ],
        pos: (u) => {
          const slide = 2 * ease.inOut(u);
          return [side * tx + lean * (long / 2 + slide), -0.05 - drop * (long / 2 + slide)];
        },
        rot: sun, color: 'dark', alpha: 0.55, glow: 0, p: { round: 0.5 },
      });
    }
    // Where the shadows leave: the square, evenly lit. A low wide pool of the sun's colour that grows with the light.
    const poolW = reach + 0.6;
    fx.shape(lightBar, {
      name: 'court', loop: false, dur: C, pos: [0, -0.9], size: [poolW, 0.5], color: 'accent', alpha: ramp(0, 0.3, ease.in), glow: 0.6, p: { round: 1 },
    });
    fx.shape(lightBar, {
      name: 'court', at: C, pos: [0, -0.9], size: [poolW, 0.5], color: 'accent', alpha: 0.3, glow: 0.6, p: { round: 1 },
      close: { alpha: keys([0, 1], [0.5, 1], [0.9, 0]), ...(flat ? { size: keys([0, 1], [0.4, 1], [0.8, 0]) } : {}) },
    });

    // ---- Rays: slanting lines of sunlight from above that grow down the scene once the light has started up, then
    // stand. One shape draws them all, leaning the way the sun does, the same way the shadows lean.
    const n = Math.round(fx.p.rays);
    const rayLen = H + 1.8;
    const rayDx = Math.sin(sun) * rayLen * 0.35;
    {
      const rays = {
        name: 'rays', pos: [0, H + 0.6 - rayLen / 2] as Vec2, size: [reach * 0.9 + Math.abs(rayDx) / 2 + 0.8, rayLen / 2] as [number, number],
        color: 'core', color2: 'accent', glow: 0.8, alpha: flat ? 0.7 : 0.28,
      } as const;
      const stripes = { n, span: reach * 1.8, lean: Math.atan(rayDx / rayLen), width: flat ? 0.1 : 0.2 };
      fx.shape(sunRays, { ...rays, at: C * 0.4, loop: false, dur: 0.5, p: { ...stripes, reveal: ramp(0, 1.05, ease.outCubic) } });
      fx.shape(sunRays, { ...rays, at: C * 0.4 + 0.5, p: { ...stripes, reveal: 1.05 }, close: { alpha: keys([0, 1], [0.5, 0]) } });
    }

    // ---- Haze: warm motes drifting up through the light, thicker as it climbs. Their longest life divides the
    // period, so the loop closes.
    fx.sprites({
      name: 'haze', sprite: 'mote', at: C * 0.3, rate: fx.p.haze * fx.intensity, life: [0.5, 1], from: { shape: 'box', w: reach * 1.8, h: H * 0.9, at: [0, half] },
      dir: Math.PI / 2, spread: 3, speed: [0.05, 0.3], gravity: -0.15, size: [0.07, 0.16], sizeOver: bump(0.5), alphaOver: bump(0.5),
      color: ['accent', 'core', 'primary'], glow: 0.8, close: { size: keys([0, 1], [0.4, 0]) },
    });

    fx.sound('rise', { volume: 0.5 });
    fx.sound('sparkle', { at: C, volume: 0.5 });
    fx.signal('lit', C);
  },
});
