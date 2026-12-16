import { bump, defineEffect, fade, keys } from '../../core/index.ts';
import type { Fx } from '../../core/types.ts';
import { caravanCamels, caravanDust, caravanRoad, heatBand, townSkyline } from '../../shapes/ambient-medieval-africa.ts';

type ParamKey = 'count' | 'reach' | 'crossing' | 'haze' | 'stride' | 'sway' | 'dust' | 'drift' | 'town' | 'size';

/** One slot of the line per period: 3 s is a whole number of drawings at 12 fps (pixel) and 15 fps (toon). */
const PERIOD = 3;
const RELEASE = 1.2;
const UP = Math.PI / 2;

/** The scene's quad: half-width, half-height and centre. The shapes all draw in its units, so they line up. */
const SCENE_W = 4.4;
const SCENE_H = 2.5;
const SCENE_AT = [0, -0.3] as const;
/** The horizon, where the road ends at the town (SCENE_AT[1] + VANISH.y). */
const HORIZON = 0.65;
const TOWN_X = 2.9;

function draw(fx: Fx<ParamKey>, calm: boolean) {
  const n = fx.intensity;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const hz = fx.p.haze;
  const sceneSize = [SCENE_W, SCENE_H] as const;
  const common = {
    count: fx.p.count,
    depth: fx.p.reach,
    stride: calm ? 0 : Math.round(fx.p.stride),
    sway: calm ? fx.p.sway * 0.2 : fx.p.sway,
    size: fx.p.size,
    pace: calm ? 0 : 1,
  };
  // Every standing part walks away, shrinks or sinks cleanly to zero before the release ends; flat themes hold full
  // alpha while visible (no ghosts) and drop alpha to 0 once vis has already vanished.
  const leave = flat
    ? { p: { vis: keys([0, 1], [0.78, 0]) }, alpha: keys([0, 1], [0.8, 1], [0.9, 0]) }
    : { p: { vis: keys([0, 1], [0.82, 0]) }, alpha: keys([0, 1], [0.65, 1], [0.92, 0]) };

  // ---- the town on the horizon, then the road that runs to it, and heat shimmer behind the caravan
  const ts = fx.p.town;
  fx.shape(townSkyline, {
    name: 'town', pos: [TOWN_X, HORIZON + 0.88 * 0.85 * ts], size: [1.55 * ts, 0.85 * ts],
    color: 'secondary', color2: 'primary', color3: 'accent', glow: 0.3,
    p: { towers: 1, domes: 3, lights: 1, vis: 1 }, close: leave,
  });
  fx.shape(caravanRoad, {
    name: 'road', pos: SCENE_AT, size: sceneSize, color: 'secondary', color2: 'accent', glow: 0.2,
    p: { ...common, width: fx.p.crossing, vis: 1 }, close: leave,
  });
  fx.shape(heatBand, {
    name: 'haze', pos: [0, HORIZON + 0.3], size: [SCENE_W, 0.78], color: 'accent', color2: 'core', glow: 0.8,
    alpha: soft ? 0.85 : 1,
    p: {
      lines: 6,
      waver: (calm ? 0.015 : 0.06) * hz,
      waves: 3,
      run: calm ? 1 : 2,
      thick: (flat ? 0.045 : 0.038) * Math.sqrt(hz),
      height: 0.32 + 0.05 * hz,
      mirage: hz,
      vis: 1,
    },
    close: leave,
  });

  // ---- the dust each camel leaves, then the camels themselves in front of the horizon haze
  fx.shape(caravanDust, {
    name: 'dust', pos: SCENE_AT, size: sceneSize, color: 'core', color2: 'accent', glow: 0.5,
    p: { ...common, dust: fx.p.dust, drift: fx.p.drift, lift: 1, vis: 1 }, close: leave,
  });
  fx.shape(caravanCamels, {
    name: 'camels', pos: SCENE_AT, size: sceneSize, color: 'primary', color2: 'accent', color3: 'secondary', glow: 0.2,
    p: { ...common, vis: 1 }, close: leave,
  });

  // ---- rising sun-heated glints and desert light
  fx.sprites({
    name: 'glints', sprite: 'mote', rate: (calm ? 2.5 : 5) * hz * n, life: [1, 1.5],
    from: { shape: 'box', w: 2 * SCENE_W - 1, h: 0.5, at: [0, HORIZON + 0.15] },
    dir: UP, spread: 0.5, speed: calm ? [0.04, 0.12] : [0.1, 0.35], gravity: calm ? -0.15 : -0.45,
    size: [0.05, 0.085], sizeOver: bump(0.35),
    alphaOver: flat ? undefined : fade(0.25, 0.4), color: ['core', 'accent', 'primary'], glow: 1,
    close: { size: keys([0, 1], [0.4, 0]) },
  });
  fx.light({ name: 'light', pos: [0, 1], color: 'core', intensity: (u) => 0.6 + 0.15 * hz + 0.1 * Math.sin(u * Math.PI * 2), radius: 7 });

  fx.sound('sweep', { loop: true, volume: 0.25 });
}

export default defineEffect({
  id: 'ambient.medieval-africa',
  title: 'Great African Kingdoms',
  category: 'ambient',
  kind: 'flock',
  objects: ['town', 'road'],
  use: 'A trade caravan crosses a hot desert road toward a distant town: play it centred on the road for a travel scene, an overland map or a market approach, and stop it when the caravan arrives.',
  find: {
    en: ['caravan', 'camels', 'camel caravan', 'trade route', 'desert road', 'heat haze', 'mirage', 'sahel', 'salt trade', 'trading town', 'medieval africa', 'wagadou'],
    zh: ['商队', '骆驼', '骆驼商队', '沙漠商路', '热浪', '海市蜃楼', '撒哈拉', '盐路', '中世纪非洲'],
  },
  events: ['ambient.dust', 'objective'],
  source: 'medieval-africa/wagadou-crossroads',
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.5,
  extent: 4.5,
  center: [0, -0.4],
  // The largest town stands on the horizon at its widest and tallest; the widest road and the biggest camels stay
  // inside the scene's quad.
  extentMax: 6.6,
  params: {
    count: { default: 5, min: 2, max: 8, about: 'Camels in the line, rounded to a whole number.' },
    reach: { default: 3.5, min: 1.5, max: 8, about: 'How far the line stretches into the distance: 1.5 a short line of big camels, 8 a long one that shrinks to specks at the town.' },
    crossing: { default: 0.32, min: 0.15, max: 0.6, about: 'Half-width of the road at the near end, in units: 0.15 a footpath, 0.6 a broad crossing.' },
    haze: { default: 1, min: 0.3, max: 2.2, about: 'Strength of the heat haze: how far the streaks waver, how thick they are and how many glints rise.' },
    stride: { default: 4, min: 2, max: 7, about: 'Strides each camel makes in a 3 second loop, rounded to a whole number: 2 a slow plod, 7 a trot.' },
    sway: { default: 1, min: 0, max: 2.5, about: 'How far the loads sway on the camels; 0 holds them still.' },
    dust: { default: 1, min: 0.5, max: 2, about: 'Size of the dust puffs behind each camel.' },
    drift: { default: 1, min: -1.5, max: 2, about: 'How far the dust blows sideways as it ages, in units for the nearest camel; negative blows it the other way, 0 hangs straight up.' },
    town: { default: 1, min: 0.5, max: 1.6, about: 'Size of the distant town on the horizon.' },
    size: { default: 1.6, min: 1, max: 2.2, about: 'Size of the camels.' },
  },
  variants: {
    midday: {
      about: 'Blazing midday: a fierce, thick haze, glaring light and a slow plod.',
      colors: ['#ffb53d', '#c8541f', '#fff1c2', '#8a3a12'], params: { haze: 2.1, stride: 3, dust: 1.4, sway: 0.6 }, glow: 1.3,
    },
    dawn: {
      about: 'A cool dawn: pale violet light, a faint haze and a short, slow line of camels.',
      colors: ['#c79bff', '#6f5bd6', '#ffd6a5', '#ff8fa3'], params: { haze: 0.5, count: 3, stride: 2, reach: 4, dust: 0.7 },
    },
    sandstorm: {
      about: 'A sandstorm rolling in: huge dust blown hard sideways, a long line bowed against the wind.',
      colors: ['#d9a35b', '#8f5a2a', '#ffe2a8', '#b5651d'], params: { dust: 2, drift: 2, haze: 1.6, count: 7, reach: 7 }, speed: 1.2,
    },
    festival: {
      about: 'A bustling trade fair: a big line of lively camels with swinging loads and a large bright town.',
      colors: ['#e0a21a', '#2f9b6a', '#d9422f', '#fff3b0'], params: { count: 8, stride: 6, sway: 2.2, town: 1.4, crossing: 0.5 },
    },
    lone: {
      about: 'A lone pair of camels on a narrow track under a clear sky, with no haze at all.',
      params: { count: 2, crossing: 0.2, size: 2, reach: 2.5 }, parts: { haze: { off: true }, glints: { off: true } },
    },
  },
  build(fx) {
    draw(fx, false);
  },
  reduced(fx) {
    draw(fx, true);
  },
});
